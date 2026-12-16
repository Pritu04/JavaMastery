import 'dotenv/config';
import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import nodemailer from 'nodemailer';
import { WebSocket, WebSocketServer } from 'ws';
import {
  ACHIEVEMENTS,
  ALL_TOPICS,
  buildTopicQuizBank,
  type InternalQuizQuestion,
  LEVEL_THRESHOLDS,
} from './src/data/curriculum/index.ts';
import { DEVSPACE_PROJECTS } from './src/data/projects/devspaceProjects.ts';
import { PROGRAMMING_ASSIGNMENTS } from './src/data/curriculum/practicePrograms.ts';

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = process.env.JM_DATA_DIR ? path.resolve(process.env.JM_DATA_DIR) : path.resolve('.data');
const STATE_FILE = path.join(DATA_DIR, 'javamastery-state.json');
let persistenceEnabled = process.env.JM_DISABLE_PERSISTENCE !== '1' && process.env.NODE_ENV !== 'test';

function resolveJwtSecret(): string {
  const envSecret = process.env.JWT_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  return crypto.randomBytes(32).toString('hex');
}

const JWT_SECRET = resolveJwtSecret();

// --- Password & JWT Security Helpers ---
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, originalHex] = stored.split(':');
  if (!salt || !originalHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

const CREDENTIAL_KEY = crypto.createHash('sha256').update(`jm-cred:${JWT_SECRET}`).digest();

export function encryptCredential(plaintext: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', CREDENTIAL_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

export function decryptCredential(encoded?: string | null): string | null {
  if (!encoded) return null;
  try {
    const parts = encoded.split('.');
    if (parts.length !== 3) return null;
    const iv = Buffer.from(parts[0], 'base64url');
    const tag = Buffer.from(parts[1], 'base64url');
    const ciphertext = Buffer.from(parts[2], 'base64url');
    const decipher = crypto.createDecipheriv('aes-256-gcm', CREDENTIAL_KEY, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
  } catch {
    return null;
  }
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input).toString('base64url');
}

export function signJwt(payload: Record<string, unknown>, expiresInSec = 86400): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const body = base64UrlEncode(JSON.stringify({ ...payload, iat: now, exp: now + expiresInSec }));
  const sig = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${sig}`;
}

export function verifyJwt(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const expected = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as Record<string, unknown>;
    if (typeof decoded.exp === 'number' && decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

// --- Server State Store (Mirrors MySQL Schema Contracts) ---
type ServerRole = 'ROLE_USER' | 'ROLE_STUDENT' | 'ROLE_ADMIN' | 'ROLE_SUPER_ADMIN';
type AccountStatus = 'PENDING' | 'ACTIVE' | 'REJECTED' | 'SUSPENDED';

export function normalizeRole(role: unknown): 'ROLE_USER' | 'ROLE_ADMIN' | 'ROLE_SUPER_ADMIN' {
  if (role === 'ROLE_SUPER_ADMIN') return 'ROLE_SUPER_ADMIN';
  if (role === 'ROLE_ADMIN') return 'ROLE_ADMIN';
  return 'ROLE_USER';
}

function isAdminRole(role: unknown): boolean {
  return role === 'ROLE_ADMIN' || role === 'ROLE_SUPER_ADMIN';
}

function isSuperAdminRole(role: unknown): boolean {
  return role === 'ROLE_SUPER_ADMIN';
}

export function safeEqualSecrets(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

interface ServerUser {
  id: number;
  username: string;
  email: string;
  mobileNumber?: string;
  recoveryPinHash?: string;
  fullName: string;
  passwordHash: string;
  encryptedCredential?: string;
  role: 'ROLE_USER' | 'ROLE_ADMIN' | 'ROLE_SUPER_ADMIN';
  status: AccountStatus;
  planTier?: 'FREE' | 'PRO';
  xpPoints: number;
  currentLevel: number;
  streakDays: number;
  completedTopicIds: Set<string>;
  completedProjectSteps: Set<string>;
  unlockedAchievementCodes: Set<string>;
  xpTxKeys: Set<string>;
  activeDates: Set<string>;
  createdAt: string;
}

interface AuditLogEntry {
  id: number;
  actorUserId: number;
  actorEmail: string;
  actorRole: 'ROLE_USER' | 'ROLE_ADMIN' | 'ROLE_SUPER_ADMIN';
  action:
    | 'ROLE_UPDATED'
    | 'PLAN_UPDATED'
    | 'STATUS_UPDATED'
    | 'USER_CREATED'
    | 'USER_DELETED'
    | 'USER_REGISTERED'
    | 'USER_APPROVED'
    | 'USER_REJECTED'
    | 'PASSWORD_RESET_REQUESTED'
    | 'PASSWORD_RESET'
    | 'PASSWORD_CHANGED'
    | 'SUPER_ADMIN_CLAIMED'
    | 'ADMIN_CLAIMED';
  targetUserId?: number;
  targetEmail?: string;
  detail: string;
  createdAt: string;
}

interface PasswordResetRequest {
  userId: number;
  email: string;
  mobileNumber?: string;
  username: string;
  fullName: string;
  role: 'ROLE_USER' | 'ROLE_ADMIN' | 'ROLE_SUPER_ADMIN';
  codeHash: string;
  encryptedCode: string;
  attempts: number;
  emailSent?: boolean;
  emailSentAt?: string;
  createdAt: string;
  expiresAt: string;
}

interface QuizAttemptRecord {
  id: number;
  userId: number;
  topicId: string;
  topicTitle: string;
  score: number;
  totalQuestions: number;
  correctCount: number;
  percentage: number;
  passed: boolean;
  xpAwarded: number;
  durationSeconds: number;
  submittedAt: string;
}

interface CustomQuestionRecord {
  topicId: string;
  question: InternalQuizQuestion;
}

const ALLOWED_CHARACTER_IDS = new Set([
  'turbo-duck',
  'cyber-cat',
  'sir-compile',
  'prof-bug',
  'java-cup',
  'pixel-alien',
  'ninja-panda',
  'dj-byte',
]);

function sanitizeCharacterId(id: unknown): string {
  const s = String(id ?? '').trim();
  return ALLOWED_CHARACTER_IDS.has(s) ? s : 'turbo-duck';
}

interface ServerCompetitionParticipant {
  userId: number;
  username: string;
  fullName: string;
  nickname: string;
  characterId: string;
  joinedAtMs: number;
  currentScore: number;
  correctCount: number;
  totalResponseMs: number;
}

interface ServerCompetitionResult {
  rank: number;
  userId: number;
  username: string;
  fullName: string;
  nickname: string;
  characterId: string;
  totalPoints: number;
  correctAnswers: number;
  incorrectAnswers: number;
  accuracyPct: number;
  completionTimeMs: number;
}

interface ServerCompetition {
  id: number;
  roomCode: string;
  title: string;
  topicCategory: string;
  topicId: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  status: 'UPCOMING' | 'LIVE' | 'ENDED';
  questionTimerSeconds: number;
  maxParticipants: number;
  hostUserId?: number;
  scheduledStart: string;
  questions: InternalQuizQuestion[];
  participants: Map<number, ServerCompetitionParticipant>;
  submissions: Set<string>; // `${userId}:${questionId}`
  activeQuestionIndex: number;
  activeQuestionStartedAtMs: number;
  activeQuestionClosesAtMs: number;
  lastRevealedAnswer?: { questionId: string; correctOptionId: string; explanation: string };
  hostTransferHash?: string;
  endedAt?: string;
  results: ServerCompetitionResult[];
  timerHandle?: NodeJS.Timeout;
}

interface ServerComment {
  id: number;
  userId: number;
  username: string;
  fullName: string;
  body: string;
  createdAt: string;
}

interface ServerPost {
  id: number;
  userId: number;
  username: string;
  fullName: string;
  category: 'Discussion' | 'Q&A' | 'Study Group' | 'Arena' | 'Project Showcase';
  topicSlug?: string;
  title: string;
  body: string;
  likedUserIds: Set<number>;
  comments: ServerComment[];
  createdAt: string;
}

interface ServerAssignmentFileItem {
  id: string;
  name: string;
  relativePath: string;
  mimeType: string;
  sizeBytes: number;
  isBinary: boolean;
  content: string;
}

type ServerAssignmentStatus = 'SUBMITTED' | 'NEEDS_RESUBMISSION' | 'APPROVED';

interface ServerAssignmentHistoryEntry {
  attemptNumber: number;
  submittedAt: string;
  notes: string;
  fileCount: number;
  folderName?: string;
  statusAtClose?: ServerAssignmentStatus;
  facultyFeedback?: string;
  reviewedByName?: string;
  reviewedAt?: string;
}

interface ServerAssignmentSubmission {
  id: number;
  assignmentId: string;
  assignmentTitle: string;
  courseSlug: 'core-java' | 'advanced-java' | 'sql' | 'react-js';
  studentUserId: number;
  studentUsername: string;
  studentFullName: string;
  studentEmail: string;
  status: ServerAssignmentStatus;
  attemptNumber: number;
  notes: string;
  folderName?: string;
  files: ServerAssignmentFileItem[];
  facultyFeedback?: string;
  gradeLabel?: string;
  reviewedByUserId?: number;
  reviewedByName?: string;
  reviewedByRole?: 'ROLE_USER' | 'ROLE_ADMIN' | 'ROLE_SUPER_ADMIN';
  reviewedAt?: string;
  submittedAt: string;
  updatedAt: string;
  history: ServerAssignmentHistoryEntry[];
}

interface ServerStudentCertificate {
  id: number;
  certificateCode: string;
  studentUserId: number;
  recipientName: string;
  studentUsername: string;
  studentEmail: string;
  certificateHeading: string;
  bannerTitle: string;
  contextLine: string;
  programTitle: string;
  gradeOrScore: string;
  organizerLine: string;
  signatureLabel: string;
  issueDate: string;
  remarks?: string;
  issuedByUserId: number;
  issuedByName: string;
  issuedByRole: 'ROLE_USER' | 'ROLE_ADMIN' | 'ROLE_SUPER_ADMIN';
  createdAt: string;
  updatedAt: string;
}

export function computeLevel(xp: number): { level: number; title: string } {
  let matched = LEVEL_THRESHOLDS[0];
  for (const t of LEVEL_THRESHOLDS) {
    if (xp >= t.minXp) matched = t;
  }
  return { level: matched.level, title: matched.title };
}

let nextUserId = 1;
let nextAttemptId = 1;
let nextCompId = 1;
let nextPostId = 1;
let nextCommentId = 1;
let nextAuditId = 1;
let nextSubmissionId = 1;
let nextCertificateId = 1;

const usersById = new Map<number, ServerUser>();
const usersByEmail = new Map<string, ServerUser>();
const quizAttempts: QuizAttemptRecord[] = [];
const customQuestionsByTopic = new Map<string, InternalQuizQuestion[]>();
const competitionsById = new Map<number, ServerCompetition>();
const communityPosts: ServerPost[] = [];
const auditLogs: AuditLogEntry[] = [];
const assignmentSubmissions: ServerAssignmentSubmission[] = [];
const studentCertificates: ServerStudentCertificate[] = [];
const customTopicOverrides = new Map<string, { title: string; introduction: string; difficulty: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' }>();
const passwordResetRequests = new Map<string, PasswordResetRequest>();

const RECOVERY_CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function generateRecoveryCode(length = 8): string {
  let code = '';
  for (let i = 0; i < length; i++) {
    code += RECOVERY_CODE_ALPHABET[crypto.randomInt(0, RECOVERY_CODE_ALPHABET.length)];
  }
  return code;
}

function normalizeRecoveryCode(raw: unknown): string {
  return String(raw ?? '').trim().replace(/[\s-]+/g, '').toUpperCase();
}

function pruneExpiredResetRequests() {
  const now = Date.now();
  for (const [email, req] of passwordResetRequests.entries()) {
    const exp = Date.parse(req.expiresAt);
    if (!Number.isFinite(exp) || exp <= now || !usersById.has(req.userId)) {
      passwordResetRequests.delete(email);
    }
  }
}

function isValidResendKey(key: string | undefined): boolean {
  const k = key?.trim().replace(/^['"]|['"]$/g, '') ?? '';
  return /^re_[A-Za-z0-9_-]{8,}$/.test(k);
}

function isLoopbackHost(host: string | undefined): boolean {
  const h = (host ?? '').trim().toLowerCase();
  return (
    h === 'localhost' ||
    h === '127.0.0.1' ||
    h.startsWith('127.') ||
    h === '::1' ||
    h === '0.0.0.0'
  );
}

function extractEmbeddedSmtpPort(raw: string | undefined): number | null {
  const cleaned = (raw ?? '')
    .trim()
    .replace(/^['"]|['"]$/g, '')
    .replace(/^(smtps?|https?):\/\//i, '')
    .replace(/\/.*$/, '')
    .trim();
  const match = cleaned.match(/:(\d+)$/);
  if (!match) return null;
  const parsed = Number(match[1]);
  return Number.isInteger(parsed) && parsed > 0 && parsed <= 65535 ? parsed : null;
}

function normalizeSmtpHost(raw: string | undefined): string {
  return (raw ?? '')
    .trim()
    .replace(/^['"]|['"]$/g, '')
    .replace(/^(smtps?|https?):\/\//i, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '')
    .trim();
}

export function resolveSmtpTransportOptions() {
  const stripHidden = (s: string | undefined) =>
    (s ?? '')
      .replace(/[\u200B-\u200D\uFEFF]/g, '')
      .trim()
      .replace(/^['"]|['"]$/g, '');
  const rawHost = process.env.SMTP_HOST;
  const host = normalizeSmtpHost(stripHidden(rawHost));
  const service = stripHidden(process.env.SMTP_SERVICE);
  const rawUser = stripHidden(process.env.SMTP_USER);
  const bracketEmailMatch = rawUser.match(/<([^>\s]+@[^>\s]+)>/);
  const user = (bracketEmailMatch ? bracketEmailMatch[1] : rawUser).replace(/\s+/g, '');
  let pass = stripHidden(process.env.SMTP_PASS);
  const from = (stripHidden(process.env.SMTP_FROM) || user).replace(/[\r\n]+/g, '');
  const rawPortStr = stripHidden(process.env.SMTP_PORT);
  const secureEnv = stripHidden(process.env.SMTP_SECURE).toLowerCase();
  const normalizeGmailPass = (rawPass: string) =>
    /^[a-z]{4}(?:[\s\u00A0-]+[a-z]{4}){3}$/i.test(rawPass)
      ? rawPass.replace(/[\s\u00A0-]+/g, '')
      : rawPass;

  let parsedPort = rawPortStr ? Number(rawPortStr) : (extractEmbeddedSmtpPort(rawHost) ?? NaN);
  if (!Number.isInteger(parsedPort) || parsedPort <= 0 || parsedPort > 65535) {
    parsedPort = secureEnv === 'true' ? 465 : 587;
  }
  // Cloud containers block outbound TCP port 25; upgrade to submission port 587
  if (parsedPort === 25) {
    parsedPort = 587;
  }
  const port = parsedPort;
  const secure = port === 465 ? true : port === 587 || port === 2525 ? false : secureEnv === 'true';

  if (!user || !pass || !from) {
    return { valid: false as const, reason: 'Missing SMTP_USER or SMTP_PASS' };
  }

  if (host) {
    if (isLoopbackHost(host)) {
      return {
        valid: false as const,
        reason: 'SMTP_HOST cannot be localhost/127.0.0.1 in cloud preview. Use a remote host like smtp.gmail.com or RESEND_API_KEY.',
      };
    }
    if (/^(imap|pop|pop3)\./i.test(host)) {
      return {
        valid: false as const,
        reason: `SMTP_HOST "${host}" is an incoming mail host, not an outgoing SMTP server. Use smtp.gmail.com for Gmail.`,
      };
    }
    if (host.toLowerCase().includes('gmail')) {
      pass = normalizeGmailPass(pass);
    }
    return {
      valid: true as const,
      host,
      port,
      secure,
      from,
      transportConfig: {
        host,
        port,
        secure,
        auth: { user, pass },
        tls: { servername: host },
        connectionTimeout: 5500,
        greetingTimeout: 5500,
        socketTimeout: 8000,
      },
    };
  }

  if (service) {
    const probe = nodemailer.createTransport({
      service,
      auth: { user, pass },
      connectionTimeout: 5500,
      greetingTimeout: 5500,
      socketTimeout: 8000,
    });
    const probeOpts = (probe as unknown as {
      transporter?: { options?: { host?: string; port?: number; secure?: boolean } };
    })?.transporter?.options;
    const resolvedHost = probeOpts?.host;
    if (!resolvedHost || isLoopbackHost(resolvedHost)) {
      return {
        valid: false as const,
        reason: `Unrecognized SMTP_SERVICE "${service}". Set SMTP_HOST=smtp.gmail.com (and clear SMTP_SERVICE) or use RESEND_API_KEY.`,
      };
    }
    const resolvedPort = rawPortStr ? port : (probeOpts?.port ?? 465);
    const resolvedSecure = resolvedPort === 465 ? true : resolvedPort === 587 || resolvedPort === 2525 ? false : Boolean(probeOpts?.secure);
    if (resolvedHost.toLowerCase().includes('gmail')) {
      pass = normalizeGmailPass(pass);
    }
    return {
      valid: true as const,
      host: resolvedHost,
      port: resolvedPort,
      secure: resolvedSecure,
      from,
      transportConfig: {
        host: resolvedHost,
        port: resolvedPort,
        secure: resolvedSecure,
        auth: { user, pass },
        tls: { servername: resolvedHost },
        connectionTimeout: 5500,
        greetingTimeout: 5500,
        socketTimeout: 8000,
      },
    };
  }

  if (user.toLowerCase().endsWith('@gmail.com')) {
    pass = normalizeGmailPass(pass);
    return {
      valid: true as const,
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      from,
      transportConfig: {
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        auth: { user, pass },
        tls: { servername: 'smtp.gmail.com' },
        connectionTimeout: 5500,
        greetingTimeout: 5500,
        socketTimeout: 8000,
      },
    };
  }

  return { valid: false as const, reason: 'SMTP_HOST is not set' };
}

function isEmailDeliveryConfigured(): boolean {
  if (isValidResendKey(process.env.RESEND_API_KEY)) return true;
  return resolveSmtpTransportOptions().valid;
}

function escapeEmailHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatRoleDisplayName(role: ServerRole): string {
  if (role === 'ROLE_SUPER_ADMIN') return 'Super Admin';
  if (role === 'ROLE_ADMIN') return 'Faculty / Admin';
  return 'Student';
}

export type RecoveryEmailSender = (params: {
  to: string;
  fullName: string;
  username: string;
  role: 'ROLE_USER' | 'ROLE_ADMIN' | 'ROLE_SUPER_ADMIN';
  recoveryCode: string;
  expiresAt: string;
}) => Promise<{ sent: boolean; configured: boolean; error?: string }>;

let customRecoveryEmailSender: RecoveryEmailSender | null = null;

export function setRecoveryEmailSenderForTest(sender: RecoveryEmailSender | null) {
  customRecoveryEmailSender = sender;
}

async function sendRecoveryCodeEmail(params: {
  to: string;
  fullName: string;
  username: string;
  role: 'ROLE_USER' | 'ROLE_ADMIN' | 'ROLE_SUPER_ADMIN';
  recoveryCode: string;
  expiresAt: string;
}): Promise<{ sent: boolean; configured: boolean; error?: string }> {
  if (customRecoveryEmailSender) {
    return customRecoveryEmailSender(params);
  }
  const resendApiKey = (process.env.RESEND_API_KEY ?? '').trim().replace(/^['"]|['"]$/g, '');
  const hasValidResend = isValidResendKey(resendApiKey);
  const smtpResolved = resolveSmtpTransportOptions();
  const hasRemoteSmtp = smtpResolved.valid;

  if (resendApiKey && !hasValidResend && !hasRemoteSmtp) {
    return {
      sent: false,
      configured: false,
      error: 'RESEND_API_KEY is invalid (valid Resend keys start with re_). Update it in Settings -> Secrets.',
    };
  }

  if (!hasRemoteSmtp && !hasValidResend) {
    return {
      sent: false,
      configured: false,
      error: process.env.SMTP_HOST || process.env.SMTP_SERVICE ? smtpResolved.reason : undefined,
    };
  }

  const cleanTo = params.to.replace(/[\r\n]+/g, '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanTo)) {
    return {
      sent: false,
      configured: true,
      error: `Account email "${cleanTo}" is not a valid internet email address (for example, name@gmail.com).`,
    };
  }

  const roleLabel = formatRoleDisplayName(params.role);
  const safeName = escapeEmailHtml(params.fullName || params.username);
  const safeUsername = escapeEmailHtml(params.username);
  const safeRole = escapeEmailHtml(roleLabel);
  const safeCode = escapeEmailHtml(params.recoveryCode);
  const expiryText = new Date(params.expiresAt).toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const subject = `[JavaMastery] Your ${roleLabel} Password Recovery Code`;
  const textBody = [
    `Hello ${params.fullName || params.username},`,
    '',
    `A password recovery request was submitted for your JavaMastery ${roleLabel} account (@${params.username}).`,
    '',
    `Your one-time verification code: ${params.recoveryCode}`,
    `Valid until: ${expiryText} (30 minutes)`,
    '',
    params.role === 'ROLE_SUPER_ADMIN'
      ? 'Enter this code in Forgot Password -> Step 2 (Set New Password) to reset your Super Admin password.'
      : 'Enter this verification code in Forgot Password -> Step 2 (Set New Password), or contact your Super Admin for recovery support.',
    '',
    'If you did not request this reset, you can safely ignore this email.',
  ].join('\n');

  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff; color: #0f172a;">
      <p style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #1463F3; margin: 0 0 8px;">JavaMastery Account Recovery</p>
      <h2 style="font-size: 20px; margin: 0 0 12px;">Password Verification Code</h2>
      <p style="font-size: 14px; line-height: 1.6; color: #334155;">Hello <strong>${safeName}</strong> (@${safeUsername}),</p>
      <p style="font-size: 14px; line-height: 1.6; color: #334155;">Use the one-time verification code below to reset your <strong>${safeRole}</strong> password:</p>
      <div style="margin: 20px 0; padding: 16px; border-radius: 10px; background: #f8fafc; border: 1px solid #cbd5e1; text-align: center;">
        <span style="font-family: monospace; font-size: 28px; font-weight: 700; letter-spacing: 0.2em; color: #0f172a;">${safeCode}</span>
      </div>
      <p style="font-size: 12px; color: #64748b; margin: 0 0 12px;">This code is valid for <strong>30 minutes</strong> (until ${escapeEmailHtml(expiryText)}) and can only be used once.</p>
      ${
        params.role === 'ROLE_SUPER_ADMIN'
          ? '<p style="font-size: 12px; color: #475569;">Enter this code in Forgot Password &rarr; Step 2 to set your new Super Admin password.</p>'
          : '<p style="font-size: 12px; color: #475569;">Enter this code in Forgot Password &rarr; Step 2, or ask your Super Admin for recovery support from the Super Admin Console.</p>'
      }
      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
      <p style="font-size: 11px; color: #94a3b8; margin: 0;">If you did not request a password reset, please ignore this email.</p>
    </div>
  `;

  let resendFailure: string | undefined;
  if (hasValidResend) {
    try {
      const resendFrom = (process.env.SMTP_FROM?.trim() || 'JavaMastery <onboarding@resend.dev>').replace(/[\r\n]+/g, '');
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [cleanTo],
          subject,
          html: htmlBody,
          text: textBody,
        }),
      });
      if (resp.ok) {
        return { sent: true, configured: true };
      }
      const errJson = (await resp.json().catch(() => null)) as { message?: string } | null;
      const errDetail = errJson?.message || `HTTP ${resp.status}`;
      resendFailure =
        resp.status === 401
          ? 'Resend API key was rejected (401). Update RESEND_API_KEY in Settings -> Secrets.'
          : `Resend delivery error: ${errDetail}`;
      if (!hasRemoteSmtp) {
        return { sent: false, configured: true, error: resendFailure };
      }
    } catch (err) {
      resendFailure = err instanceof Error ? err.message : 'Resend HTTP request failed';
      if (!hasRemoteSmtp) {
        return { sent: false, configured: true, error: resendFailure };
      }
    }
  }

  if (!smtpResolved.valid) {
    return { sent: false, configured: Boolean(resendFailure), error: resendFailure || smtpResolved.reason };
  }

  const triedPorts: number[] = [];
  try {
    const resolvedIp =
      (await dns.lookup(smtpResolved.host, { family: 4 }).catch(() => null)) ??
      (await dns.lookup(smtpResolved.host).catch(() => null));
    if (!resolvedIp) {
      return {
        sent: false,
        configured: true,
        error:
          resendFailure ||
          `SMTP host "${smtpResolved.host}" could not be resolved. Check SMTP_HOST in Settings -> Secrets (for Gmail use smtp.gmail.com).`,
      };
    }
    if (isLoopbackHost(resolvedIp.address)) {
      return {
        sent: false,
        configured: true,
        error:
          resendFailure ||
          `SMTP host "${smtpResolved.host}" resolved to localhost (${resolvedIp.address}). Set SMTP_HOST=smtp.gmail.com (with a Google App Password) or set a valid RESEND_API_KEY in Settings -> Secrets.`,
      };
    }

    const mailPayload = {
      from: smtpResolved.from,
      to: cleanTo,
      subject,
      text: textBody,
      html: htmlBody,
    };

    triedPorts.push(smtpResolved.port);
    try {
      const transporter = nodemailer.createTransport({
        ...smtpResolved.transportConfig,
        host: resolvedIp.address,
        tls: { servername: smtpResolved.host },
      });
      await transporter.sendMail(mailPayload);
      return { sent: true, configured: true };
    } catch (primaryErr) {
      const primaryMsg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
      const isTimeoutOrSocket = /timeout|ETIMEDOUT|ESOCKET|ECONNRESET|EHOSTUNREACH|ENETUNREACH/i.test(primaryMsg);
      if (!isTimeoutOrSocket) {
        throw primaryErr;
      }
      const fallbackPort = smtpResolved.port === 465 ? 587 : 465;
      triedPorts.push(fallbackPort);
      const fallbackTransporter = nodemailer.createTransport({
        ...smtpResolved.transportConfig,
        host: resolvedIp.address,
        port: fallbackPort,
        secure: fallbackPort === 465,
        tls: { servername: smtpResolved.host },
      });
      await fallbackTransporter.sendMail(mailPayload);
      return { sent: true, configured: true };
    }
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'SMTP delivery failed';
    const isGmailAuth =
      smtpResolved.host.toLowerCase().includes('gmail') &&
      /535|auth|username and password/i.test(rawMsg);
    const isTimeout = /timeout|ETIMEDOUT/i.test(rawMsg);
    const isRefused = /127\.0\.0\.1|::1|ECONNREFUSED/i.test(rawMsg);
    const portsLabel = triedPorts.length > 0 ? triedPorts.join(' and ') : String(smtpResolved.port);
    const smtpUserLooksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(smtpResolved.transportConfig.auth.user);
    const smtpPassValue = smtpResolved.transportConfig.auth.pass;
    const smtpPassLooksLikeAppPass = /^[a-z]{16}$/i.test(smtpPassValue);
    const gmailAuthHint = !smtpUserLooksLikeEmail
      ? 'Gmail SMTP authentication failed (535) — SMTP_USER must be your full Gmail email address (e.g. yourname@gmail.com), not a username or password.'
      : !smtpPassLooksLikeAppPass
        ? `Gmail SMTP authentication failed (535) — SMTP_PASS currently has ${smtpPassValue.length} characters instead of a 16-letter Google App Password. Save the 16-letter App Password in SMTP_PASS in Settings -> Secrets and ask to reload.`
        : 'Gmail SMTP authentication failed (535) — your SMTP_USER email and 16-letter App Password did not match. Open myaccount.google.com/apppasswords, verify the profile icon at top-right matches your exact SMTP_USER email, generate a fresh 16-letter App Password, update SMTP_PASS in Settings -> Secrets, and ask to reload (or use RESEND_API_KEY instead).';
    const friendlyMsg = isGmailAuth
      ? gmailAuthHint
      : isTimeout
        ? `SMTP connection to ${smtpResolved.host} timed out (tried port${triedPorts.length > 1 ? 's' : ''} ${portsLabel}). Verify SMTP_HOST (e.g. smtp.gmail.com) and SMTP_PORT (465 or 587) in Settings -> Secrets, or use a valid RESEND_API_KEY.`
        : isRefused
          ? `SMTP server ${smtpResolved.host}:${triedPorts[triedPorts.length - 1] ?? smtpResolved.port} refused the connection. Set SMTP_HOST=smtp.gmail.com with a Google App Password, or set a valid RESEND_API_KEY in Settings -> Secrets.`
          : `SMTP delivery failed for ${smtpResolved.host}:${triedPorts[triedPorts.length - 1] ?? smtpResolved.port} (${rawMsg})`;
    return {
      sent: false,
      configured: true,
      error: resendFailure ? `${resendFailure} ${friendlyMsg}` : friendlyMsg,
    };
  }
}

// Admin & Super Admin claim state (securecoder-persona compliant)
let adminClaimedHash: string | null = null;
let adminClaimEmail: string | null = null;
let superAdminClaimedHash: string | null = null;
let superAdminClaimEmail: string | null = null;

function applyUpdatedPassword(target: ServerUser, nextPassword: string) {
  target.passwordHash = hashPassword(nextPassword);
  target.encryptedCredential = encryptCredential(nextPassword);
  if (superAdminClaimEmail && superAdminClaimEmail === target.email) {
    superAdminClaimedHash = target.passwordHash;
  }
  if (adminClaimEmail && adminClaimEmail === target.email) {
    adminClaimedHash = target.passwordHash;
  }
  passwordResetRequests.delete(target.email);
}

function appendAuditLog(entry: Omit<AuditLogEntry, 'id' | 'createdAt'>) {
  auditLogs.unshift({
    id: nextAuditId++,
    ...entry,
    createdAt: new Date().toISOString(),
  });
  if (auditLogs.length > 200) {
    auditLogs.length = 200;
  }
}

function normalizeMobileNumber(raw: unknown): string {
  return String(raw ?? '').replace(/\D/g, '');
}

function cleanDisplayMobileNumber(raw: unknown): string | undefined {
  const digits = normalizeMobileNumber(raw);
  if (!digits) return undefined;
  const trimmed = String(raw ?? '').trim().replace(/[\r\n]+/g, '');
  return trimmed.startsWith('+') ? `+${digits}` : digits;
}

function mobilesMatch(a: unknown, b: unknown): boolean {
  const da = normalizeMobileNumber(a);
  const db = normalizeMobileNumber(b);
  if (da.length < 7 || db.length < 7) return false;
  if (da === db) return true;
  if (da.length >= 10 && db.length >= 10) {
    return da.slice(-10) === db.slice(-10);
  }
  return false;
}

function findMobileConflict(rawMobile: unknown, excludeUserId?: number): ServerUser | undefined {
  const digits = normalizeMobileNumber(rawMobile);
  if (digits.length < 7) return undefined;
  for (const u of usersById.values()) {
    if (excludeUserId !== undefined && u.id === excludeUserId) continue;
    if (u.mobileNumber && mobilesMatch(digits, u.mobileNumber)) {
      return u;
    }
  }
  return undefined;
}

function findUserByIdentifier(rawIdentifier: unknown): ServerUser | undefined {
  const trimmed = String(rawIdentifier ?? '').trim();
  if (!trimmed) return undefined;
  if (trimmed.includes('@')) {
    return usersByEmail.get(trimmed.toLowerCase());
  }
  const digits = normalizeMobileNumber(trimmed);
  if (digits.length >= 7) {
    for (const u of usersById.values()) {
      if (u.mobileNumber && mobilesMatch(digits, u.mobileNumber)) {
        return u;
      }
    }
  }
  return undefined;
}

function createUserRecord(
  username: string,
  email: string,
  fullName: string,
  password: string,
  role: ServerRole,
  initialXp = 0,
  streakDays = 1,
  planTier?: 'FREE' | 'PRO',
  status: AccountStatus = 'ACTIVE',
  mobileNumber?: string,
  recoveryPin?: string
): ServerUser {
  const lvl = computeLevel(initialXp);
  const today = new Date().toISOString().slice(0, 10);
  const normalized = normalizeRole(role);
  const cleanMobile = cleanDisplayMobileNumber(mobileNumber);
  const cleanPin = recoveryPin ? recoveryPin.trim() : '';
  const user: ServerUser = {
    id: nextUserId++,
    username,
    email: email.toLowerCase(),
    ...(cleanMobile ? { mobileNumber: cleanMobile } : {}),
    ...(cleanPin ? { recoveryPinHash: hashPassword(cleanPin) } : {}),
    fullName,
    passwordHash: hashPassword(password),
    encryptedCredential: encryptCredential(password),
    role: normalized,
    status,
    planTier: planTier ?? (isAdminRole(normalized) ? 'PRO' : 'FREE'),
    xpPoints: initialXp,
    currentLevel: lvl.level,
    streakDays,
    completedTopicIds: new Set<string>(),
    completedProjectSteps: new Set<string>(),
    unlockedAchievementCodes: new Set<string>(),
    xpTxKeys: new Set<string>(),
    activeDates: new Set<string>([today]),
    createdAt: new Date().toISOString(),
  };
  usersById.set(user.id, user);
  usersByEmail.set(user.email, user);
  return user;
}

// Seed non-privileged standard user demo + top learners for leaderboard & community context
const demoStudent = createUserRecord('aarav_dev', 'aarav@javamastery.dev', 'Aarav Mehta', 'StudentDemo123!', 'ROLE_USER', 720, 7);
demoStudent.completedTopicIds.add('core-java-1');
demoStudent.completedTopicIds.add('core-java-2');
demoStudent.completedTopicIds.add('core-java-3');
demoStudent.completedTopicIds.add('sql-1');
demoStudent.completedProjectSteps.add('proj-1:1');
demoStudent.completedProjectSteps.add('proj-1:2');
demoStudent.unlockedAchievementCodes.add('FIRST_CODE');
demoStudent.unlockedAchievementCodes.add('SEVEN_DAY_STREAK');
['2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29', '2026-11-30'].forEach((d) =>
  demoStudent.activeDates.add(d)
);

const peer1 = createUserRecord('kavya_spring', 'kavya@javamastery.dev', 'Kavya Nair', 'PeerPass123!', 'ROLE_USER', 2840, 14);
peer1.unlockedAchievementCodes.add('FIRST_CODE');
peer1.unlockedAchievementCodes.add('COMPETITION_CHAMPION');
peer1.unlockedAchievementCodes.add('QUIZ_MASTER');

const peer2 = createUserRecord('rohan_jvm', 'rohan@javamastery.dev', 'Rohan Kulkarni', 'PeerPass123!', 'ROLE_USER', 2190, 9);
peer2.unlockedAchievementCodes.add('FIRST_CODE');
peer2.unlockedAchievementCodes.add('CODE_WARRIOR');

const peer3 = createUserRecord('diya_react', 'diya@javamastery.dev', 'Diya Sharma', 'PeerPass123!', 'ROLE_USER', 1650, 6);

// Seed sample competitions (2 UPCOMING open to join & start, 1 historical ENDED)
function pickQuestionsForTopic(topicId: string, count = 5): InternalQuizQuestion[] {
  const topic = ALL_TOPICS.find((t) => t.id === topicId) ?? ALL_TOPICS[0];
  const base = buildTopicQuizBank(topic);
  const custom = customQuestionsByTopic.get(topic.id) ?? [];
  return [...base, ...custom].slice(0, count);
}

const comp1: ServerCompetition = {
  id: nextCompId++,
  roomCode: 'JM-CORE01',
  title: 'Core Java OOP & Streams Blitz',
  topicCategory: 'Core Java',
  topicId: 'core-java-17',
  difficulty: 'MEDIUM',
  status: 'UPCOMING',
  questionTimerSeconds: 18,
  maxParticipants: 50,
  scheduledStart: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
  questions: pickQuestionsForTopic('core-java-17', 5),
  participants: new Map([
    [peer1.id, { userId: peer1.id, username: peer1.username, fullName: peer1.fullName, nickname: 'LambdaLlama', characterId: 'cyber-cat', joinedAtMs: Date.now() - 60000, currentScore: 0, correctCount: 0, totalResponseMs: 0 }],
    [peer2.id, { userId: peer2.id, username: peer2.username, fullName: peer2.fullName, nickname: 'NullPointerNinja', characterId: 'ninja-panda', joinedAtMs: Date.now() - 45000, currentScore: 0, correctCount: 0, totalResponseMs: 0 }],
  ]),
  submissions: new Set(),
  activeQuestionIndex: -1,
  activeQuestionStartedAtMs: 0,
  activeQuestionClosesAtMs: 0,
  results: [],
};
competitionsById.set(comp1.id, comp1);

const comp2: ServerCompetition = {
  id: nextCompId++,
  roomCode: 'JM-SPRING',
  title: 'Spring Boot & JWT Security Duel',
  topicCategory: 'Advanced Java',
  topicId: 'advanced-java-29',
  difficulty: 'HARD',
  status: 'UPCOMING',
  questionTimerSeconds: 20,
  maxParticipants: 40,
  scheduledStart: new Date(Date.now() + 35 * 60 * 1000).toISOString(),
  questions: pickQuestionsForTopic('advanced-java-29', 5),
  participants: new Map([
    [peer1.id, { userId: peer1.id, username: peer1.username, fullName: peer1.fullName, nickname: 'BeanInjector', characterId: 'turbo-duck', joinedAtMs: Date.now() - 30000, currentScore: 0, correctCount: 0, totalResponseMs: 0 }],
  ]),
  submissions: new Set(),
  activeQuestionIndex: -1,
  activeQuestionStartedAtMs: 0,
  activeQuestionClosesAtMs: 0,
  results: [],
};
competitionsById.set(comp2.id, comp2);

const comp3: ServerCompetition = {
  id: nextCompId++,
  roomCode: 'JM-SQL808',
  title: 'MySQL Joins & Indexing Showdown',
  topicCategory: 'SQL & MySQL',
  topicId: 'sql-14',
  difficulty: 'MEDIUM',
  status: 'ENDED',
  questionTimerSeconds: 15,
  maxParticipants: 60,
  scheduledStart: new Date(Date.now() - 3600 * 1000).toISOString(),
  questions: pickQuestionsForTopic('sql-14', 5),
  participants: new Map(),
  submissions: new Set(),
  activeQuestionIndex: 5,
  activeQuestionStartedAtMs: 0,
  activeQuestionClosesAtMs: 0,
  results: [
    { rank: 1, userId: peer1.id, username: peer1.username, fullName: peer1.fullName, nickname: 'QueryGoblin', characterId: 'sir-compile', totalPoints: 685, correctAnswers: 5, incorrectAnswers: 0, accuracyPct: 100, completionTimeMs: 11240 },
    { rank: 2, userId: peer2.id, username: peer2.username, fullName: peer2.fullName, nickname: 'NullPointerNinja', characterId: 'ninja-panda', totalPoints: 540, correctAnswers: 4, incorrectAnswers: 1, accuracyPct: 80, completionTimeMs: 14890 },
    { rank: 3, userId: peer3.id, username: peer3.username, fullName: peer3.fullName, nickname: 'CaffeineCompiler', characterId: 'java-cup', totalPoints: 410, correctAnswers: 3, incorrectAnswers: 2, accuracyPct: 60, completionTimeMs: 18400 },
  ],
};
competitionsById.set(comp3.id, comp3);

// Seed realistic community posts
communityPosts.push(
  {
    id: nextPostId++,
    userId: peer1.id,
    username: peer1.username,
    fullName: peer1.fullName,
    category: 'Q&A',
    topicSlug: 'stream-api',
    title: 'When should we prefer Collectors.toMap vs groupingBy in Spring services?',
    body: 'I am building the Online Quiz project in DevSpace and mapping questionId -> Question. Which collector prevents duplicate key IllegalStateException best?',
    likedUserIds: new Set([peer2.id, demoStudent.id]),
    comments: [
      {
        id: nextCommentId++,
        userId: peer2.id,
        username: peer2.username,
        fullName: peer2.fullName,
        body: 'Pass a merge function as the 3rd arg to Collectors.toMap(Question::getId, Function.identity(), (a, b) -> a) for 1:1 maps, and groupingBy when keys map to a List.',
        createdAt: new Date(Date.now() - 7200 * 1000).toISOString(),
      },
    ],
    createdAt: new Date(Date.now() - 10800 * 1000).toISOString(),
  },
  {
    id: nextPostId++,
    userId: peer2.id,
    username: peer2.username,
    fullName: peer2.fullName,
    category: 'Project Showcase',
    title: 'Completed Student Management System with Pageable MySQL search!',
    body: 'Finished all 33 steps in DevSpace. Adding the B-Tree index on roll_no dropped search latency from 48ms down to 4ms on 10k seeded rows.',
    likedUserIds: new Set([peer1.id]),
    comments: [],
    createdAt: new Date(Date.now() - 5400 * 1000).toISOString(),
  },
  {
    id: nextPostId++,
    userId: peer3.id,
    username: peer3.username,
    fullName: peer3.fullName,
    category: 'Study Group',
    title: 'Weekend Spring Security + JWT Study Squad — Joining JM-SPRING',
    body: 'Going through Chapter 27-29 of Advanced Java tonight before entering the BattleZone Spring Boot duel. Drop questions below!',
    likedUserIds: new Set([demoStudent.id]),
    comments: [],
    createdAt: new Date(Date.now() - 2400 * 1000).toISOString(),
  }
);

// Seed realistic initial assignment submissions for immediate Faculty/Student preview
const firstAssign = PROGRAMMING_ASSIGNMENTS[0];
const secondAssign = PROGRAMMING_ASSIGNMENTS[1];
if (firstAssign && secondAssign) {
  assignmentSubmissions.push(
    {
      id: nextSubmissionId++,
      assignmentId: firstAssign.id,
      assignmentTitle: firstAssign.title,
      courseSlug: firstAssign.courseSlug,
      studentUserId: demoStudent.id,
      studentUsername: demoStudent.username,
      studentFullName: demoStudent.fullName,
      studentEmail: demoStudent.email,
      status: 'SUBMITTED',
      attemptNumber: 1,
      notes: 'Submitted complete Java solution folder with helper methods and sample test output.',
      folderName: 'assignment-1-number-analyzer',
      files: [
        {
          id: 'seed-f1',
          name: 'NumberAnalyzerAssignment.java',
          relativePath: 'assignment-1-number-analyzer/src/NumberAnalyzerAssignment.java',
          mimeType: 'text/x-java-source',
          sizeBytes: Buffer.byteLength(firstAssign.solutionCode, 'utf8'),
          isBinary: false,
          content: firstAssign.solutionCode,
        },
        {
          id: 'seed-f2',
          name: 'README.md',
          relativePath: 'assignment-1-number-analyzer/README.md',
          mimeType: 'text/markdown',
          sizeBytes: 120,
          isBinary: false,
          content: `# ${firstAssign.title}\n\nStudent: ${demoStudent.fullName}\nStatus: Tested locally with JDK 21.\n`,
        },
      ],
      submittedAt: new Date(Date.now() - 7200 * 1000).toISOString(),
      updatedAt: new Date(Date.now() - 7200 * 1000).toISOString(),
      history: [],
    },
    {
      id: nextSubmissionId++,
      assignmentId: secondAssign.id,
      assignmentTitle: secondAssign.title,
      courseSlug: secondAssign.courseSlug,
      studentUserId: demoStudent.id,
      studentUsername: demoStudent.username,
      studentFullName: demoStudent.fullName,
      studentEmail: demoStudent.email,
      status: 'NEEDS_RESUBMISSION',
      attemptNumber: 1,
      notes: 'Initial star pyramid draft submitted.',
      files: [
        {
          id: 'seed-f3',
          name: 'PatternAssignment.java',
          relativePath: 'PatternAssignment.java',
          mimeType: 'text/x-java-source',
          sizeBytes: 245,
          isBinary: false,
          content: `public class PatternAssignment {\n    public static void main(String[] args) {\n        for (int i = 1; i <= 4; i++) {\n            System.out.println("*".repeat(i));\n        }\n    }\n}\n`,
        },
      ],
      facultyFeedback: 'Please include both printPyramid(int rows) with centered spaces AND printFloydsTriangle(int rows), then resubmit.',
      reviewedByUserId: 0,
      reviewedByName: 'Prof. Kavita Rao',
      reviewedByRole: 'ROLE_ADMIN',
      reviewedAt: new Date(Date.now() - 3600 * 1000).toISOString(),
      submittedAt: new Date(Date.now() - 10800 * 1000).toISOString(),
      updatedAt: new Date(Date.now() - 3600 * 1000).toISOString(),
      history: [],
    },
    {
      id: nextSubmissionId++,
      assignmentId: firstAssign.id,
      assignmentTitle: firstAssign.title,
      courseSlug: firstAssign.courseSlug,
      studentUserId: peer1.id,
      studentUsername: peer1.username,
      studentFullName: peer1.fullName,
      studentEmail: peer1.email,
      status: 'APPROVED',
      attemptNumber: 1,
      notes: 'Implemented prime check up to sqrt(n) and Fibonacci loop.',
      files: [
        {
          id: 'seed-f4',
          name: 'NumberAnalyzerAssignment.java',
          relativePath: 'NumberAnalyzerAssignment.java',
          mimeType: 'text/x-java-source',
          sizeBytes: Buffer.byteLength(firstAssign.solutionCode, 'utf8'),
          isBinary: false,
          content: firstAssign.solutionCode,
        },
      ],
      facultyFeedback: 'Clean helper decomposition and optimal O(sqrt(n)) prime check!',
      gradeLabel: 'Grade A+ · 100/100',
      reviewedByUserId: 0,
      reviewedByName: 'Prof. Kavita Rao',
      reviewedByRole: 'ROLE_ADMIN',
      reviewedAt: new Date(Date.now() - 1800 * 1000).toISOString(),
      submittedAt: new Date(Date.now() - 14400 * 1000).toISOString(),
      updatedAt: new Date(Date.now() - 1800 * 1000).toISOString(),
      history: [],
    }
  );
}

studentCertificates.push({
  id: nextCertificateId++,
  certificateCode: 'JM-CERT-2026-0001',
  studentUserId: peer1.id,
  recipientName: peer1.fullName,
  studentUsername: peer1.username,
  studentEmail: peer1.email,
  certificateHeading: 'CERTIFICATE OF COMPLETION',
  bannerTitle: 'JAVA MASTERY GRADUATE',
  contextLine: 'for successfully completing assignments, labs, and assessments in',
  programTitle: 'FULL-STACK JAVA & SPRING BOOT PROGRAM',
  gradeOrScore: 'With Distinction · Grade A+',
  organizerLine: 'Issued by Priti Gaikwad · JavaMastery Academy',
  signatureLabel: 'Faculty & Program Director',
  issueDate: new Date().toISOString().slice(0, 10),
  remarks: 'Verified full-stack capstone and Core Java mastery.',
  issuedByUserId: 0,
  issuedByName: 'Prof. Kavita Rao',
  issuedByRole: 'ROLE_ADMIN',
  createdAt: new Date(Date.now() - 3600 * 1000).toISOString(),
  updatedAt: new Date(Date.now() - 3600 * 1000).toISOString(),
});

// --- Lightweight Disk Persistence for Users, Admin/Super-Admin Claims, Audit Logs & Party Competitions ---
function savePersistedState() {
  if (!persistenceEnabled) return;
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    const payload = {
      nextUserId,
      nextCompId,
      nextAuditId,
      nextPostId,
      nextCommentId,
      nextSubmissionId,
      nextCertificateId,
      adminClaimedHash,
      adminClaimEmail,
      superAdminClaimedHash,
      superAdminClaimEmail,
      auditLogs,
      passwordResetRequests: Array.from(passwordResetRequests.values()),
      assignmentSubmissions,
      studentCertificates,
      communityPosts: communityPosts.map((p) => ({
        id: p.id,
        userId: p.userId,
        username: p.username,
        fullName: p.fullName,
        category: p.category,
        topicSlug: p.topicSlug,
        title: p.title,
        body: p.body,
        likedUserIds: Array.from(p.likedUserIds),
        comments: p.comments,
        createdAt: p.createdAt,
      })),
      users: Array.from(usersById.values()).map((u) => ({
        ...u,
        completedTopicIds: Array.from(u.completedTopicIds),
        completedProjectSteps: Array.from(u.completedProjectSteps),
        unlockedAchievementCodes: Array.from(u.unlockedAchievementCodes),
        xpTxKeys: Array.from(u.xpTxKeys),
        activeDates: Array.from(u.activeDates),
      })),
      competitions: Array.from(competitionsById.values()).map((c) => ({
        id: c.id,
        roomCode: c.roomCode,
        title: c.title,
        topicCategory: c.topicCategory,
        topicId: c.topicId,
        difficulty: c.difficulty,
        status: c.status,
        questionTimerSeconds: c.questionTimerSeconds,
        maxParticipants: c.maxParticipants,
        hostUserId: c.hostUserId,
        hostTransferHash: c.hostTransferHash,
        endedAt: c.endedAt,
        scheduledStart: c.scheduledStart,
        questions: c.questions,
        participants: Array.from(c.participants.values()),
        submissions: Array.from(c.submissions),
        activeQuestionIndex: c.activeQuestionIndex,
        activeQuestionStartedAtMs: c.activeQuestionStartedAtMs,
        activeQuestionClosesAtMs: c.activeQuestionClosesAtMs,
        results: c.results,
      })),
    };
    fs.writeFileSync(STATE_FILE, JSON.stringify(payload), 'utf8');
  } catch {
    // Non-fatal in read-only or ephemeral environments
  }
}

function loadPersistedState() {
  if (!persistenceEnabled) return;
  try {
    if (!fs.existsSync(STATE_FILE)) return;
    const raw = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')) as any;
    if (typeof raw.adminClaimedHash === 'string' && raw.adminClaimedHash.includes(':')) {
      adminClaimedHash = raw.adminClaimedHash;
    }
    if (typeof raw.adminClaimEmail === 'string' && raw.adminClaimEmail.includes('@')) {
      adminClaimEmail = raw.adminClaimEmail.toLowerCase();
    }
    if (typeof raw.superAdminClaimedHash === 'string' && raw.superAdminClaimedHash.includes(':')) {
      superAdminClaimedHash = raw.superAdminClaimedHash;
    }
    if (typeof raw.superAdminClaimEmail === 'string' && raw.superAdminClaimEmail.includes('@')) {
      superAdminClaimEmail = raw.superAdminClaimEmail.toLowerCase();
    }
    if (Array.isArray(raw.auditLogs)) {
      auditLogs.length = 0;
      for (const entry of raw.auditLogs.slice(0, 200)) {
        if (entry && typeof entry.action === 'string') {
          auditLogs.push(entry);
        }
      }
      if (typeof raw.nextAuditId === 'number') nextAuditId = raw.nextAuditId;
    }
    if (Array.isArray(raw.users)) {
      usersById.clear();
      usersByEmail.clear();
      for (const u of raw.users) {
        const normalized = normalizeRole(u.role);
        const savedStatus: AccountStatus =
          u.status === 'PENDING' || u.status === 'REJECTED' || u.status === 'SUSPENDED' ? u.status : 'ACTIVE';
        const rec: ServerUser = {
          ...u,
          role: normalized,
          status: savedStatus,
          mobileNumber: typeof u.mobileNumber === 'string' ? u.mobileNumber : undefined,
          recoveryPinHash: typeof u.recoveryPinHash === 'string' ? u.recoveryPinHash : undefined,
          encryptedCredential: typeof u.encryptedCredential === 'string' ? u.encryptedCredential : undefined,
          completedTopicIds: new Set<string>(u.completedTopicIds ?? []),
          completedProjectSteps: new Set<string>(u.completedProjectSteps ?? []),
          unlockedAchievementCodes: new Set<string>(u.unlockedAchievementCodes ?? []),
          xpTxKeys: new Set<string>(u.xpTxKeys ?? []),
          activeDates: new Set<string>(u.activeDates ?? []),
        };
        usersById.set(rec.id, rec);
        usersByEmail.set(rec.email, rec);
      }
      if (typeof raw.nextUserId === 'number') nextUserId = raw.nextUserId;
    }
    if (Array.isArray(raw.competitions)) {
      competitionsById.clear();
      for (const c of raw.competitions) {
        const participants = new Map<number, ServerCompetitionParticipant>();
        for (const p of c.participants ?? []) {
          participants.set(p.userId, p);
        }
        competitionsById.set(c.id, {
          ...c,
          // Reset any interrupted LIVE match cleanly to ENDED or UPCOMING on server boot
          status: c.status === 'LIVE' ? 'ENDED' : c.status,
          participants,
          submissions: new Set<string>(c.submissions ?? []),
        });
      }
      if (typeof raw.nextCompId === 'number') nextCompId = raw.nextCompId;
    }
    if (Array.isArray(raw.communityPosts)) {
      communityPosts.length = 0;
      for (const p of raw.communityPosts) {
        if (p && typeof p.title === 'string') {
          communityPosts.push({
            id: p.id,
            userId: p.userId,
            username: p.username,
            fullName: p.fullName,
            category: p.category,
            topicSlug: p.topicSlug,
            title: p.title,
            body: p.body,
            likedUserIds: new Set<number>(Array.isArray(p.likedUserIds) ? p.likedUserIds : []),
            comments: Array.isArray(p.comments) ? p.comments : [],
            createdAt: p.createdAt,
          });
        }
      }
      if (typeof raw.nextPostId === 'number') nextPostId = raw.nextPostId;
      if (typeof raw.nextCommentId === 'number') nextCommentId = raw.nextCommentId;
    }
    if (Array.isArray(raw.assignmentSubmissions)) {
      assignmentSubmissions.length = 0;
      for (const s of raw.assignmentSubmissions) {
        if (s && typeof s.assignmentId === 'string' && Array.isArray(s.files)) {
          assignmentSubmissions.push(s);
        }
      }
      if (typeof raw.nextSubmissionId === 'number') nextSubmissionId = raw.nextSubmissionId;
    }
    if (Array.isArray(raw.studentCertificates)) {
      studentCertificates.length = 0;
      for (const cert of raw.studentCertificates) {
        if (cert && typeof cert.certificateCode === 'string') {
          studentCertificates.push(cert);
        }
      }
      if (typeof raw.nextCertificateId === 'number') nextCertificateId = raw.nextCertificateId;
    }
    if (Array.isArray(raw.passwordResetRequests)) {
      passwordResetRequests.clear();
      for (const item of raw.passwordResetRequests) {
        if (item && typeof item.email === 'string' && typeof item.codeHash === 'string' && typeof item.expiresAt === 'string') {
          passwordResetRequests.set(item.email.toLowerCase(), item);
        }
      }
      pruneExpiredResetRequests();
    }
  } catch {
    // Ignore corrupted state file and use clean seed data
  }
}

loadPersistedState();

function awardXpIdempotent(user: ServerUser, sourceType: string, sourceId: string, amount: number): number {
  const key = `${sourceType}:${sourceId}`;
  if (amount <= 0 || user.xpTxKeys.has(key)) return 0;
  user.xpTxKeys.add(key);
  user.xpPoints += amount;
  const lvl = computeLevel(user.xpPoints);
  user.currentLevel = lvl.level;
  if (user.currentLevel >= 4) {
    user.unlockedAchievementCodes.add('CODE_WARRIOR');
  }
  const today = new Date().toISOString().slice(0, 10);
  user.activeDates.add(today);
  return amount;
}

function serializeUser(u: ServerUser, options: { includeEmail?: boolean } = {}) {
  const includeEmail = options.includeEmail ?? true;
  const lvl = computeLevel(u.xpPoints);
  const userAttempts = quizAttempts.filter((a) => a.userId === u.id);
  const avgScore =
    userAttempts.length > 0
      ? Math.round(userAttempts.reduce((acc, a) => acc + a.percentage, 0) / userAttempts.length)
      : 0;
  let competitionsPlayed = 0;
  let competitionsWon = 0;
  for (const c of competitionsById.values()) {
    if (c.status === 'ENDED') {
      const res = c.results.find((r) => r.userId === u.id);
      if (res) {
        competitionsPlayed++;
        if (res.rank === 1) competitionsWon++;
      }
    }
  }
  const normalized = normalizeRole(u.role);
  return {
    id: u.id,
    username: u.username,
    email: includeEmail ? u.email : 'Hidden (Super Admin only)',
    ...(includeEmail && u.mobileNumber ? { mobileNumber: u.mobileNumber } : {}),
    ...(includeEmail ? { hasRecoveryPin: Boolean(u.recoveryPinHash) } : {}),
    fullName: u.fullName,
    role: normalized,
    status: u.status ?? 'ACTIVE',
    planTier: u.planTier ?? (isAdminRole(normalized) ? 'PRO' : 'FREE'),
    xpPoints: u.xpPoints,
    currentLevel: lvl.level,
    levelTitle: lvl.title,
    streakDays: u.streakDays,
    completedTopicIds: Array.from(u.completedTopicIds),
    completedProjectSteps: Array.from(u.completedProjectSteps),
    unlockedAchievementCodes: Array.from(u.unlockedAchievementCodes),
    quizAttemptCount: userAttempts.length,
    averageQuizScore: avgScore,
    competitionsPlayed,
    competitionsWon,
    createdAt: u.createdAt,
  };
}

// --- WebSocket Room Registry for BattleZone ---
const roomSockets = new Map<number, Set<WebSocket>>();
const socketIdentity = new Map<WebSocket, { compId: number; userId?: number; explicitlyLeft?: boolean }>();
const participantHeartbeatMs = new Map<string, number>();
const pendingDisconnectTimers = new Map<string, NodeJS.Timeout>();

function markParticipantHeartbeat(compId: number, userId: number) {
  const key = `${compId}:${userId}`;
  participantHeartbeatMs.set(key, Date.now());
  const existingTimer = pendingDisconnectTimers.get(key);
  if (existingTimer) {
    clearTimeout(existingTimer);
    pendingDisconnectTimers.delete(key);
  }
}

function countUserSocketsInRoom(compId: number, userId: number): number {
  const clients = roomSockets.get(compId);
  if (!clients) return 0;
  let count = 0;
  for (const s of clients) {
    const meta = socketIdentity.get(s);
    if (meta && meta.userId === userId) count++;
  }
  return count;
}

function scheduleDisconnectCheck(compId: number, userId: number) {
  const key = `${compId}:${userId}`;
  const prevTimer = pendingDisconnectTimers.get(key);
  if (prevTimer) clearTimeout(prevTimer);

  const timer = setTimeout(() => {
    pendingDisconnectTimers.delete(key);
    if (countUserSocketsInRoom(compId, userId) > 0) return;

    const lastBeat = participantHeartbeatMs.get(key) ?? 0;
    if (Date.now() - lastBeat < 25000) return;

    const liveComp = competitionsById.get(compId);
    const p = liveComp?.participants.get(userId);
    if (liveComp && p && liveComp.status !== 'ENDED') {
      if (liveComp.status === 'UPCOMING' || p.currentScore === 0) {
        liveComp.participants.delete(userId);
        savePersistedState();
      }
      broadcastRoom(liveComp.id, {
        event: 'PARTICIPANT_LEFT',
        competitionId: liveComp.id,
        userId: p.userId,
        nickname: p.nickname || p.fullName,
        characterId: p.characterId || 'turbo-duck',
        participantCount: liveComp.participants.size,
        leaderboard: computeCompetitionLeaderboard(liveComp),
      });
    }
  }, 25000);
  pendingDisconnectTimers.set(key, timer);
}

function broadcastRoom(compId: number, payload: unknown) {
  const clients = roomSockets.get(compId);
  if (!clients) return;
  const msg = JSON.stringify(payload);
  for (const ws of clients) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(msg);
    }
  }
}

function computeCompetitionLeaderboard(comp: ServerCompetition) {
  const list = Array.from(comp.participants.values());
  list.sort((a, b) => {
    if (b.currentScore !== a.currentScore) return b.currentScore - a.currentScore;
    if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
    if (a.totalResponseMs !== b.totalResponseMs) return a.totalResponseMs - b.totalResponseMs;
    return a.joinedAtMs - b.joinedAtMs;
  });
  return list.map((p, idx) => ({
    rank: idx + 1,
    userId: p.userId,
    username: p.username,
    fullName: p.fullName,
    nickname: p.nickname || p.fullName,
    characterId: p.characterId || 'turbo-duck',
    score: p.currentScore,
    correctCount: p.correctCount,
    totalResponseMs: p.totalResponseMs,
  }));
}

function finishCompetition(comp: ServerCompetition) {
  if (comp.timerHandle) clearTimeout(comp.timerHandle);
  comp.status = 'ENDED';
  comp.endedAt = new Date().toISOString();
  comp.activeQuestionIndex = comp.questions.length;

  const board = computeCompetitionLeaderboard(comp);
  const totalQ = comp.questions.length;
  comp.results = board.map((entry) => {
    const incorrect = Math.max(0, totalQ - entry.correctCount);
    const accuracy = totalQ > 0 ? Math.round(((entry.correctCount * 100) / totalQ) * 100) / 100 : 0;
    const u = usersById.get(entry.userId);
    if (u) {
      if (entry.rank === 1) {
        awardXpIdempotent(u, 'ARENA_WIN', String(comp.id), 250);
        u.unlockedAchievementCodes.add('COMPETITION_CHAMPION');
      } else {
        awardXpIdempotent(u, 'ARENA_PLAY', String(comp.id), 60);
      }
    }
    return {
      rank: entry.rank,
      userId: entry.userId,
      username: entry.username,
      fullName: entry.fullName,
      nickname: entry.nickname,
      characterId: entry.characterId,
      totalPoints: entry.score,
      correctAnswers: entry.correctCount,
      incorrectAnswers: incorrect,
      accuracyPct: accuracy,
      completionTimeMs: entry.totalResponseMs,
    };
  });

  broadcastRoom(comp.id, {
    event: 'COMPETITION_ENDED',
    competitionId: comp.id,
    endedAt: comp.endedAt,
    results: comp.results,
  });
  savePersistedState();
}

function advanceCompetitionQuestion(comp: ServerCompetition, index: number) {
  if (comp.status !== 'LIVE') return;
  if (index >= comp.questions.length) {
    finishCompetition(comp);
    return;
  }

  const q = comp.questions[index];
  const now = Date.now();
  const closesAt = now + comp.questionTimerSeconds * 1000;
  comp.activeQuestionIndex = index;
  comp.activeQuestionStartedAtMs = now;
  comp.activeQuestionClosesAtMs = closesAt;
  comp.lastRevealedAnswer = undefined;

  // Strip correctOptionId and explanation before broadcasting
  broadcastRoom(comp.id, {
    event: 'QUESTION_START',
    competitionId: comp.id,
    questionIndex: index + 1,
    totalQuestions: comp.questions.length,
    question: {
      id: q.id,
      prompt: q.prompt,
      codeSnippet: q.codeSnippet,
      difficulty: q.difficulty,
      options: q.options,
    },
    startedAtEpochMs: now,
    closesAtEpochMs: closesAt,
    timerSeconds: comp.questionTimerSeconds,
  });

  comp.timerHandle = setTimeout(() => {
    comp.lastRevealedAnswer = {
      questionId: q.id,
      correctOptionId: q.correctOptionId,
      explanation: q.explanation,
    };
    broadcastRoom(comp.id, {
      event: 'QUESTION_CLOSED',
      competitionId: comp.id,
      questionId: q.id,
      correctOptionId: q.correctOptionId,
      explanation: q.explanation,
      leaderboard: computeCompetitionLeaderboard(comp),
    });

    comp.timerHandle = setTimeout(() => {
      advanceCompetitionQuestion(comp, index + 1);
    }, 3000);
  }, comp.questionTimerSeconds * 1000);
}

function processArenaSubmission(comp: ServerCompetition, user: ServerUser, questionId: string, selectedOptionId: string) {
  if (comp.status !== 'LIVE') {
    throw new Error('Competition is not live');
  }
  const activeQ = comp.questions[comp.activeQuestionIndex];
  if (!activeQ || activeQ.id !== questionId) {
    throw new Error('Question window is not active');
  }
  const now = Date.now();
  if (now > comp.activeQuestionClosesAtMs) {
    throw new Error('Submission arrived after timer closed');
  }
  const subKey = `${user.id}:${questionId}`;
  if (comp.submissions.has(subKey)) {
    throw new Error('Duplicate submission rejected');
  }
  const participant = comp.participants.get(user.id);
  if (!participant) {
    throw new Error('Join the competition room before answering');
  }

  comp.submissions.add(subKey);
  const responseMs = Math.max(50, now - comp.activeQuestionStartedAtMs);
  const isCorrect = activeQ.correctOptionId === selectedOptionId;
  const basePoints = isCorrect ? 100 : 0;
  let speedBonus = 0;
  if (isCorrect) {
    const windowMs = comp.questionTimerSeconds * 1000;
    const ratio = Math.max(0, (windowMs - responseMs) / windowMs);
    speedBonus = Math.round(ratio * 50);
  }
  const totalPoints = basePoints + speedBonus;

  participant.currentScore += totalPoints;
  if (isCorrect) participant.correctCount += 1;
  participant.totalResponseMs += responseMs;

  const leaderboard = computeCompetitionLeaderboard(comp);
  broadcastRoom(comp.id, {
    event: 'LEADERBOARD_UPDATE',
    competitionId: comp.id,
    leaderboard,
  });

  return {
    accepted: true,
    isCorrect,
    basePoints,
    speedBonus,
    pointsEarned: totalPoints,
    responseMs,
  };
}

// --- Express App & Middleware ---
interface AuthedRequest extends Request {
  user?: ServerUser;
  isDemoPreview?: boolean;
}

function maskEmailForDemo(email: string): string {
  if (!email || !email.includes('@')) return '***';
  const clean = email.trim().toLowerCase();
  if (clean.endsWith('@javamastery.dev')) return clean;
  const [local, domain] = clean.split('@');
  const first = local.slice(0, 1) || '*';
  return `${first}***@${domain}`;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const rawToken = header.slice(7).trim();
  if (!rawToken || rawToken === 'null' || rawToken === 'undefined') {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const claims = verifyJwt(rawToken);
  if (!claims || typeof claims.userId !== 'number') {
    res.status(401).json({ error: 'Invalid or expired token' });
    return;
  }
  const user = usersById.get(claims.userId);
  if (!user) {
    res.status(401).json({ error: 'Account not found' });
    return;
  }
  if (user.status === 'PENDING') {
    res.status(403).json({ error: 'Your account is pending Super Admin approval. Please wait before signing in.' });
    return;
  }
  if (user.status === 'REJECTED') {
    res.status(403).json({ error: 'Your registration request was declined by Super Admin.' });
    return;
  }
  if (user.status === 'SUSPENDED') {
    res.status(403).json({ error: 'Your account is suspended. Contact a Super Admin.' });
    return;
  }
  req.user = user;
  req.isDemoPreview = claims.demoPreview === true;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.user || !isAdminRole(req.user.role)) {
    res.status(403).json({ error: 'Administrator privileges required' });
    return;
  }
  next();
}

function requireSuperAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.user || !isSuperAdminRole(req.user.role)) {
    res.status(403).json({ error: 'Super Admin privileges required' });
    return;
  }
  next();
}

function requireLiveAdminMutation(req: AuthedRequest, res: Response, next: NextFunction) {
  if (req.isDemoPreview && process.env.ADMIN_PASSCODE?.trim()) {
    res.status(403).json({
      error: 'Demo Preview Mode is read-only while ADMIN_PASSCODE is configured. Unlock with your server passcode to save live changes.',
    });
    return;
  }
  next();
}

function requireLiveSuperAdminMutation(req: AuthedRequest, res: Response, next: NextFunction) {
  if (req.isDemoPreview && process.env.SUPER_ADMIN_PASSCODE?.trim()) {
    res.status(403).json({
      error: 'Demo Preview Mode is read-only while SUPER_ADMIN_PASSCODE is configured. Unlock with your server passcode to modify live accounts.',
    });
    return;
  }
  next();
}

function countActiveSuperAdmins(): number {
  let count = 0;
  for (const u of usersById.values()) {
    if (isSuperAdminRole(u.role) && u.status !== 'SUSPENDED') {
      count++;
    }
  }
  return count;
}

export interface BootstrapServerOptions {
  port?: number;
  host?: string;
  enableVite?: boolean;
  persistState?: boolean;
}

export async function bootstrapServer(options: BootstrapServerOptions = {}) {
  if (typeof options.persistState === 'boolean') {
    persistenceEnabled = options.persistState;
  }
  const listenPort = options.port ?? PORT;
  const listenHost = options.host ?? '0.0.0.0';
  const allowVite = options.enableVite ?? true;

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (req.path.startsWith('/api')) {
      res.setHeader('Cache-Control', 'no-store');
    }
    next();
  });
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, status: 'UP', uptimeSeconds: Math.round(process.uptime()) });
  });

  // Auth Routes
  app.post('/api/auth/register', (req, res) => {
    const { username, email, password, fullName, role, mobileNumber } = req.body ?? {};
    const requestedRole: 'ROLE_USER' | 'ROLE_ADMIN' =
      role === 'ROLE_ADMIN' ? 'ROLE_ADMIN' : 'ROLE_USER';
    if (role === 'ROLE_SUPER_ADMIN') {
      res.status(403).json({ error: 'Super Admin accounts must be registered or claimed through Super Admin setup.' });
      return;
    }
    const minLen = requestedRole === 'ROLE_ADMIN' ? 8 : 6;
    if (!username || !email || !password || !fullName || String(password).length < minLen) {
      res.status(400).json({ error: `Username, email, full name, and ${minLen}+ char password are required` });
      return;
    }
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanUser = String(username).trim();
    const rawMobile = String(mobileNumber ?? '').trim();
    const mobileDigits = normalizeMobileNumber(rawMobile);
    if (rawMobile && (mobileDigits.length < 7 || mobileDigits.length > 15)) {
      res.status(400).json({ error: 'Please enter a valid 7 to 15 digit mobile number' });
      return;
    }
    if (!cleanEmail.includes('@')) {
      res.status(400).json({ error: 'A valid email address is required' });
      return;
    }
    if (usersByEmail.has(cleanEmail)) {
      res.status(409).json({ error: 'Email is already registered' });
      return;
    }
    if (mobileDigits && findMobileConflict(mobileDigits)) {
      res.status(409).json({ error: 'Mobile number is already registered with another account' });
      return;
    }
    for (const u of usersById.values()) {
      if (u.username.toLowerCase() === cleanUser.toLowerCase()) {
        res.status(409).json({ error: 'Username is already taken' });
        return;
      }
    }
    const user = createUserRecord(
      cleanUser,
      cleanEmail,
      String(fullName).trim(),
      String(password),
      requestedRole,
      0,
      1,
      requestedRole === 'ROLE_ADMIN' ? 'PRO' : 'FREE',
      'PENDING',
      rawMobile || undefined
    );
    appendAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'USER_REGISTERED',
      targetUserId: user.id,
      targetEmail: user.email,
      detail: `New ${requestedRole === 'ROLE_ADMIN' ? 'Faculty / Admin' : 'Student'} registration (@${user.username}) awaiting Super Admin approval`,
    });
    savePersistedState();
    res.status(201).json({
      pendingApproval: true,
      message: 'Registration submitted! Your account is awaiting Super Admin approval before you can sign in.',
      user: serializeUser(user),
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }
    const user = usersByEmail.get(String(email).trim().toLowerCase());
    if (!user || !verifyPassword(String(password), user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }
    if (user.status === 'PENDING') {
      res.status(403).json({
        error: 'Your account is pending Super Admin approval. Please wait for approval before signing in.',
      });
      return;
    }
    if (user.status === 'REJECTED') {
      res.status(403).json({ error: 'Your registration request was declined by Super Admin.' });
      return;
    }
    if (user.status === 'SUSPENDED') {
      res.status(403).json({ error: 'This account is suspended. Contact a Super Admin.' });
      return;
    }
    const token = signJwt({ userId: user.id, role: user.role });
    res.json({ token, user: serializeUser(user) });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({
      user: {
        ...serializeUser(req.user!),
        ...(req.isDemoPreview ? { isDemoPreview: true } : {}),
      },
    });
  });

  app.post('/api/auth/change-password', requireAuth, (req: AuthedRequest, res) => {
    const actor = req.user!;
    if (req.isDemoPreview) {
      res.status(403).json({ error: 'Demo preview accounts cannot change passwords.' });
      return;
    }
    const { currentPassword, newPassword } = req.body ?? {};
    if (!currentPassword || !newPassword) {
      res.status(400).json({ error: 'Current password and new password are required' });
      return;
    }
    if (!verifyPassword(String(currentPassword), actor.passwordHash)) {
      res.status(401).json({ error: 'Current password is incorrect' });
      return;
    }
    const minLen = isAdminRole(actor.role) ? 8 : 6;
    const cleanNext = String(newPassword);
    if (cleanNext.length < minLen) {
      res.status(400).json({ error: `New password must be at least ${minLen} characters` });
      return;
    }
    applyUpdatedPassword(actor, cleanNext);
    appendAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'PASSWORD_CHANGED',
      targetUserId: actor.id,
      targetEmail: actor.email,
      detail: `Password changed by @${actor.username}`,
    });
    savePersistedState();
    res.json({ ok: true, message: 'Password updated successfully.' });
  });

  app.patch('/api/auth/recovery-profile', requireAuth, (req: AuthedRequest, res) => {
    const actor = req.user!;
    if (req.isDemoPreview) {
      res.status(403).json({ error: 'Demo preview accounts cannot modify recovery settings.' });
      return;
    }
    const { mobileNumber, recoveryPin } = req.body ?? {};
    if (mobileNumber !== undefined) {
      const rawMobile = String(mobileNumber ?? '').trim();
      if (!rawMobile) {
        actor.mobileNumber = undefined;
      } else {
        const digits = normalizeMobileNumber(rawMobile);
        if (digits.length < 7 || digits.length > 15) {
          res.status(400).json({ error: 'Please enter a valid 7 to 15 digit mobile number' });
          return;
        }
        if (findMobileConflict(digits, actor.id)) {
          res.status(409).json({ error: 'That mobile number is already linked to another account' });
          return;
        }
        actor.mobileNumber = cleanDisplayMobileNumber(rawMobile);
      }
    }
    if (recoveryPin !== undefined) {
      const cleanPin = String(recoveryPin ?? '').trim();
      if (cleanPin) {
        if (cleanPin.length < 4 || cleanPin.length > 12) {
          res.status(400).json({ error: 'Recovery PIN must be 4 to 12 characters' });
          return;
        }
        actor.recoveryPinHash = hashPassword(cleanPin);
      }
    }
    savePersistedState();
    res.json({
      ok: true,
      message: 'Inbuilt recovery details saved.',
      user: serializeUser(actor, { includeEmail: true }),
    });
  });

  app.get('/api/auth/forgot-password/status', (_req, res) => {
    res.json({
      inbuiltRecoveryAvailable: true,
      emailConfigured: Boolean(customRecoveryEmailSender) || isEmailDeliveryConfigured(),
    });
  });

  app.post('/api/auth/forgot-password/request', async (req, res) => {
    const { identifier, email, roleHint } = req.body ?? {};
    const rawIdentifier = String(identifier ?? email ?? '').trim();
    if (!rawIdentifier) {
      res.status(400).json({ error: 'Please enter your registered email ID or mobile number' });
      return;
    }
    const isEmailInput = rawIdentifier.includes('@');
    const digitsInput = normalizeMobileNumber(rawIdentifier);
    if (!isEmailInput && digitsInput.length < 7) {
      res.status(400).json({ error: 'Please enter a valid email address or mobile number (7+ digits)' });
      return;
    }
    pruneExpiredResetRequests();
    const target = findUserByIdentifier(rawIdentifier);
    const hintIsSuper = roleHint === 'super-admin';

    if (!target) {
      res.status(404).json({
        error: hintIsSuper
          ? 'No registered Super Admin account was found for that email ID or mobile number.'
          : 'No registered account was found for that email ID or mobile number. Please check your details or register first.',
      });
      return;
    }

    if (target.status === 'PENDING') {
      res.status(403).json({
        error: 'This account is still pending Super Admin approval. Once approved, you can sign in or recover your password.',
      });
      return;
    }

    if (target.status !== 'ACTIVE') {
      res.status(403).json({
        error: 'This account is currently suspended or declined. Please contact a Super Admin for assistance.',
      });
      return;
    }

    const rawCode = generateRecoveryCode(8);
    const createdAt = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

    const shouldTryEmail = Boolean(customRecoveryEmailSender) || isEmailDeliveryConfigured();
    const emailResult = shouldTryEmail
      ? await sendRecoveryCodeEmail({
          to: target.email,
          fullName: target.fullName,
          username: target.username,
          role: target.role,
          recoveryCode: rawCode,
          expiresAt,
        })
      : { sent: false, configured: false };

    passwordResetRequests.set(target.email, {
      userId: target.id,
      email: target.email,
      ...(target.mobileNumber ? { mobileNumber: target.mobileNumber } : {}),
      username: target.username,
      fullName: target.fullName,
      role: target.role,
      codeHash: hashPassword(rawCode),
      encryptedCode: encryptCredential(rawCode),
      attempts: 0,
      emailSent: emailResult.sent,
      emailSentAt: emailResult.sent ? new Date().toISOString() : undefined,
      createdAt,
      expiresAt,
    });
    appendAuditLog({
      actorUserId: target.id,
      actorEmail: target.email,
      actorRole: target.role,
      action: 'PASSWORD_RESET_REQUESTED',
      targetUserId: target.id,
      targetEmail: target.email,
      detail: `Password reset requested for @${target.username} (${target.role})${emailResult.sent ? ' — recovery code emailed' : ' — inbuilt & Super Admin Console recovery ready'}`,
    });
    savePersistedState();

    const targetIsSuper = isSuperAdminRole(target.role);
    const hasMobileOnFile = Boolean(target.mobileNumber);
    const hasRecoveryPin = Boolean(target.recoveryPinHash);
    const inbuiltVerifyAvailable = hasMobileOnFile || hasRecoveryPin;

    const message = (() => {
      if (emailResult.sent) {
        return targetIsSuper
          ? 'A one-time recovery code has been sent to your registered Super Admin email address. You can also use Inbuilt Verification in Step 2.'
          : 'Verification code sent to your registered email! You can also verify directly in Step 2 using your Email ID & Mobile Number or get the code from Super Admin.';
      }
      if (inbuiltVerifyAvailable) {
        return targetIsSuper
          ? 'Account verified! Complete your password reset right below using Inbuilt Verification (your matching Email ID, Mobile Number & Username—no Secrets required).'
          : 'Account found and logged in the Super Admin Console! Reset your password right below using Inbuilt Verification (matching Email ID, Mobile Number & Username) or enter the code from Super Admin.';
      }
      return targetIsSuper
        ? 'Account found! Enter your one-time recovery code or SUPER_ADMIN_PASSCODE below (add a Mobile Number or Recovery PIN in Profile anytime for instant inbuilt recovery).'
        : 'Reset request logged in the Super Admin Console! Ask your Super Admin for your one-time recovery code (add a Mobile Number or Recovery PIN in Profile anytime for instant inbuilt recovery).';
    })();

    res.json({
      ok: true,
      emailConfigured: emailResult.configured,
      emailSent: emailResult.sent,
      inbuiltVerifyAvailable,
      hasMobileOnFile,
      hasRecoveryPin,
      superAdminRecoveryAvailable: !targetIsSuper,
      message,
    });
  });

  app.post('/api/auth/forgot-password/reset', (req, res) => {
    const {
      identifier,
      email,
      mobileNumber,
      username,
      recoveryPin,
      verificationMethod,
      recoveryCode,
      newPassword,
    } = req.body ?? {};
    const lookupValue = String(identifier ?? email ?? mobileNumber ?? '').trim();
    const cleanNext = String(newPassword ?? '');
    if (!lookupValue || !cleanNext) {
      res.status(400).json({ error: 'Registered email ID or mobile number and new password are required' });
      return;
    }
    pruneExpiredResetRequests();
    const target = findUserByIdentifier(lookupValue);
    if (!target || target.status !== 'ACTIVE') {
      res.status(401).json({ error: 'No active account matched those details, or the reset window expired.' });
      return;
    }
    const minLen = isAdminRole(target.role) ? 8 : 6;
    if (cleanNext.length < minLen) {
      res.status(400).json({ error: `New password must be at least ${minLen} characters` });
      return;
    }

    if (verificationMethod === 'inbuilt') {
      const hasMobile = Boolean(target.mobileNumber);
      const hasPin = Boolean(target.recoveryPinHash);
      if (!hasMobile && !hasPin) {
        res.status(400).json({
          error:
            'No Mobile Number or Recovery PIN is saved on this account yet. Use a recovery code from Super Admin (or save a Mobile Number / Recovery PIN in Profile once signed in).',
        });
        return;
      }

      let reqEntry = passwordResetRequests.get(target.email);
      if (!reqEntry) {
        const placeholderCode = generateRecoveryCode(8);
        reqEntry = {
          userId: target.id,
          email: target.email,
          ...(target.mobileNumber ? { mobileNumber: target.mobileNumber } : {}),
          username: target.username,
          fullName: target.fullName,
          role: target.role,
          codeHash: hashPassword(placeholderCode),
          encryptedCode: encryptCredential(placeholderCode),
          attempts: 0,
          emailSent: false,
          createdAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
        };
        passwordResetRequests.set(target.email, reqEntry);
      }

      if (reqEntry.attempts >= 5) {
        passwordResetRequests.delete(target.email);
        savePersistedState();
        res.status(429).json({ error: 'Too many invalid verification attempts. Please start a fresh reset request.' });
        return;
      }

      const cleanInputEmail = String(email ?? '').trim().toLowerCase();
      const cleanInputUser = String(username ?? '').trim().toLowerCase();
      const cleanInputMobile = String(mobileNumber ?? '').trim();
      const cleanInputPin = String(recoveryPin ?? '').trim();

      const emailMatched = cleanInputEmail === target.email;
      const usernameMatched = cleanInputUser === target.username.toLowerCase();
      const mobileMatched = hasMobile ? mobilesMatch(cleanInputMobile, target.mobileNumber) : true;
      const pinValid = hasPin && cleanInputPin ? verifyPassword(cleanInputPin, target.recoveryPinHash!) : false;
      const pinMatched = hasPin ? (hasMobile ? (!cleanInputPin || pinValid) : pinValid) : true;

      if (!emailMatched || !usernameMatched || !mobileMatched || !pinMatched) {
        reqEntry.attempts += 1;
        savePersistedState();
        if (reqEntry.attempts >= 5) {
          res.status(429).json({
            error: 'Too many invalid verification attempts. Please wait before trying again or ask a Super Admin for a recovery code.',
          });
          return;
        }
        res.status(401).json({
          error:
            'Account details did not match our records. Verify your registered Email ID, Mobile Number, Username, and Recovery PIN (if set).',
        });
        return;
      }

      applyUpdatedPassword(target, cleanNext);
      appendAuditLog({
        actorUserId: target.id,
        actorEmail: target.email,
        actorRole: target.role,
        action: 'PASSWORD_RESET',
        targetUserId: target.id,
        targetEmail: target.email,
        detail: `Inbuilt Email/Mobile verification completed for @${target.username}`,
      });
      savePersistedState();
      res.json({ ok: true, message: 'Password updated successfully! You can now sign in with your new password.' });
      return;
    }

    const rawCode = String(recoveryCode ?? '').trim();
    if (!rawCode) {
      res.status(400).json({ error: 'Recovery code (or authorization passcode) and new password are required' });
      return;
    }

    const envSaPass = process.env.SUPER_ADMIN_PASSCODE?.trim();
    const envAdminPass = process.env.ADMIN_PASSCODE?.trim();
    const usedEnvSaPasscode = isSuperAdminRole(target.role) && Boolean(envSaPass) && safeEqualSecrets(rawCode, envSaPass!);
    const usedEnvAdminPasscode = target.role === 'ROLE_ADMIN' && Boolean(envAdminPass) && safeEqualSecrets(rawCode, envAdminPass!);

    if (!usedEnvSaPasscode && !usedEnvAdminPasscode) {
      const reqEntry = passwordResetRequests.get(target.email);
      if (!reqEntry) {
        res.status(401).json({ error: 'Invalid or expired recovery code. Request a reset or check with Super Admin.' });
        return;
      }
      if (Date.now() > Date.parse(reqEntry.expiresAt)) {
        passwordResetRequests.delete(target.email);
        savePersistedState();
        res.status(401).json({ error: 'Recovery code has expired. Please request a new password reset.' });
        return;
      }
      if (reqEntry.attempts >= 5) {
        passwordResetRequests.delete(target.email);
        savePersistedState();
        res.status(429).json({ error: 'Too many invalid recovery attempts. Please request a new password reset.' });
        return;
      }
      const normalizedInput = normalizeRecoveryCode(rawCode);
      if (!normalizedInput || !verifyPassword(normalizedInput, reqEntry.codeHash)) {
        reqEntry.attempts += 1;
        if (reqEntry.attempts >= 5) {
          passwordResetRequests.delete(target.email);
        }
        savePersistedState();
        res.status(401).json({ error: 'Invalid recovery code. Please check the code and try again.' });
        return;
      }
    }

    applyUpdatedPassword(target, cleanNext);
    appendAuditLog({
      actorUserId: target.id,
      actorEmail: target.email,
      actorRole: target.role,
      action: 'PASSWORD_RESET',
      targetUserId: target.id,
      targetEmail: target.email,
      detail: `Password reset completed for @${target.username}`,
    });
    savePersistedState();
    res.json({ ok: true, message: 'Password updated successfully! You can now sign in with your new password.' });
  });

  // Admin Bootstrap & Claim
  app.get('/api/admin/bootstrap-status', (_req, res) => {
    const envPasscodeSet = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    const superAdminExists = Array.from(usersById.values()).some(
      (u) => u.role === 'ROLE_SUPER_ADMIN' && u.status === 'ACTIVE'
    );
    res.json({
      envPasscodeConfigured: envPasscodeSet,
      adminClaimed: Boolean(adminClaimedHash),
      superAdminClaimed: Boolean(superAdminClaimedHash) || superAdminExists,
    });
  });

  app.post('/api/admin/register', (req, res) => {
    const { username, email, fullName, password, mobileNumber } = req.body ?? {};
    if (!username || !email || !fullName || !password || String(password).length < 8) {
      res.status(400).json({ error: 'Full name, username, email, and 8+ char password are required' });
      return;
    }
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanUser = String(username).trim();
    const rawMobile = String(mobileNumber ?? '').trim();
    const mobileDigits = normalizeMobileNumber(rawMobile);
    if (rawMobile && (mobileDigits.length < 7 || mobileDigits.length > 15)) {
      res.status(400).json({ error: 'Please enter a valid 7 to 15 digit mobile number' });
      return;
    }
    if (!cleanEmail.includes('@')) {
      res.status(400).json({ error: 'A valid email address is required' });
      return;
    }
    if (usersByEmail.has(cleanEmail)) {
      res.status(409).json({ error: 'Email is already registered' });
      return;
    }
    if (mobileDigits && findMobileConflict(mobileDigits)) {
      res.status(409).json({ error: 'Mobile number is already registered with another account' });
      return;
    }
    for (const u of usersById.values()) {
      if (u.username.toLowerCase() === cleanUser.toLowerCase()) {
        res.status(409).json({ error: 'Username is already taken' });
        return;
      }
    }

    const adminUser = createUserRecord(
      cleanUser,
      cleanEmail,
      String(fullName).trim(),
      String(password),
      'ROLE_ADMIN',
      0,
      1,
      'PRO',
      'PENDING',
      rawMobile || undefined
    );
    appendAuditLog({
      actorUserId: adminUser.id,
      actorEmail: adminUser.email,
      actorRole: adminUser.role,
      action: 'USER_REGISTERED',
      targetUserId: adminUser.id,
      targetEmail: adminUser.email,
      detail: `New Faculty / Admin registration (@${adminUser.username}) awaiting Super Admin approval`,
    });
    savePersistedState();
    res.status(201).json({
      pendingApproval: true,
      message: 'Faculty / Admin registration submitted! Your account is awaiting Super Admin approval before you can sign in.',
      user: serializeUser(adminUser),
    });
  });

  app.post('/api/admin/bootstrap-claim', (req, res) => {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    const { email, fullName, password } = req.body ?? {};
    if (!password || String(password).length < 8) {
      res.status(400).json({ error: 'Admin password must be at least 8 characters' });
      return;
    }

    if (envPasscode) {
      if (!safeEqualSecrets(String(password).trim(), envPasscode)) {
        res.status(401).json({ error: 'Invalid server ADMIN_PASSCODE' });
        return;
      }
      const adminEmail = (email ? String(email) : 'admin@javamastery.dev').trim().toLowerCase();
      let adminUser = usersByEmail.get(adminEmail);
      if (!adminUser) {
        adminUser = createUserRecord('jm_admin', adminEmail, fullName ? String(fullName) : 'Platform Admin', String(password), 'ROLE_ADMIN', 1200, 10, 'PRO');
      } else {
        if (adminUser.status === 'SUSPENDED') {
          res.status(403).json({ error: 'This administrator account is suspended.' });
          return;
        }
        if (!isSuperAdminRole(adminUser.role)) {
          adminUser.role = 'ROLE_ADMIN';
        }
        adminUser.planTier = 'PRO';
      }
      savePersistedState();
      const token = signJwt({ userId: adminUser.id, role: adminUser.role });
      res.json({ token, user: serializeUser(adminUser) });
      return;
    }

    if (adminClaimedHash) {
      if (!verifyPassword(String(password), adminClaimedHash)) {
        res.status(401).json({ error: 'Invalid admin password' });
        return;
      }
      let existingAdmin = adminClaimEmail ? usersByEmail.get(adminClaimEmail) : undefined;
      if (!existingAdmin) {
        const cleanEmail = (adminClaimEmail || (email ? String(email) : 'admin@javamastery.dev')).trim().toLowerCase();
        existingAdmin = usersByEmail.get(cleanEmail)
          ?? createUserRecord('jm_admin', cleanEmail, fullName ? String(fullName) : 'Platform Administrator', String(password), 'ROLE_ADMIN', 1200, 10, 'PRO');
        if (!isSuperAdminRole(existingAdmin.role)) {
          existingAdmin.role = 'ROLE_ADMIN';
        }
        existingAdmin.passwordHash = adminClaimedHash;
        existingAdmin.planTier = 'PRO';
        adminClaimEmail = cleanEmail;
        savePersistedState();
      } else if (existingAdmin.status === 'SUSPENDED') {
        res.status(403).json({ error: 'This administrator account is suspended.' });
        return;
      }
      const token = signJwt({ userId: existingAdmin.id, role: existingAdmin.role });
      res.json({ token, user: serializeUser(existingAdmin) });
      return;
    }

    // First-run atomic claim
    const cleanEmail = (email ? String(email) : 'admin@javamastery.dev').trim().toLowerCase();
    const cleanName = (fullName ? String(fullName) : 'Platform Administrator').trim();
    adminClaimedHash = hashPassword(String(password));
    adminClaimEmail = cleanEmail;
    const adminUser = usersByEmail.get(cleanEmail)
      ?? createUserRecord('jm_admin', cleanEmail, cleanName, String(password), 'ROLE_ADMIN', 1200, 10, 'PRO');
    if (!isSuperAdminRole(adminUser.role)) {
      adminUser.role = 'ROLE_ADMIN';
    }
    adminUser.passwordHash = adminClaimedHash;
    adminUser.planTier = 'PRO';
    appendAuditLog({
      actorUserId: adminUser.id,
      actorEmail: adminUser.email,
      actorRole: adminUser.role,
      action: 'ADMIN_CLAIMED',
      targetUserId: adminUser.id,
      targetEmail: adminUser.email,
      detail: 'Initial Admin access claimed',
    });
    savePersistedState();
    const token = signJwt({ userId: adminUser.id, role: adminUser.role });
    res.status(201).json({ token, user: serializeUser(adminUser) });
  });

  // Super Admin Bootstrap & Claim
  app.get('/api/super-admin/bootstrap-status', (_req, res) => {
    const envPasscodeSet = Boolean(process.env.SUPER_ADMIN_PASSCODE && process.env.SUPER_ADMIN_PASSCODE.trim().length > 0);
    const superAdminExists = Array.from(usersById.values()).some(
      (u) => u.role === 'ROLE_SUPER_ADMIN' && u.status === 'ACTIVE'
    );
    res.json({
      envPasscodeConfigured: envPasscodeSet,
      superAdminClaimed: Boolean(superAdminClaimedHash),
      superAdminExists,
    });
  });

  app.post('/api/super-admin/register', (req, res) => {
    const envPasscode = process.env.SUPER_ADMIN_PASSCODE?.trim();
    const { username, email, fullName, password, passcode, mobileNumber } = req.body ?? {};
    if (!username || !email || !fullName || !password || String(password).length < 8) {
      res.status(400).json({ error: 'Full name, username, email, and 8+ char password are required' });
      return;
    }
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanUser = String(username).trim();
    const rawMobile = String(mobileNumber ?? '').trim();
    const mobileDigits = normalizeMobileNumber(rawMobile);
    if (rawMobile && (mobileDigits.length < 7 || mobileDigits.length > 15)) {
      res.status(400).json({ error: 'Please enter a valid 7 to 15 digit mobile number' });
      return;
    }
    if (!cleanEmail.includes('@')) {
      res.status(400).json({ error: 'A valid email address is required' });
      return;
    }
    if (usersByEmail.has(cleanEmail)) {
      res.status(409).json({ error: 'Email is already registered' });
      return;
    }
    if (mobileDigits && findMobileConflict(mobileDigits)) {
      res.status(409).json({ error: 'Mobile number is already registered with another account' });
      return;
    }
    for (const u of usersById.values()) {
      if (u.username.toLowerCase() === cleanUser.toLowerCase()) {
        res.status(409).json({ error: 'Username is already taken' });
        return;
      }
    }

    const suppliedPasscode = String(passcode ?? '').trim();
    if (envPasscode) {
      if (!suppliedPasscode || !safeEqualSecrets(suppliedPasscode, envPasscode)) {
        res.status(401).json({
          error:
            'Invalid server SUPER_ADMIN_PASSCODE. Enter the SUPER_ADMIN_PASSCODE value configured in Settings → Secrets (or clear it there to use first-run setup).',
        });
        return;
      }
    } else if (superAdminClaimedHash) {
      if (!suppliedPasscode || !verifyPassword(suppliedPasscode, superAdminClaimedHash)) {
        res.status(401).json({ error: 'Valid Super Admin authorization passcode is required' });
        return;
      }
    }

    const saUser = createUserRecord(
      cleanUser,
      cleanEmail,
      String(fullName).trim(),
      String(password),
      'ROLE_SUPER_ADMIN',
      2500,
      1,
      'PRO',
      'ACTIVE',
      rawMobile || undefined
    );
    const isInitialClaim = !envPasscode && !superAdminClaimedHash;
    if (isInitialClaim) {
      superAdminClaimedHash = saUser.passwordHash;
      superAdminClaimEmail = saUser.email;
    }
    appendAuditLog({
      actorUserId: saUser.id,
      actorEmail: saUser.email,
      actorRole: saUser.role,
      action: isInitialClaim ? 'SUPER_ADMIN_CLAIMED' : 'USER_CREATED',
      targetUserId: saUser.id,
      targetEmail: saUser.email,
      detail: isInitialClaim ? 'Initial Super Admin account registered and claimed' : `Registered Super Admin account (@${saUser.username})`,
    });
    savePersistedState();
    const token = signJwt({ userId: saUser.id, role: saUser.role });
    res.status(201).json({ token, user: serializeUser(saUser) });
  });

  app.post('/api/super-admin/bootstrap-claim', (req, res) => {
    const envPasscode = process.env.SUPER_ADMIN_PASSCODE?.trim();
    const { email, fullName, password } = req.body ?? {};
    if (!password || String(password).length < 8) {
      res.status(400).json({ error: 'Super Admin password must be at least 8 characters' });
      return;
    }

    if (envPasscode) {
      if (!safeEqualSecrets(String(password).trim(), envPasscode)) {
        res.status(401).json({
          error:
            'Invalid server SUPER_ADMIN_PASSCODE. Sign in with a registered Super Admin email & password, or enter the SUPER_ADMIN_PASSCODE configured in Settings → Secrets.',
        });
        return;
      }
      const saEmail = (email ? String(email) : 'superadmin@javamastery.dev').trim().toLowerCase();
      let saUser = usersByEmail.get(saEmail);
      if (!saUser) {
        saUser = createUserRecord('jm_superadmin', saEmail, fullName ? String(fullName) : 'Super Administrator', String(password), 'ROLE_SUPER_ADMIN', 2500, 30, 'PRO');
      } else {
        if (saUser.status === 'SUSPENDED') {
          res.status(403).json({ error: 'This Super Admin account is suspended.' });
          return;
        }
        saUser.role = 'ROLE_SUPER_ADMIN';
        saUser.planTier = 'PRO';
      }
      savePersistedState();
      const token = signJwt({ userId: saUser.id, role: saUser.role });
      res.json({ token, user: serializeUser(saUser) });
      return;
    }

    if (superAdminClaimedHash) {
      if (!verifyPassword(String(password), superAdminClaimedHash)) {
        res.status(401).json({ error: 'Invalid Super Admin password' });
        return;
      }
      let existingSA = superAdminClaimEmail ? usersByEmail.get(superAdminClaimEmail) : undefined;
      if (!existingSA) {
        const cleanEmail = (superAdminClaimEmail || (email ? String(email) : 'superadmin@javamastery.dev')).trim().toLowerCase();
        existingSA = usersByEmail.get(cleanEmail)
          ?? createUserRecord('jm_superadmin', cleanEmail, fullName ? String(fullName) : 'Super Administrator', String(password), 'ROLE_SUPER_ADMIN', 2500, 30, 'PRO');
        existingSA.role = 'ROLE_SUPER_ADMIN';
        existingSA.passwordHash = superAdminClaimedHash;
        existingSA.planTier = 'PRO';
        superAdminClaimEmail = cleanEmail;
        savePersistedState();
      } else if (existingSA.status === 'SUSPENDED') {
        res.status(403).json({ error: 'This Super Admin account is suspended.' });
        return;
      }
      const token = signJwt({ userId: existingSA.id, role: existingSA.role });
      res.json({ token, user: serializeUser(existingSA) });
      return;
    }

    // First-run atomic Super Admin claim
    const cleanEmail = (email ? String(email) : 'superadmin@javamastery.dev').trim().toLowerCase();
    const cleanName = (fullName ? String(fullName) : 'Super Administrator').trim();
    superAdminClaimedHash = hashPassword(String(password));
    superAdminClaimEmail = cleanEmail;
    const saUser = usersByEmail.get(cleanEmail)
      ?? createUserRecord('jm_superadmin', cleanEmail, cleanName, String(password), 'ROLE_SUPER_ADMIN', 2500, 30, 'PRO');
    saUser.role = 'ROLE_SUPER_ADMIN';
    saUser.passwordHash = superAdminClaimedHash;
    saUser.planTier = 'PRO';
    appendAuditLog({
      actorUserId: saUser.id,
      actorEmail: saUser.email,
      actorRole: saUser.role,
      action: 'SUPER_ADMIN_CLAIMED',
      targetUserId: saUser.id,
      targetEmail: saUser.email,
      detail: 'Initial Super Admin access claimed',
    });
    savePersistedState();
    const token = signJwt({ userId: saUser.id, role: saUser.role });
    res.status(201).json({ token, user: serializeUser(saUser) });
  });

  // Super Admin User, Role & Governance APIs (strictly ROLE_SUPER_ADMIN)
  app.get('/api/super-admin/overview', requireAuth, requireSuperAdmin, (_req: AuthedRequest, res) => {
    pruneExpiredResetRequests();
    const allUsers = Array.from(usersById.values()).map((u) => ({
      ...serializeUser(u, { includeEmail: true }),
      registeredPassword: u.encryptedCredential ? decryptCredential(u.encryptedCredential) : null,
    }));
    const activeResetRequests = Array.from(passwordResetRequests.values()).map((r) => ({
      userId: r.userId,
      email: r.email,
      mobileNumber: r.mobileNumber ?? usersById.get(r.userId)?.mobileNumber,
      username: r.username,
      fullName: r.fullName,
      role: r.role,
      recoveryCode: decryptCredential(r.encryptedCode),
      emailSent: Boolean(r.emailSent),
      emailSentAt: r.emailSentAt,
      createdAt: r.createdAt,
      expiresAt: r.expiresAt,
    }));
    const smtpHint = (() => {
      if (isValidResendKey(process.env.RESEND_API_KEY)) return 'Resend API';
      const resolved = resolveSmtpTransportOptions();
      return resolved.valid ? `${resolved.host}:${resolved.port}` : null;
    })();
    res.json({
      emailConfigured: Boolean(customRecoveryEmailSender) || isEmailDeliveryConfigured(),
      emailTransportHint: smtpHint,
      stats: {
        totalAccounts: allUsers.length,
        superAdmins: allUsers.filter((u) => u.role === 'ROLE_SUPER_ADMIN').length,
        admins: allUsers.filter((u) => u.role === 'ROLE_ADMIN').length,
        users: allUsers.filter((u) => u.role === 'ROLE_USER').length,
        proAccounts: allUsers.filter((u) => u.planTier === 'PRO').length,
        pendingAccounts: allUsers.filter((u) => u.status === 'PENDING').length,
        suspendedAccounts: allUsers.filter((u) => u.status === 'SUSPENDED').length,
        totalCompetitions: competitionsById.size,
        totalQuizAttempts: quizAttempts.length,
      },
      users: allUsers,
      passwordResetRequests: activeResetRequests,
      auditLogs: auditLogs.slice(0, 50),
    });
  });

  app.patch('/api/super-admin/users/:id/password', requireAuth, requireSuperAdmin, requireLiveSuperAdminMutation, (req: AuthedRequest, res) => {
    const actor = req.user!;
    const target = usersById.get(Number(req.params.id));
    if (!target) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const cleanNext = String(req.body?.newPassword ?? '');
    const minLen = isAdminRole(target.role) ? 8 : 6;
    if (cleanNext.length < minLen) {
      res.status(400).json({ error: `Password must be at least ${minLen} characters for ${target.role}` });
      return;
    }
    applyUpdatedPassword(target, cleanNext);
    appendAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'PASSWORD_RESET',
      targetUserId: target.id,
      targetEmail: target.email,
      detail: `Password reset by Super Admin for @${target.username}`,
    });
    savePersistedState();
    res.json({
      ok: true,
      user: {
        ...serializeUser(target, { includeEmail: true }),
        registeredPassword: cleanNext,
      },
    });
  });

  app.post('/api/super-admin/users/:id/reset-code', requireAuth, requireSuperAdmin, requireLiveSuperAdminMutation, async (req: AuthedRequest, res) => {
    const actor = req.user!;
    const target = usersById.get(Number(req.params.id));
    if (!target) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    if (target.status !== 'ACTIVE') {
      res.status(400).json({ error: 'Account must be ACTIVE to issue a recovery code' });
      return;
    }
    const rawCode = generateRecoveryCode(8);
    const createdAt = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    const emailResult = await sendRecoveryCodeEmail({
      to: target.email,
      fullName: target.fullName,
      username: target.username,
      role: target.role,
      recoveryCode: rawCode,
      expiresAt,
    });
    passwordResetRequests.set(target.email, {
      userId: target.id,
      email: target.email,
      ...(target.mobileNumber ? { mobileNumber: target.mobileNumber } : {}),
      username: target.username,
      fullName: target.fullName,
      role: target.role,
      codeHash: hashPassword(rawCode),
      encryptedCode: encryptCredential(rawCode),
      attempts: 0,
      emailSent: emailResult.sent,
      emailSentAt: emailResult.sent ? new Date().toISOString() : undefined,
      createdAt,
      expiresAt,
    });
    appendAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'PASSWORD_RESET_REQUESTED',
      targetUserId: target.id,
      targetEmail: target.email,
      detail: `Generated one-time recovery code for @${target.username}${emailResult.sent ? ' and emailed to registered address' : ''}`,
    });
    savePersistedState();
    res.json({
      userId: target.id,
      email: target.email,
      username: target.username,
      fullName: target.fullName,
      role: target.role,
      recoveryCode: rawCode,
      emailConfigured: emailResult.configured,
      emailSent: emailResult.sent,
      emailError: emailResult.error,
      createdAt,
      expiresAt,
    });
  });

  app.post('/api/super-admin/test-email', requireAuth, requireSuperAdmin, async (req: AuthedRequest, res) => {
    const actor = req.user!;
    const targetEmail = String(req.body?.email ?? actor.email).trim().toLowerCase();
    if (!targetEmail || !targetEmail.includes('@')) {
      res.status(400).json({ error: 'Valid recipient email is required' });
      return;
    }
    const result = await sendRecoveryCodeEmail({
      to: targetEmail,
      fullName: actor.fullName,
      username: actor.username,
      role: actor.role,
      recoveryCode: 'TESTCODE',
      expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    });
    if (!result.configured) {
      res.status(400).json({
        ok: false,
        emailConfigured: false,
        emailSent: false,
        error: 'Email delivery is not configured. Set SMTP_HOST, SMTP_USER, SMTP_PASS (or RESEND_API_KEY) in Settings -> Secrets.',
      });
      return;
    }
    if (!result.sent) {
      res.status(502).json({
        ok: false,
        emailConfigured: true,
        emailSent: false,
        error: result.error || 'Email delivery failed. Check your SMTP credentials, port, and App Password.',
      });
      return;
    }
    res.json({
      ok: true,
      emailConfigured: true,
      emailSent: true,
      message: `Test verification email delivered to ${targetEmail}.`,
    });
  });

  app.post('/api/super-admin/users', requireAuth, requireSuperAdmin, requireLiveSuperAdminMutation, (req: AuthedRequest, res) => {
    const actor = req.user!;
    const { fullName, username, email, password, role, planTier, mobileNumber } = req.body ?? {};
    if (!fullName || !username || !email || !password) {
      res.status(400).json({ error: 'Full name, username, email, and password are required' });
      return;
    }
    const allowedRoles = ['ROLE_USER', 'ROLE_ADMIN', 'ROLE_SUPER_ADMIN'] as const;
    if (!allowedRoles.includes(role)) {
      res.status(400).json({ error: 'Role must be ROLE_USER, ROLE_ADMIN, or ROLE_SUPER_ADMIN' });
      return;
    }
    const minLen = role === 'ROLE_USER' ? 6 : 8;
    if (String(password).length < minLen) {
      res.status(400).json({ error: `Password must be at least ${minLen} characters for ${role}` });
      return;
    }
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanUser = String(username).trim();
    const rawMobile = String(mobileNumber ?? '').trim();
    const mobileDigits = normalizeMobileNumber(rawMobile);
    if (rawMobile && (mobileDigits.length < 7 || mobileDigits.length > 15)) {
      res.status(400).json({ error: 'Please enter a valid 7 to 15 digit mobile number' });
      return;
    }
    if (!cleanEmail.includes('@')) {
      res.status(400).json({ error: 'A valid email address is required' });
      return;
    }
    if (usersByEmail.has(cleanEmail)) {
      res.status(409).json({ error: 'Email is already registered' });
      return;
    }
    if (mobileDigits && findMobileConflict(mobileDigits)) {
      res.status(409).json({ error: 'Mobile number is already registered with another account' });
      return;
    }
    for (const u of usersById.values()) {
      if (u.username.toLowerCase() === cleanUser.toLowerCase()) {
        res.status(409).json({ error: 'Username is already taken' });
        return;
      }
    }
    const safePlan: 'FREE' | 'PRO' = planTier === 'PRO' || role !== 'ROLE_USER' ? 'PRO' : 'FREE';
    const created = createUserRecord(cleanUser, cleanEmail, String(fullName).trim(), String(password), role, 0, 1, safePlan, 'ACTIVE', rawMobile || undefined);
    appendAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'USER_CREATED',
      targetUserId: created.id,
      targetEmail: created.email,
      detail: `Created ${created.role} account (@${created.username}) with ${safePlan} plan`,
    });
    savePersistedState();
    res.status(201).json({
      user: {
        ...serializeUser(created, { includeEmail: true }),
        registeredPassword: String(password),
      },
    });
  });

  app.post('/api/super-admin/users/:id/approve', requireAuth, requireSuperAdmin, requireLiveSuperAdminMutation, (req: AuthedRequest, res) => {
    const actor = req.user!;
    const target = usersById.get(Number(req.params.id));
    if (!target) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    target.status = 'ACTIVE';
    appendAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'USER_APPROVED',
      targetUserId: target.id,
      targetEmail: target.email,
      detail: `Approved registration for @${target.username} (${target.role})`,
    });
    savePersistedState();
    res.json({
      user: {
        ...serializeUser(target, { includeEmail: true }),
        registeredPassword: target.encryptedCredential ? decryptCredential(target.encryptedCredential) : null,
      },
    });
  });

  app.patch('/api/super-admin/users/:id/role', requireAuth, requireSuperAdmin, requireLiveSuperAdminMutation, (req: AuthedRequest, res) => {
    const actor = req.user!;
    const targetId = Number(req.params.id);
    const target = usersById.get(targetId);
    if (!target) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const nextRole = req.body?.role;
    const allowedRoles = ['ROLE_USER', 'ROLE_ADMIN', 'ROLE_SUPER_ADMIN'] as const;
    if (!allowedRoles.includes(nextRole)) {
      res.status(400).json({ error: 'Role must be ROLE_USER, ROLE_ADMIN, or ROLE_SUPER_ADMIN' });
      return;
    }
    if (target.id === actor.id && nextRole !== 'ROLE_SUPER_ADMIN') {
      res.status(400).json({ error: 'You cannot demote your own Super Admin account' });
      return;
    }
    if (isSuperAdminRole(target.role) && nextRole !== 'ROLE_SUPER_ADMIN' && countActiveSuperAdmins() <= 1) {
      res.status(409).json({ error: 'At least one active Super Admin must remain on the platform' });
      return;
    }
    const prevRole = target.role;
    target.role = nextRole;
    if (isAdminRole(nextRole)) {
      target.planTier = 'PRO';
    }
    appendAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'ROLE_UPDATED',
      targetUserId: target.id,
      targetEmail: target.email,
      detail: `Changed role from ${prevRole} to ${nextRole} for @${target.username}`,
    });
    savePersistedState();
    res.json({ user: serializeUser(target) });
  });

  app.patch('/api/super-admin/users/:id/plan', requireAuth, requireSuperAdmin, requireLiveSuperAdminMutation, (req: AuthedRequest, res) => {
    const actor = req.user!;
    const target = usersById.get(Number(req.params.id));
    if (!target) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const nextPlan = req.body?.planTier;
    if (nextPlan !== 'FREE' && nextPlan !== 'PRO') {
      res.status(400).json({ error: 'planTier must be FREE or PRO' });
      return;
    }
    target.planTier = nextPlan;
    appendAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'PLAN_UPDATED',
      targetUserId: target.id,
      targetEmail: target.email,
      detail: `Updated plan tier to ${nextPlan} for @${target.username}`,
    });
    savePersistedState();
    res.json({ user: serializeUser(target) });
  });

  app.patch('/api/super-admin/users/:id/status', requireAuth, requireSuperAdmin, requireLiveSuperAdminMutation, (req: AuthedRequest, res) => {
    const actor = req.user!;
    const target = usersById.get(Number(req.params.id));
    if (!target) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const nextStatus = req.body?.status;
    if (nextStatus !== 'PENDING' && nextStatus !== 'ACTIVE' && nextStatus !== 'REJECTED' && nextStatus !== 'SUSPENDED') {
      res.status(400).json({ error: 'status must be PENDING, ACTIVE, REJECTED, or SUSPENDED' });
      return;
    }
    if (target.id === actor.id && nextStatus !== 'ACTIVE') {
      res.status(400).json({ error: 'You cannot deactivate your own active session' });
      return;
    }
    if (isSuperAdminRole(target.role) && nextStatus !== 'ACTIVE' && countActiveSuperAdmins() <= 1) {
      res.status(409).json({ error: 'Cannot deactivate the last active Super Admin' });
      return;
    }
    const prevStatus = target.status;
    target.status = nextStatus;
    const action =
      prevStatus === 'PENDING' && nextStatus === 'ACTIVE'
        ? 'USER_APPROVED'
        : nextStatus === 'REJECTED'
          ? 'USER_REJECTED'
          : 'STATUS_UPDATED';
    appendAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action,
      targetUserId: target.id,
      targetEmail: target.email,
      detail:
        action === 'USER_APPROVED'
          ? `Approved registration for @${target.username}`
          : action === 'USER_REJECTED'
            ? `Declined registration for @${target.username}`
            : `${nextStatus === 'SUSPENDED' ? 'Suspended' : 'Activated'} account @${target.username}`,
    });
    savePersistedState();
    res.json({ user: serializeUser(target) });
  });

  app.delete('/api/super-admin/users/:id', requireAuth, requireSuperAdmin, requireLiveSuperAdminMutation, (req: AuthedRequest, res) => {
    const actor = req.user!;
    const target = usersById.get(Number(req.params.id));
    if (!target) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    if (target.id === actor.id) {
      res.status(400).json({ error: 'You cannot delete your own account' });
      return;
    }
    if (isSuperAdminRole(target.role) && countActiveSuperAdmins() <= 1) {
      res.status(409).json({ error: 'Cannot delete the last active Super Admin' });
      return;
    }
    usersById.delete(target.id);
    usersByEmail.delete(target.email);
    passwordResetRequests.delete(target.email);
    if (superAdminClaimEmail && superAdminClaimEmail === target.email) {
      superAdminClaimEmail = null;
      superAdminClaimedHash = null;
    }
    if (adminClaimEmail && adminClaimEmail === target.email) {
      adminClaimEmail = null;
      adminClaimedHash = null;
    }
    for (let i = assignmentSubmissions.length - 1; i >= 0; i--) {
      if (assignmentSubmissions[i].studentUserId === target.id) {
        assignmentSubmissions.splice(i, 1);
      }
    }
    for (let i = studentCertificates.length - 1; i >= 0; i--) {
      if (studentCertificates[i].studentUserId === target.id) {
        studentCertificates.splice(i, 1);
      }
    }
    appendAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'USER_DELETED',
      targetUserId: target.id,
      targetEmail: target.email,
      detail: `Deleted ${target.role} account @${target.username}`,
    });
    savePersistedState();
    res.json({ deleted: true, userId: target.id });
  });

  // Courses & Topics
  app.get('/api/topics', (_req, res) => {
    const merged = ALL_TOPICS.map((t) => {
      const over = customTopicOverrides.get(t.id);
      return over ? { ...t, ...over } : t;
    });
    res.json(merged);
  });

  app.post('/api/student/topics/:topicId/complete', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const topic = ALL_TOPICS.find((t) => t.id === req.params.topicId);
    if (!topic) {
      res.status(404).json({ error: 'Topic not found' });
      return;
    }
    user.completedTopicIds.add(topic.id);
    const xpAwarded = awardXpIdempotent(user, 'TOPIC_COMPLETE', topic.id, topic.xpReward);
    if (user.completedTopicIds.size >= 1) user.unlockedAchievementCodes.add('FIRST_CODE');
    const coreCount = Array.from(user.completedTopicIds).filter((id) => id.startsWith('core-java-')).length;
    if (coreCount >= 5) user.unlockedAchievementCodes.add('JAVA_ROOKIE');
    savePersistedState();
    res.json({ xpAwarded, user: serializeUser(user) });
  });

  app.post('/api/student/projects/:projectId/steps/:stepNumber/complete', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const project = DEVSPACE_PROJECTS.find((p) => p.id === req.params.projectId);
    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    const key = `${project.id}:${req.params.stepNumber}`;
    user.completedProjectSteps.add(key);
    const xpAwarded = awardXpIdempotent(user, 'PROJECT_STEP', key, 25);
    user.unlockedAchievementCodes.add('FULL_STACK_HERO');
    savePersistedState();
    res.json({ xpAwarded, user: serializeUser(user) });
  });

  app.post('/api/student/upgrade-plan', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const billingCycle = req.body?.billingCycle === 'lifetime' ? 'lifetime' : 'monthly';
    user.planTier = 'PRO';
    savePersistedState();
    res.json({
      upgraded: true,
      billingCycle,
      planTier: 'PRO',
      user: serializeUser(user),
    });
  });

  // Quizzes (Server-side grading; answers NEVER exposed before submission)
  app.get('/api/quizzes/:topicId', (req, res) => {
    const topic = ALL_TOPICS.find((t) => t.id === req.params.topicId);
    if (!topic) {
      res.status(404).json({ error: 'Topic quiz not found' });
      return;
    }
    const base = buildTopicQuizBank(topic);
    const custom = customQuestionsByTopic.get(topic.id) ?? [];
    const safeQuestions = [...base, ...custom].map(({ id, prompt, codeSnippet, difficulty, options }) => ({
      id,
      prompt,
      codeSnippet,
      difficulty,
      options,
    }));
    res.json({
      topicId: topic.id,
      title: `${topic.title} Assessment`,
      timeLimitSeconds: safeQuestions.length * 45,
      passingPercentage: 60,
      xpReward: 75,
      questions: safeQuestions,
    });
  });

  app.post('/api/quizzes/:topicId/submit', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const topic = ALL_TOPICS.find((t) => t.id === req.params.topicId);
    if (!topic) {
      res.status(404).json({ error: 'Topic quiz not found' });
      return;
    }
    const { answers, durationSeconds, questionIds } = req.body ?? {};
    if (!answers || typeof answers !== 'object') {
      res.status(400).json({ error: 'Answers map is required' });
      return;
    }
    const fullBank = [...buildTopicQuizBank(topic), ...(customQuestionsByTopic.get(topic.id) ?? [])];
    const selectedIds = Array.isArray(questionIds) && questionIds.length > 0 ? new Set(questionIds.map(String)) : null;
    const filteredBank = selectedIds ? fullBank.filter((q) => selectedIds.has(q.id)) : fullBank;
    const bank = filteredBank.length > 0 ? filteredBank : fullBank;
    let correctCount = 0;
    const breakdown = bank.map((q) => {
      const selectedOptionId = String(answers[q.id] ?? '');
      const isCorrect = selectedOptionId === q.correctOptionId;
      if (isCorrect) correctCount++;
      return {
        questionId: q.id,
        selectedOptionId: selectedOptionId || null,
        correctOptionId: q.correctOptionId,
        isCorrect,
        explanation: q.explanation,
      };
    });

    const totalQuestions = bank.length;
    const percentage = Math.round(((correctCount * 100) / totalQuestions) * 100) / 100;
    const passed = percentage >= 60;
    const score = correctCount * 100;
    const xpAwarded = passed ? awardXpIdempotent(user, 'QUIZ_PASS', topic.id, 75) : 0;

    if (percentage === 100) {
      user.unlockedAchievementCodes.add('BUG_HUNTER');
    }
    const passedCount = quizAttempts.filter((a) => a.userId === user.id && a.passed).length + (passed ? 1 : 0);
    if (passedCount >= 5) {
      user.unlockedAchievementCodes.add('QUIZ_MASTER');
    }

    const attempt: QuizAttemptRecord = {
      id: nextAttemptId++,
      userId: user.id,
      topicId: topic.id,
      topicTitle: topic.title,
      score,
      totalQuestions,
      correctCount,
      percentage,
      passed,
      xpAwarded,
      durationSeconds: Math.max(1, Number(durationSeconds) || 30),
      submittedAt: new Date().toISOString(),
    };
    quizAttempts.unshift(attempt);

    res.json({
      attemptId: attempt.id,
      score,
      totalQuestions,
      correctCount,
      percentage,
      passed,
      xpAwarded,
      breakdown,
      user: serializeUser(user),
    });
  });

  app.get('/api/quiz-attempts/history', requireAuth, (req: AuthedRequest, res) => {
    const mine = quizAttempts.filter((a) => a.userId === req.user!.id);
    res.json(mine);
  });

  // Student Dashboard & Streaks
  app.get('/api/student/dashboard', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const attempts = quizAttempts.filter((a) => a.userId === user.id);
    const today = new Date().toISOString().slice(0, 10);
    const completedToday = user.activeDates.has(today) ? user.completedTopicIds.size : 0;
    const missions = [
      { id: 'm1', title: 'Complete one Java or SQL topic', target: 1, progress: Math.min(1, user.completedTopicIds.size), xpReward: 50, completed: user.completedTopicIds.size >= 1 },
      { id: 'm2', title: 'Pass a topic-wise assessment', target: 1, progress: Math.min(1, attempts.filter((a) => a.passed).length), xpReward: 75, completed: attempts.some((a) => a.passed) },
      { id: 'm3', title: 'Complete 2 DevSpace project steps', target: 2, progress: Math.min(2, user.completedProjectSteps.size), xpReward: 100, completed: user.completedProjectSteps.size >= 2 },
      { id: 'm4', title: 'Join a live BattleZone arena', target: 1, progress: Math.min(1, serializeUser(user).competitionsPlayed), xpReward: 80, completed: serializeUser(user).competitionsPlayed >= 1 },
    ];
    res.json({
      user: serializeUser(user),
      attempts,
      missions,
      streakCalendar: Array.from(user.activeDates).sort(),
      completedToday,
      achievements: ACHIEVEMENTS,
    });
  });

  // Global Leaderboard & Hall of Fame (publicly omits user email IDs)
  app.get('/api/leaderboard', (_req, res) => {
    const ranked = Array.from(usersById.values())
      .filter((u) => u.status === 'ACTIVE')
      .sort((a, b) => b.xpPoints - a.xpPoints)
      .map((u, idx) => ({
        rank: idx + 1,
        ...serializeUser(u, { includeEmail: false }),
      }));
    const hallOfFame = Array.from(competitionsById.values())
      .filter((c) => c.status === 'ENDED' && c.results.length > 0)
      .map((c) => ({
        competitionId: c.id,
        title: c.title,
        topicCategory: c.topicCategory,
        champion: c.results[0],
        podium: c.results.slice(0, 3),
      }));
    res.json({ global: ranked, hallOfFame });
  });

  // Check if the AI Studio Shared App (ais-pre-...) is provisioned and live
  app.get('/api/shared-app-status', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    const match = rawHost.match(/^ais-dev-([a-z0-9-]+)\.([a-z0-9.-]+\.run\.app)$/i);
    if (!match) {
      res.json({ isDevPreview: false, sharedAppLive: true, sharedOrigin: null });
      return;
    }
    const sharedHost = `ais-pre-${match[1]}.${match[2]}`;
    const sharedOrigin = `https://${sharedHost}`;
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      const probe = await fetch(`${sharedOrigin}/`, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
      });
      clearTimeout(timeout);
      res.json({
        isDevPreview: true,
        sharedAppLive: probe.status !== 404,
        statusCode: probe.status,
        sharedOrigin,
      });
    } catch {
      res.json({ isDevPreview: true, sharedAppLive: false, sharedOrigin });
    }
  });

  // BattleZone Competitions & Fun Quiz Parties
  app.get('/api/competitions', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    const list = Array.from(competitionsById.values())
      .sort((a, b) => b.id - a.id)
      .map((c) => ({
        id: c.id,
        roomCode: c.roomCode,
        title: c.title,
        topicId: c.topicId,
        topicCategory: c.topicCategory,
        difficulty: c.difficulty,
        status: c.status,
        questionTimerSeconds: c.questionTimerSeconds,
        maxParticipants: c.maxParticipants,
        participantCount: c.participants.size,
        totalQuestions: c.questions.length,
        scheduledStart: c.scheduledStart,
        hostUserId: c.hostUserId,
      }));
    res.json(list);
  });

  app.get('/api/competitions/by-code/:roomCode', (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    const code = String(req.params.roomCode ?? '').trim().toUpperCase();
    let comp = Array.from(competitionsById.values()).find((c) => c.roomCode === code);

    const suppliedKey = typeof req.query.k === 'string' ? req.query.k.trim() : '';
    const suppliedKeyHash = suppliedKey
      ? crypto.createHash('sha256').update(suppliedKey).digest('hex').slice(0, 16)
      : '';

    // Only an authenticated Teacher Host handoff link (host=1 + matching key hash) may hydrate a room across servers.
    // Student links must NEVER auto-create or resurrect an ended/expired quiz room.
    if (!comp && req.query.host === '1' && suppliedKeyHash && typeof req.query.s === 'string' && req.query.s.trim().length > 0) {
      try {
        const decodedJson = Buffer.from(req.query.s.trim(), 'base64url').toString('utf8');
        const parsed = JSON.parse(decodedJson);
        if (parsed && typeof parsed === 'object' && typeof parsed.h === 'string' && parsed.h === suppliedKeyHash) {
          const topic = ALL_TOPICS.find((t) => t.id === parsed.top) ?? ALL_TOPICS[0];
          const cleanTitle = String(parsed.t ?? 'JavaMastery Live Quiz').replace(/[<>]/g, '').trim().slice(0, 80) || 'JavaMastery Live Quiz';
          const qCount = Math.min(10, Math.max(3, Number(parsed.qc) || 5));
          const timerSec = Math.min(45, Math.max(10, Number(parsed.tm) || 18));
          const diff = parsed.d === 'EASY' || parsed.d === 'HARD' ? parsed.d : 'MEDIUM';

          comp = {
            id: nextCompId++,
            roomCode: code,
            title: cleanTitle,
            topicCategory:
              topic.courseSlug === 'core-java'
                ? 'Core Java'
                : topic.courseSlug === 'advanced-java'
                  ? 'Advanced Java'
                  : topic.courseSlug === 'sql'
                    ? 'SQL & MySQL'
                    : 'React JS',
            topicId: topic.id,
            difficulty: diff,
            status: 'UPCOMING',
            questionTimerSeconds: timerSec,
            maxParticipants: 100,
            hostUserId: 0,
            hostTransferHash: parsed.h,
            scheduledStart: new Date().toISOString(),
            questions: pickQuestionsForTopic(topic.id, qCount),
            participants: new Map(),
            submissions: new Set(),
            activeQuestionIndex: -1,
            activeQuestionStartedAtMs: 0,
            activeQuestionClosesAtMs: 0,
            results: [],
          };
          competitionsById.set(comp.id, comp);
          savePersistedState();
        }
      } catch {
        // Ignore malformed spec and fall through to closed response
      }
    }

    if (!comp) {
      res.status(410).json({
        closed: true,
        error: 'This quiz link has ended or is no longer active. Please ask your teacher for a new quiz link.',
      });
      return;
    }

    let issuedHostToken: string | undefined;
    let hostUserObj: ReturnType<typeof serializeUser> | undefined;
    const validKeyMatch = Boolean(comp.hostTransferHash && suppliedKeyHash && suppliedKeyHash === comp.hostTransferHash);

    if (req.query.host === '1' && (!comp.hostUserId || comp.hostUserId === 0 || validKeyMatch)) {
      let hostUser: ServerUser | undefined = comp.hostUserId ? usersById.get(comp.hostUserId) : undefined;
      const header = req.headers.authorization;
      if (!hostUser && header && header.startsWith('Bearer ')) {
        const claims = verifyJwt(header.slice(7));
        if (claims && typeof claims.userId === 'number') {
          hostUser = usersById.get(claims.userId);
        }
      }
      if (!hostUser) {
        const suffix = crypto.randomBytes(3).toString('hex');
        hostUser = createUserRecord(
          `host_${suffix}`,
          `host_${suffix}@party.javamastery.local`,
          'Teacher Host',
          crypto.randomBytes(12).toString('hex'),
          'ROLE_USER',
          0,
          1
        );
      }
      comp.hostUserId = hostUser.id;
      if (!comp.hostTransferHash && suppliedKeyHash) {
        comp.hostTransferHash = suppliedKeyHash;
      }
      issuedHostToken = signJwt({ userId: hostUser.id, username: hostUser.username, role: hostUser.role });
      hostUserObj = serializeUser(hostUser);
      savePersistedState();
    }

    res.json({
      id: comp.id,
      roomCode: comp.roomCode,
      title: comp.title,
      status: comp.status,
      hostUserId: comp.hostUserId,
      ...(issuedHostToken ? { token: issuedHostToken, user: hostUserObj } : {}),
    });
  });

  app.post('/api/competitions/party', (req, res) => {
    const {
      title,
      topicId,
      difficulty,
      questionTimerSeconds,
      questionCount,
      hostNickname,
      hostCharacterId,
      hostPlays = true,
    } = req.body ?? {};

    const cleanTitle = String(title ?? '').trim().slice(0, 80);
    if (cleanTitle.length < 3) {
      res.status(400).json({ error: 'Quiz party title must be at least 3 characters' });
      return;
    }

    const topic = ALL_TOPICS.find((t) => t.id === topicId) ?? ALL_TOPICS[0];
    const cleanNick = String(hostNickname ?? '').replace(/[<>]/g, '').trim().slice(0, 28) || 'QuizMaster';
    const cleanChar = sanitizeCharacterId(hostCharacterId);

    // Reuse authenticated caller if present, otherwise mint a scoped party host session
    let hostUser: ServerUser | undefined;
    let issuedToken: string | undefined;
    const header = req.headers.authorization;
    if (header && header.startsWith('Bearer ')) {
      const claims = verifyJwt(header.slice(7));
      if (claims && typeof claims.userId === 'number') {
        hostUser = usersById.get(claims.userId);
      }
    }
    if (!hostUser) {
      const suffix = crypto.randomBytes(3).toString('hex');
      hostUser = createUserRecord(
        `party_${suffix}`,
        `party_${suffix}@party.javamastery.local`,
        cleanNick,
        crypto.randomBytes(12).toString('hex'),
        'ROLE_USER',
        0,
        1
      );
      issuedToken = signJwt({ userId: hostUser.id, username: hostUser.username, role: hostUser.role });
    }

    const qCount = Math.min(10, Math.max(3, Number(questionCount) || 5));
    const roomCode = `JM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const participants = new Map<number, ServerCompetitionParticipant>();
    if (hostPlays !== false) {
      participants.set(hostUser.id, {
        userId: hostUser.id,
        username: hostUser.username,
        fullName: hostUser.fullName,
        nickname: cleanNick,
        characterId: cleanChar,
        joinedAtMs: Date.now(),
        currentScore: 0,
        correctCount: 0,
        totalResponseMs: 0,
      });
    }

    const comp: ServerCompetition = {
      id: nextCompId++,
      roomCode,
      title: cleanTitle,
      topicCategory:
        topic.courseSlug === 'core-java'
          ? 'Core Java'
          : topic.courseSlug === 'advanced-java'
            ? 'Advanced Java'
            : topic.courseSlug === 'sql'
              ? 'SQL & MySQL'
              : 'React JS',
      topicId: topic.id,
      difficulty: difficulty === 'EASY' || difficulty === 'HARD' ? difficulty : 'MEDIUM',
      status: 'UPCOMING',
      questionTimerSeconds: Math.min(45, Math.max(10, Number(questionTimerSeconds) || 18)),
      maxParticipants: 100,
      hostUserId: hostUser.id,
      scheduledStart: new Date().toISOString(),
      questions: pickQuestionsForTopic(topic.id, qCount),
      participants,
      submissions: new Set(),
      activeQuestionIndex: -1,
      activeQuestionStartedAtMs: 0,
      activeQuestionClosesAtMs: 0,
      results: [],
    };
    competitionsById.set(comp.id, comp);
    savePersistedState();

    res.status(201).json({
      id: comp.id,
      roomCode: comp.roomCode,
      title: comp.title,
      topicId: comp.topicId,
      difficulty: comp.difficulty,
      questionTimerSeconds: comp.questionTimerSeconds,
      totalQuestions: comp.questions.length,
      hostUserId: hostUser.id,
      ...(issuedToken ? { token: issuedToken, user: serializeUser(hostUser) } : {}),
    });
  });

  app.get('/api/competitions/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    const rawParam = String(req.params.id ?? '').trim();
    const numId = Number(rawParam);
    const comp =
      Number.isFinite(numId) && numId > 0
        ? competitionsById.get(numId)
        : Array.from(competitionsById.values()).find((c) => c.roomCode === rawParam.toUpperCase());
    if (!comp) {
      res.status(404).json({ error: 'Competition not found' });
      return;
    }
    const uidParam = Number(req.query.uid);
    if (Number.isFinite(uidParam) && uidParam > 0 && comp.participants.has(uidParam)) {
      markParticipantHeartbeat(comp.id, uidParam);
    } else {
      const header = req.headers.authorization;
      if (header && header.startsWith('Bearer ')) {
        const claims = verifyJwt(header.slice(7));
        if (claims && typeof claims.userId === 'number' && comp.participants.has(claims.userId)) {
          markParticipantHeartbeat(comp.id, claims.userId);
        }
      }
    }

    const activeQ =
      comp.status === 'LIVE' && comp.activeQuestionIndex >= 0 && comp.activeQuestionIndex < comp.questions.length
        ? comp.questions[comp.activeQuestionIndex]
        : null;
    res.json({
      id: comp.id,
      roomCode: comp.roomCode,
      title: comp.title,
      topicId: comp.topicId,
      topicCategory: comp.topicCategory,
      difficulty: comp.difficulty,
      status: comp.status,
      questionTimerSeconds: comp.questionTimerSeconds,
      maxParticipants: comp.maxParticipants,
      hostUserId: comp.hostUserId,
      totalQuestions: comp.questions.length,
      endedAt: comp.endedAt ?? null,
      leaderboard: computeCompetitionLeaderboard(comp),
      results: comp.results,
      revealedAnswer:
        activeQ && comp.lastRevealedAnswer && comp.lastRevealedAnswer.questionId === activeQ.id
          ? {
              correctOptionId: comp.lastRevealedAnswer.correctOptionId,
              explanation: comp.lastRevealedAnswer.explanation,
            }
          : null,
      activeQuestion: activeQ
        ? {
            questionIndex: comp.activeQuestionIndex + 1,
            totalQuestions: comp.questions.length,
            question: {
              id: activeQ.id,
              prompt: activeQ.prompt,
              codeSnippet: activeQ.codeSnippet,
              difficulty: activeQ.difficulty,
              options: activeQ.options,
            },
            closesAtEpochMs: comp.activeQuestionClosesAtMs,
          }
        : null,
    });
  });

  function normalizeParticipantNickname(raw: string): string {
    return raw.trim().replace(/\s+/g, ' ').toLowerCase();
  }

  app.post('/api/competitions/:id/guest-join', (req, res) => {
    const comp = competitionsById.get(Number(req.params.id));
    if (!comp) {
      res.status(404).json({ error: 'Quiz room not found' });
      return;
    }
    if (comp.status === 'ENDED') {
      res.status(400).json({ error: 'This quiz has ended. Please join using a new link generated by your teacher.' });
      return;
    }

    const cleanNick = String(req.body?.nickname ?? '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 28);
    if (cleanNick.length < 2) {
      res.status(400).json({ error: 'Pick a funny nickname (at least 2 characters)' });
      return;
    }
    const cleanChar = sanitizeCharacterId(req.body?.characterId);

    let user: ServerUser | undefined;
    let issuedToken: string | undefined;
    const header = req.headers.authorization;
    if (header && header.startsWith('Bearer ')) {
      const claims = verifyJwt(header.slice(7));
      if (claims && typeof claims.userId === 'number') {
        user = usersById.get(claims.userId);
      }
    }

    const normalizedNick = normalizeParticipantNickname(cleanNick);
    const duplicateHolder = Array.from(comp.participants.values()).find(
      (p) => normalizeParticipantNickname(p.nickname || p.fullName) === normalizedNick && (!user || p.userId !== user.id)
    );
    if (duplicateHolder) {
      res.status(409).json({
        error: `The name "${cleanNick}" is already taken in this quiz room. Please choose a different name!`,
      });
      return;
    }

    if (!user) {
      const suffix = crypto.randomBytes(3).toString('hex');
      user = createUserRecord(
        `player_${suffix}`,
        `player_${suffix}@party.javamastery.local`,
        cleanNick,
        crypto.randomBytes(12).toString('hex'),
        'ROLE_USER',
        0,
        1
      );
      issuedToken = signJwt({ userId: user.id, username: user.username, role: user.role });
    }

    const existing = comp.participants.get(user.id);
    if (!existing && comp.participants.size >= comp.maxParticipants) {
      res.status(409).json({ error: 'Quiz room is full' });
      return;
    }

    const participant: ServerCompetitionParticipant = existing
      ? { ...existing, nickname: cleanNick, characterId: cleanChar }
      : {
          userId: user.id,
          username: user.username,
          fullName: user.fullName,
          nickname: cleanNick,
          characterId: cleanChar,
          joinedAtMs: Date.now(),
          currentScore: 0,
          correctCount: 0,
          totalResponseMs: 0,
        };

    comp.participants.set(user.id, participant);
    markParticipantHeartbeat(comp.id, user.id);
    savePersistedState();
    const leaderboard = computeCompetitionLeaderboard(comp);

    broadcastRoom(comp.id, {
      event: 'PARTICIPANT_JOINED',
      competitionId: comp.id,
      userId: user.id,
      nickname: participant.nickname,
      characterId: participant.characterId,
      participantCount: comp.participants.size,
      leaderboard,
    });

    res.json({
      joined: true,
      competitionId: comp.id,
      participant: {
        userId: user.id,
        nickname: participant.nickname,
        characterId: participant.characterId,
      },
      leaderboard,
      ...(issuedToken ? { token: issuedToken, user: serializeUser(user) } : {}),
    });
  });

  app.post('/api/competitions/:id/leave', requireAuth, (req: AuthedRequest, res) => {
    const comp = competitionsById.get(Number(req.params.id));
    if (!comp) {
      res.status(404).json({ error: 'Competition not found' });
      return;
    }
    const user = req.user!;
    const existing = comp.participants.get(user.id);
    if (!existing) {
      res.json({ left: true });
      return;
    }

    // Mark sockets belonging to this user as explicitly left so close handler won't double-announce
    const clients = roomSockets.get(comp.id);
    if (clients) {
      for (const s of clients) {
        const meta = socketIdentity.get(s);
        if (meta && meta.userId === user.id) {
          meta.explicitlyLeft = true;
        }
      }
    }

    if (comp.status === 'UPCOMING' || existing.currentScore === 0) {
      comp.participants.delete(user.id);
    }

    const leaderboard = computeCompetitionLeaderboard(comp);
    broadcastRoom(comp.id, {
      event: 'PARTICIPANT_LEFT',
      competitionId: comp.id,
      userId: user.id,
      nickname: existing.nickname || existing.fullName,
      characterId: existing.characterId || 'turbo-duck',
      participantCount: comp.participants.size,
      leaderboard,
    });

    res.json({ left: true, leaderboard });
  });

  app.post('/api/competitions/:id/start', requireAuth, (req: AuthedRequest, res) => {
    const comp = competitionsById.get(Number(req.params.id));
    if (!comp) {
      res.status(404).json({ error: 'Competition not found' });
      return;
    }
    const user = req.user!;
    if (user.id !== comp.hostUserId && !isAdminRole(user.role)) {
      res.status(403).json({ error: 'Only the quiz host or an admin can start this room' });
      return;
    }
    if (comp.status !== 'UPCOMING') {
      res.status(400).json({ error: 'Competition already started or ended' });
      return;
    }
    comp.status = 'LIVE';
    broadcastRoom(comp.id, { event: 'COMPETITION_STARTED', competitionId: comp.id, totalQuestions: comp.questions.length });
    advanceCompetitionQuestion(comp, 0);
    savePersistedState();
    res.json({ started: true });
  });

  app.post('/api/competitions/:id/end', requireAuth, (req: AuthedRequest, res) => {
    const comp = competitionsById.get(Number(req.params.id));
    if (!comp) {
      res.status(404).json({ error: 'Competition not found' });
      return;
    }
    const user = req.user!;
    if (user.id !== comp.hostUserId && !isAdminRole(user.role)) {
      res.status(403).json({ error: 'Only the quiz host or an admin can end this room' });
      return;
    }
    finishCompetition(comp);
    res.json({ ended: true, results: comp.results });
  });

  app.post('/api/competitions/:id/reattempt', requireAuth, (req: AuthedRequest, res) => {
    const comp = competitionsById.get(Number(req.params.id));
    if (!comp) {
      res.status(404).json({ error: 'Competition not found' });
      return;
    }
    if (comp.status === 'ENDED') {
      res.status(400).json({
        error: 'This quiz has ended and cannot be reopened. Generate a new quiz link so students can join the next round.',
      });
      return;
    }
    const user = req.user!;
    if (user.id !== comp.hostUserId && !isAdminRole(user.role)) {
      res.status(403).json({ error: 'Only the quiz host or an admin can reset this room' });
      return;
    }
    if (comp.timerHandle) clearTimeout(comp.timerHandle);

    comp.status = 'UPCOMING';
    comp.endedAt = undefined;
    comp.activeQuestionIndex = -1;
    comp.activeQuestionStartedAtMs = 0;
    comp.activeQuestionClosesAtMs = 0;
    comp.results = [];
    comp.submissions.clear();
    comp.questions = pickQuestionsForTopic(comp.topicId, comp.questions.length || 5);

    for (const participant of comp.participants.values()) {
      participant.currentScore = 0;
      participant.correctCount = 0;
      participant.totalResponseMs = 0;
    }

    const leaderboard = computeCompetitionLeaderboard(comp);
    broadcastRoom(comp.id, {
      event: 'COMPETITION_REOPENED',
      competitionId: comp.id,
      status: comp.status,
      totalQuestions: comp.questions.length,
      leaderboard,
    });
    savePersistedState();

    res.json({
      reopened: true,
      id: comp.id,
      status: comp.status,
      totalQuestions: comp.questions.length,
      leaderboard,
    });
  });

  app.post('/api/competitions/:id/rematch', requireAuth, (req: AuthedRequest, res) => {
    const source = competitionsById.get(Number(req.params.id));
    if (!source) {
      res.status(404).json({ error: 'Competition not found' });
      return;
    }

    const caller = req.user!;
    if (caller.id !== source.hostUserId && !isAdminRole(caller.role)) {
      res.status(403).json({ error: 'Only the teacher host can generate a new quiz link after a quiz ends.' });
      return;
    }

    const existingParticipant = source.participants.get(caller.id);
    const cleanNick =
      String(req.body?.nickname ?? existingParticipant?.nickname ?? caller.fullName ?? '')
        .replace(/[<>]/g, '')
        .trim()
        .slice(0, 28) || 'TeacherHost';
    const cleanChar = sanitizeCharacterId(req.body?.characterId ?? existingParticipant?.characterId);

    const roomCode = `JM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const participants = new Map<number, ServerCompetitionParticipant>();
    if (existingParticipant) {
      participants.set(caller.id, {
        userId: caller.id,
        username: caller.username,
        fullName: caller.fullName,
        nickname: cleanNick,
        characterId: cleanChar,
        joinedAtMs: Date.now(),
        currentScore: 0,
        correctCount: 0,
        totalResponseMs: 0,
      });
    }

    const baseTitle = source.title.replace(/\s*\(New Round\)$/i, '').replace(/\s*\(Reattempt\)$/i, '');
    const comp: ServerCompetition = {
      id: nextCompId++,
      roomCode,
      title: `${baseTitle} (New Round)`,
      topicCategory: source.topicCategory,
      topicId: source.topicId,
      difficulty: source.difficulty,
      status: 'UPCOMING',
      questionTimerSeconds: source.questionTimerSeconds,
      maxParticipants: source.maxParticipants,
      hostUserId: caller.id,
      scheduledStart: new Date().toISOString(),
      questions: pickQuestionsForTopic(source.topicId, source.questions.length || 5),
      participants,
      submissions: new Set(),
      activeQuestionIndex: -1,
      activeQuestionStartedAtMs: 0,
      activeQuestionClosesAtMs: 0,
      results: [],
    };
    competitionsById.set(comp.id, comp);
    savePersistedState();

    res.status(201).json({
      id: comp.id,
      roomCode: comp.roomCode,
      title: comp.title,
      topicId: comp.topicId,
      difficulty: comp.difficulty,
      questionTimerSeconds: comp.questionTimerSeconds,
      totalQuestions: comp.questions.length,
      hostUserId: caller.id,
    });
  });

  app.post('/api/competitions/:id/join', requireAuth, (req: AuthedRequest, res) => {
    const comp = competitionsById.get(Number(req.params.id));
    if (!comp) {
      res.status(404).json({ error: 'Competition not found' });
      return;
    }
    if (comp.status === 'ENDED') {
      res.status(400).json({ error: 'This quiz has ended. Please join using a new link generated by your teacher.' });
      return;
    }
    const user = req.user!;
    const cleanNick =
      String(req.body?.nickname ?? user.fullName)
        .replace(/[<>]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 28) || user.fullName;
    const cleanChar = sanitizeCharacterId(req.body?.characterId);
    const normalizedNick = normalizeParticipantNickname(cleanNick);
    const duplicateHolder = Array.from(comp.participants.values()).find(
      (p) => normalizeParticipantNickname(p.nickname || p.fullName) === normalizedNick && p.userId !== user.id
    );
    if (duplicateHolder) {
      res.status(409).json({
        error: `The name "${cleanNick}" is already taken in this quiz room. Please choose a different name!`,
      });
      return;
    }
    if (!comp.participants.has(user.id)) {
      if (comp.participants.size >= comp.maxParticipants) {
        res.status(409).json({ error: 'Competition room is full' });
        return;
      }
      comp.participants.set(user.id, {
        userId: user.id,
        username: user.username,
        fullName: user.fullName,
        nickname: cleanNick,
        characterId: cleanChar,
        joinedAtMs: Date.now(),
        currentScore: 0,
        correctCount: 0,
        totalResponseMs: 0,
      });
      savePersistedState();
      broadcastRoom(comp.id, {
        event: 'PARTICIPANT_JOINED',
        competitionId: comp.id,
        userId: user.id,
        nickname: cleanNick,
        characterId: cleanChar,
        participantCount: comp.participants.size,
        leaderboard: computeCompetitionLeaderboard(comp),
      });
    }
    res.json({ joined: true, competitionId: comp.id, leaderboard: computeCompetitionLeaderboard(comp) });
  });

  app.post('/api/competitions/join-by-code', requireAuth, (req: AuthedRequest, res) => {
    const code = String(req.body?.roomCode ?? '').trim().toUpperCase();
    const comp = Array.from(competitionsById.values()).find((c) => c.roomCode === code);
    if (!comp) {
      res.status(404).json({ error: `No competition room found for code ${code}` });
      return;
    }
    if (comp.status === 'ENDED') {
      res.status(400).json({ error: 'This quiz has ended. Please join using a new link generated by your teacher.' });
      return;
    }
    const user = req.user!;
    const cleanNick = user.fullName.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 28) || user.username;
    const normalizedNick = normalizeParticipantNickname(cleanNick);
    const duplicateHolder = Array.from(comp.participants.values()).find(
      (p) => normalizeParticipantNickname(p.nickname || p.fullName) === normalizedNick && p.userId !== user.id
    );
    if (duplicateHolder) {
      res.status(409).json({
        error: `The name "${cleanNick}" is already taken in this quiz room. Please use a different name!`,
      });
      return;
    }
    if (!comp.participants.has(user.id)) {
      comp.participants.set(user.id, {
        userId: user.id,
        username: user.username,
        fullName: user.fullName,
        nickname: cleanNick,
        characterId: 'turbo-duck',
        joinedAtMs: Date.now(),
        currentScore: 0,
        correctCount: 0,
        totalResponseMs: 0,
      });
      broadcastRoom(comp.id, {
        event: 'PARTICIPANT_JOINED',
        competitionId: comp.id,
        userId: user.id,
        nickname: user.fullName,
        characterId: 'turbo-duck',
        participantCount: comp.participants.size,
        leaderboard: computeCompetitionLeaderboard(comp),
      });
    }
    markParticipantHeartbeat(comp.id, user.id);
    res.json({ competitionId: comp.id, roomCode: comp.roomCode });
  });

  app.post('/api/competitions/:id/submit', requireAuth, (req: AuthedRequest, res) => {
    const comp = competitionsById.get(Number(req.params.id));
    if (!comp) {
      res.status(404).json({ error: 'Competition not found' });
      return;
    }
    markParticipantHeartbeat(comp.id, req.user!.id);
    const { questionId, selectedOptionId } = req.body ?? {};
    try {
      const result = processArenaSubmission(comp, req.user!, String(questionId), String(selectedOptionId));
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Admin Competition & Content Management
  app.post('/api/admin/competitions', requireAuth, requireAdmin, requireLiveAdminMutation, (req: AuthedRequest, res) => {
    const { title, topicId, difficulty, questionTimerSeconds, maxParticipants } = req.body ?? {};
    const topic = ALL_TOPICS.find((t) => t.id === topicId) ?? ALL_TOPICS[0];
    if (!title || String(title).trim().length < 3) {
      res.status(400).json({ error: 'Competition title is required' });
      return;
    }
    const roomCode = `JM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const comp: ServerCompetition = {
      id: nextCompId++,
      roomCode,
      title: String(title).trim(),
      topicCategory: topic.courseSlug === 'core-java' ? 'Core Java' : topic.courseSlug === 'advanced-java' ? 'Advanced Java' : topic.courseSlug === 'sql' ? 'SQL & MySQL' : 'React JS',
      topicId: topic.id,
      difficulty: difficulty === 'EASY' || difficulty === 'HARD' ? difficulty : 'MEDIUM',
      status: 'UPCOMING',
      questionTimerSeconds: Math.min(45, Math.max(10, Number(questionTimerSeconds) || 18)),
      maxParticipants: Math.min(500, Math.max(2, Number(maxParticipants) || 50)),
      scheduledStart: new Date().toISOString(),
      questions: pickQuestionsForTopic(topic.id, 5),
      participants: new Map(),
      submissions: new Set(),
      activeQuestionIndex: -1,
      activeQuestionStartedAtMs: 0,
      activeQuestionClosesAtMs: 0,
      results: [],
    };
    competitionsById.set(comp.id, comp);
    savePersistedState();
    res.status(201).json({ id: comp.id, roomCode: comp.roomCode, title: comp.title });
  });

  app.post('/api/admin/competitions/:id/start', requireAuth, requireAdmin, requireLiveAdminMutation, (req, res) => {
    const comp = competitionsById.get(Number(req.params.id));
    if (!comp) {
      res.status(404).json({ error: 'Competition not found' });
      return;
    }
    if (comp.status !== 'UPCOMING') {
      res.status(400).json({ error: 'Competition already started or ended' });
      return;
    }
    comp.status = 'LIVE';
    broadcastRoom(comp.id, { event: 'COMPETITION_STARTED', competitionId: comp.id, totalQuestions: comp.questions.length });
    advanceCompetitionQuestion(comp, 0);
    savePersistedState();
    res.json({ started: true });
  });

  app.post('/api/admin/competitions/:id/end', requireAuth, requireAdmin, requireLiveAdminMutation, (req, res) => {
    const comp = competitionsById.get(Number(req.params.id));
    if (!comp) {
      res.status(404).json({ error: 'Competition not found' });
      return;
    }
    finishCompetition(comp);
    res.json({ ended: true, results: comp.results });
  });

  app.get('/api/admin/overview', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
    const canSeeEmails = isSuperAdminRole(req.user!.role);
    res.json({
      stats: {
        totalStudents: usersById.size,
        totalTutorials: ALL_TOPICS.length,
        totalQuizzes: ALL_TOPICS.length,
        totalCompetitions: competitionsById.size,
        totalProjects: DEVSPACE_PROJECTS.length,
        totalQuizAttempts: quizAttempts.length,
      },
      users: Array.from(usersById.values()).map((u) => serializeUser(u, { includeEmail: canSeeEmails })),
      recentAttempts: quizAttempts.slice(0, 20),
    });
  });

  app.post('/api/admin/questions', requireAuth, requireAdmin, requireLiveAdminMutation, (req, res) => {
    const { topicId, prompt, difficulty, optionA, optionB, optionC, optionD, correctLabel, explanation } = req.body ?? {};
    const topic = ALL_TOPICS.find((t) => t.id === topicId);
    if (!topic || !prompt || !optionA || !optionB || !optionC || !optionD) {
      res.status(400).json({ error: 'Topic, prompt, and all 4 options are required' });
      return;
    }
    const list = customQuestionsByTopic.get(topic.id) ?? [];
    const qId = `${topic.id}-custom-${Date.now()}`;
    const labelMap: Record<'A' | 'B' | 'C' | 'D', string> = {
      A: `${qId}-a`,
      B: `${qId}-b`,
      C: `${qId}-c`,
      D: `${qId}-d`,
    };
    const safeLabel = (['A', 'B', 'C', 'D'].includes(String(correctLabel)) ? String(correctLabel) : 'A') as 'A' | 'B' | 'C' | 'D';
    const q: InternalQuizQuestion = {
      id: qId,
      prompt: String(prompt).trim(),
      difficulty: difficulty === 'EASY' || difficulty === 'HARD' ? difficulty : 'MEDIUM',
      options: [
        { id: labelMap.A, label: 'A', text: String(optionA).trim() },
        { id: labelMap.B, label: 'B', text: String(optionB).trim() },
        { id: labelMap.C, label: 'C', text: String(optionC).trim() },
        { id: labelMap.D, label: 'D', text: String(optionD).trim() },
      ],
      correctOptionId: labelMap[safeLabel],
      explanation: String(explanation || 'Verified by JavaMastery Admin.'),
    };
    list.push(q);
    customQuestionsByTopic.set(topic.id, list);
    res.status(201).json({ added: true, questionId: qId });
  });

  app.patch('/api/admin/topics/:topicId', requireAuth, requireAdmin, requireLiveAdminMutation, (req, res) => {
    const topic = ALL_TOPICS.find((t) => t.id === req.params.topicId);
    if (!topic) {
      res.status(404).json({ error: 'Topic not found' });
      return;
    }
    const { title, introduction, difficulty } = req.body ?? {};
    customTopicOverrides.set(topic.id, {
      title: title ? String(title).trim() : topic.title,
      introduction: introduction ? String(introduction).trim() : topic.introduction,
      difficulty: difficulty === 'BEGINNER' || difficulty === 'INTERMEDIATE' || difficulty === 'ADVANCED' ? difficulty : topic.difficulty,
    });
    res.json({ updated: true });
  });

  // --- Assignment File/Folder Submissions, Review, Resubmissions & Student Records Matrix ---
  function sanitizeSubmissionPath(rawPath: string, fallbackName: string): string {
    const cleaned = String(rawPath || fallbackName || 'submission.txt')
      .replace(/\\/g, '/')
      .split('/')
      .filter((seg) => seg && seg !== '.' && seg !== '..')
      .join('/');
    return cleaned || 'submission.txt';
  }

  function sanitizeSubmissionFiles(rawFiles: unknown): { files: ServerAssignmentFileItem[]; error?: string } {
    if (!Array.isArray(rawFiles) || rawFiles.length === 0) {
      return { files: [], error: 'Attach at least one file or folder to submit the assignment.' };
    }
    if (rawFiles.length > 80) {
      return { files: [], error: 'Maximum 80 files allowed per assignment submission.' };
    }
    const normalized: ServerAssignmentFileItem[] = [];
    let totalBytes = 0;
    for (let i = 0; i < rawFiles.length; i++) {
      const f = rawFiles[i] as Record<string, unknown>;
      if (!f || typeof f !== 'object') continue;
      const rawName = String(f.name ?? `file-${i + 1}.txt`).trim();
      const safeName = path.basename(rawName.replace(/\\/g, '/')) || `file-${i + 1}.txt`;
      const relPath = sanitizeSubmissionPath(String(f.relativePath ?? safeName), safeName);
      const isBinary = Boolean(f.isBinary);
      const content = typeof f.content === 'string' ? f.content : '';
      const approxBytes = isBinary ? Math.floor((content.length * 3) / 4) : Buffer.byteLength(content, 'utf8');
      totalBytes += approxBytes;
      if (totalBytes > 15 * 1024 * 1024) {
        return { files: [], error: 'Total submission size exceeds the 15 MB limit.' };
      }
      normalized.push({
        id: `file-${Date.now()}-${i}-${crypto.randomBytes(3).toString('hex')}`,
        name: safeName,
        relativePath: relPath,
        mimeType: String(f.mimeType || (isBinary ? 'application/octet-stream' : 'text/plain')),
        sizeBytes: typeof f.sizeBytes === 'number' && f.sizeBytes >= 0 ? f.sizeBytes : approxBytes,
        isBinary,
        content,
      });
    }
    if (normalized.length === 0) {
      return { files: [], error: 'Attach at least one valid file to submit.' };
    }
    return { files: normalized };
  }

  app.get('/api/student/assignments/submissions', requireAuth, (req: AuthedRequest, res) => {
    const uid = req.user!.id;
    const mine = assignmentSubmissions
      .filter((s) => s.studentUserId === uid)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    res.json(mine);
  });

  app.post('/api/student/assignments/:assignmentId/submit', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const assignmentId = String(req.params.assignmentId ?? '').trim();
    const assignment = PROGRAMMING_ASSIGNMENTS.find((a) => a.id === assignmentId);
    if (!assignment) {
      res.status(404).json({ error: 'Assignment not found' });
      return;
    }

    const { files: rawFiles, notes, folderName } = req.body ?? {};
    const parsed = sanitizeSubmissionFiles(rawFiles);
    if (parsed.error) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    const cleanNotes = String(notes ?? '').trim().slice(0, 2000);
    const cleanFolder = folderName ? String(folderName).trim().slice(0, 120) : undefined;
    const nowIso = new Date().toISOString();

    const existing = assignmentSubmissions.find(
      (s) => s.studentUserId === user.id && s.assignmentId === assignment.id
    );

    let savedSubmission: ServerAssignmentSubmission;
    if (existing) {
      existing.history.unshift({
        attemptNumber: existing.attemptNumber,
        submittedAt: existing.submittedAt,
        notes: existing.notes,
        fileCount: existing.files.length,
        folderName: existing.folderName,
        statusAtClose: existing.status,
        facultyFeedback: existing.facultyFeedback,
        reviewedByName: existing.reviewedByName,
        reviewedAt: existing.reviewedAt,
      });
      existing.attemptNumber += 1;
      existing.status = 'SUBMITTED';
      existing.notes = cleanNotes;
      existing.folderName = cleanFolder;
      existing.files = parsed.files;
      existing.facultyFeedback = undefined;
      existing.gradeLabel = undefined;
      existing.reviewedByUserId = undefined;
      existing.reviewedByName = undefined;
      existing.reviewedByRole = undefined;
      existing.reviewedAt = undefined;
      existing.submittedAt = nowIso;
      existing.updatedAt = nowIso;
      existing.studentFullName = user.fullName;
      existing.studentUsername = user.username;
      existing.studentEmail = user.email;
      savedSubmission = existing;
    } else {
      savedSubmission = {
        id: nextSubmissionId++,
        assignmentId: assignment.id,
        assignmentTitle: assignment.title,
        courseSlug: assignment.courseSlug,
        studentUserId: user.id,
        studentUsername: user.username,
        studentFullName: user.fullName,
        studentEmail: user.email,
        status: 'SUBMITTED',
        attemptNumber: 1,
        notes: cleanNotes,
        folderName: cleanFolder,
        files: parsed.files,
        submittedAt: nowIso,
        updatedAt: nowIso,
        history: [],
      };
      assignmentSubmissions.unshift(savedSubmission);
    }

    const xpAwarded = awardXpIdempotent(user, 'ASSIGNMENT_SUBMIT', assignment.id, 30);
    savePersistedState();
    res.status(201).json({
      submission: savedSubmission,
      xpAwarded,
      user: serializeUser(user),
    });
  });

  app.get('/api/assignments/submissions/:id/files/:fileId/download', requireAuth, (req: AuthedRequest, res) => {
    const subId = Number(req.params.id);
    const fileId = String(req.params.fileId ?? '');
    const sub = assignmentSubmissions.find((s) => s.id === subId);
    if (!sub) {
      res.status(404).json({ error: 'Submission not found' });
      return;
    }
    const actor = req.user!;
    if (sub.studentUserId !== actor.id && !isAdminRole(actor.role)) {
      res.status(403).json({ error: 'You do not have permission to download files from this submission' });
      return;
    }
    const file = sub.files.find((f) => f.id === fileId);
    if (!file) {
      res.status(404).json({ error: 'File not found in submission' });
      return;
    }
    const safeFilename = path.basename(file.name).replace(/[^a-zA-Z0-9._-]/g, '_');
    const buf = file.isBinary ? Buffer.from(file.content, 'base64') : Buffer.from(file.content, 'utf8');
    res.setHeader('Content-Type', file.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
    res.send(buf);
  });

  app.get('/api/admin/assignments/records', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
    const canSeeEmails = isSuperAdminRole(req.user!.role);
    const assignmentsCatalog = PROGRAMMING_ASSIGNMENTS.map((a) => ({
      id: a.id,
      title: a.title,
      courseSlug: a.courseSlug,
      difficulty: a.difficulty,
    }));

    const studentAccounts = Array.from(usersById.values())
      .filter((u) => normalizeRole(u.role) === 'ROLE_USER')
      .sort((a, b) => a.fullName.localeCompare(b.fullName));

    const students = studentAccounts.map((student) => {
      const byAssignment: Record<string, any> = {};
      let submittedCount = 0;
      let approvedCount = 0;
      let needsResubmissionCount = 0;
      let pendingCount = 0;

      for (const a of assignmentsCatalog) {
        const sub = assignmentSubmissions.find(
          (s) => s.studentUserId === student.id && s.assignmentId === a.id
        );
        if (sub) {
          submittedCount++;
          if (sub.status === 'APPROVED') approvedCount++;
          else if (sub.status === 'NEEDS_RESUBMISSION') needsResubmissionCount++;
          else pendingCount++;
          byAssignment[a.id] = {
            status: sub.status,
            submissionId: sub.id,
            attemptNumber: sub.attemptNumber,
            fileCount: sub.files.length,
            submittedAt: sub.submittedAt,
            updatedAt: sub.updatedAt,
            reviewedAt: sub.reviewedAt,
            facultyFeedback: sub.facultyFeedback,
            gradeLabel: sub.gradeLabel,
          };
        } else {
          byAssignment[a.id] = { status: 'NOT_SUBMITTED' };
        }
      }

      const certsForStudent = studentCertificates.filter((c) => c.studentUserId === student.id);
      return {
        studentUserId: student.id,
        fullName: student.fullName,
        username: student.username,
        email: canSeeEmails ? student.email : 'Hidden (Super Admin only)',
        planTier: student.planTier ?? 'FREE',
        currentLevel: student.currentLevel,
        xpPoints: student.xpPoints,
        submittedCount,
        approvedCount,
        needsResubmissionCount,
        pendingCount,
        notSubmittedCount: Math.max(0, assignmentsCatalog.length - submittedCount),
        totalAssignments: assignmentsCatalog.length,
        certificatesCount: certsForStudent.length,
        byAssignment,
      };
    });

    const safeSubmissions = assignmentSubmissions
      .slice()
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .map((s) => (canSeeEmails ? s : { ...s, studentEmail: 'Hidden (Super Admin only)' }));

    const safeCertificates = studentCertificates
      .slice()
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .map((c) => (canSeeEmails ? c : { ...c, studentEmail: 'Hidden (Super Admin only)' }));

    res.json({
      assignments: assignmentsCatalog,
      students,
      submissions: safeSubmissions,
      certificates: safeCertificates,
    });
  });

  app.get('/api/admin/assignments/submissions/:id', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
    const sub = assignmentSubmissions.find((s) => s.id === Number(req.params.id));
    if (!sub) {
      res.status(404).json({ error: 'Submission not found' });
      return;
    }
    const canSeeEmails = isSuperAdminRole(req.user!.role);
    res.json(canSeeEmails ? sub : { ...sub, studentEmail: 'Hidden (Super Admin only)' });
  });

  app.patch('/api/admin/assignments/submissions/:id/review', requireAuth, requireAdmin, requireLiveAdminMutation, (req: AuthedRequest, res) => {
    const sub = assignmentSubmissions.find((s) => s.id === Number(req.params.id));
    if (!sub) {
      res.status(404).json({ error: 'Submission not found' });
      return;
    }
    const { status, feedback, gradeLabel } = req.body ?? {};
    if (status !== 'APPROVED' && status !== 'NEEDS_RESUBMISSION') {
      res.status(400).json({ error: 'Review status must be APPROVED or NEEDS_RESUBMISSION' });
      return;
    }
    const cleanFeedback = String(feedback ?? '').trim().slice(0, 2000);
    if (status === 'NEEDS_RESUBMISSION' && cleanFeedback.length < 3) {
      res.status(400).json({ error: 'Please provide feedback explaining what needs to be fixed before requesting resubmission.' });
      return;
    }

    const actor = req.user!;
    const nowIso = new Date().toISOString();
    sub.status = status;
    sub.facultyFeedback = cleanFeedback || (status === 'APPROVED' ? 'Approved by Faculty.' : undefined);
    sub.gradeLabel = gradeLabel
      ? String(gradeLabel).trim().slice(0, 60)
      : status === 'NEEDS_RESUBMISSION'
        ? undefined
        : sub.gradeLabel;
    sub.reviewedByUserId = actor.id;
    sub.reviewedByName = actor.fullName;
    sub.reviewedByRole = actor.role;
    sub.reviewedAt = nowIso;
    sub.updatedAt = nowIso;

    if (status === 'APPROVED') {
      const student = usersById.get(sub.studentUserId);
      if (student) {
        awardXpIdempotent(student, 'ASSIGNMENT_APPROVED', sub.assignmentId, 50);
      }
    }

    savePersistedState();
    res.json({ submission: sub });
  });

  // --- Certificates (Issued, Edited, Viewed by Faculty & Super Admin; Viewed/Downloaded by Students) ---
  app.get('/api/student/certificates', requireAuth, (req: AuthedRequest, res) => {
    const uid = req.user!.id;
    const mine = studentCertificates
      .filter((c) => c.studentUserId === uid)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    res.json(mine);
  });

  app.get('/api/admin/certificates', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
    const canSeeEmails = isSuperAdminRole(req.user!.role);
    const list = studentCertificates
      .slice()
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .map((c) => (canSeeEmails ? c : { ...c, studentEmail: 'Hidden (Super Admin only)' }));
    res.json(list);
  });

  app.post('/api/admin/certificates', requireAuth, requireAdmin, requireLiveAdminMutation, (req: AuthedRequest, res) => {
    const actor = req.user!;
    const {
      studentUserId,
      recipientName,
      certificateHeading,
      bannerTitle,
      contextLine,
      programTitle,
      gradeOrScore,
      organizerLine,
      signatureLabel,
      issueDate,
      remarks,
    } = req.body ?? {};

    const student = usersById.get(Number(studentUserId));
    if (!student) {
      res.status(404).json({ error: 'Selected student account was not found' });
      return;
    }

    const nowIso = new Date().toISOString();
    const certId = nextCertificateId++;
    const code = `JM-CERT-${new Date().getFullYear()}-${String(certId).padStart(4, '0')}`;
    const cert: ServerStudentCertificate = {
      id: certId,
      certificateCode: code,
      studentUserId: student.id,
      recipientName: String(recipientName ?? student.fullName).trim() || student.fullName,
      studentUsername: student.username,
      studentEmail: student.email,
      certificateHeading: String(certificateHeading ?? 'CERTIFICATE OF COMPLETION').trim() || 'CERTIFICATE OF COMPLETION',
      bannerTitle: String(bannerTitle ?? 'JAVA MASTERY GRADUATE').trim() || 'JAVA MASTERY GRADUATE',
      contextLine:
        String(contextLine ?? 'for successfully completing required assignments and assessments in').trim() ||
        'for successfully completing required assignments and assessments in',
      programTitle:
        String(programTitle ?? 'FULL-STACK JAVA & SPRING BOOT PROGRAM').trim() ||
        'FULL-STACK JAVA & SPRING BOOT PROGRAM',
      gradeOrScore: String(gradeOrScore ?? 'With Distinction · Grade A+').trim(),
      organizerLine:
        String(organizerLine ?? `Issued by ${actor.fullName} · JavaMastery Academy`).trim() ||
        `Issued by ${actor.fullName}`,
      signatureLabel: String(signatureLabel ?? 'Faculty / Program Director').trim() || 'Faculty / Program Director',
      issueDate: String(issueDate ?? nowIso.slice(0, 10)).trim() || nowIso.slice(0, 10),
      remarks: remarks ? String(remarks).trim().slice(0, 500) : undefined,
      issuedByUserId: actor.id,
      issuedByName: actor.fullName,
      issuedByRole: actor.role,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    studentCertificates.unshift(cert);
    savePersistedState();
    res.status(201).json({ certificate: cert });
  });

  app.patch('/api/admin/certificates/:id', requireAuth, requireAdmin, requireLiveAdminMutation, (req: AuthedRequest, res) => {
    const cert = studentCertificates.find((c) => c.id === Number(req.params.id));
    if (!cert) {
      res.status(404).json({ error: 'Certificate not found' });
      return;
    }
    const actor = req.user!;
    const body = req.body ?? {};
    if (typeof body.recipientName === 'string' && body.recipientName.trim()) {
      cert.recipientName = body.recipientName.trim().slice(0, 100);
    }
    if (typeof body.certificateHeading === 'string' && body.certificateHeading.trim()) {
      cert.certificateHeading = body.certificateHeading.trim().slice(0, 80);
    }
    if (typeof body.bannerTitle === 'string' && body.bannerTitle.trim()) {
      cert.bannerTitle = body.bannerTitle.trim().slice(0, 60);
    }
    if (typeof body.contextLine === 'string' && body.contextLine.trim()) {
      cert.contextLine = body.contextLine.trim().slice(0, 160);
    }
    if (typeof body.programTitle === 'string' && body.programTitle.trim()) {
      cert.programTitle = body.programTitle.trim().slice(0, 120);
    }
    if (typeof body.gradeOrScore === 'string') {
      cert.gradeOrScore = body.gradeOrScore.trim().slice(0, 80);
    }
    if (typeof body.organizerLine === 'string' && body.organizerLine.trim()) {
      cert.organizerLine = body.organizerLine.trim().slice(0, 120);
    }
    if (typeof body.signatureLabel === 'string' && body.signatureLabel.trim()) {
      cert.signatureLabel = body.signatureLabel.trim().slice(0, 80);
    }
    if (typeof body.issueDate === 'string' && body.issueDate.trim()) {
      cert.issueDate = body.issueDate.trim().slice(0, 40);
    }
    if (typeof body.remarks === 'string') {
      cert.remarks = body.remarks.trim().slice(0, 500) || undefined;
    }
    cert.issuedByUserId = actor.id;
    cert.issuedByName = actor.fullName;
    cert.issuedByRole = actor.role;
    cert.updatedAt = new Date().toISOString();

    savePersistedState();
    res.json({ certificate: cert });
  });

  app.delete('/api/admin/certificates/:id', requireAuth, requireAdmin, requireLiveAdminMutation, (req, res) => {
    const idx = studentCertificates.findIndex((c) => c.id === Number(req.params.id));
    if (idx < 0) {
      res.status(404).json({ error: 'Certificate not found' });
      return;
    }
    const [removed] = studentCertificates.splice(idx, 1);
    savePersistedState();
    res.json({ deleted: true, id: removed.id });
  });

  // Community Discussions
  app.get('/api/community/posts', (req, res) => {
    const header = req.headers.authorization;
    let viewerId = -1;
    if (header && header.startsWith('Bearer ')) {
      const claims = verifyJwt(header.slice(7));
      if (claims && typeof claims.userId === 'number') viewerId = claims.userId;
    }
    res.json(
      communityPosts.map((p) => ({
        id: p.id,
        userId: p.userId,
        username: p.username,
        fullName: p.fullName,
        category: p.category,
        topicSlug: p.topicSlug,
        title: p.title,
        body: p.body,
        likesCount: p.likedUserIds.size,
        likedByMe: p.likedUserIds.has(viewerId),
        comments: p.comments,
        createdAt: p.createdAt,
      }))
    );
  });

  app.post('/api/community/posts', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const { title, body, category, topicSlug } = req.body ?? {};
    if (!title || !body || String(title).trim().length < 4) {
      res.status(400).json({ error: 'Post title and description are required' });
      return;
    }
    const allowedCats = ['Discussion', 'Q&A', 'Study Group', 'Arena', 'Project Showcase'] as const;
    const cat = allowedCats.includes(category) ? category : 'Discussion';
    const post: ServerPost = {
      id: nextPostId++,
      userId: user.id,
      username: user.username,
      fullName: user.fullName,
      category: cat,
      topicSlug: topicSlug ? String(topicSlug) : undefined,
      title: String(title).trim(),
      body: String(body).trim(),
      likedUserIds: new Set(),
      comments: [],
      createdAt: new Date().toISOString(),
    };
    communityPosts.unshift(post);
    savePersistedState();
    res.status(201).json({
      id: post.id,
      userId: post.userId,
      username: post.username,
      fullName: post.fullName,
      category: post.category,
      topicSlug: post.topicSlug,
      title: post.title,
      body: post.body,
      likesCount: 0,
      likedByMe: false,
      comments: [],
      createdAt: post.createdAt,
    });
  });

  app.post('/api/community/posts/:id/like', requireAuth, (req: AuthedRequest, res) => {
    const post = communityPosts.find((p) => p.id === Number(req.params.id));
    if (!post) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }
    const uid = req.user!.id;
    if (post.likedUserIds.has(uid)) {
      post.likedUserIds.delete(uid);
    } else {
      post.likedUserIds.add(uid);
    }
    savePersistedState();
    res.json({ likesCount: post.likedUserIds.size, likedByMe: post.likedUserIds.has(uid) });
  });

  app.post('/api/community/posts/:id/comments', requireAuth, (req: AuthedRequest, res) => {
    const post = communityPosts.find((p) => p.id === Number(req.params.id));
    if (!post) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }
    const body = String(req.body?.body ?? '').trim();
    if (!body) {
      res.status(400).json({ error: 'Comment text is required' });
      return;
    }
    const user = req.user!;
    const comment: ServerComment = {
      id: nextCommentId++,
      userId: user.id,
      username: user.username,
      fullName: user.fullName,
      body,
      createdAt: new Date().toISOString(),
    };
    post.comments.push(comment);
    savePersistedState();
    res.status(201).json(comment);
  });

  app.delete('/api/community/posts/:id', requireAuth, (req: AuthedRequest, res) => {
    const postId = Number(req.params.id);
    const idx = communityPosts.findIndex((p) => p.id === postId);
    if (idx < 0) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }
    const actor = req.user!;
    const post = communityPosts[idx];
    const isAdminActor = actor.role === 'ROLE_ADMIN' || actor.role === 'ROLE_SUPER_ADMIN';
    if (post.userId !== actor.id && !isAdminActor) {
      res.status(403).json({ error: 'Only the post author or an administrator can delete this discussion' });
      return;
    }
    communityPosts.splice(idx, 1);
    savePersistedState();
    res.json({ deleted: true, id: postId });
  });

  // --- Attach HTTP + WebSocket Server ---
  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({ server: httpServer, path: '/ws/arena' });

  wss.on('connection', (ws, req) => {
    const url = new URL(req.url || '/ws/arena', `http://localhost:${PORT}`);
    const compId = Number(url.searchParams.get('competitionId'));
    if (!compId || !competitionsById.has(compId)) {
      ws.close(1008, 'Unknown competitionId');
      return;
    }

    let boundUserId: number | undefined;
    const queryToken = url.searchParams.get('token');
    if (queryToken) {
      const claims = verifyJwt(queryToken);
      if (claims && typeof claims.userId === 'number' && usersById.has(claims.userId)) {
        boundUserId = claims.userId;
      }
    }

    if (!roomSockets.has(compId)) roomSockets.set(compId, new Set());
    roomSockets.get(compId)!.add(ws);
    socketIdentity.set(ws, { compId, userId: boundUserId });
    if (boundUserId) {
      markParticipantHeartbeat(compId, boundUserId);
    }

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as { type?: string; token?: string };
        if (msg.type === 'IDENTIFY' && typeof msg.token === 'string') {
          const claims = verifyJwt(msg.token);
          if (claims && typeof claims.userId === 'number' && usersById.has(claims.userId)) {
            const meta = socketIdentity.get(ws);
            if (meta) {
              meta.userId = claims.userId;
              meta.explicitlyLeft = false;
              markParticipantHeartbeat(compId, claims.userId);
            }
          }
        }
      } catch {
        // Ignore non-JSON frames
      }
    });

    const comp = competitionsById.get(compId)!;
    // Send authoritative initial sync snapshot
    const activeQ =
      comp.status === 'LIVE' && comp.activeQuestionIndex >= 0 && comp.activeQuestionIndex < comp.questions.length
        ? comp.questions[comp.activeQuestionIndex]
        : null;

    ws.send(
      JSON.stringify({
        event: 'ROOM_SYNC',
        competitionId: comp.id,
        status: comp.status,
        hostUserId: comp.hostUserId,
        leaderboard: computeCompetitionLeaderboard(comp),
        results: comp.results,
        activeQuestion: activeQ
          ? {
              questionIndex: comp.activeQuestionIndex + 1,
              totalQuestions: comp.questions.length,
              question: {
                id: activeQ.id,
                prompt: activeQ.prompt,
                codeSnippet: activeQ.codeSnippet,
                difficulty: activeQ.difficulty,
                options: activeQ.options,
              },
              closesAtEpochMs: comp.activeQuestionClosesAtMs,
            }
          : null,
      })
    );

    ws.on('close', () => {
      const meta = socketIdentity.get(ws);
      socketIdentity.delete(ws);
      roomSockets.get(compId)?.delete(ws);

      if (meta?.userId && !meta.explicitlyLeft && countUserSocketsInRoom(compId, meta.userId) === 0) {
        scheduleDisconnectCheck(compId, meta.userId);
      }
    });
  });

  // Ensure unknown /api/* paths return JSON 404 rather than HTML SPA fallback
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  const escapeHtmlAttr = (val: string) =>
    val.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const resolveQuizInviteRequest = (req: express.Request) => {
    const joinParam = typeof req.query.join === 'string' ? req.query.join.trim().toUpperCase() : '';
    const pathJoinMatch = req.path.match(/^\/arena\/join\/([^/]+)/i);
    const roomCode = joinParam || (pathJoinMatch ? decodeURIComponent(pathJoinMatch[1]).toUpperCase() : '');
    const isQuizSlug =
      req.method === 'GET' &&
      !/\.[a-z0-9]+$/i.test(req.path) &&
      (Boolean(roomCode) || req.path.toLowerCase().includes('all-the-best'));
    return { roomCode, isQuizSlug };
  };

  const injectQuizMetaTags = (html: string, roomCode: string): string => {
    const matchedComp = roomCode
      ? Array.from(competitionsById.values()).find((c) => c.roomCode === roomCode)
      : undefined;
    const rawTitle = matchedComp?.title || 'Java Daily Quiz — All The Best!';
    const ogTitle = /all the best/i.test(rawTitle) ? rawTitle : `${rawTitle} — All The Best!`;
    const safeOgTitle = escapeHtmlAttr(ogTitle);
    const safeDesc = escapeHtmlAttr(
      matchedComp
        ? `Join live Java Quiz (${matchedComp.roomCode}) · Choose your funny nickname & character and compete!`
        : 'Java Daily Quiz — All The Best! Choose a unique nickname & character and join live.'
    );

    return html
      .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeOgTitle} | JavaMastery</title>`)
      .replace(
        /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:title" content="${safeOgTitle}" />`
      )
      .replace(
        /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:description" content="${safeDesc}" />`
      )
      .replace(
        /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
        `<meta name="description" content="${safeDesc}" />`
      );
  };

  // --- Vite Middleware (Dev) or Static Dist (Prod) ---
  const hasDist = fs.existsSync(path.resolve('dist/index.html'));
  const isStartScript = process.env.npm_lifecycle_event === 'start';
  const isExplicitDev =
    process.env.npm_lifecycle_event === 'dev' ||
    (process.env.NODE_ENV === 'development' && !isStartScript) ||
    process.execArgv.some((arg) => arg.includes('tsx'));
  const isProduction = hasDist && (process.env.NODE_ENV === 'production' || isStartScript || !isExplicitDev);

  if (isProduction) {
    app.use(
      express.static(path.resolve('dist'), {
        index: false,
        maxAge: '7d',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-store');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
          }
        },
      })
    );
    app.get('*', (req, res) => {
      const indexPath = path.resolve('dist/index.html');
      const { roomCode, isQuizSlug } = resolveQuizInviteRequest(req);
      res.setHeader('Cache-Control', 'no-store');
      if (isQuizSlug && fs.existsSync(indexPath)) {
        const html = fs.readFileSync(indexPath, 'utf8');
        res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').send(injectQuizMetaTags(html, roomCode));
        return;
      }
      res.sendFile(indexPath);
    });
  } else if (allowVite) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
        watch: process.env.DISABLE_HMR === 'true' ? null : undefined,
      },
      appType: 'spa',
    });
    if (process.env.DISABLE_HMR === 'true') {
      app.get('/@vite/client', async (_req, res, next) => {
        try {
          const result = await vite.transformRequest('/@vite/client');
          if (!result) return next();
          const code = result.code
            .replace(
              'transport.connect(createHMRHandler(handleMessage));',
              '/* HMR WebSocket connection disabled when DISABLE_HMR=true */'
            )
            .replace(
              /createConnection:\s*\(\)\s*=>\s*new WebSocket\([^)]*\)/g,
              'createConnection: () => ({ addEventListener() {}, removeEventListener() {}, send() {}, close() {}, readyState: 3 })'
            );
          res
            .status(200)
            .setHeader('Content-Type', 'application/javascript; charset=utf-8')
            .setHeader('Cache-Control', 'no-store, no-cache, must-revalidate')
            .send(code);
        } catch (err) {
          next(err);
        }
      });
    }
    app.get('*', async (req, res, next) => {
      const { roomCode, isQuizSlug } = resolveQuizInviteRequest(req);
      if (!isQuizSlug) {
        return next();
      }
      try {
        const rawHtml = fs.readFileSync(path.resolve('index.html'), 'utf8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, injectQuizMetaTags(rawHtml, roomCode));
        res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').send(transformed);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  }

  // Clean JSON error handling without leaking stack internals
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'Malformed JSON request body' });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  });

  await new Promise<void>((resolve, reject) => {
    httpServer.once('error', reject);
    httpServer.listen(listenPort, listenHost, () => {
      httpServer.off('error', reject);
      resolve();
    });
  });

  const addr = httpServer.address();
  const actualPort = typeof addr === 'object' && addr ? addr.port : listenPort;

  const close = async () => {
    for (const timer of pendingDisconnectTimers.values()) {
      clearTimeout(timer);
    }
    pendingDisconnectTimers.clear();
    for (const comp of competitionsById.values()) {
      if (comp.timerHandle) {
        clearTimeout(comp.timerHandle);
        comp.timerHandle = undefined;
      }
    }
    for (const client of wss.clients) {
      try {
        client.terminate();
      } catch {
        // ignore close errors
      }
    }
    await new Promise<void>((resolve) => {
      wss.close(() => resolve());
    });
    httpServer.closeAllConnections?.();
    await new Promise<void>((resolve) => {
      httpServer.close(() => resolve());
    });
  };

  return { app, httpServer, wss, port: actualPort, close };
}

const isDirectExecution =
  Boolean(process.argv[1]) && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  bootstrapServer()
    .then(({ port, close }) => {
      console.log(`JavaMastery server running at http://localhost:${port}`);
      const shutdown = () => {
        close()
          .then(() => process.exit(0))
          .catch(() => process.exit(1));
      };
      process.once('SIGTERM', shutdown);
      process.once('SIGINT', shutdown);
    })
    .catch((err) => {
      console.error('Failed to start server:', err);
      process.exit(1);
    });
}

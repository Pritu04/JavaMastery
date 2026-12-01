export interface InviteRoomSpec {
  title?: string;
  topicId?: string;
  difficulty?: string;
  timerSeconds?: number;
  questionCount?: number;
  hostKeyHash?: string;
}

export interface InviteLinkBundle {
  isPrivateDevHost: boolean;
  studentInviteUrl: string;
  previewTestUrl: string;
  publicHostUrl: string;
  whatsappMessage: string;
  whatsappHref: string;
}

export const STUDENT_LOCK_KEY = 'jm_student_quiz_lock';

function getOrCreateHostKey(roomCode: string): string {
  if (!roomCode) return '';
  try {
    const storageKey = `jm_host_key_${roomCode.trim().toUpperCase()}`;
    let existing = sessionStorage.getItem(storageKey);
    if (!existing) {
      const bytes = new Uint8Array(12);
      crypto.getRandomValues(bytes);
      existing = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
      sessionStorage.setItem(storageKey, existing);
    }
    return existing;
  } catch {
    return '';
  }
}

export async function computeHostKeyHash(hostKey: string): Promise<string> {
  if (!hostKey) return '';
  try {
    const data = new TextEncoder().encode(hostKey);
    const digest = await crypto.subtle.digest('SHA-256', data);
    const bytes = new Uint8Array(digest);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 16);
  } catch {
    return '';
  }
}

export function encodeRoomSpec(spec?: InviteRoomSpec): string {
  if (!spec) return '';
  try {
    const compact: Record<string, string | number> = {
      t: (spec.title || 'JavaMastery Quiz').slice(0, 80),
      top: spec.topicId || 'core-java-1',
      d: spec.difficulty || 'MEDIUM',
      tm: Number(spec.timerSeconds) || 18,
      qc: Number(spec.questionCount) || 5,
    };
    if (spec.hostKeyHash) {
      compact.h = spec.hostKeyHash;
    }
    const json = JSON.stringify(compact);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) {
      bin += String.fromCharCode(bytes[i]);
    }
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  } catch {
    return '';
  }
}

export function getLockedStudentRoomCode(): string | null {
  try {
    const val = sessionStorage.getItem(STUDENT_LOCK_KEY);
    return val ? val.trim() : null;
  } catch {
    return null;
  }
}

export function setLockedStudentRoomCode(roomCode: string): void {
  try {
    if (roomCode.trim()) {
      sessionStorage.setItem(STUDENT_LOCK_KEY, roomCode.trim().toUpperCase());
    }
  } catch {
    // ignore storage restriction
  }
}

export function clearLockedStudentRoomCode(): void {
  try {
    sessionStorage.removeItem(STUDENT_LOCK_KEY);
  } catch {
    // ignore storage restriction
  }
}

export function slugifyQuizPath(quizTitle?: string): string {
  const cleaned = (quizTitle || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  if (!cleaned) return 'java-daily-quiz-all-the-best';
  return cleaned.includes('all-the-best') ? cleaned : `${cleaned}-all-the-best`;
}

export function buildInviteLinks(
  compId: number,
  roomCode: string,
  quizTitle: string,
  spec?: InviteRoomSpec
): InviteLinkBundle {
  const { protocol, host, hostname, origin } = window.location;
  const isPrivateDevHost = hostname.startsWith('ais-dev-');
  const publicHost = isPrivateDevHost ? host.replace(/^ais-dev-/, 'ais-pre-') : host;
  const publicOrigin = `${protocol}//${publicHost}`;

  const encodedSpec = encodeRoomSpec({ ...spec, title: spec?.title || quizTitle });
  const baseQuery = roomCode ? `join=${encodeURIComponent(roomCode)}` : `room=${compId}`;
  const specParam = encodedSpec ? `&s=${encodeURIComponent(encodedSpec)}` : '';
  const quizPath = slugifyQuizPath(spec?.title || quizTitle);

  const studentInviteUrl = `${publicOrigin}/${quizPath}?${baseQuery}&m=student`;
  const previewTestUrl = `${origin}/${quizPath}?${baseQuery}&m=student`;

  const hostKey = isPrivateDevHost ? getOrCreateHostKey(roomCode) : '';
  const keyParam = hostKey ? `&k=${encodeURIComponent(hostKey)}` : '';
  const publicHostUrl = `${publicOrigin}/?${baseQuery}&host=1${keyParam}${specParam}`;

  const headline = /all the best/i.test(quizTitle)
    ? `*${quizTitle}*`
    : `*Java Daily Quiz — All The Best!*\nQuiz: ${quizTitle}`;
  const whatsappMessage = `${headline}\n\nTap the link below, choose a unique nickname & character, and join live:\n${studentInviteUrl}\n\nRoom Code: ${roomCode}`;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(whatsappMessage)}`;

  return {
    isPrivateDevHost,
    studentInviteUrl,
    previewTestUrl,
    publicHostUrl,
    whatsappMessage,
    whatsappHref,
  };
}

export function getHostKeyForRoom(roomCode: string): string {
  return getOrCreateHostKey(roomCode);
}

export type CourseSlug = 'core-java' | 'advanced-java' | 'sql' | 'react-js';

export type Difficulty = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
export type QuestionDifficulty = 'EASY' | 'MEDIUM' | 'HARD';

export interface QuizOption {
  id: string;
  label: 'A' | 'B' | 'C' | 'D';
  text: string;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  codeSnippet?: string;
  difficulty: QuestionDifficulty;
  options: QuizOption[];
  correctOptionId?: string; // Stripped by server until submission
  explanation?: string;
}

export interface TopicLineExplanation {
  line: string;
  meaning: string;
}

export interface InterviewQuestion {
  question: string;
  answer: string;
}

export type PlacementRound = 'TECHNICAL' | 'HR';

export type PlacementTrack =
  | 'Core Java'
  | 'Spring Boot & Adv. Java'
  | 'SQL & MySQL'
  | 'React JS'
  | 'HR & Behavioral'
  | 'Situational & Career';

export interface PlacementInterviewQuestion {
  id: string;
  round: PlacementRound;
  track: PlacementTrack;
  frequency: 'High Frequency' | 'Must-Know' | 'Tricky Follow-up';
  question: string;
  answer: string;
  keyPoints: string[];
  codeSnippet?: string;
  codeLanguage?: 'java' | 'sql' | 'tsx';
  interviewerIntent: string;
  avoidMistake: string;
}

export interface ProjectInterviewQuestion {
  id: string;
  category: 'Architecture & Flow' | 'Database & SQL' | 'Security & Auth' | 'Live Change Probe' | 'Debugging & Edge Cases';
  question: string;
  answer: string;
  filesToMention: string[];
  whatProvesYouBuiltIt: string;
  followUpTrap: string;
}

export interface TopicItem {
  id: string;
  courseSlug: CourseSlug;
  chapterNumber: number;
  moduleTitle: string;
  slug: string;
  title: string;
  difficulty: Difficulty;
  estimatedMinutes: number;
  xpReward: number;
  introduction: string;
  beginnerExplanation: string;
  detailedTheory: string;
  realWorldExample: string;
  syntax: string;
  codeExample: string;
  codeLanguage: 'java' | 'sql' | 'tsx';
  expectedOutput: string;
  lineByLine: TopicLineExplanation[];
  commonMistakes: string[];
  interviewQuestions: InterviewQuestion[];
  practiceExercises: string[];
}

export interface CourseInfo {
  slug: CourseSlug;
  title: string;
  subtitle: string;
  description: string;
  difficulty: Difficulty;
  totalTopics: number;
  accentColor: string;
}

export interface ProjectFile {
  path: string;
  language: 'java' | 'sql' | 'tsx' | 'ts' | 'html' | 'css' | 'yaml' | 'xml' | 'bash' | 'json' | 'env' | 'md' | 'mermaid';
  content: string;
}

export interface ProjectIdeToolGuide {
  tool: string;
  role: string;
  openFolder: string;
  setupSteps: string[];
}

export interface ProjectConnectionStep {
  title: string;
  detail: string;
}

export interface ProjectRunStep {
  step: string;
  ideOrTerminal: string;
  command: string;
  verify: string;
}

export interface ProjectStep {
  stepNumber: number;
  phaseName: string;
  title: string;
  ideName: string;
  whereToCode: string;
  technologiesUsed: string[];
  whatBuilding: string;
  whyBuilding: string;
  howToDoIt: string[];
  files: ProjectFile[];
  codeExplanation: string;
  runCommand?: string;
  expectedOutput: string;
  apiExample?: string;
  dbResult?: string;
  testingGuide: string;
}

export interface DevSpaceProject {
  id: string;
  slug: string;
  number: number;
  title: string;
  tagline: string;
  problemStatement: string;
  techStack: string[];
  techBreakdown: { layer: string; technology: string; purpose: string }[];
  ideGuides: ProjectIdeToolGuide[];
  frontendBackendBridge: ProjectConnectionStep[];
  runOrder: ProjectRunStep[];
  difficulty: Difficulty;
  estimatedHours: number;
  xpReward: number;
  functionalRequirements: string[];
  nonFunctionalRequirements: string[];
  architectureSummary: string;
  folderTree: string[];
  erEntities: { name: string; columns: string[]; relations: string }[];
  steps: ProjectStep[];
  interviewQuestions: ProjectInterviewQuestion[];
}

export type UserRole = 'ROLE_USER' | 'ROLE_STUDENT' | 'ROLE_ADMIN' | 'ROLE_SUPER_ADMIN';
export type AccountStatus = 'PENDING' | 'ACTIVE' | 'REJECTED' | 'SUSPENDED';

export interface RoleAuditLog {
  id: number;
  actorUserId: number;
  actorEmail: string;
  actorRole: UserRole;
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

export interface PasswordResetRequestInfo {
  userId: number;
  email: string;
  mobileNumber?: string;
  username: string;
  fullName: string;
  role: UserRole;
  recoveryCode: string | null;
  emailSent?: boolean;
  emailSentAt?: string;
  createdAt: string;
  expiresAt: string;
}

export interface UserProfile {
  id: number;
  username: string;
  email: string;
  mobileNumber?: string;
  hasRecoveryPin?: boolean;
  fullName: string;
  role: UserRole;
  isDemoPreview?: boolean;
  status?: AccountStatus;
  planTier?: 'FREE' | 'PRO';
  registeredPassword?: string | null;
  xpPoints: number;
  currentLevel: number;
  levelTitle: string;
  streakDays: number;
  completedTopicIds: string[];
  completedProjectSteps: string[];
  unlockedAchievementCodes: string[];
  quizAttemptCount: number;
  averageQuizScore: number;
  competitionsPlayed: number;
  competitionsWon: number;
  createdAt?: string;
}

export interface AchievementDef {
  code: string;
  title: string;
  description: string;
  xpBonus: number;
  tier: 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';
}

export interface DailyMission {
  id: string;
  title: string;
  target: number;
  progress: number;
  xpReward: number;
  completed: boolean;
}

export interface CompetitionSummary {
  id: number;
  roomCode: string;
  title: string;
  topicId?: string;
  topicCategory: string;
  difficulty: QuestionDifficulty;
  status: 'UPCOMING' | 'LIVE' | 'ENDED';
  questionTimerSeconds: number;
  maxParticipants: number;
  participantCount: number;
  totalQuestions: number;
  scheduledStart: string;
  hostUserId?: number;
}

export interface CompetitionLeaderboardEntry {
  rank: number;
  userId: number;
  username: string;
  fullName: string;
  nickname?: string;
  characterId?: string;
  score: number;
  correctCount: number;
  totalResponseMs: number;
}

export interface CompetitionWinnerEntry {
  rank: number;
  userId: number;
  username: string;
  fullName: string;
  nickname?: string;
  characterId?: string;
  totalPoints: number;
  correctAnswers: number;
  incorrectAnswers: number;
  accuracyPct: number;
  completionTimeMs: number;
}

export interface CommunityComment {
  id: number;
  userId: number;
  username: string;
  fullName: string;
  body: string;
  createdAt: string;
}

export interface CommunityPost {
  id: number;
  userId: number;
  username: string;
  fullName: string;
  category: 'Discussion' | 'Q&A' | 'Study Group' | 'Arena' | 'Project Showcase';
  topicSlug?: string;
  title: string;
  body: string;
  likesCount: number;
  likedByMe: boolean;
  comments: CommunityComment[];
  createdAt: string;
}

export type AssignmentSubmissionStatus = 'SUBMITTED' | 'NEEDS_RESUBMISSION' | 'APPROVED';
export type AssignmentRecordCellStatus = 'NOT_SUBMITTED' | AssignmentSubmissionStatus;

export interface AssignmentFileItem {
  id: string;
  name: string;
  relativePath: string;
  mimeType: string;
  sizeBytes: number;
  isBinary: boolean;
  content: string;
}

export interface AssignmentSubmissionHistoryEntry {
  attemptNumber: number;
  submittedAt: string;
  notes: string;
  fileCount: number;
  folderName?: string;
  statusAtClose?: AssignmentSubmissionStatus;
  facultyFeedback?: string;
  reviewedByName?: string;
  reviewedAt?: string;
}

export interface AssignmentSubmission {
  id: number;
  assignmentId: string;
  assignmentTitle: string;
  courseSlug: CourseSlug;
  studentUserId: number;
  studentUsername: string;
  studentFullName: string;
  studentEmail: string;
  status: AssignmentSubmissionStatus;
  attemptNumber: number;
  notes: string;
  folderName?: string;
  files: AssignmentFileItem[];
  facultyFeedback?: string;
  gradeLabel?: string;
  reviewedByUserId?: number;
  reviewedByName?: string;
  reviewedByRole?: UserRole;
  reviewedAt?: string;
  submittedAt: string;
  updatedAt: string;
  history: AssignmentSubmissionHistoryEntry[];
}

export interface StudentCertificate {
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
  issuedByRole: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface StudentAssignmentCell {
  status: AssignmentRecordCellStatus;
  submissionId?: number;
  attemptNumber?: number;
  fileCount?: number;
  submittedAt?: string;
  updatedAt?: string;
  reviewedAt?: string;
  facultyFeedback?: string;
  gradeLabel?: string;
}

export interface StudentAssignmentRecordRow {
  studentUserId: number;
  fullName: string;
  username: string;
  email: string;
  planTier: 'FREE' | 'PRO';
  currentLevel: number;
  xpPoints: number;
  submittedCount: number;
  approvedCount: number;
  needsResubmissionCount: number;
  pendingCount: number;
  notSubmittedCount: number;
  totalAssignments: number;
  certificatesCount: number;
  byAssignment: Record<string, StudentAssignmentCell>;
}

export interface AssignmentRecordsCatalogItem {
  id: string;
  title: string;
  courseSlug: CourseSlug;
  difficulty: QuestionDifficulty;
}

export interface AdminAssignmentRecordsResponse {
  assignments: AssignmentRecordsCatalogItem[];
  students: StudentAssignmentRecordRow[];
  submissions: AssignmentSubmission[];
  certificates: StudentCertificate[];
}


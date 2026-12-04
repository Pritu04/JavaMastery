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
  language: 'java' | 'sql' | 'tsx' | 'ts' | 'yaml' | 'xml' | 'bash' | 'json' | 'env';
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
}

export interface UserProfile {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: 'ROLE_STUDENT' | 'ROLE_ADMIN';
  planTier?: 'FREE' | 'PRO';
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

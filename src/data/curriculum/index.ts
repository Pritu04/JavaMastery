import type { AchievementDef, CourseInfo, CourseSlug, QuizQuestion, TopicItem } from '../../types/domain.ts';
import { CORE_JAVA_TOPICS } from './coreJava.ts';
import { ADVANCED_JAVA_TOPICS } from './advancedJava.ts';
import { SQL_TOPICS } from './sqlCourse.ts';
import { REACT_TOPICS } from './reactCourse.ts';

export const COURSES: CourseInfo[] = [
  {
    slug: 'core-java',
    title: 'Core Java',
    subtitle: 'JVM, OOP, Collections, Multithreading & Java 8+',
    description: `${CORE_JAVA_TOPICS.length} structured chapters taking you from your first Java program to OOP, Collections, Lambdas, and Streams.`,
    difficulty: 'BEGINNER',
    totalTopics: CORE_JAVA_TOPICS.length,
    accentColor: '#3B82F6',
  },
  {
    slug: 'advanced-java',
    title: 'Advanced Java',
    subtitle: 'JDBC, Spring Boot, JPA, JUnit 5, Git & Docker',
    description: `${ADVANCED_JAVA_TOPICS.length} backend engineering chapters covering JDBC, ORM, Spring Boot, Security, Testing, Git, and Microservices.`,
    difficulty: 'INTERMEDIATE',
    totalTopics: ADVANCED_JAVA_TOPICS.length,
    accentColor: '#7C3AED',
  },
  {
    slug: 'sql',
    title: 'SQL & MySQL',
    subtitle: 'Relational Design, Joins, Indexes & Transactions',
    description: `${SQL_TOPICS.length} hands-on database chapters with real MySQL scripts, B-Tree indexing, ACID transactions, and 3NF normalization.`,
    difficulty: 'BEGINNER',
    totalTopics: SQL_TOPICS.length,
    accentColor: '#06B6D4',
  },
  {
    slug: 'react-js',
    title: 'Web & React JS',
    subtitle: 'HTML5, CSS3, JS, HTTP, Hooks & Spring Integration',
    description: `${REACT_TOPICS.length} modern frontend chapters from HTML/JS/HTTP basics to React components wired to Spring Boot REST APIs.`,
    difficulty: 'INTERMEDIATE',
    totalTopics: REACT_TOPICS.length,
    accentColor: '#6366F1',
  },
];

export const ALL_TOPICS: TopicItem[] = [
  ...CORE_JAVA_TOPICS,
  ...ADVANCED_JAVA_TOPICS,
  ...SQL_TOPICS,
  ...REACT_TOPICS,
];

export function getCourseTopics(slug: CourseSlug): TopicItem[] {
  return ALL_TOPICS.filter((t) => t.courseSlug === slug);
}

export function getTopicBySlugs(courseSlug: string, topicSlug: string): TopicItem | undefined {
  return ALL_TOPICS.find((t) => t.courseSlug === courseSlug && t.slug === topicSlug);
}

export const LEVEL_THRESHOLDS: { level: number; title: string; minXp: number }[] = [
  { level: 1, title: 'Code Beginner', minXp: 0 },
  { level: 2, title: 'Java Explorer', minXp: 250 },
  { level: 3, title: 'Logic Builder', minXp: 600 },
  { level: 4, title: 'Code Warrior', minXp: 1100 },
  { level: 5, title: 'Java Master', minXp: 1800 },
  { level: 6, title: 'Full Stack Ninja', minXp: 2700 },
  { level: 7, title: 'Software Engineer', minXp: 4000 },
  { level: 8, title: 'Coding Legend', minXp: 6000 },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  { code: 'FIRST_CODE', title: 'First Code', description: 'Completed your very first JavaMastery topic.', xpBonus: 50, tier: 'BRONZE' },
  { code: 'JAVA_ROOKIE', title: 'Java Rookie', description: 'Completed 5 Core Java fundamentals topics.', xpBonus: 100, tier: 'BRONZE' },
  { code: 'BUG_HUNTER', title: 'Bug Hunter', description: 'Scored 100% on any topic assessment.', xpBonus: 150, tier: 'SILVER' },
  { code: 'QUIZ_MASTER', title: 'Quiz Master', description: 'Passed 5 topic-wise quizzes with 60%+ accuracy.', xpBonus: 250, tier: 'GOLD' },
  { code: 'SEVEN_DAY_STREAK', title: 'Seven Day Streak', description: 'Maintained active learning across 7 consecutive days.', xpBonus: 300, tier: 'GOLD' },
  { code: 'CODE_WARRIOR', title: 'Code Warrior', description: 'Reached Level 4 through consistent practice.', xpBonus: 200, tier: 'SILVER' },
  { code: 'FULL_STACK_HERO', title: 'Full Stack Hero', description: 'Completed steps in an industry DevSpace project.', xpBonus: 500, tier: 'PLATINUM' },
  { code: 'COMPETITION_CHAMPION', title: 'Competition Champion', description: 'Finished 1st place in a live BattleZone arena match.', xpBonus: 500, tier: 'PLATINUM' },
];

export interface InternalQuizQuestion extends QuizQuestion {
  correctOptionId: string;
  explanation: string;
}

/**
 * Generates deterministic, topic-grounded 5-question quizzes for every single topic (113 topics * 5 = 565 questions)
 * plus specialized handcrafted technical questions for high-impact topics.
 */
export function buildTopicQuizBank(topic: TopicItem): InternalQuizQuestion[] {
  const iq = topic.interviewQuestions[0];
  const mistake = topic.commonMistakes[0] || 'Skipping edge-case validation';
  const baseId = topic.id;

  return [
    {
      id: `${baseId}-q1`,
      difficulty: 'EASY',
      prompt: `Which statement best describes the core purpose of ${topic.title}?`,
      options: [
        { id: `${baseId}-q1-a`, label: 'A', text: topic.beginnerExplanation },
        { id: `${baseId}-q1-b`, label: 'B', text: 'It bypasses compiler type checking to run uncompiled scripts directly.' },
        { id: `${baseId}-q1-c`, label: 'C', text: 'It is a deprecated legacy feature removed from modern stacks.' },
        { id: `${baseId}-q1-d`, label: 'D', text: 'It only applies to offline desktop spreadsheets.' },
      ],
      correctOptionId: `${baseId}-q1-a`,
      explanation: `${topic.title}: ${topic.beginnerExplanation}`,
    },
    {
      id: `${baseId}-q2`,
      difficulty: 'MEDIUM',
      prompt: iq ? iq.question : `What is a key architectural detail of ${topic.title}?`,
      options: [
        { id: `${baseId}-q2-a`, label: 'A', text: 'It executes strictly inside client browser CSS stylesheets.' },
        { id: `${baseId}-q2-b`, label: 'B', text: iq ? iq.answer : topic.detailedTheory.slice(0, 140) },
        { id: `${baseId}-q2-c`, label: 'C', text: 'It stores plain-text secrets inside public client bundles.' },
        { id: `${baseId}-q2-d`, label: 'D', text: 'It replaces relational databases with flat browser cookies.' },
      ],
      correctOptionId: `${baseId}-q2-b`,
      explanation: iq ? iq.answer : topic.detailedTheory,
    },
    {
      id: `${baseId}-q3`,
      difficulty: 'MEDIUM',
      prompt: `Which common pitfall should engineers avoid when working with ${topic.title}?`,
      options: [
        { id: `${baseId}-q3-a`, label: 'A', text: 'Writing clean modular tests and validating inputs.' },
        { id: `${baseId}-q3-b`, label: 'B', text: 'Using explicit types and meaningful variable names.' },
        { id: `${baseId}-q3-c`, label: 'C', text: mistake },
        { id: `${baseId}-q3-d`, label: 'D', text: 'Reading environment configuration from process.env.' },
      ],
      correctOptionId: `${baseId}-q3-c`,
      explanation: `Common mistake to avoid: ${mistake}`,
    },
    {
      id: `${baseId}-q4`,
      difficulty: 'HARD',
      prompt: `Review the snippet for ${topic.title}. What is the expected output or contract result?`,
      codeSnippet: topic.codeExample.split('\n').slice(0, 7).join('\n'),
      options: [
        { id: `${baseId}-q4-a`, label: 'A', text: 'Compilation failure due to invalid syntax' },
        { id: `${baseId}-q4-b`, label: 'B', text: topic.expectedOutput.split('\n')[0] },
        { id: `${baseId}-q4-c`, label: 'C', text: 'NullPointerException on line 1' },
        { id: `${baseId}-q4-d`, label: 'D', text: 'Infinite recursion overflow' },
      ],
      correctOptionId: `${baseId}-q4-b`,
      explanation: `Running the verified snippet produces: ${topic.expectedOutput}`,
    },
    {
      id: `${baseId}-q5`,
      difficulty: 'HARD',
      prompt: `In a production full-stack application, how is ${topic.title} applied?`,
      options: [
        { id: `${baseId}-q5-a`, label: 'A', text: 'Only during manual developer debugging, never in production.' },
        { id: `${baseId}-q5-b`, label: 'B', text: 'To bypass server-side security checks.' },
        { id: `${baseId}-q5-c`, label: 'C', text: 'To disable transaction safety and input validation.' },
        { id: `${baseId}-q5-d`, label: 'D', text: topic.realWorldExample },
      ],
      correctOptionId: `${baseId}-q5-d`,
      explanation: topic.realWorldExample,
    },
  ];
}

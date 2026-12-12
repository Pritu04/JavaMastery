import { TopicItem, UserProfile, UserRole } from '../types/domain';

export const FREE_LESSON_LIMIT = 3;
const VIEWED_FREE_LESSONS_KEY = 'jm_free_lessons_viewed_v1';

export function isSuperAdminRole(role: UserRole | string | null | undefined): boolean {
  return role === 'ROLE_SUPER_ADMIN';
}

export function isAdminOrHigher(role: UserRole | string | null | undefined): boolean {
  return role === 'ROLE_ADMIN' || role === 'ROLE_SUPER_ADMIN';
}

export function isStandardUserRole(role: UserRole | string | null | undefined): boolean {
  return role === 'ROLE_USER' || role === 'ROLE_STUDENT';
}

export function formatRoleLabel(role: UserRole | string | null | undefined): 'Super Admin' | 'Admin' | 'User' {
  if (role === 'ROLE_SUPER_ADMIN') return 'Super Admin';
  if (role === 'ROLE_ADMIN') return 'Admin';
  return 'User';
}

export function formatPortalRoleLabel(
  role: UserRole | string | null | undefined
): 'Super Admin' | 'Faculty / Admin' | 'Student' {
  if (role === 'ROLE_SUPER_ADMIN') return 'Super Admin';
  if (role === 'ROLE_ADMIN') return 'Faculty / Admin';
  return 'Student';
}

export function hasProAccess(user: UserProfile | null | undefined): boolean {
  if (!user) return false;
  return isAdminOrHigher(user.role) || user.planTier === 'PRO';
}

export function isFreePreviewTopic(topic: TopicItem): boolean {
  if (topic.courseSlug === 'core-java') {
    return topic.chapterNumber <= 3;
  }
  return topic.chapterNumber === 1;
}

export function isFreePreviewProjectStep(projectNumber: number, stepNumber: number): boolean {
  return projectNumber === 1 && stepNumber <= 2;
}

export function getViewedFreeLessonIds(): string[] {
  try {
    const raw = localStorage.getItem(VIEWED_FREE_LESSONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function recordFreeLessonView(topicId: string): string[] {
  const existing = getViewedFreeLessonIds();
  if (existing.includes(topicId)) return existing;
  const next = [...existing, topicId];
  try {
    localStorage.setItem(VIEWED_FREE_LESSONS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors inside restricted iframes
  }
  return next;
}

export function getRemainingFreeLessonCount(): number {
  const used = getViewedFreeLessonIds().length;
  return Math.max(0, FREE_LESSON_LIMIT - used);
}

export type TopicAccessResult =
  | { allowed: true; reason: 'pro' | 'free-preview' }
  | { allowed: false; reason: 'pro-chapter' | 'free-limit-reached' };

export function canAccessTopic(
  topic: TopicItem,
  user: UserProfile | null | undefined
): TopicAccessResult {
  if (hasProAccess(user)) {
    return { allowed: true, reason: 'pro' };
  }
  if (!isFreePreviewTopic(topic)) {
    return { allowed: false, reason: 'pro-chapter' };
  }
  const viewed = getViewedFreeLessonIds();
  if (viewed.includes(topic.id)) {
    return { allowed: true, reason: 'free-preview' };
  }
  if (viewed.length >= FREE_LESSON_LIMIT) {
    return { allowed: false, reason: 'free-limit-reached' };
  }
  return { allowed: true, reason: 'free-preview' };
}

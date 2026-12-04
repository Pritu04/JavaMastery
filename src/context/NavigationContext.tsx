import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { ALL_TOPICS, COURSES } from '../data/curriculum';
import { DEVSPACE_PROJECTS } from '../data/projects/devspaceProjects';
import { loadLearnState } from '../utils/navigationHistory';

export type BreadcrumbCategory =
  | 'home'
  | 'module'
  | 'lesson'
  | 'quiz'
  | 'project'
  | 'arena'
  | 'page';

export interface BreadcrumbEntry {
  url: string;
  pathname: string;
  label: string;
  category: BreadcrumbCategory;
  visitedAt: number;
}

interface NavigationContextValue {
  history: BreadcrumbEntry[];
  visibleBreadcrumbs: BreadcrumbEntry[];
  currentEntry: BreadcrumbEntry;
  previousEntry: BreadcrumbEntry | null;
  canGoBack: boolean;
  learnResumeUrl: string | null;
  learnResumeLabel: string | null;
  goBack: () => void;
  jumpToBreadcrumb: (url: string) => void;
  clearHistory: () => void;
}

const STORAGE_KEY = 'jm_nav_breadcrumbs_v1';
const MAX_HISTORY_LENGTH = 25;

function toTitleCase(slug: string): string {
  return slug
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function resolveRouteEntry(pathname: string, search: string): BreadcrumbEntry {
  const cleanPath = pathname || '/';
  const fullUrl = `${cleanPath}${search || ''}`;
  const params = new URLSearchParams(search || '');
  const q = params.get('q')?.trim() ?? '';
  const tab = params.get('tab')?.trim() ?? '';

  if (cleanPath === '/') {
    return { url: fullUrl, pathname: cleanPath, label: 'Home', category: 'home', visitedAt: Date.now() };
  }

  // Specific chapter/lesson: /learn/:courseSlug/:topicSlug
  const topicMatch = cleanPath.match(/^\/learn\/([^/]+)\/([^/]+)$/);
  if (topicMatch) {
    const [, courseSlug, topicSlug] = topicMatch;
    const topic = ALL_TOPICS.find((t) => t.courseSlug === courseSlug && t.slug === topicSlug);
    const label = topic ? topic.title : toTitleCase(topicSlug);
    return { url: fullUrl, pathname: cleanPath, label, category: 'lesson', visitedAt: Date.now() };
  }

  // Course / Module / Syllabus Hub: /learn or /learn/:courseSlug
  if (cleanPath === '/learn' || cleanPath.match(/^\/learn\/[^/]+$/)) {
    const courseSlug = cleanPath.startsWith('/learn/') ? cleanPath.replace('/learn/', '') : '';
    const course = courseSlug ? COURSES.find((c) => c.slug === courseSlug) : undefined;
    let label = course ? course.title : 'Syllabus & Notes';

    if (q) {
      const shortQ = q.length > 20 ? `${q.slice(0, 20)}...` : q;
      label = course ? `${course.title}: "${shortQ}"` : `Search: "${shortQ}"`;
    } else if (tab === 'internship') {
      label = '12-Week Internship';
    } else if (tab === 'assignments') {
      label = 'Assignments';
    } else if (tab === 'programs') {
      label = 'Logic Programs';
    } else if (tab === 'patterns') {
      label = 'Pattern Lab';
    }

    return { url: fullUrl, pathname: cleanPath, label, category: 'module', visitedAt: Date.now() };
  }

  // Topic Quiz: /quiz/:topicId
  if (cleanPath.startsWith('/quiz/')) {
    const topicId = cleanPath.replace('/quiz/', '');
    const topic = ALL_TOPICS.find((t) => t.id === topicId);
    return {
      url: fullUrl,
      pathname: cleanPath,
      label: topic ? `${topic.title} Quiz` : 'Topic Quiz',
      category: 'quiz',
      visitedAt: Date.now(),
    };
  }

  // DevSpace Projects: /projects or /projects/:projectSlug
  if (cleanPath === '/projects') {
    return { url: fullUrl, pathname: cleanPath, label: 'DevSpace Projects', category: 'project', visitedAt: Date.now() };
  }
  const projectMatch = cleanPath.match(/^\/projects\/([^/]+)$/);
  if (projectMatch) {
    const proj = DEVSPACE_PROJECTS.find((p) => p.slug === projectMatch[1]);
    return {
      url: fullUrl,
      pathname: cleanPath,
      label: proj ? proj.title : toTitleCase(projectMatch[1]),
      category: 'project',
      visitedAt: Date.now(),
    };
  }

  // Coding Arena
  if (cleanPath === '/arena') {
    return { url: fullUrl, pathname: cleanPath, label: 'Coding Arena', category: 'arena', visitedAt: Date.now() };
  }
  if (cleanPath.startsWith('/arena/')) {
    return { url: fullUrl, pathname: cleanPath, label: 'Arena Room', category: 'arena', visitedAt: Date.now() };
  }

  const pageLabels: Record<string, string> = {
    '/leaderboard': 'Leaderboard',
    '/community': 'Community',
    '/dashboard': 'Dashboard',
    '/achievements': 'Achievements',
    '/profile': 'Profile',
    '/admin': 'Admin Console',
    '/auth': 'Sign In',
  };

  return {
    url: fullUrl,
    pathname: cleanPath,
    label: pageLabels[cleanPath] ?? 'JavaMastery',
    category: 'page',
    visitedAt: Date.now(),
  };
}

function getLogicalFallbackParent(pathname: string): BreadcrumbEntry | null {
  if (pathname === '/') return null;

  const savedLearn = loadLearnState();
  const topicMatch = pathname.match(/^\/learn\/([^/]+)\/([^/]+)$/);
  if (topicMatch) {
    const [, courseSlug] = topicMatch;
    if (savedLearn?.url && savedLearn.course === courseSlug) {
      const [p, qs = ''] = savedLearn.url.split('?');
      return resolveRouteEntry(p, qs ? `?${qs}` : '');
    }
    return resolveRouteEntry(`/learn/${courseSlug}`, '');
  }

  if (pathname.startsWith('/quiz/')) {
    const topicId = pathname.replace('/quiz/', '');
    const topic = ALL_TOPICS.find((t) => t.id === topicId);
    if (topic) {
      return resolveRouteEntry(`/learn/${topic.courseSlug}/${topic.slug}`, '');
    }
    return resolveRouteEntry(savedLearn?.url || '/learn', '');
  }

  if (pathname.match(/^\/learn\/[^/]+$/)) {
    return resolveRouteEntry('/learn', '');
  }

  if (pathname.match(/^\/projects\/[^/]+$/)) {
    return resolveRouteEntry('/projects', '');
  }

  if (pathname.match(/^\/arena\/[^/]+$/)) {
    return resolveRouteEntry('/arena', '');
  }

  return resolveRouteEntry('/', '');
}

function readPersistedHistory(): BreadcrumbEntry[] {
  const parse = (raw: string | null): BreadcrumbEntry[] => {
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is BreadcrumbEntry =>
        Boolean(item) &&
        typeof item.url === 'string' &&
        typeof item.pathname === 'string' &&
        typeof item.label === 'string'
    );
  };

  try {
    const fromLocal = parse(localStorage.getItem(STORAGE_KEY));
    if (fromLocal.length > 0) return fromLocal.slice(-MAX_HISTORY_LENGTH);
  } catch {
    // Ignore storage read restrictions
  }
  try {
    const fromSession = parse(sessionStorage.getItem(STORAGE_KEY));
    if (fromSession.length > 0) return fromSession.slice(-MAX_HISTORY_LENGTH);
  } catch {
    // Ignore storage read restrictions
  }
  return [];
}

function writePersistedHistory(entries: BreadcrumbEntry[]): void {
  const trimmed = entries.slice(-MAX_HISTORY_LENGTH);
  const serialized = JSON.stringify(trimmed);
  try {
    localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // Ignore storage quota/sandbox errors
  }
  try {
    sessionStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // Ignore storage quota/sandbox errors
  }
}

const NavigationContext = createContext<NavigationContextValue | null>(null);

export function NavigationProvider({
  disabled = false,
  children,
}: {
  disabled?: boolean;
  children: React.ReactNode;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const pendingActionRef = useRef<'push' | 'back' | 'jump'>('push');

  const [history, setHistory] = useState<BreadcrumbEntry[]>(() => {
    const existing = readPersistedHistory();
    if (existing.length > 0) return existing;
    return [resolveRouteEntry(location.pathname, location.search)];
  });

  const currentEntry = useMemo(
    () => resolveRouteEntry(location.pathname, location.search),
    [location.pathname, location.search]
  );

  useEffect(() => {
    if (disabled) return;

    setHistory((prev) => {
      const action = pendingActionRef.current;
      pendingActionRef.current = 'push';

      if (action === 'back' || action === 'jump') {
        const idx = prev.map((e) => e.url).lastIndexOf(currentEntry.url);
        const next = idx >= 0 ? prev.slice(0, idx + 1) : [...prev, currentEntry];
        writePersistedHistory(next);
        return next;
      }

      if (prev.length === 0) {
        const next = [currentEntry];
        writePersistedHistory(next);
        return next;
      }

      const top = prev[prev.length - 1];
      if (top.url === currentEntry.url) {
        return prev;
      }

      if (navigationType === 'REPLACE') {
        if (prev.length >= 2 && prev[prev.length - 2].url === currentEntry.url) {
          const next = prev.slice(0, -1);
          writePersistedHistory(next);
          return next;
        }
        const next = [...prev.slice(0, -1), currentEntry];
        writePersistedHistory(next);
        return next;
      }

      // If browser native back/forward lands right on the previous entry, unwind cleanly
      if (prev.length >= 2 && prev[prev.length - 2].url === currentEntry.url) {
        const next = prev.slice(0, -1);
        writePersistedHistory(next);
        return next;
      }

      // Replace top /learn entry when only query/filter params change on the syllabus/module page
      const isSameLearnHubFilter =
        top.pathname === currentEntry.pathname &&
        currentEntry.pathname.startsWith('/learn') &&
        !currentEntry.pathname.match(/^\/learn\/[^/]+\/[^/]+$/);

      if (isSameLearnHubFilter) {
        const next = [...prev.slice(0, -1), currentEntry];
        writePersistedHistory(next);
        return next;
      }

      const next = [...prev, currentEntry].slice(-MAX_HISTORY_LENGTH);
      writePersistedHistory(next);
      return next;
    });
  }, [currentEntry, disabled, navigationType]);

  const previousEntry = useMemo<BreadcrumbEntry | null>(() => {
    for (let i = history.length - 1; i >= 0; i--) {
      if (history[i].url !== currentEntry.url) {
        return history[i];
      }
    }
    return getLogicalFallbackParent(currentEntry.pathname);
  }, [history, currentEntry]);

  const canGoBack = Boolean(previousEntry && (currentEntry.pathname !== '/' || history.length > 1));

  const visibleBreadcrumbs = useMemo<BreadcrumbEntry[]>(() => {
    // Keep unique consecutive/recent trail up to 5 items ending with currentEntry
    const deduped: BreadcrumbEntry[] = [];
    for (const item of history) {
      const existingIdx = deduped.findIndex((d) => d.url === item.url);
      if (existingIdx >= 0) {
        deduped.splice(existingIdx, 1);
      }
      deduped.push(item);
    }
    if (deduped.length === 0 || deduped[deduped.length - 1].url !== currentEntry.url) {
      deduped.push(currentEntry);
    }
    return deduped.slice(-5);
  }, [history, currentEntry]);

  const { learnResumeUrl, learnResumeLabel } = useMemo(() => {
    const savedLearn = loadLearnState();
    const isDeepLearnOrQuiz =
      Boolean(location.pathname.match(/^\/learn\/[^/]+\/[^/]+$/)) ||
      location.pathname.startsWith('/quiz/');
    if (isDeepLearnOrQuiz && savedLearn?.url && savedLearn.url !== previousEntry?.url) {
      return {
        learnResumeUrl: savedLearn.url,
        learnResumeLabel: savedLearn.query
          ? `Back to Search ("${savedLearn.query}")`
          : 'All Syllabus & Search',
      };
    }
    return { learnResumeUrl: null, learnResumeLabel: null };
  }, [location.pathname, previousEntry]);

  const goBack = useCallback(() => {
    if (!previousEntry) {
      navigate('/');
      return;
    }
    pendingActionRef.current = 'back';
    setHistory((prev) => {
      const next = prev.length > 1 ? prev.slice(0, -1) : prev;
      writePersistedHistory(next);
      return next;
    });
    navigate(previousEntry.url);
  }, [previousEntry, navigate]);

  const jumpToBreadcrumb = useCallback(
    (targetUrl: string) => {
      if (targetUrl === currentEntry.url) return;
      pendingActionRef.current = 'jump';
      setHistory((prev) => {
        const idx = prev.map((e) => e.url).lastIndexOf(targetUrl);
        const next = idx >= 0 ? prev.slice(0, idx + 1) : prev;
        writePersistedHistory(next);
        return next;
      });
      navigate(targetUrl);
    },
    [currentEntry.url, navigate]
  );

  const clearHistory = useCallback(() => {
    const reset = [currentEntry];
    writePersistedHistory(reset);
    setHistory(reset);
  }, [currentEntry]);

  const value = useMemo<NavigationContextValue>(
    () => ({
      history,
      visibleBreadcrumbs,
      currentEntry,
      previousEntry,
      canGoBack,
      learnResumeUrl,
      learnResumeLabel,
      goBack,
      jumpToBreadcrumb,
      clearHistory,
    }),
    [
      history,
      visibleBreadcrumbs,
      currentEntry,
      previousEntry,
      canGoBack,
      learnResumeUrl,
      learnResumeLabel,
      goBack,
      jumpToBreadcrumb,
      clearHistory,
    ]
  );

  return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>;
}

export function useNavigation(): NavigationContextValue {
  const ctx = useContext(NavigationContext);
  if (!ctx) {
    throw new Error('useNavigation must be used within NavigationProvider');
  }
  return ctx;
}

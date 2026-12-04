export interface LearnSearchSnapshot {
  url: string;
  query: string;
  course: string;
  tab: string;
  difficulty: string;
  savedAt: number;
}

const ROUTE_STACK_KEY = 'jm_route_stack_v1';
const LAST_LEARN_KEY = 'jm_last_learn_state_v1';

let isNavigatingBack = false;

function readStack(): string[] {
  try {
    const raw = sessionStorage.getItem(ROUTE_STACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function writeStack(stack: string[]): void {
  try {
    sessionStorage.setItem(ROUTE_STACK_KEY, JSON.stringify(stack.slice(-30)));
  } catch {
    // Ignore storage errors inside restricted iframes
  }
}

export function trackRouteVisit(pathname: string, search: string): void {
  const fullUrl = `${pathname}${search || ''}`;
  const stack = readStack();

  if (isNavigatingBack) {
    isNavigatingBack = false;
    // Ensure top reflects current route cleanly without duplicating forward entries
    if (stack[stack.length - 1] !== fullUrl) {
      const idx = stack.lastIndexOf(fullUrl);
      if (idx >= 0) {
        writeStack(stack.slice(0, idx + 1));
      } else {
        writeStack([...stack, fullUrl]);
      }
    }
    return;
  }

  if (stack.length === 0) {
    writeStack([fullUrl]);
    return;
  }

  const last = stack[stack.length - 1];
  if (last === fullUrl) return;

  // If only query params changed on /learn, replace the top /learn entry so clicking Back
  // returns to what came before /learn rather than cycling keystroke-by-keystroke.
  const lastPath = last.split('?')[0];
  if (lastPath === pathname && pathname.startsWith('/learn') && !pathname.match(/^\/learn\/[^/]+\/[^/]+$/)) {
    const updated = [...stack.slice(0, -1), fullUrl];
    writeStack(updated);
    return;
  }

  writeStack([...stack, fullUrl]);
}

export function saveLearnState(snapshot: Omit<LearnSearchSnapshot, 'savedAt'>): void {
  try {
    const payload: LearnSearchSnapshot = { ...snapshot, savedAt: Date.now() };
    sessionStorage.setItem(LAST_LEARN_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage errors
  }
}

export function loadLearnState(): LearnSearchSnapshot | null {
  try {
    const raw = sessionStorage.getItem(LAST_LEARN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LearnSearchSnapshot;
    if (!parsed || typeof parsed.url !== 'string') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearSavedLearnSearch(): void {
  const current = loadLearnState();
  if (!current) return;
  const cleanPath = current.url.split('?')[0] || '/learn';
  saveLearnState({
    url: cleanPath,
    query: '',
    course: current.course,
    tab: 'syllabus',
    difficulty: 'ALL',
  });
}

function describeRoute(fullUrl: string): string {
  const [path, qs = ''] = fullUrl.split('?');
  const params = new URLSearchParams(qs);
  const q = params.get('q')?.trim();
  const tab = params.get('tab')?.trim();

  if (path === '/' || path === '') return 'Home';
  if (path === '/learn' || path.match(/^\/learn\/[^/]+$/)) {
    if (q) return `Previous Search ("${q.length > 22 ? `${q.slice(0, 22)}...` : q}")`;
    if (tab === 'internship') return '12-Week Internship';
    if (tab === 'assignments') return 'Assignments';
    if (tab === 'programs') return 'Logic Programs';
    if (tab === 'patterns') return 'Pattern Lab';
    if (path.startsWith('/learn/')) {
      const slug = path.replace('/learn/', '').replace(/-/g, ' ');
      return `${slug.replace(/\b\w/g, (c) => c.toUpperCase())} Syllabus`;
    }
    return 'Syllabus & Notes';
  }
  if (path.match(/^\/learn\/[^/]+\/[^/]+$/)) return 'Previous Lesson';
  if (path.startsWith('/quiz/')) return 'Quiz';
  if (path.startsWith('/projects')) return 'DevSpace Projects';
  if (path === '/interview') return 'Interview Prep';
  if (path.startsWith('/arena')) return 'Coding Arena';
  if (path === '/leaderboard') return 'Leaderboard';
  if (path === '/community') return 'Community';
  if (path === '/dashboard') return 'Dashboard';
  if (path === '/achievements') return 'Achievements';
  if (path === '/profile') return 'Profile';
  if (path === '/admin') return 'Admin Console';
  if (path === '/super-admin') return 'Super Admin Governance';
  return 'Previous Page';
}

export function getSmartBackInfo(
  currentPathname: string,
  currentSearch: string
): { target: string; label: string; learnResumeUrl: string | null; learnResumeLabel: string | null } {
  const currentFull = `${currentPathname}${currentSearch || ''}`;
  const stack = readStack();
  const savedLearn = loadLearnState();

  // Determine previous route in our internal stack
  let prevUrl: string | null = null;
  for (let i = stack.length - 1; i >= 0; i--) {
    if (stack[i] !== currentFull) {
      prevUrl = stack[i];
      break;
    }
  }

  // Fallback parent route if user opened page directly / refreshed
  if (!prevUrl) {
    if (currentPathname.match(/^\/learn\/[^/]+\/[^/]+$/)) {
      if (savedLearn?.url) {
        prevUrl = savedLearn.url;
      } else {
        const parts = currentPathname.split('/');
        prevUrl = parts[2] ? `/learn/${parts[2]}` : '/learn';
      }
    } else if (currentPathname.startsWith('/quiz/')) {
      prevUrl = savedLearn?.url || '/learn';
    } else if (currentPathname.match(/^\/learn\/[^/]+$/)) {
      prevUrl = '/learn';
    } else if (currentPathname.match(/^\/projects\/[^/]+$/)) {
      prevUrl = '/projects';
    } else if (currentPathname.match(/^\/arena\/[^/]+$/)) {
      prevUrl = '/arena';
    } else {
      prevUrl = '/';
    }
  }

  const label = `Back to ${describeRoute(prevUrl)}`;

  // Separate shortcut to saved search/syllabus when viewing a deep lesson or quiz
  let learnResumeUrl: string | null = null;
  let learnResumeLabel: string | null = null;
  const isDeepLearnOrQuiz =
    Boolean(currentPathname.match(/^\/learn\/[^/]+\/[^/]+$/)) || currentPathname.startsWith('/quiz/');

  if (isDeepLearnOrQuiz && savedLearn && savedLearn.url && savedLearn.url !== prevUrl) {
    learnResumeUrl = savedLearn.url;
    learnResumeLabel = savedLearn.query
      ? `Back to Search ("${savedLearn.query}")`
      : 'All Syllabus & Search';
  }

  return { target: prevUrl, label, learnResumeUrl, learnResumeLabel };
}

export function performSmartBack(target: string, navigate: (to: string) => void): void {
  const stack = readStack();
  if (stack.length > 1) {
    // Pop current page so stack shrinks cleanly
    const nextStack = stack.slice(0, -1);
    writeStack(nextStack);
  }
  isNavigatingBack = true;
  navigate(target);
}

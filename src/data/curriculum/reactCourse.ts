import { TopicItem } from '../../types/domain';

interface ReactSpec {
  title: string;
  moduleTitle: string;
  difficulty: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  intro: string;
  beginner: string;
  theory: string;
  syntax: string;
  code: string;
  output: string;
  mistake: string;
  interviewQ: string;
  interviewA: string;
  exercise: string;
}

const REACT_SPECS: ReactSpec[] = [
  {
    title: 'Introduction to React',
    moduleTitle: 'React Foundations',
    difficulty: 'BEGINNER',
    intro: 'React is a declarative, component-based UI library for building fast interactive single-page web applications.',
    beginner: 'Describe WHAT the UI should look like for a given state, and React efficiently updates only changed DOM nodes.',
    theory: 'React maintains a lightweight Virtual DOM representation and runs reconciliation (Fiber) to batch minimal real-DOM mutations.',
    syntax: 'function Welcome({ name }: { name: string }) { return <h1>Hello, {name}</h1>; }',
    code: `export function CourseHero({ track }: { track: string }) {\n  return (\n    <section className="p-6 rounded-xl bg-slate-900 text-white">\n      <h2>Welcome to {track}</h2>\n    </section>\n  );\n}`,
    output: '<section><h2>Welcome to React JS</h2></section>',
    mistake: 'Mutating DOM elements directly with document.getElementById instead of letting React state drive renders.',
    interviewQ: 'Why does React use a Virtual DOM?',
    interviewA: 'It diffs lightweight JS object trees in memory and batches minimal updates to the expensive browser DOM.',
    exercise: 'Render a greeting card showing your username and current XP.'
  },
  {
    title: 'Installation and Setup',
    moduleTitle: 'React Foundations',
    difficulty: 'BEGINNER',
    intro: 'Vite scaffolds ultra-fast React + TypeScript + Tailwind CSS workspaces with instant ESM bundling.',
    beginner: 'Run npm create vite@latest my-app -- --template react-ts and npm install.',
    theory: 'Vite serves native ES modules during development without rebuilding the entire bundle on every save, and outputs optimized Rollup chunks for production.',
    syntax: 'npm create vite@latest javamastery-ui -- --template react-ts',
    code: `// src/main.tsx\nimport { createRoot } from 'react-dom/client';\nimport App from './App';\n\ncreateRoot(document.getElementById('root')!).render(<App />);`,
    output: 'VITE v8 ready in 180 ms -> Local: http://localhost:3000/',
    mistake: 'Trying to access process.env in Vite client code instead of import.meta.env.VITE_*.',
    interviewQ: 'How are environment variables exposed in Vite React apps?',
    interviewA: 'Only variables prefixed with VITE_ are exposed to client code via import.meta.env.',
    exercise: 'Create a Vite React TypeScript app and configure Tailwind CSS.'
  },
  {
    title: 'JSX',
    moduleTitle: 'React Foundations',
    difficulty: 'BEGINNER',
    intro: 'JSX lets you write expressive HTML-like markup directly inside JavaScript/TypeScript with full type checking.',
    beginner: 'Use className instead of class, wrap expressions in { }, and return a single parent element or <>Fragment</>.',
    theory: 'The TypeScript/Babel compiler transforms JSX elements into React.jsx() function calls.',
    syntax: 'return (<><Header />{isReady && <Badge />}</>);',
    code: `export function XpSummary({ xp }: { xp: number }) {\n  return (\n    <div className="text-cyan-400 font-mono">\n      {xp > 0 ? \`Earned \${xp} XP\` : 'Start your first lesson'}\n    </div>\n  );\n}`,
    output: 'Earned 250 XP',
    mistake: 'Writing if/for statements directly inside JSX braces instead of ternary expressions or .map().',
    interviewQ: 'Can browsers execute JSX natively?',
    interviewA: 'No—build tools transpile JSX into standard JavaScript function calls before shipping to the browser.',
    exercise: 'Refactor a multi-div wrapper using React Fragments (<>...</>).'
  },
  {
    title: 'Components',
    moduleTitle: 'React Foundations',
    difficulty: 'BEGINNER',
    intro: 'Components are reusable, composable UI functions that accept props and return JSX.',
    beginner: 'Always capitalize component names (TopicCard, not topicCard) so React distinguishes them from HTML tags.',
    theory: 'Small single-responsibility components improve readability, memoization boundaries, and code reuse across pages.',
    syntax: 'export function TopicCard({ title }: Props) { return <div>{title}</div>; }',
    code: `function StatBox({ label, value }: { label: string; value: number }) {\n  return <div><span>{label}: </span><strong>{value}</strong></div>;\n}\n\nexport default function StatsRow() {\n  return <StatBox label="Completed" value={14} />;\n}`,
    output: 'Completed: 14',
    mistake: 'Defining child components INSIDE another component’s render function (re-mounts and loses state every render!).',
    interviewQ: 'Why must component names start with an uppercase letter?',
    interviewA: 'JSX compiles lowercase tags like <card/> as intrinsic DOM strings, whereas uppercase <Card/> resolves to a JS component reference.',
    exercise: 'Extract a reusable CourseCard component from a dashboard grid.'
  },
  {
    title: 'Props',
    moduleTitle: 'Components & Data Flow',
    difficulty: 'BEGINNER',
    intro: 'Props pass read-only configuration and callback handlers down from parent components to children.',
    beginner: 'Never modify props inside a child component; treat props as strictly immutable.',
    theory: 'Unidirectional top-down data flow keeps state predictable: parents pass data down via props and receive events back via callback props.',
    syntax: '<QuizButton label="Submit Quiz" onConfirm={handleSubmit} />',
    code: `interface ActionBtnProps {\n  label: string;\n  onClick: () => void;\n}\nexport function ActionBtn({ label, onClick }: ActionBtnProps) {\n  return <button onClick={onClick}>{label}</button>;\n}`,
    output: '<button>Submit Quiz</button> (invokes parent handler on click)',
    mistake: 'Prop drilling through 6 intermediate layers when Context or composition fits better.',
    interviewQ: 'Props vs State?',
    interviewA: 'Props are immutable inputs passed from a parent; State is private mutable data owned and updated by the component itself.',
    exercise: 'Build a BadgeCard accepting title, tier, and children props.'
  },
  {
    title: 'State',
    moduleTitle: 'Components & Data Flow',
    difficulty: 'BEGINNER',
    intro: 'State stores dynamic component data that triggers a fresh re-render whenever updated via its setter.',
    beginner: 'Never mutate arrays/objects in state directly (arr.push); always return a fresh immutable copy ([...arr, item]).',
    theory: 'React checks reference equality (Object.is) to detect state changes. Batching combines multiple setState calls inside event handlers into one render.',
    syntax: 'const [items, setItems] = useState<string[]>([]);\nsetItems(prev => [...prev, newItem]);',
    code: `import { useState } from 'react';\nexport function StreakCounter() {\n  const [streak, setStreak] = useState(1);\n  return <button onClick={() => setStreak(s => s + 1)}>Streak: {streak}d</button>;\n}`,
    output: 'Clicking increments Streak: 1d -> Streak: 2d',
    mistake: 'Calling setCount(count + 1) twice in a row instead of functional updates setCount(c => c + 1).',
    interviewQ: 'Why use functional state updates like setCount(prev => prev + 1)?',
    interviewA: 'It guarantees reading the latest queued state even when multiple updates batch within the same render tick.',
    exercise: 'Create an interactive quiz answer selector storing selectedOptionId in state.'
  },
  {
    title: 'Event Handling',
    moduleTitle: 'Components & Data Flow',
    difficulty: 'BEGINNER',
    intro: 'React SyntheticEvents wrap browser events consistently for clicks, forms, and keyboard shortcuts.',
    beginner: 'Pass a function reference onClick={() => joinRoom(id)} — never invoke onClick={joinRoom(id)} directly during render!',
    theory: 'Always call e.preventDefault() inside form onSubmit handlers to prevent full-page browser reloads in SPAs.',
    syntax: '<form onSubmit={(e) => { e.preventDefault(); submitLogin(); }}>',
    code: `export function RoomJoinForm({ onJoin }: { onJoin: (code: string) => void }) {\n  return (\n    <button type="button" onClick={() => onJoin('JM-LIVE01')}>\n      Join Arena\n    </button>\n  );\n}`,
    output: 'Calls onJoin("JM-LIVE01") only when clicked',
    mistake: 'Writing onClick={handleClick()} with parentheses, causing infinite re-render loops!',
    interviewQ: 'Why does React wrap native events in SyntheticEvent?',
    interviewA: 'To provide consistent cross-browser properties and unified event delegation at the root container.',
    exercise: 'Build a search input handling onChange and Escape key clear via onKeyDown.'
  },
  {
    title: 'Conditional Rendering',
    moduleTitle: 'Components & Data Flow',
    difficulty: 'BEGINNER',
    intro: 'Render loading skeletons, empty states, authenticated views, and error alerts cleanly based on component state.',
    beginner: 'Avoid {count && <Badge/>} when count can be 0 (React renders literal "0"!); use {count > 0 && <Badge/>}.',
    theory: 'Early returns keep loading and error branches readable instead of deeply nested ternary pyramids.',
    syntax: 'if (loading) return <Skeleton />;\nif (error) return <ErrorBanner message={error} />;',
    code: `export function ArenaStatus({ isLive }: { isLive: boolean }) {\n  return isLive ? <span>Competition Active</span> : <span>Waiting in Lobby</span>;\n}`,
    output: 'Competition Active (when isLive=true)',
    mistake: 'Accidentally rendering "0" on screen via {items.length && <List/>}.',
    interviewQ: 'Why does {0 && <Component/>} render 0 in JSX?',
    interviewA: 'Because 0 is falsy in JS, so && short-circuits and returns 0, which React renders as text.',
    exercise: 'Add Loading, Empty, Error, and Populated states to a Leaderboard table.'
  },
  {
    title: 'Lists and Keys',
    moduleTitle: 'Components & Data Flow',
    difficulty: 'BEGINNER',
    intro: 'Render dynamic collections with .map() and stable unique IDs as React key props.',
    beginner: 'Always use unique database IDs (key={topic.id}), never array index, when items can reorder, insert, or delete.',
    theory: 'Keys allow React’s diffing engine to match existing DOM nodes and preserve component state across reorders.',
    syntax: '{topics.map(t => <TopicRow key={t.id} topic={t} />)}',
    code: `export function TopicList({ items }: { items: { id: string; title: string }[] }) {\n  return <ul>{items.map(t => <li key={t.id}>{t.title}</li>)}</ul>;\n}`,
    output: '<ul><li>Introduction to Java</li>...</ul>',
    mistake: 'Using key={index} on filterable or sortable tables, causing stale input focus or wrong row animations.',
    interviewQ: 'What breaks if you use array index as key in a dynamic list?',
    interviewA: 'Reordering or deleting items shifts indices, causing React to reuse wrong DOM/state bindings.',
    exercise: 'Render a sortable leaderboard table keyed strictly by userId.'
  },
  {
    title: 'React Hooks',
    moduleTitle: 'Hooks & Lifecycle',
    difficulty: 'INTERMEDIATE',
    intro: 'Hooks unlock state, side-effects, refs, memoization, and shared context inside clean functional components.',
    beginner: 'Obey the two Rules of Hooks: only call hooks at the top level (never inside if/loops), and only inside React functions.',
    theory: 'React tracks hooks by call order across renders; conditional hooks break internal linked-list alignment.',
    syntax: '// Top-level only: useState, useEffect, useContext, useRef, useMemo',
    code: `import { useState, useEffect } from 'react';\nexport function useDocumentTitle(title: string) {\n  useEffect(() => { document.title = title; }, [title]);\n}`,
    output: 'Updates document.title cleanly whenever title changes',
    mistake: 'Calling useEffect or useState inside an if (user) condition.',
    interviewQ: 'Why can’t Hooks be called conditionally?',
    interviewA: 'React relies on deterministic hook call order on every render to associate state slots.',
    exercise: 'Write a custom useLocalFilter(items, query) hook.'
  },
  {
    title: 'useState',
    moduleTitle: 'Hooks & Lifecycle',
    difficulty: 'BEGINNER',
    intro: 'useState manages local reactive state, supporting lazy initializer functions for expensive defaults.',
    beginner: 'Pass a function () => computeHeavy() to useState if initial computation is expensive so it runs only once.',
    theory: 'Updates trigger asynchronous re-renders and preserve values between renders via React Fiber hooks.',
    syntax: 'const [answerMap, setAnswerMap] = useState<Record<string, string>>({});',
    code: `import { useState } from 'react';\nexport function QuizPicker() {\n  const [selected, setSelected] = useState<string | null>(null);\n  return <button onClick={() => setSelected('opt-A')}>Selected: {selected ?? 'None'}</button>;\n}`,
    output: 'Selected: opt-A',
    mistake: 'Duplicating derivable state (e.g., storing filteredItems in useState instead of computing it directly from items + query).',
    interviewQ: 'When should you derive a value during render instead of storing it in useState?',
    interviewA: 'Whenever it can be computed cleanly from existing props/state—avoiding out-of-sync state bugs.',
    exercise: 'Manage quiz answers in a single Record<questionId, optionId> state object.'
  },
  {
    title: 'useEffect',
    moduleTitle: 'Hooks & Lifecycle',
    difficulty: 'INTERMEDIATE',
    intro: 'useEffect synchronizes React components with external systems: API fetches, WebSocket subscriptions, and timers.',
    beginner: 'Always return a cleanup function for intervals, event listeners, and WebSocket connections!',
    theory: 'The dependency array controls execution: [] runs on mount/unmount, [id] runs whenever id changes. Use AbortController to cancel stale fetch/Axios calls.',
    syntax: 'useEffect(() => { const ws = connect(); return () => ws.close(); }, [roomId]);',
    code: `import { useEffect, useState } from 'react';\nexport function Countdown({ seconds }: { seconds: number }) {\n  const [left, setLeft] = useState(seconds);\n  useEffect(() => {\n    const id = setInterval(() => setLeft(s => Math.max(0, s - 1)), 1000);\n    return () => clearInterval(id);\n  }, []);\n  return <span>{left}s</span>;\n}`,
    output: 'Counts down cleanly and clears interval on unmount',
    mistake: 'Omitting dependencies or forgetting clearInterval/ws.close() in the cleanup return.',
    interviewQ: 'Why does React StrictMode run useEffect twice in development?',
    interviewA: 'To expose missing cleanup functions (like unclosed WebSockets or duplicate timers) before production.',
    exercise: 'Fetch topic details inside useEffect using AbortController cancellation.'
  },
  {
    title: 'useContext',
    moduleTitle: 'Hooks & Lifecycle',
    difficulty: 'INTERMEDIATE',
    intro: 'useContext shares global application state—such as authenticated user profile and JWT memory token—without prop drilling.',
    beginner: 'Wrap your App in <AuthProvider> and read { user, login, logout } anywhere with useAuth().',
    theory: 'Keep Context values focused (split AuthContext from rapidly changing ArenaTimerContext) so consumers do not re-render unnecessarily.',
    syntax: 'const AuthContext = createContext<AuthCtx | null>(null);\nconst auth = useContext(AuthContext);',
    code: `import { createContext, useContext } from 'react';\nconst ThemeCtx = createContext<'dark'>('dark');\nexport function ModeLabel() {\n  const mode = useContext(ThemeCtx);\n  return <span>Theme: {mode}</span>;\n}`,
    output: 'Theme: dark',
    mistake: 'Putting high-frequency 60fps animation counters into a top-level Context Provider.',
    interviewQ: 'How do you prevent unnecessary re-renders when using Context?',
    interviewA: 'Split state by update frequency and memoize Provider value objects with useMemo.',
    exercise: 'Create an AuthContext holding user profile and in-memory Bearer token.'
  },
  {
    title: 'useRef',
    moduleTitle: 'Hooks & Lifecycle',
    difficulty: 'INTERMEDIATE',
    intro: 'useRef holds mutable references (DOM elements, WebSocket instances, timer IDs) across renders without triggering re-renders.',
    beginner: 'Use ref.current for imperative focus() calls or storing a live WebSocket client reference.',
    theory: 'Unlike useState, mutating ref.current happens synchronously and never schedules a component re-render.',
    syntax: 'const socketRef = useRef<WebSocket | null>(null);',
    code: `import { useRef } from 'react';\nexport function CodeInputFocus() {\n  const inputRef = useRef<HTMLInputElement>(null);\n  return <><input ref={inputRef} /><button onClick={() => inputRef.current?.focus()}>Focus</button></>;\n}`,
    output: 'Focuses the input element cleanly on button click',
    mistake: 'Reading ref.current during render for UI output instead of inside handlers or effects.',
    interviewQ: 'useRef vs useState?',
    interviewA: 'Updating useState triggers a re-render; mutating useRef.current persists across renders silently without re-rendering.',
    exercise: 'Store a STOMP/WebSocket instance in useRef and close it in useEffect cleanup.'
  },
  {
    title: 'React Router',
    moduleTitle: 'Routing & Forms',
    difficulty: 'BEGINNER',
    intro: 'React Router enables instant multi-page SPA navigation with dynamic params (/learn/:courseSlug/:topicSlug) and protected routes.',
    beginner: 'Use <Link> and useNavigate() instead of <a href> so in-memory auth state is never wiped by full-page reloads.',
    theory: 'Wrap admin and student-only pages inside <ProtectedRoute requiredRole="ROLE_ADMIN"> components.',
    syntax: '<Route path="/arena/:roomId" element={<LiveArenaRoom />} />',
    code: `import { Link, useParams } from 'react-router-dom';\nexport function TopicBreadcrumb() {\n  const { courseSlug } = useParams();\n  return <Link to={\`/learn/\${courseSlug}\`}>{courseSlug}</Link>;\n}`,
    output: 'Navigates instantaneously without full browser reload',
    mistake: 'Using window.location.href inside an SPA (destroys in-memory JWT state!).',
    interviewQ: 'How do you implement role-based route protection in React Router?',
    interviewA: 'Create a wrapper component checking auth.user and role, returning <Navigate to="/login" replace /> when unauthorized.',
    exercise: 'Configure routes for Landing, Dashboard, Learn, Arena, Projects, and Admin.'
  },
  {
    title: 'Forms',
    moduleTitle: 'Routing & Forms',
    difficulty: 'BEGINNER',
    intro: 'Controlled forms bind input values to React state for instant validation, error messages, and disabled submit states.',
    beginner: 'Disable the Submit button while isSubmitting is true to prevent duplicate POST requests.',
    theory: 'Client-side validation provides immediate UX feedback while Spring Boot Bean Validation (@Valid) enforces authoritative server security.',
    syntax: '<input value={email} onChange={e => setEmail(e.target.value)} required />',
    code: `import { useState } from 'react';\nexport function RoomCodeInput({ onSubmit }: { onSubmit: (c: string) => void }) {\n  const [code, setCode] = useState('');\n  return (\n    <form onSubmit={e => { e.preventDefault(); if (code.trim()) onSubmit(code.trim()); }}>\n      <input value={code} onChange={e => setCode(e.target.value.toUpperCase())} />\n    </form>\n  );\n}`,
    output: 'Normalizes room code to uppercase and submits safely',
    mistake: 'Forgetting e.preventDefault() on form submit.',
    interviewQ: 'Controlled vs Uncontrolled form inputs?',
    interviewA: 'Controlled inputs store value in React state via onChange; uncontrolled inputs read DOM values via useRef on submit.',
    exercise: 'Add inline email and password length validation to a Registration form.'
  },
  {
    title: 'API Integration',
    moduleTitle: 'Backend Connectivity',
    difficulty: 'INTERMEDIATE',
    intro: 'Clean React apps centralize backend API calls into typed service modules handling loading, error, and auth states.',
    beginner: 'Keep fetch/Axios calls out of UI components inside src/services/api.ts.',
    theory: 'Centralized error normalization maps HTTP 400/401/403/409 responses into clear user notifications.',
    syntax: 'const { data } = await api.post<QuizResult>(`/quizzes/${id}/submit`, payload);',
    code: `// Clean service call pattern\nexport async function fetchLeaderboard(apiBase: string) {\n  const res = await fetch(\`\${apiBase}/api/leaderboard\`);\n  if (!res.ok) throw new Error('Failed to load leaderboard');\n  return res.json();\n}`,
    output: 'Returns typed JSON array or throws clean error message',
    mistake: 'Ignoring non-2xx HTTP responses (fetch does not reject on 404/500!).',
    interviewQ: 'Why must you check response.ok when using fetch()?',
    interviewA: 'fetch() only rejects on network failures; 4xx and 5xx HTTP responses resolve normally with response.ok === false.',
    exercise: 'Create a typed fetchCompetitionResults(id) helper with error handling.'
  },
  {
    title: 'Axios',
    moduleTitle: 'Backend Connectivity',
    difficulty: 'INTERMEDIATE',
    intro: 'Axios simplifies REST integration with baseURL configuration, automatic JSON parsing, timeouts, and request/response interceptors.',
    beginner: 'Attach Authorization: Bearer <token> once inside an Axios request interceptor instead of repeating headers on every call.',
    theory: 'Response interceptors can globally catch 401 Unauthorized responses and trigger clean session expiration handling.',
    syntax: 'api.interceptors.request.use(cfg => { if (token) cfg.headers.Authorization = `Bearer ${token}`; return cfg; });',
    code: `import axios from 'axios';

export const http = axios.create({
  baseURL: '/api',
  timeout: 10000,
});

http.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('jm_token');
  if (token) {
    config.headers.Authorization = \`Bearer \${token}\`;
  }
  return config;
});`,
    output: 'Every api.get/post automatically prefixes /api and attaches Authorization Bearer token',
    mistake: 'Creating multiple unconfigured axios.get() calls without shared baseURL or auth interceptor.',
    interviewQ: 'What advantage do Axios interceptors provide in JWT apps?',
    interviewA: 'They inject Bearer headers automatically on outbound requests and centralize 401/403 error handling on responses.',
    exercise: 'Wire an Axios request interceptor injecting an in-memory JWT.'
  },
  {
    title: 'Authentication',
    moduleTitle: 'Backend Connectivity',
    difficulty: 'ADVANCED',
    intro: 'Frontend authentication keeps JWT tokens safely in JS memory, guards routes, and relies on server verification for all privileges.',
    beginner: 'Store tokens in React state/memory (never localStorage) and always verify roles on the Spring Boot backend.',
    theory: 'In-memory token storage prevents XSS scripts from harvesting persisted tokens out of localStorage; React Router redirects unauthenticated users smoothly.',
    syntax: 'setMemoryAuthToken(res.data.token); // Never localStorage.setItem("token", ...)',
    code: `let memoryToken: string | null = null;\nexport function setAuthToken(t: string | null) { memoryToken = t; }\nexport function getAuthToken() { return memoryToken; }`,
    output: 'Token held securely in module memory only',
    mistake: 'Checking role === "ROLE_ADMIN" only in React UI without @PreAuthorize on Spring Boot endpoints.',
    interviewQ: 'Why avoid storing JWT tokens in localStorage?',
    interviewA: 'Any third-party script or XSS vulnerability on the page can read localStorage directly.',
    exercise: 'Build a login flow storing user profile in Context and token in JS memory.'
  },
  {
    title: 'State Management',
    moduleTitle: 'Architecture & Production',
    difficulty: 'INTERMEDIATE',
    intro: 'Distinguish Server Cache State (courses, leaderboards), Global App State (auth), and Local UI State (modals, filters).',
    beginner: 'Don’t throw local dropdown toggles into global state—keep state as close to where it’s used as possible.',
    theory: 'Structured hooks and Context providers scale cleanly across dozens of views when state boundaries are separated clearly.',
    syntax: '// Local: useState | Shared App: Context | Live Sync: WebSocket + Reconciliation',
    code: `export function useFilteredList<T>(items: T[], pred: (item: T) => boolean) {\n  return items.filter(pred);\n}`,
    output: 'Computes filtered view deterministically without duplicate state',
    mistake: 'Mirroring server data into redundant global stores that drift out of date.',
    interviewQ: 'How should real-time WebSocket leaderboard state be merged in React?',
    interviewA: 'Treat server broadcasts as authoritative snapshots and replace or idempotently merge by userId.',
    exercise: 'Audit your Dashboard components to classify local vs global state.'
  },
  {
    title: 'Component Lifecycle',
    moduleTitle: 'Hooks & Lifecycle',
    difficulty: 'INTERMEDIATE',
    intro: 'Functional components progress through Mount, Re-render (Update), and Unmount phases synchronized via hooks.',
    beginner: 'Mount runs initial render + useEffect; Update re-runs on state/prop changes; Unmount runs effect cleanups.',
    theory: 'Understanding render purity ensures side effects never execute directly during the render phase—only inside useEffect or event handlers.',
    syntax: '// Mount -> Effects -> Updates -> Cleanup -> Unmount',
    code: `import { useEffect } from 'react';\nexport function RoomPresence({ roomId }: { roomId: string }) {\n  useEffect(() => {\n    return () => { /* Leave room cleanup on unmount */ };\n  }, [roomId]);\n  return null;\n}`,
    output: 'Cleans up room subscription when switching rooms or leaving page',
    mistake: 'Calling setState unconditionally inside the render body (causes infinite loop).',
    interviewQ: 'When does a useEffect cleanup function execute?',
    interviewA: 'Before the effect re-runs on dependency change, and once on final component unmount.',
    exercise: 'Trace exact execution order of console logs across Mount, State Update, and Unmount.'
  },
  {
    title: 'Project Structure',
    moduleTitle: 'Architecture & Production',
    difficulty: 'INTERMEDIATE',
    intro: 'Scalable React applications organize code into pages/, components/, context/, services/, hooks/, types/, and data/.',
    beginner: 'Keep UI components focused on presentation, services on HTTP/WebSockets, and pages on route composition.',
    theory: 'Clean folder boundaries keep files modular (<400 lines) and make onboarding new teammates effortless.',
    syntax: 'src/{components,context,data,hooks,pages,services,types}',
    code: `// Recommended modular Vite + React TypeScript folder layout:
// src/
//   components/  -> Reusable UI (Navbar.tsx, CodeBlock.tsx)
//   context/     -> Shared app state (AuthContext.tsx)
//   data/        -> Curriculum syllabus & quiz datasets
//   pages/       -> Route views (LearnHubPage.tsx, ArenaRoomPage.tsx)
//   services/    -> Typed API + WebSocket clients (api.ts)
//   types/       -> Shared TypeScript interfaces (domain.ts)
export const FEATURE_FOLDERS = ['components', 'context', 'data', 'pages', 'services', 'types'] as const;`,
    output: 'Modular feature-aligned React codebase cleanly separated by responsibility',
    mistake: 'Putting 2,000 lines of API calls, state, and JSX inside one giant App.tsx.',
    interviewQ: 'How do you keep a large React codebase maintainable?',
    interviewA: 'Separate domain types, API services, reusable UI primitives, and route-level page containers.',
    exercise: 'Organize the Student Management frontend into components, services, and pages.'
  },
  {
    title: 'React with Spring Boot',
    moduleTitle: 'Full-Stack Integration',
    difficulty: 'ADVANCED',
    intro: 'Connecting React + Axios to Spring Boot requires aligned DTO contracts, CORS allowlists, and JWT Bearer interceptors.',
    beginner: 'Configure CorsConfig in Spring Boot to allow http://localhost:3000 and point Axios baseURL to http://localhost:8080/api.',
    theory: 'WebSocket live arenas connect React (@stomp/stompjs) to Spring Boot’s /ws STOMP broker, subscribing to /topic/competitions/{id}.',
    syntax: 'VITE_API_BASE_URL=http://localhost:8080\nVITE_WS_URL=ws://localhost:8080/ws',
    code: `import { useEffect, useState } from 'react';
import { http } from '../services/api';

interface CourseDto { id: number; slug: string; title: string; }

export function SpringCoursesList() {
  const [courses, setCourses] = useState<CourseDto[]>([]);

  useEffect(() => {
    http.get<CourseDto[]>('/courses').then(res => setCourses(res.data));
  }, []);

  return <ul>{courses.map(c => <li key={c.id}>{c.title}</li>)}</ul>;
}`,
    output: 'GET http://localhost:8080/api/courses -> renders Spring Boot JSON array in React',
    mistake: 'Using wildcard CORS (*) on credentialed routes or mismatching DTO camelCase property names.',
    interviewQ: 'How does React receive real-time quiz broadcasts from Spring Boot?',
    interviewA: 'Via STOMP over WebSocket subscribing to /topic/competitions/{id} while Spring broadcasts via SimpMessagingTemplate.',
    exercise: 'Configure CORS in SecurityConfig.java and verify a POST /api/auth/login call from React.'
  },
  {
    title: 'React with MySQL through Spring Boot APIs',
    moduleTitle: 'Full-Stack Integration',
    difficulty: 'ADVANCED',
    intro: 'React never connects to MySQL directly; it communicates securely through Spring Boot REST APIs, JPA, and MySQL.',
    beginner: 'End-to-end flow: React Form -> Axios POST -> Spring Controller (@Valid) -> Service (@Transactional) -> JPA -> MySQL.',
    theory: 'Keeping database credentials strictly on the Spring Boot server protects MySQL from browser exposure while enforcing JWT authentication, input validation, and business invariants.',
    syntax: 'React UI -> Axios (JWT) -> Spring Boot REST -> JPA/Hibernate -> MySQL 8',
    code: `import { useState } from 'react';
import { http } from '../services/api';

export function QuizSubmitButton({ quizId, answers }: { quizId: string; answers: Record<string, string> }) {
  const [result, setResult] = useState<{ score: number; passed: boolean } | null>(null);

  const handleSubmit = async () => {
    // 1. React POSTs selected answers to Spring Boot
    // 2. Spring grades against MySQL & stores quiz_attempt atomically
    const { data } = await http.post(\`/quizzes/\${quizId}/submit\`, { answers });
    setResult(data);
  };

  return (
    <div>
      <button onClick={handleSubmit}>Submit to Backend</button>
      {result && <p>Saved Score: {result.score} ({result.passed ? 'Passed' : 'Try Again'})</p>}
    </div>
  );
}`,
    output: 'QuizAttempt persisted in MySQL; React renders verified score + updated XP!',
    mistake: 'Trusting client-calculated quiz scores or XP totals sent in a JSON request body.',
    interviewQ: 'Why must quiz scores and XP always be computed on the Spring Boot + MySQL server?',
    interviewA: 'Browser requests can be forged via DevTools or cURL; authoritative grading on the server prevents score tampering.',
    exercise: 'Trace a complete Quiz submission from React button click to MySQL INSERT and UI update.'
  },
  {
    title: 'HTML5, CSS3 and Semantic Forms',
    moduleTitle: 'Web Development Fundamentals',
    difficulty: 'BEGINNER',
    intro: 'Every web frontend starts with semantic HTML5 structure, accessible form controls, and modern CSS3 Flexbox/Grid layouts.',
    beginner: 'Use semantic tags (<header>, <main>, <form>, <label for="...">), native required/type="email" validation, and CSS Flexbox.',
    theory: 'Semantic HTML improves accessibility (screen readers), keyboard tab navigation, and SEO while built-in constraint attributes validate emails, min/max numbers, and required fields before JavaScript even submits.',
    syntax: '<form id="empForm"><label for="email">Email</label><input id="email" type="email" required /></form>',
    code: `import { useState } from 'react';

export function SemanticEmployeeForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  return (
    <form className="space-y-3" onSubmit={(e) => e.preventDefault()}>
      <label className="block text-sm">Full Name
        <input value={name} onChange={e => setName(e.target.value)} required className="block border p-2" />
      </label>
      <label className="block text-sm">Work Email
        <input type="email" value={email} onChange={e => setEmail(e.target.value)} required className="block border p-2" />
      </label>
      <button type="submit">Save Employee</button>
    </form>
  );
}`,
    output: 'Semantic HTML5 form validates empty fields and invalid email formats automatically.',
    mistake: 'Using clickable <div> elements instead of <button type="submit"> or omitting <label> associations.',
    interviewQ: 'What is the CSS Box Model?',
    interviewA: 'Every HTML element is rendered as Content -> Padding -> Border -> Margin, controlled cleanly via box-sizing: border-box.',
    exercise: 'Build a responsive 2-column employee registration card using CSS Grid/Flexbox.'
  },
  {
    title: 'JavaScript ES6+, DOM and JSON',
    moduleTitle: 'Web Development Fundamentals',
    difficulty: 'BEGINNER',
    intro: 'JavaScript powers browser interactivity through DOM manipulation, ES6+ async/await, array methods, and JSON serialization.',
    beginner: 'Use const/let, arrow functions, JSON.stringify() to send objects to Java APIs, and JSON.parse() to read responses.',
    theory: 'DOM APIs (document.querySelector, addEventListener) update the live browser page without full reloads. JSON (JavaScript Object Notation) is the lightweight key-value text format shared between JavaScript frontends and Spring Boot Jackson backends.',
    syntax: 'const jsonBody = JSON.stringify({ fullName, department });\nconst parsed = JSON.parse(rawText);',
    code: `import { useState } from 'react';

export function JsonPayloadPreview() {
  const [emp] = useState({ empCode: 'EMP-101', fullName: 'Aarav', salary: 55000 });
  const serialized = JSON.stringify(emp, null, 2);
  return <pre>{serialized}</pre>;
}`,
    output: '{\n  "empCode": "EMP-101",\n  "fullName": "Aarav",\n  "salary": 55000\n}',
    mistake: 'Mutating objects unintentionally or using var instead of const/let with block scope.',
    interviewQ: 'What is event bubbling in the DOM?',
    interviewA: 'An event triggered on a nested element propagates upward through parent elements unless stopped with event.stopPropagation().',
    exercise: 'Validate a registration form in JS/TS and preview the serialized JSON payload before calling fetch().'
  },
  {
    title: 'HTTP, HTTPS and Client-Server REST',
    moduleTitle: 'Web Development Fundamentals',
    difficulty: 'BEGINNER',
    intro: 'Understanding HTTP verbs, TLS encryption (HTTPS), headers, and status codes unlocks debugging any frontend-to-backend issue.',
    beginner: 'Browser sends Request (Method + URL + Headers + JSON Body) -> Server replies with Status Code (200/201/400/401/404/500) + JSON.',
    theory: 'HTTP is stateless: every request carries what the server needs (such as Authorization: Bearer <jwt>). HTTPS wraps HTTP in TLS encryption. Status families: 2xx Success, 3xx Redirect, 4xx Client Error, 5xx Server Error.',
    syntax: 'GET /api/employees -> 200 OK\nPOST /api/employees -> 201 Created\nInvalid DTO -> 400 Bad Request',
    code: `export async function inspectRestCall() {
  const res = await fetch('/api/employees', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Kavya', department: 'Backend' })
  });
  return { status: res.status, ok: res.ok };
}`,
    output: '{ "status": 201, "ok": true }',
    mistake: 'Assuming fetch() rejects on HTTP 404 or 500 errors (fetch only rejects on network failure—always check if (!res.ok)!).',
    interviewQ: 'What is the difference between 401 Unauthorized and 403 Forbidden?',
    interviewA: '401 means missing/invalid authentication credentials; 403 means the server knows who you are, but your role lacks permission.',
    exercise: 'Inspect Network tab headers, request payload, and status code in browser DevTools for a POST API call.'
  },
  {
    title: 'Employee Registration Frontend Lab',
    moduleTitle: 'Web Development Fundamentals',
    difficulty: 'INTERMEDIATE',
    intro: 'Combine HTML5 forms, client-side validation, JSON fetch/Axios submission, and instant error/success feedback in one practical.',
    beginner: 'Validate name, email, department, and positive salary on the client, disable the button while submitting, and show server feedback.',
    theory: 'Client-side validation delivers instant UX feedback without network delay, while Spring Boot @Valid re-validates on the server so forged curl/Postman requests can never bypass rules.',
    syntax: 'Client Validate -> Disable Submit -> POST /api/employees -> Render Success/Error',
    code: `import { FormEvent, useState } from 'react';

export function EmployeeRegistrationLab() {
  const [name, setName] = useState('');
  const [dept, setDept] = useState('Engineering');
  const [status, setStatus] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setStatus('Please enter a valid employee name.');
      return;
    }
    setStatus(\`Registered \${name.trim()} in \${dept}!\`);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <input value={name} onChange={e => setName(e.target.value)} placeholder="Employee Name" />
      <select value={dept} onChange={e => setDept(e.target.value)}>
        <option>Engineering</option><option>HR</option><option>Finance</option>
      </select>
      <button type="submit">Register Employee</button>
      {status && <p>{status}</p>}
    </form>
  );
}`,
    output: 'Registered Aarav Sharma in Engineering!',
    mistake: 'Relying solely on frontend validation without matching @Valid rules in the Spring Boot backend.',
    interviewQ: 'Why do we validate forms on BOTH frontend and backend?',
    interviewA: 'Frontend validation improves user experience immediately; backend validation enforces security and data integrity against direct API calls.',
    exercise: 'Connect EmployeeRegistrationLab to a POST /api/employees Spring Boot endpoint with loading state.'
  }
];

function toSlug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function buildReactLineNotes(spec: ReactSpec): { line: string; meaning: string }[] {
  const codeLines = spec.code
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('//') && !l.startsWith('import '));
  const notes = [
    { line: spec.syntax.split('\n')[0], meaning: spec.beginner },
  ];
  if (codeLines[0]) {
    notes.push({ line: codeLines[0], meaning: `Declares the component/hook pattern for ${spec.title}.` });
  }
  if (codeLines[1]) {
    notes.push({ line: codeLines[1], meaning: 'Handles reactive state, JSX rendering, or typed event flow.' });
  }
  return notes;
}

export const REACT_TOPICS: TopicItem[] = REACT_SPECS.map((spec, idx) => ({
  id: `react-js-${idx + 1}`,
  courseSlug: 'react-js',
  chapterNumber: idx + 1,
  moduleTitle: spec.moduleTitle,
  slug: toSlug(spec.title),
  title: spec.title,
  difficulty: spec.difficulty,
  estimatedMinutes: 14 + (idx % 3) * 4,
  xpReward: spec.difficulty === 'BEGINNER' ? 50 : spec.difficulty === 'INTERMEDIATE' ? 75 : 100,
  introduction: spec.intro,
  beginnerExplanation: spec.beginner,
  detailedTheory: spec.theory,
  realWorldExample: 'Applied directly inside JavaMastery’s React 19 + Spring Boot frontend architecture.',
  syntax: spec.syntax,
  codeExample: spec.code,
  codeLanguage: 'tsx',
  expectedOutput: spec.output,
  lineByLine: buildReactLineNotes(spec),
  commonMistakes: [spec.mistake],
  interviewQuestions: [{ question: spec.interviewQ, answer: spec.interviewA }],
  practiceExercises: [spec.exercise],
}));

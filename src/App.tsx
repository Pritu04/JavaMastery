import { useEffect } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useSearchParams,
} from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { BackNavBar } from './components/BackNavBar';
import { Footer } from './components/Footer';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { LearnHubPage } from './pages/LearnHubPage';
import { TopicPage } from './pages/TopicPage';
import { TopicQuizPage } from './pages/TopicQuizPage';
import { ArenaLobbyPage } from './pages/ArenaLobbyPage';
import { ArenaRoomPage } from './pages/ArenaRoomPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { DevSpacePage } from './pages/DevSpacePage';
import { StudentDashboardPage } from './pages/StudentDashboardPage';
import { AchievementsPage } from './pages/AchievementsPage';
import { ProfilePage } from './pages/ProfilePage';
import { CommunityPage } from './pages/CommunityPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { SuperAdminDashboardPage } from './pages/SuperAdminDashboardPage';
import { InterviewPrepPage } from './pages/InterviewPrepPage';
import { SignUpGate } from './components/SignUpGate';
import { WorkspaceShell } from './components/WorkspaceShell';
import {
  clearLockedStudentRoomCode,
  getLockedStudentRoomCode,
  setLockedStudentRoomCode,
} from './utils/inviteLink';
import { NavigationProvider } from './context/NavigationContext';

function HomeOrJoinRedirect() {
  const [params] = useSearchParams();
  const location = useLocation();
  const joinCode = params.get('join')?.trim();
  const roomId = params.get('room')?.trim();

  if (joinCode) {
    const forward = new URLSearchParams(params);
    forward.delete('join');
    const qs = forward.toString();
    return (
      <Navigate
        to={`/arena/join/${encodeURIComponent(joinCode)}${qs ? `?${qs}` : ''}`}
        replace
      />
    );
  }
  if (roomId) {
    return <Navigate to={`/arena/${encodeURIComponent(roomId)}`} replace />;
  }
  if (location.pathname !== '/') {
    return <Navigate to="/" replace />;
  }
  return <LandingPage />;
}

function StudentOnlyTopBar({ roomCode }: { roomCode: string }) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#090D16]/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-sky-400 font-display text-sm font-bold text-slate-950">
            JM
          </span>
          <span className="font-display text-base font-bold text-white tracking-tight">
            JavaMastery <span className="text-sky-400">Quiz</span>
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="rounded-md border border-sky-400/30 bg-sky-950/30 px-2.5 py-1 font-mono text-sky-300">
            Room: {roomCode}
          </span>
        </div>
      </div>
    </header>
  );
}

function AppShell() {
  const location = useLocation();
  const { isAdmin, isAuthenticated } = useAuth();
  const searchParams = new URLSearchParams(location.search);
  const joinParam = searchParams.get('join')?.trim();
  const modeParam = searchParams.get('m')?.trim();
  const isHostTransfer = searchParams.get('host') === '1';

  const joinRouteMatch = location.pathname.match(/^\/arena\/join\/([^/]+)/i);
  const routeJoinCode = joinRouteMatch ? decodeURIComponent(joinRouteMatch[1]).toUpperCase() : null;

  // Determine whether this browser tab is locked in Student Quiz-Only Mode
  const activeUrlRoomCode = routeJoinCode || (joinParam ? joinParam.toUpperCase() : null);
  const storedLock = getLockedStudentRoomCode();

  useEffect(() => {
    if (isHostTransfer || isAdmin) {
      clearLockedStudentRoomCode();
      return;
    }
    if (activeUrlRoomCode && (modeParam === 'student' || Boolean(routeJoinCode))) {
      setLockedStudentRoomCode(activeUrlRoomCode);
    }
  }, [activeUrlRoomCode, modeParam, routeJoinCode, isHostTransfer, isAdmin]);

  const effectiveLockCode =
    !isHostTransfer && !isAdmin
      ? modeParam === 'student' && activeUrlRoomCode
        ? activeUrlRoomCode
        : routeJoinCode || storedLock
      : null;

  const isStudentLocked = Boolean(effectiveLockCode);

  const isAllowedStudentPath =
    Boolean(routeJoinCode) || Boolean(joinParam);

  if (isStudentLocked && effectiveLockCode && !isAllowedStudentPath) {
    return <Navigate to={`/arena/join/${encodeURIComponent(effectiveLockCode)}`} replace />;
  }

  const isEntryOrAuthRoute = location.pathname === '/' || location.pathname.startsWith('/auth');
  const showWorkspaceDrawer = isAuthenticated && !isStudentLocked && !isEntryOrAuthRoute;

  const routeElement = (
    <Routes>
      <Route path="/" element={<HomeOrJoinRedirect />} />
      <Route path="/auth" element={<AuthPage />} />
      <Route
        path="/dashboard"
        element={
          <SignUpGate title="Sign Up to View Your Dashboard">
            <StudentDashboardPage />
          </SignUpGate>
        }
      />
      <Route
        path="/learn"
        element={
          <SignUpGate title="Sign Up Free to Access Courses & Notes">
            <LearnHubPage />
          </SignUpGate>
        }
      />
      <Route
        path="/learn/:courseSlug"
        element={
          <SignUpGate title="Sign Up Free to Access Course Chapters">
            <LearnHubPage />
          </SignUpGate>
        }
      />
      <Route
        path="/learn/:courseSlug/:topicSlug"
        element={
          <SignUpGate title="Sign Up Free to Open Lesson Notes & Code Lab">
            <TopicPage />
          </SignUpGate>
        }
      />
      <Route
        path="/quiz/:topicId"
        element={
          <SignUpGate title="Sign Up Free to Take Topic Quizzes">
            <TopicQuizPage />
          </SignUpGate>
        }
      />
      <Route
        path="/interview"
        element={
          <SignUpGate
            title="Sign Up Free to Unlock Placement Interview Prep"
            description="Create your free account to unlock all Technical Round questions (Java, Spring Boot, SQL, React), HR Round STAR scripts, Project Defense Q&A, and one-click PDF downloads."
          >
            <InterviewPrepPage />
          </SignUpGate>
        }
      />
      <Route
        path="/arena"
        element={
          <SignUpGate title="Sign Up Free to Enter Coding Arena">
            <ArenaLobbyPage />
          </SignUpGate>
        }
      />
      <Route
        path="/arena/join/:roomCode"
        element={<ArenaRoomPage studentLocked={isStudentLocked} />}
      />
      <Route
        path="/arena/:id"
        element={
          isHostTransfer ? (
            <ArenaRoomPage studentLocked={isStudentLocked} />
          ) : (
            <SignUpGate title="Sign Up Free to Join Live Arena Room">
              <ArenaRoomPage studentLocked={isStudentLocked} />
            </SignUpGate>
          )
        }
      />
      <Route
        path="/projects"
        element={
          <SignUpGate
            title="Sign Up Free to Open DevSpace Projects & Interview Q&A"
            description="Sign up free to explore full-stack Spring Boot + MySQL + React projects, step-by-step IDE setup guides, and project-specific Interview Defense Q&A with PDF downloads."
          >
            <DevSpacePage />
          </SignUpGate>
        }
      />
      <Route
        path="/projects/:projectSlug"
        element={
          <SignUpGate
            title="Sign Up Free to Open DevSpace Projects & Interview Q&A"
            description="Sign up free to explore full-stack Spring Boot + MySQL + React projects, step-by-step IDE setup guides, and project-specific Interview Defense Q&A with PDF downloads."
          >
            <DevSpacePage />
          </SignUpGate>
        }
      />
      <Route
        path="/leaderboard"
        element={
          <SignUpGate title="Sign Up Free to View Global Leaderboard">
            <LeaderboardPage />
          </SignUpGate>
        }
      />
      <Route
        path="/community"
        element={
          <SignUpGate title="Sign Up Free to Join Developer Community">
            <CommunityPage />
          </SignUpGate>
        }
      />
      <Route
        path="/achievements"
        element={
          <SignUpGate title="Sign Up Free to View Your Achievements">
            <AchievementsPage />
          </SignUpGate>
        }
      />
      <Route
        path="/profile"
        element={
          <SignUpGate title="Sign Up Free to View Your Profile">
            <ProfilePage />
          </SignUpGate>
        }
      />
      <Route path="/admin" element={<AdminDashboardPage />} />
      <Route path="/super-admin" element={<SuperAdminDashboardPage />} />
      <Route path="*" element={<HomeOrJoinRedirect />} />
    </Routes>
  );

  return (
    <NavigationProvider disabled={isStudentLocked}>
      <div className="min-h-screen flex flex-col bg-[#090D16] text-slate-100">
        {isStudentLocked && effectiveLockCode ? (
          <StudentOnlyTopBar roomCode={effectiveLockCode} />
        ) : (
          <Navbar />
        )}
        {!isStudentLocked && !showWorkspaceDrawer && <BackNavBar />}
        <main className="flex-1 flex flex-col">
          {showWorkspaceDrawer ? <WorkspaceShell>{routeElement}</WorkspaceShell> : routeElement}
        </main>
        {!isStudentLocked && !showWorkspaceDrawer && <Footer />}
      </div>
    </NavigationProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </AuthProvider>
  );
}

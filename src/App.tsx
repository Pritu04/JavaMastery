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
import {
  clearLockedStudentRoomCode,
  getLockedStudentRoomCode,
  setLockedStudentRoomCode,
} from './utils/inviteLink';
import { trackRouteVisit } from './utils/navigationHistory';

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
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#060913]/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 font-display text-sm font-bold text-white">
            JM
          </span>
          <span className="font-display text-base font-bold text-white tracking-tight">
            JavaMastery <span className="text-cyan-400">Quiz</span>
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="rounded-md border border-cyan-500/30 bg-cyan-950/30 px-2.5 py-1 font-mono text-cyan-300">
            Room: {roomCode}
          </span>
        </div>
      </div>
    </header>
  );
}

function AppShell() {
  const location = useLocation();
  const { isAdmin } = useAuth();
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

  // If student tries navigating to any other page (/, /learn, /projects, /arena, /admin, etc.),
  // keep them strictly on their assigned quiz page.
  const isAllowedStudentPath =
    Boolean(routeJoinCode) || Boolean(joinParam);

  if (isStudentLocked && effectiveLockCode && !isAllowedStudentPath) {
    return <Navigate to={`/arena/join/${encodeURIComponent(effectiveLockCode)}`} replace />;
  }

  useEffect(() => {
    if (!isStudentLocked) {
      trackRouteVisit(location.pathname, location.search);
    }
  }, [location.pathname, location.search, isStudentLocked]);

  return (
    <div className="min-h-screen flex flex-col bg-[#07090E] text-slate-100">
      {isStudentLocked && effectiveLockCode ? (
        <StudentOnlyTopBar roomCode={effectiveLockCode} />
      ) : (
        <Navbar />
      )}
      {!isStudentLocked && <BackNavBar />}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomeOrJoinRedirect />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/dashboard" element={<StudentDashboardPage />} />
          <Route path="/learn" element={<LearnHubPage />} />
          <Route path="/learn/:courseSlug" element={<LearnHubPage />} />
          <Route path="/learn/:courseSlug/:topicSlug" element={<TopicPage />} />
          <Route path="/quiz/:topicId" element={<TopicQuizPage />} />
          <Route path="/arena" element={<ArenaLobbyPage />} />
          <Route
            path="/arena/join/:roomCode"
            element={<ArenaRoomPage studentLocked={isStudentLocked} />}
          />
          <Route
            path="/arena/:id"
            element={<ArenaRoomPage studentLocked={isStudentLocked} />}
          />
          <Route path="/projects" element={<DevSpacePage />} />
          <Route path="/projects/:projectSlug" element={<DevSpacePage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/community" element={<CommunityPage />} />
          <Route path="/achievements" element={<AchievementsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="*" element={<HomeOrJoinRedirect />} />
        </Routes>
      </main>
      {!isStudentLocked && <Footer />}
    </div>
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

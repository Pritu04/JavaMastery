import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  Award,
  Bell,
  BookOpen,
  Code2,
  Cpu,
  Crown,
  Database,
  FileText,
  Layers,
  LayoutDashboard,
  LogOut,
  PanelLeft,
  PanelLeftClose,
  PanelLeftOpen,
  Shield,
  Swords,
  Terminal,
  Trophy,
  User,
  Users,
  Workflow,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigation } from '../context/NavigationContext';
import { formatPortalRoleLabel } from '../utils/accessControl';
import { resolveRoleThemeKey } from '../utils/roleTheme';
import { ThemeToggle } from './ThemeToggle';

interface DrawerNavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPrefix?: string;
}

const LEARNING_TRACK_ITEMS: DrawerNavItem[] = [
  { to: '/learn', label: 'Course Hub', icon: BookOpen },
  { to: '/learn/core-java', label: '01. Core Java', icon: Terminal, matchPrefix: '/learn/core-java' },
  { to: '/learn/sql', label: '02. SQL & MySQL', icon: Database, matchPrefix: '/learn/sql' },
  { to: '/learn/advanced-java', label: '03. Spring Boot', icon: Cpu, matchPrefix: '/learn/advanced-java' },
  { to: '/learn/react-js', label: '04. React JS', icon: Layers, matchPrefix: '/learn/react-js' },
  { to: '/learn?tab=flow', label: 'Course Flowchart', icon: Workflow },
];

const WORK_OUTCOME_ITEMS: DrawerNavItem[] = [
  { to: '/projects', label: 'DevSpace Projects', icon: Code2, matchPrefix: '/projects' },
  { to: '/arena', label: 'Coding Arena', icon: Swords, matchPrefix: '/arena' },
  { to: '/interview', label: 'Interview & PDFs', icon: FileText, matchPrefix: '/interview' },
  { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  { to: '/achievements', label: 'Achievements', icon: Award },
  { to: '/community', label: 'Community', icon: Users },
  { to: '/profile', label: 'My Profile', icon: User },
];

function resolvePageHeading(pathname: string, role?: string | null): { section: string; title: string } {
  if (pathname.startsWith('/super-admin')) {
    return { section: 'Super Admin Portal', title: 'Super Admin Dashboard' };
  }
  if (pathname.startsWith('/admin')) {
    return { section: 'Faculty / Admin Portal', title: 'Faculty / Admin Dashboard' };
  }
  if (pathname === '/dashboard') {
    return { section: 'Student Portal', title: 'Student Dashboard' };
  }
  if (pathname.startsWith('/learn/core-java')) return { section: 'Learning Tracks', title: 'Core Java Course' };
  if (pathname.startsWith('/learn/sql')) return { section: 'Learning Tracks', title: 'SQL & MySQL Track' };
  if (pathname.startsWith('/learn/advanced-java')) return { section: 'Learning Tracks', title: 'Spring Boot & JPA' };
  if (pathname.startsWith('/learn/react-js')) return { section: 'Learning Tracks', title: 'React JS Course' };
  if (pathname.startsWith('/learn')) return { section: 'Learning Tracks', title: 'Course Hub & Syllabus' };
  if (pathname.startsWith('/quiz')) return { section: 'Work & Outcomes', title: 'Topic Checkpoint Quiz' };
  if (pathname.startsWith('/projects')) return { section: 'Work & Outcomes', title: 'DevSpace Projects' };
  if (pathname.startsWith('/arena')) return { section: 'Work & Outcomes', title: 'BattleZone Coding Arena' };
  if (pathname.startsWith('/interview')) return { section: 'Work & Outcomes', title: 'Interview Prep & PDFs' };
  if (pathname.startsWith('/leaderboard')) return { section: 'Work & Outcomes', title: 'Global Leaderboard' };
  if (pathname.startsWith('/achievements')) return { section: 'Work & Outcomes', title: 'Achievements & Badges' };
  if (pathname.startsWith('/community')) return { section: 'Work & Outcomes', title: 'Developer Community' };
  if (pathname.startsWith('/profile')) return { section: 'Account', title: 'My Profile' };

  return { section: `${formatPortalRoleLabel(role)} Portal`, title: 'Workspace' };
}

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, isSuperAdmin, logout } = useAuth();
  const { previousEntry, goBack } = useNavigation();
  const location = useLocation();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const activeThemeKey = resolveRoleThemeKey(user?.role, location.pathname);
  const portalMeta = resolvePageHeading(location.pathname, user?.role);
  const portalRoleLabel = formatPortalRoleLabel(user?.role);

  const portalSectionTitle = isSuperAdmin
    ? 'SUPER ADMIN PORTAL'
    : isAdmin
      ? 'FACULTY / ADMIN PORTAL'
      : 'STUDENT PORTAL';

  const portalNavItems: DrawerNavItem[] = [
    { to: '/dashboard', label: isAdmin ? 'Student View' : 'Dashboard', icon: LayoutDashboard },
    ...(isAdmin ? [{ to: '/admin', label: 'Faculty / Admin', icon: Shield }] : []),
    ...(isSuperAdmin ? [{ to: '/super-admin', label: 'Super Admin', icon: Crown }] : []),
  ];

  const isNavActive = (item: DrawerNavItem) => {
    const isFlowTab = location.pathname === '/learn' && location.search.includes('tab=flow');
    if (item.to === '/learn?tab=flow') {
      return isFlowTab;
    }
    if (item.to === '/learn') {
      return location.pathname === '/learn' && !isFlowTab;
    }
    if (item.matchPrefix) {
      return location.pathname === item.matchPrefix || location.pathname.startsWith(item.matchPrefix);
    }
    return location.pathname === item.to;
  };

  const renderNavItem = (item: DrawerNavItem, isMobile = false) => {
    const active = isNavActive(item);
    const Icon = item.icon;

    return (
      <Link
        key={item.to}
        to={item.to}
        title={collapsed && !isMobile ? item.label : undefined}
        onClick={() => isMobile && setMobileDrawerOpen(false)}
        className={`relative flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all whitespace-nowrap overflow-hidden ${
          active
            ? 'bg-[#1463F3] text-white shadow-[0_8px_20px_rgba(20,99,243,0.38)]'
            : 'text-[#C2D1EE] hover:bg-white/[0.07] hover:text-white'
        }`}
      >
        <span className="flex items-center gap-3 min-w-0">
          <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-[#8FA8D6]'}`} />
          {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
        </span>
        {active && (!collapsed || isMobile) && (
          <span className="h-1.5 w-1.5 rounded-full bg-white shrink-0" aria-hidden="true" />
        )}
      </Link>
    );
  };

  const renderDrawerContent = (isMobile = false) => (
    <div className="flex flex-col h-full bg-[#0B1736] text-white">
      {/* Top Brand Lockup + Collapse Button */}
      <div className="px-4 py-4 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <Link
          to="/"
          onClick={() => isMobile && setMobileDrawerOpen(false)}
          className="flex items-center gap-3 min-w-0"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2B98FF] to-[#1463F3] shadow-[0_6px_18px_rgba(20,99,243,0.45)] font-display text-lg font-bold text-white select-none">
            D
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <p className="font-display text-base font-bold tracking-tight text-white leading-tight truncate">
                JavaMastery
              </p>
              <p className="text-[9px] font-semibold tracking-[0.16em] text-[#7D97C8] uppercase mt-0.5 truncate">
                LEARNING &amp; ARENA SYSTEM
              </p>
            </div>
          )}
        </Link>

        {isMobile ? (
          <button
            type="button"
            aria-label="Close navigation drawer"
            onClick={() => setMobileDrawerOpen(false)}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => setCollapsed((v) => !v)}
            className="rounded-lg p-1.5 text-[#8FA8D6] hover:bg-white/10 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        )}
      </div>

      {/* Grouped Navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {/* Portal Group */}
        <div className="space-y-1">
          {(!collapsed || isMobile) && (
            <p className="px-3 text-[10px] font-bold tracking-[0.16em] text-[#6B85B8] uppercase mb-1.5">
              {portalSectionTitle}
            </p>
          )}
          <nav aria-label="Portal overview" className="space-y-1">
            {portalNavItems.map((item) => renderNavItem(item, isMobile))}
          </nav>
        </div>

        {/* Learning Tracks Group */}
        <div className="space-y-1">
          {(!collapsed || isMobile) && (
            <p className="px-3 text-[10px] font-bold tracking-[0.16em] text-[#6B85B8] uppercase mb-1.5">
              LEARNING TRACKS
            </p>
          )}
          <nav aria-label="Learning tracks" className="space-y-1">
            {LEARNING_TRACK_ITEMS.map((item) => renderNavItem(item, isMobile))}
          </nav>
        </div>

        {/* Work & Outcomes Group */}
        <div className="space-y-1">
          {(!collapsed || isMobile) && (
            <p className="px-3 text-[10px] font-bold tracking-[0.16em] text-[#6B85B8] uppercase mb-1.5">
              WORK &amp; OUTCOMES
            </p>
          )}
          <nav aria-label="Work and outcomes" className="space-y-1">
            {WORK_OUTCOME_ITEMS.map((item) => renderNavItem(item, isMobile))}
          </nav>
        </div>
      </div>

      {/* Bottom User Identity Footer */}
      {user && (
        <div className="border-t border-white/10 bg-[#08122C] px-4 py-3.5 shrink-0 space-y-2.5">
          <Link
            to="/profile"
            onClick={() => isMobile && setMobileDrawerOpen(false)}
            className="flex items-center gap-3 min-w-0 group"
          >
            <div className="h-9 w-9 shrink-0 rounded-full bg-[#1463F3] flex items-center justify-center font-display text-sm font-bold text-white shadow-xs">
              {user.fullName.charAt(0).toUpperCase()}
            </div>
            {(!collapsed || isMobile) && (
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate group-hover:text-sky-300 transition-colors">
                  {user.fullName}
                </p>
                <p className="text-[10px] font-semibold tracking-wider text-sky-400 uppercase truncate">
                  {portalRoleLabel}
                </p>
              </div>
            )}
          </Link>
          {(!collapsed || isMobile) && (
            <p className="text-[10px] font-semibold tracking-[0.22em] text-[#5B73A3] uppercase text-center pt-0.5">
              LEARN · BUILD · GROW
            </p>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div data-role-theme={activeThemeKey} className="flex flex-1 min-h-screen bg-[#F4F7FB] dark:bg-[#090D16]">
      {/* Desktop Full-Height Deep Navy Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 border-r border-[#162752] bg-[#0B1736] transition-[width] duration-200 ease-out lg:sticky lg:top-0 lg:h-screen overflow-hidden ${
          collapsed ? 'w-[76px]' : 'w-[258px]'
        }`}
      >
        {renderDrawerContent(false)}
      </aside>

      {/* Mobile Slide-Over Navy Drawer */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setMobileDrawerOpen(false)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            />
            <motion.aside
              initial={prefersReducedMotion ? { x: 0 } : { x: -280 }}
              animate={{ x: 0 }}
              exit={prefersReducedMotion ? { x: 0 } : { x: -280 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 h-full w-72 border-r border-[#162752] bg-[#0B1736] shadow-2xl"
            >
              {renderDrawerContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Right Workspace Pane */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top White Portal Header Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0B111E] px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileDrawerOpen(true)}
              className="inline-flex lg:hidden items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-700 hover:border-blue-500 dark:border-slate-700 dark:bg-[#0F172A] dark:text-slate-200 cursor-pointer shrink-0"
            >
              <PanelLeft className="h-4 w-4 text-[#1463F3]" />
            </button>

            {previousEntry && location.pathname !== '/dashboard' && location.pathname !== '/admin' && location.pathname !== '/super-admin' && (
              <button
                type="button"
                onClick={goBack}
                className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-500 hover:text-[#1463F3] dark:border-slate-800 dark:bg-[#0F172A] dark:text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>
            )}

            <div className="min-w-0">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                <Link to="/" className="hover:text-[#1463F3] transition-colors">
                  JavaMastery
                </Link>{' '}
                <span className="mx-1 text-slate-300 dark:text-slate-600">/</span>{' '}
                <span>{portalMeta.section}</span>
              </p>
              <h1 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-tight truncate">
                {portalMeta.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <ThemeToggle compact />

            <Link
              to={isSuperAdmin && location.pathname.startsWith('/super-admin') ? '/admin' : '/arena'}
              title={isSuperAdmin ? 'Open Faculty / Admin Console' : 'Open BattleZone Arena'}
              aria-label="Open notifications and live arena"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-600 hover:border-blue-400 hover:text-[#1463F3] dark:border-slate-700 dark:bg-[#0F172A] dark:text-slate-300 transition-colors shrink-0"
            >
              <Bell className="h-4 w-4" />
            </Link>

            {user && (
              <Link to="/profile" className="hidden sm:flex items-center gap-2.5 group">
                <div className="text-right leading-tight">
                  <p className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-[#1463F3] transition-colors">
                    {user.fullName}
                  </p>
                  <p className="text-[10px] font-bold tracking-wider text-[#1463F3] dark:text-sky-400 uppercase">
                    {portalRoleLabel}
                  </p>
                </div>
                <div className="h-9 w-9 rounded-full bg-[#1463F3] flex items-center justify-center font-display text-sm font-bold text-white shadow-xs shrink-0">
                  {user.fullName.charAt(0).toUpperCase()}
                </div>
              </Link>
            )}

            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-100 dark:border-rose-500/35 dark:bg-rose-950/30 dark:text-rose-300 dark:hover:bg-rose-950/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Active Module Working Area */}
        <motion.div
          key={location.pathname}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="flex-1 min-w-0"
        >
          {children}
        </motion.div>
      </div>
    </div>
  );
}

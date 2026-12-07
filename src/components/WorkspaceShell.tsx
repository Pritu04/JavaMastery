import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Code2,
  Cpu,
  Crown,
  Database,
  FileText,
  Layers,
  LayoutDashboard,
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
import { formatRoleLabel } from '../utils/accessControl';

interface DrawerNavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPrefix?: string;
}

const TRACK_SUBMODULES = [
  { to: '/learn/core-java', label: '01. Core Java', icon: Terminal },
  { to: '/learn/sql', label: '02. SQL & MySQL', icon: Database },
  { to: '/learn/advanced-java', label: '03. Spring Boot', icon: Cpu },
  { to: '/learn/react-js', label: '04. React JS', icon: Layers },
];

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, isSuperAdmin } = useAuth();
  const { visibleBreadcrumbs, previousEntry, goBack, jumpToBreadcrumb } = useNavigation();
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [tracksExpanded, setTracksExpanded] = useState(true);

  const isSuperAdminView = location.pathname.startsWith('/super-admin') || (isSuperAdmin && !location.pathname.startsWith('/admin') && !location.pathname.startsWith('/dashboard'));
  const isAdminView = !isSuperAdminView && (location.pathname.startsWith('/admin') || (isAdmin && !location.pathname.startsWith('/dashboard')));

  const roleTheme = isSuperAdminView
    ? {
        avatar: 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-300',
        activeText: 'text-amber-800 dark:text-amber-300',
        activeBg: 'border-amber-300 bg-amber-50 dark:border-amber-400/40 dark:bg-amber-400/15',
        subActive: 'bg-amber-50 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300',
        statsCard: 'border-amber-200/90 bg-gradient-to-br from-amber-50/95 to-orange-50/70 dark:border-amber-500/30 dark:from-[#231909] dark:to-[#1B1209]',
        xpValue: 'text-amber-700 dark:text-amber-300',
        streakValue: 'text-rose-600 dark:text-rose-400',
      }
    : isAdminView
      ? {
          avatar: 'border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-400/40 dark:bg-teal-400/15 dark:text-teal-300',
          activeText: 'text-teal-800 dark:text-teal-300',
          activeBg: 'border-teal-300 bg-teal-50 dark:border-teal-400/40 dark:bg-teal-400/15',
          subActive: 'bg-teal-50 text-teal-800 dark:bg-teal-400/15 dark:text-teal-300',
          statsCard: 'border-teal-200/90 bg-gradient-to-br from-teal-50/95 to-emerald-50/70 dark:border-teal-500/30 dark:from-[#082224] dark:to-[#0A1E1B]',
          xpValue: 'text-teal-700 dark:text-teal-300',
          streakValue: 'text-emerald-700 dark:text-emerald-400',
        }
      : {
          avatar: 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-400/35 dark:bg-sky-400/10 dark:text-sky-300',
          activeText: 'text-sky-700 dark:text-sky-300',
          activeBg: 'border-sky-200 bg-sky-50 dark:border-sky-400/35 dark:bg-sky-400/12',
          subActive: 'bg-sky-50 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300',
          statsCard: 'border-sky-200/90 bg-gradient-to-br from-sky-50/95 to-indigo-50/75 dark:border-sky-500/30 dark:from-[#0B1B36] dark:to-[#10162E]',
          xpValue: 'text-sky-700 dark:text-sky-300',
          streakValue: 'text-amber-600 dark:text-amber-400',
        };

  const primaryModules: DrawerNavItem[] = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/learn?tab=flow', label: 'Course Flowchart', icon: Workflow },
    { to: '/learn', label: 'Course Modules', icon: BookOpen, matchPrefix: '/learn' },
    { to: '/projects', label: 'DevSpace Projects', icon: Code2, matchPrefix: '/projects' },
    { to: '/arena', label: 'Coding Arena', icon: Swords, matchPrefix: '/arena' },
    { to: '/interview', label: 'Interview & PDFs', icon: FileText, matchPrefix: '/interview' },
  ];

  const communityModules: DrawerNavItem[] = [
    { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
    { to: '/achievements', label: 'Achievements', icon: Award },
    { to: '/community', label: 'Community', icon: Users },
    { to: '/profile', label: 'My Profile', icon: User },
  ];

  const adminModules: DrawerNavItem[] = [
    ...(isAdmin ? [{ to: '/admin', label: 'Admin Console', icon: Shield }] : []),
    ...(isSuperAdmin ? [{ to: '/super-admin', label: 'Super Admin', icon: Crown }] : []),
  ];

  const isNavActive = (item: DrawerNavItem) => {
    const isFlowTab = location.pathname === '/learn' && location.search.includes('tab=flow');
    if (item.to === '/learn?tab=flow') {
      return isFlowTab;
    }
    if (item.to === '/learn') {
      return (location.pathname.startsWith('/learn') && !isFlowTab) || location.pathname.startsWith('/quiz/');
    }
    if (item.matchPrefix) {
      return location.pathname === item.matchPrefix || location.pathname.startsWith(item.matchPrefix);
    }
    return location.pathname === item.to;
  };

  const renderNavItem = (item: DrawerNavItem, isMobile = false) => {
    const active = isNavActive(item);
    const Icon = item.icon;
    const isCoursesParent = item.to === '/learn';

    return (
      <div key={item.to} className="space-y-1">
        <div className="flex items-center gap-1">
          <Link
            to={item.to}
            title={collapsed && !isMobile ? item.label : undefined}
            onClick={() => isMobile && setMobileDrawerOpen(false)}
            className={`relative flex-1 flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap overflow-hidden ${
              active
                ? roleTheme.activeText
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
            }`}
          >
            {active && (
              <motion.span
                layoutId={isMobile ? 'mobile-drawer-active' : 'desktop-drawer-active'}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className={`absolute inset-0 rounded-lg border ${roleTheme.activeBg}`}
              />
            )}
            <Icon className="relative z-10 h-4 w-4 shrink-0" />
            {(!collapsed || isMobile) && <span className="relative z-10 truncate">{item.label}</span>}
          </Link>

          {isCoursesParent && (!collapsed || isMobile) && (
            <button
              type="button"
              aria-label={tracksExpanded ? 'Collapse track list' : 'Expand track list'}
              onClick={() => setTracksExpanded((v) => !v)}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800/60 dark:hover:text-slate-200 transition-colors cursor-pointer"
            >
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-150 ${
                  tracksExpanded ? 'rotate-0' : '-rotate-90'
                }`}
              />
            </button>
          )}
        </div>

        {/* Nested Course Track Shortcuts */}
        {isCoursesParent && tracksExpanded && (!collapsed || isMobile) && (
          <div className="ml-3.5 pl-3 border-l border-slate-200 dark:border-slate-800/90 space-y-0.5 py-0.5">
            {TRACK_SUBMODULES.map((sub) => {
              const SubIcon = sub.icon;
              const subActive = location.pathname.startsWith(sub.to);
              return (
                <Link
                  key={sub.to}
                  to={sub.to}
                  onClick={() => isMobile && setMobileDrawerOpen(false)}
                  className={`flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    subActive
                      ? roleTheme.subActive
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-200'
                  }`}
                >
                  <SubIcon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{sub.label}</span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderDrawerContent = (isMobile = false) => (
    <div className="flex flex-col h-full p-3.5">
      <div className="space-y-4">
        {/* Drawer Header + Collapse Control */}
        <div className="space-y-3 pb-3.5 border-b border-slate-200 dark:border-slate-800/80">
          <div className="flex items-center justify-between gap-2">
            {(!collapsed || isMobile) && user ? (
              <div className="flex items-center gap-2.5 min-w-0">
                <div className={`h-9 w-9 rounded-lg border flex items-center justify-center font-display text-sm font-bold shrink-0 ${roleTheme.avatar}`}>
                  {user.fullName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{user.fullName}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {formatRoleLabel(user.role)} · Lv.{user.currentLevel}
                  </p>
                </div>
              </div>
            ) : (
              <div className={`mx-auto h-9 w-9 rounded-lg border flex items-center justify-center font-display text-sm font-bold ${roleTheme.avatar}`}>
                {user ? user.fullName.charAt(0).toUpperCase() : 'J'}
              </div>
            )}

            {isMobile ? (
              <button
                type="button"
                aria-label="Close modules drawer"
                onClick={() => setMobileDrawerOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                aria-label={collapsed ? 'Expand modules drawer' : 'Collapse modules drawer'}
                title={collapsed ? 'Expand drawer' : 'Collapse drawer'}
                onClick={() => setCollapsed((v) => !v)}
                className="rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-slate-500 hover:border-sky-400 hover:text-slate-900 dark:border-slate-800 dark:bg-[#090D16] dark:text-slate-400 dark:hover:border-sky-400/50 dark:hover:text-white transition-colors cursor-pointer shrink-0"
              >
                {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
              </button>
            )}
          </div>

          {/* Progress XP & Active Streak placed directly below User Name */}
          {(!collapsed || isMobile) && user && (
            <div className={`rounded-xl border p-3 text-xs ${roleTheme.statsCard}`}>
              <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                <span className="font-medium">Progress XP</span>
                <span className={`font-mono font-bold tabular-nums ${roleTheme.xpValue}`}>{user.xpPoints} XP</span>
              </div>
              <div className="flex items-center justify-between text-slate-700 dark:text-slate-300 mt-1.5">
                <span className="font-medium">Active Streak</span>
                <span className={`font-mono font-bold tabular-nums ${roleTheme.streakValue}`}>{user.streakDays} days</span>
              </div>
            </div>
          )}
        </div>

        {/* Learning & Build Modules */}
        <div className="space-y-1">
          {(!collapsed || isMobile) && (
            <p className="px-3 text-[11px] font-semibold tracking-wide text-slate-400 dark:text-slate-500 mb-1.5">
              Modules
            </p>
          )}
          <nav aria-label="Workspace modules" className="space-y-1">
            {primaryModules.map((item) => renderNavItem(item, isMobile))}
          </nav>
        </div>

        {/* Community & Progress */}
        <div className="space-y-1 pt-3 border-t border-slate-200 dark:border-slate-800/80">
          {(!collapsed || isMobile) && (
            <p className="px-3 text-[11px] font-semibold tracking-wide text-slate-400 dark:text-slate-500 mb-1.5">
              Progress
            </p>
          )}
          <nav aria-label="Progress and community" className="space-y-1">
            {communityModules.map((item) => renderNavItem(item, isMobile))}
          </nav>
        </div>

        {/* Role Consoles */}
        {adminModules.length > 0 && (
          <div className="space-y-1 pt-3 border-t border-slate-200 dark:border-slate-800/80">
            {(!collapsed || isMobile) && (
              <p className="px-3 text-[11px] font-semibold tracking-wide text-slate-400 dark:text-slate-500 mb-1.5">
                Governance
              </p>
            )}
            <nav aria-label="Administration modules" className="space-y-1">
              {adminModules.map((item) => renderNavItem(item, isMobile))}
            </nav>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex flex-1 min-h-[calc(100vh-4rem)] bg-slate-50 dark:bg-[#090D16]">
      {/* Desktop Collapsible Left Modules Drawer */}
      <aside
        className={`hidden lg:block shrink-0 border-r border-slate-200 bg-white dark:border-slate-800/80 dark:bg-[#0B101B] transition-[width] duration-200 ease-out lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] overflow-y-auto ${
          collapsed ? 'w-[76px]' : 'w-[264px]'
        }`}
      >
        {renderDrawerContent(false)}
      </aside>

      {/* Mobile Slide-Over Modules Drawer */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setMobileDrawerOpen(false)}
              className="fixed inset-0 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs"
            />
            <motion.aside
              initial={prefersReducedMotion ? { x: 0 } : { x: -280 }}
              animate={{ x: 0 }}
              exit={prefersReducedMotion ? { x: 0 } : { x: -280 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 h-full w-72 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0B101B] overflow-y-auto shadow-2xl"
            >
              {renderDrawerContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Right Working Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Single-Line Workspace Context Bar (Mobile Drawer Trigger + Back/Breadcrumb) */}
        {(previousEntry || visibleBreadcrumbs.length > 1 || true) && (
          <div className="border-b border-slate-200 bg-white/80 dark:border-slate-800/70 dark:bg-[#090D16] px-4 py-2.5 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                className="inline-flex lg:hidden items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-sky-500 dark:border-slate-700 dark:bg-[#0F1624] dark:text-slate-200 dark:hover:border-sky-400/60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <PanelLeft className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                <span>Modules</span>
              </button>

              {previousEntry && (
                <button
                  type="button"
                  onClick={goBack}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-sky-500 hover:text-sky-700 dark:border-slate-800 dark:bg-[#0F1624] dark:text-slate-200 dark:hover:border-sky-400/60 dark:hover:text-sky-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                  <span>Back to {previousEntry.label}</span>
                </button>
              )}

              {visibleBreadcrumbs.length > 1 && (
                <nav
                  aria-label="Workspace breadcrumb"
                  className="hidden md:flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 min-w-0 overflow-hidden"
                >
                  {visibleBreadcrumbs.map((crumb, idx) => {
                    const isLast = idx === visibleBreadcrumbs.length - 1;
                    return (
                      <span key={`${crumb.url}-${idx}`} className="inline-flex items-center gap-1 min-w-0">
                        {idx > 0 && <ChevronRight className="h-3 w-3 text-slate-400 dark:text-slate-600 shrink-0" aria-hidden="true" />}
                        {isLast ? (
                          <span className="truncate max-w-[200px] font-semibold text-slate-900 dark:text-slate-200">
                            {crumb.label}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => jumpToBreadcrumb(crumb.url)}
                            className="truncate max-w-[160px] text-slate-500 hover:text-sky-600 dark:text-slate-400 dark:hover:text-sky-300 transition-colors cursor-pointer"
                          >
                            {crumb.label}
                          </button>
                        )}
                      </span>
                    );
                  })}
                </nav>
              )}
            </div>

            <Link
              to="/"
              className="text-xs font-medium text-slate-500 hover:text-sky-600 dark:text-slate-400 dark:hover:text-sky-300 transition-colors whitespace-nowrap shrink-0"
            >
              Plans &amp; Home
            </Link>
          </div>
        )}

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

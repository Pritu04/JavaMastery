import { UserRole } from '../types/domain';

export type DashboardRoleThemeKey = 'student' | 'admin' | 'super-admin';

export interface RoleThemeConfig {
  key: DashboardRoleThemeKey;
  label: string;
  // Sidebar & Shell
  sidebarAvatar: string;
  sidebarActiveText: string;
  sidebarActiveBg: string;
  sidebarSubActive: string;
  sidebarStatsCard: string;
  sidebarXpValue: string;
  sidebarStreakValue: string;
  // Hero / Command Banner
  heroSection: string;
  heroIconBox: string;
  heroEyebrow: string;
  heroPrimaryButton: string;
  heroSecondaryButton: string;
  // Distinct Notification Banner
  notificationCard: string;
  notificationIcon: string;
  notificationAction: string;
  // Auth / Claim Gate
  gateCard: string;
  gateEyebrow: string;
  gateNotice: string;
  gateButton: string;
  // Panels & Tables
  panelBorder: string;
  panelIcon: string;
  tableHeader: string;
  tableRowHover: string;
  filterActive: string;
  badgeTag: string;
}

export const ROLE_THEMES: Record<DashboardRoleThemeKey, RoleThemeConfig> = {
  student: {
    key: 'student',
    label: 'Student',
    sidebarAvatar:
      'border-indigo-300 bg-gradient-to-br from-indigo-500 to-sky-500 text-white dark:border-indigo-400/50 dark:from-indigo-500 dark:to-cyan-500 dark:text-slate-950',
    sidebarActiveText: 'text-indigo-700 dark:text-cyan-300',
    sidebarActiveBg:
      'border-indigo-300 bg-gradient-to-r from-indigo-50 via-sky-50 to-cyan-50 dark:border-cyan-400/40 dark:from-indigo-500/20 dark:via-sky-500/15 dark:to-cyan-500/15',
    sidebarSubActive:
      'bg-sky-50 text-indigo-700 dark:bg-sky-400/15 dark:text-cyan-300',
    sidebarStatsCard:
      'border-indigo-200/90 bg-indigo-50/90 dark:border-indigo-400/35 dark:bg-[#101A36]',
    sidebarXpValue: 'text-amber-600 dark:text-amber-300',
    sidebarStreakValue: 'text-orange-600 dark:text-orange-300',
    heroSection:
      'border-indigo-300/90 bg-gradient-to-br from-indigo-50 via-sky-50 to-teal-50/90 dark:border-indigo-400/45 dark:from-[#161542] dark:via-[#0D214A] dark:to-[#082E42]',
    heroIconBox:
      'border-indigo-300 bg-white/90 text-indigo-700 dark:border-indigo-400/40 dark:bg-[#191F4F] dark:text-cyan-300',
    heroEyebrow: 'text-indigo-700 dark:text-cyan-300',
    heroPrimaryButton:
      'bg-gradient-to-r from-indigo-600 to-sky-600 text-white hover:from-indigo-500 hover:to-sky-500 dark:from-cyan-400 dark:to-sky-400 dark:text-slate-950 dark:hover:from-cyan-300 dark:hover:to-sky-300',
    heroSecondaryButton:
      'border-indigo-300 bg-white text-indigo-800 hover:border-indigo-500 hover:bg-indigo-50 dark:border-indigo-400/40 dark:bg-[#121B3A] dark:text-indigo-200 dark:hover:border-cyan-400',
    notificationCard:
      'border-amber-400/80 bg-gradient-to-r from-amber-50 via-orange-50 to-rose-50/85 text-amber-950 dark:border-amber-400/50 dark:from-[#2C1807] dark:via-[#2A130B] dark:to-[#280F19] dark:text-amber-100',
    notificationIcon:
      'bg-amber-500/20 text-amber-700 dark:bg-amber-400/20 dark:text-amber-300',
    notificationAction:
      'border-amber-400/70 bg-white/80 text-amber-900 hover:bg-amber-100 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-200 dark:hover:bg-amber-400/25',
    gateCard:
      'border-sky-300/80 bg-gradient-to-b from-sky-50/75 via-white to-white dark:border-sky-500/35 dark:from-[#0B1C34] dark:via-[#0B1120] dark:to-[#0B1120]',
    gateEyebrow: 'text-sky-700 dark:text-sky-300',
    gateNotice:
      'border-sky-300 bg-sky-50 text-sky-950 dark:border-sky-500/35 dark:bg-sky-950/35 dark:text-sky-100',
    gateButton:
      'bg-sky-600 text-white hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300',
    panelBorder: 'border-slate-200 dark:border-slate-800',
    panelIcon: 'bg-sky-500/15 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300',
    tableHeader:
      'border-slate-200 bg-slate-100/80 text-slate-700 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-200',
    tableRowHover: 'hover:bg-sky-50/40 dark:hover:bg-sky-950/20',
    filterActive:
      'bg-sky-600 text-white border-sky-600 dark:bg-sky-400 dark:text-slate-950 dark:border-sky-400',
    badgeTag: 'text-sky-700 dark:text-sky-300',
  },

  admin: {
    key: 'admin',
    label: 'Admin',
    sidebarAvatar:
      'border-emerald-300 bg-gradient-to-br from-emerald-500 to-teal-500 text-white dark:border-emerald-400/50 dark:from-emerald-400 dark:to-teal-400 dark:text-slate-950',
    sidebarActiveText: 'text-emerald-800 dark:text-emerald-300',
    sidebarActiveBg:
      'border-emerald-300 bg-gradient-to-r from-emerald-50 via-teal-50 to-cyan-50 dark:border-emerald-400/40 dark:from-emerald-500/20 dark:via-teal-500/15 dark:to-cyan-500/15',
    sidebarSubActive:
      'bg-emerald-50 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300',
    sidebarStatsCard:
      'border-emerald-200/90 bg-emerald-50/90 dark:border-emerald-400/35 dark:bg-[#08241E]',
    sidebarXpValue: 'text-emerald-700 dark:text-emerald-300',
    sidebarStreakValue: 'text-amber-600 dark:text-amber-300',
    heroSection:
      'border-emerald-300/90 bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50/90 dark:border-emerald-400/45 dark:from-[#062920] dark:via-[#08262C] dark:to-[#0A2036]',
    heroIconBox:
      'border-emerald-300 bg-white/90 text-emerald-700 dark:border-emerald-400/40 dark:bg-[#0A3027] dark:text-emerald-300',
    heroEyebrow: 'text-emerald-800 dark:text-emerald-300',
    heroPrimaryButton:
      'bg-gradient-to-r from-emerald-600 to-teal-600 text-white hover:from-emerald-500 hover:to-teal-500 dark:from-emerald-400 dark:to-teal-400 dark:text-slate-950 dark:hover:from-emerald-300 dark:hover:to-teal-300',
    heroSecondaryButton:
      'border-indigo-300 bg-white text-indigo-800 hover:border-indigo-500 hover:bg-indigo-50 dark:border-indigo-400/40 dark:bg-[#131838] dark:text-indigo-200 dark:hover:border-indigo-400',
    notificationCard:
      'border-indigo-400/80 bg-gradient-to-r from-indigo-50 via-blue-50 to-violet-50/90 text-indigo-950 dark:border-indigo-400/50 dark:from-[#13163B] dark:via-[#101F42] dark:to-[#1E133D] dark:text-indigo-100',
    notificationIcon:
      'bg-indigo-500/20 text-indigo-700 dark:bg-indigo-400/20 dark:text-indigo-300',
    notificationAction:
      'border-indigo-400/70 bg-white/80 text-indigo-900 hover:bg-indigo-100 dark:border-indigo-400/40 dark:bg-indigo-400/15 dark:text-indigo-200 dark:hover:bg-indigo-400/25',
    gateCard:
      'border-emerald-300/80 bg-gradient-to-b from-emerald-50/75 via-white to-white dark:border-emerald-500/35 dark:from-[#07241E] dark:via-[#0B1120] dark:to-[#0B1120]',
    gateEyebrow: 'text-emerald-700 dark:text-emerald-300',
    gateNotice:
      'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-500/35 dark:bg-emerald-950/35 dark:text-emerald-100',
    gateButton:
      'bg-emerald-600 text-white hover:bg-emerald-500 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400',
    panelBorder: 'border-emerald-200/85 dark:border-emerald-500/30',
    panelIcon:
      'bg-emerald-500/15 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300',
    tableHeader:
      'border-emerald-200/80 bg-emerald-50/75 text-emerald-950 dark:border-emerald-500/25 dark:bg-emerald-950/25 dark:text-emerald-200',
    tableRowHover: 'hover:bg-emerald-50/40 dark:hover:bg-emerald-950/15',
    filterActive:
      'bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-500 dark:text-slate-950 dark:border-emerald-500',
    badgeTag: 'text-indigo-700 dark:text-indigo-300',
  },

  'super-admin': {
    key: 'super-admin',
    label: 'Super Admin',
    sidebarAvatar:
      'border-purple-300 bg-gradient-to-br from-purple-600 to-fuchsia-500 text-white dark:border-purple-400/50 dark:from-purple-400 dark:to-fuchsia-400 dark:text-slate-950',
    sidebarActiveText: 'text-purple-800 dark:text-fuchsia-300',
    sidebarActiveBg:
      'border-purple-300 bg-gradient-to-r from-purple-50 via-fuchsia-50 to-indigo-50 dark:border-purple-400/40 dark:from-purple-500/20 dark:via-fuchsia-500/15 dark:to-indigo-500/15',
    sidebarSubActive:
      'bg-purple-50 text-purple-800 dark:bg-purple-400/15 dark:text-fuchsia-300',
    sidebarStatsCard:
      'border-purple-200/90 bg-purple-50/90 dark:border-purple-400/35 dark:bg-[#220E36]',
    sidebarXpValue: 'text-purple-700 dark:text-fuchsia-300',
    sidebarStreakValue: 'text-amber-600 dark:text-amber-300',
    heroSection:
      'border-purple-300/90 bg-gradient-to-br from-purple-50 via-fuchsia-50 to-indigo-50/90 dark:border-purple-400/45 dark:from-[#260D3E] dark:via-[#2B0E38] dark:to-[#181242]',
    heroIconBox:
      'border-purple-300 bg-white/90 text-purple-700 dark:border-purple-400/40 dark:bg-[#31144C] dark:text-fuchsia-300',
    heroEyebrow: 'text-purple-800 dark:text-fuchsia-300',
    heroPrimaryButton:
      'bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white hover:from-purple-500 hover:to-fuchsia-500 dark:from-purple-500 dark:to-fuchsia-500 dark:text-white dark:hover:from-purple-400 dark:hover:to-fuchsia-400',
    heroSecondaryButton:
      'border-rose-300 bg-white text-rose-800 hover:border-rose-500 hover:bg-rose-50 dark:border-rose-500/40 dark:bg-[#2A0E1B] dark:text-rose-200 dark:hover:border-rose-400',
    notificationCard:
      'border-rose-400/80 bg-gradient-to-r from-rose-50 via-amber-50 to-orange-50/85 text-rose-950 dark:border-rose-400/50 dark:from-[#2E0E1A] dark:via-[#2B1410] dark:to-[#291B08] dark:text-rose-100',
    notificationIcon:
      'bg-rose-500/20 text-rose-700 dark:bg-rose-400/20 dark:text-rose-300',
    notificationAction:
      'border-rose-400/70 bg-white/80 text-rose-900 hover:bg-rose-100 dark:border-rose-400/40 dark:bg-rose-400/15 dark:text-rose-200 dark:hover:bg-rose-400/25',
    gateCard:
      'border-purple-300/85 bg-gradient-to-b from-purple-50/75 via-white to-white dark:border-purple-500/35 dark:from-[#210D33] dark:via-[#0B1120] dark:to-[#0B1120]',
    gateEyebrow: 'text-purple-700 dark:text-purple-300',
    gateNotice:
      'border-purple-300 bg-purple-50 text-purple-950 dark:border-purple-500/35 dark:bg-purple-950/35 dark:text-purple-100',
    gateButton:
      'bg-purple-600 text-white hover:bg-purple-500 dark:bg-purple-500 dark:text-white dark:hover:bg-purple-400',
    panelBorder: 'border-purple-200/85 dark:border-purple-500/30',
    panelIcon:
      'bg-purple-500/15 text-purple-700 dark:bg-purple-400/15 dark:text-purple-300',
    tableHeader:
      'border-purple-200/80 bg-purple-50/75 text-purple-950 dark:border-purple-500/25 dark:bg-purple-950/25 dark:text-purple-200',
    tableRowHover: 'hover:bg-purple-50/40 dark:hover:bg-purple-950/20',
    filterActive:
      'bg-purple-600 text-white border-purple-600 dark:bg-purple-500 dark:text-white dark:border-purple-500',
    badgeTag: 'text-rose-700 dark:text-rose-300',
  },
};

export function resolveRoleThemeKey(role?: UserRole | string | null, pathname?: string): DashboardRoleThemeKey {
  if (pathname?.startsWith('/super-admin')) return 'super-admin';
  if (pathname?.startsWith('/admin')) return 'admin';
  if (pathname?.startsWith('/dashboard')) return 'student';
  if (role === 'ROLE_SUPER_ADMIN') return 'super-admin';
  if (role === 'ROLE_ADMIN') return 'admin';
  return 'student';
}

export function getRoleTheme(roleOrKey?: UserRole | DashboardRoleThemeKey | string | null, pathname?: string): RoleThemeConfig {
  if (roleOrKey === 'student' || roleOrKey === 'admin' || roleOrKey === 'super-admin') {
    return ROLE_THEMES[roleOrKey];
  }
  return ROLE_THEMES[resolveRoleThemeKey(roleOrKey, pathname)];
}

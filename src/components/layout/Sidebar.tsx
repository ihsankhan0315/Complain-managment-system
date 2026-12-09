import React from 'react';
import {
  BarChart3,
  Bell,
  Building2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Compass,
  FilePlus2,
  LayoutDashboard,
  LogOut,
  Settings,
  UserCog,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useCivicFlow } from '../../context/CivicFlowContext';
import { NavModule, UserRole } from '../../types/models';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  id: NavModule;
  label: string;
  Icon: React.ElementType;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'overview',
    label: 'Overview',
    Icon: LayoutDashboard,
    roles: ['Administrator', 'Department Manager', 'Citizen'],
  },
  {
    id: 'citizens',
    label: 'Citizens',
    Icon: Users,
    roles: ['Administrator'],
  },
  {
    id: 'complaints',
    label: 'Complaints',
    Icon: ClipboardList,
    roles: ['Administrator', 'Department Manager', 'Citizen'],
  },
  {
    id: 'register-complaint',
    label: 'Register Complaint',
    Icon: FilePlus2,
    roles: ['Administrator', 'Citizen'],
  },
  {
    id: 'departments',
    label: 'Departments',
    Icon: Building2,
    roles: ['Administrator', 'Department Manager'],
  },
  {
    id: 'staff',
    label: 'Staff Management',
    Icon: UserCog,
    roles: ['Administrator', 'Department Manager'],
  },
  {
    id: 'public-services',
    label: 'Public Services',
    Icon: Wrench,
    roles: ['Administrator', 'Citizen'],
  },
  {
    id: 'tracking',
    label: 'Tracking',
    Icon: Compass,
    roles: ['Administrator', 'Department Manager', 'Citizen'],
  },
  {
    id: 'reports',
    label: 'Reports & Analytics',
    Icon: BarChart3,
    roles: ['Administrator', 'Department Manager'],
  },
  {
    id: 'notifications',
    label: 'Notifications',
    Icon: Bell,
    roles: ['Administrator', 'Department Manager', 'Citizen'],
  },
  {
    id: 'settings',
    label: 'Settings',
    Icon: Settings,
    roles: ['Administrator', 'Department Manager', 'Citizen'],
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const { currentUser, activeModule, setActiveModule, notifications, logout } = useCivicFlow();

  if (!currentUser) return null;

  const unreadCount = notifications.filter((n) => !n.read).length;
  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(currentUser.role));

  const handleNavClick = (id: NavModule) => {
    setActiveModule(id);
    onCloseMobile();
  };

  const isNavActive = (id: NavModule) => {
    if (activeModule === id) return true;
    if (id === 'complaints' && activeModule === 'complaint-details') return true;
    return false;
  };

  const renderContent = (isMobile: boolean) => {
    const isCollapsed = !isMobile && collapsed;
    return (
      <div className="flex flex-col h-full bg-[#142B4A] dark:bg-[#0D1626] text-white border-r border-[#1F3A60] dark:border-slate-800">
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-white/10 shrink-0">
          <button
            type="button"
            onClick={() => handleNavClick('overview')}
            className="flex items-center gap-2.5 text-left min-w-0"
          >
            <div className="w-8 h-8 rounded-lg bg-[#2563EB] flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4 text-white" />
            </div>
            {!isCollapsed && (
              <div className="min-w-0">
                <span className="font-display text-base font-bold tracking-tight block leading-none">
                  CivicFlow
                </span>
                <span className="text-[11px] text-blue-200/75 block mt-0.5 truncate">
                  Smart City Portal
                </span>
              </div>
            )}
          </button>

          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              className="p-1.5 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Close navigation drawer"
            >
              <X className="w-5 h-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="p-1.5 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 transition-colors"
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isCollapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Primary navigation">
          {visibleItems.map(({ id, label, Icon }) => {
            const active = isNavActive(id);
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNavClick(id)}
                title={isCollapsed ? label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#2563EB] text-white shadow-xs'
                    : 'text-slate-200/85 hover:text-white hover:bg-white/10'
                } ${isCollapsed ? 'justify-center px-2' : ''}`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!isCollapsed && <span className="flex-1 text-left truncate">{label}</span>}
                {!isCollapsed && id === 'notifications' && unreadCount > 0 && (
                  <span className="font-mono tabular-nums text-[11px] font-semibold px-1.5 py-0.5 rounded bg-white/15 text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom User Profile & Logout */}
        <div className="p-3 border-t border-white/10 space-y-2 shrink-0">
          <button
            type="button"
            onClick={() => handleNavClick('profile')}
            className={`w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-white/10 transition-colors text-left ${
              isCollapsed ? 'justify-center' : ''
            } ${activeModule === 'profile' ? 'bg-white/10' : ''}`}
            title="Profile Management"
          >
            <img
              src={currentUser.avatar}
              alt={currentUser.name}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-lg object-cover shrink-0 bg-[#2563EB]"
            />
            {!isCollapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-white truncate">{currentUser.name}</p>
                <p className="text-[11px] text-blue-200/80 truncate">{currentUser.role}</p>
              </div>
            )}
          </button>

          <button
            type="button"
            onClick={logout}
            title={isCollapsed ? 'Sign out' : undefined}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-blue-100 hover:text-white hover:bg-red-500/20 transition-colors ${
              isCollapsed ? 'justify-center px-2' : ''
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!isCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-[width] duration-200 ${
          collapsed ? 'w-[72px]' : 'w-[256px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderContent(false)}</div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">{renderContent(true)}</aside>
        </div>
      )}
    </>
  );
};

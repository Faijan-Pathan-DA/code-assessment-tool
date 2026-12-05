import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  History,
  PlusSquare,
  Settings,
  Terminal,
  X,
} from "lucide-react";
import { motion } from "framer-motion";
import type { NavSectionId } from "../../types/editor";
import type { AnimationLevel } from "../../utils/settingsStorage";

interface SidebarProps {
  activeNav: NavSectionId;
  onSelectNav: (nav: NavSectionId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  recentCount: number;
  motionMode: AnimationLevel;
}

interface NavItem {
  id: NavSectionId;
  code: string;
  label: string;
  icon: typeof PlusSquare;
}

const NAV_ITEMS: readonly NavItem[] = [
  { id: "new-analysis", code: "01", label: "New Analysis", icon: PlusSquare },
  { id: "recent-analyses", code: "02", label: "Recent Analyses", icon: History },
  { id: "documentation", code: "03", label: "Documentation", icon: BookOpen },
  { id: "settings", code: "04", label: "Settings", icon: Settings },
];

export function Sidebar({
  activeNav,
  onSelectNav,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  recentCount,
  motionMode,
}: SidebarProps) {
  const handleItemClick = (id: NavSectionId) => {
    onSelectNav(id);
    onCloseMobile();
  };

  const renderNavList = (isCollapsed: boolean) => (
    <nav aria-label="Primary navigation" className="px-2 py-3">
      {!isCollapsed && (
        <div className="mb-2 px-2 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-text-muted">
          // WORKSPACE
        </div>
      )}
      <ul className="space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeNav === item.id;

          return (
            <li key={item.id} className="relative">
              <button
                type="button"
                onClick={() => handleItemClick(item.id)}
                aria-current={isActive ? "page" : undefined}
                title={isCollapsed ? item.label : undefined}
                className={`relative flex w-full cursor-pointer items-center rounded-[2px] border px-2.5 py-2 text-left text-xs transition-colors ${
                  isCollapsed ? "justify-center" : "justify-between"
                } ${
                  isActive
                    ? "border-accent-tone bg-accent-soft text-accent font-medium"
                    : "border-transparent text-text-secondary hover:border-border-subtle hover:bg-bg-elevated hover:text-text-primary"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId={
                      motionMode === "off"
                        ? undefined
                        : isCollapsed
                          ? "sidebar-active-collapsed"
                          : "sidebar-active-expanded"
                    }
                    transition={{ duration: motionMode === "full" ? 0.18 : 0.08 }}
                    className="absolute inset-y-0 left-0 w-[2px] bg-accent"
                    aria-hidden="true"
                  />
                )}

                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? "text-accent" : "text-text-secondary"
                    }`}
                    strokeWidth={1.75}
                  />
                  {!isCollapsed && (
                    <span className="truncate">{item.label}</span>
                  )}
                </span>

                {!isCollapsed && (
                  <span className="font-mono text-[10px] text-text-muted">
                    {item.id === "recent-analyses" && recentCount > 0
                      ? recentCount
                      : item.code}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );

  const renderSidebarBody = (isCollapsed: boolean, isMobile = false) => (
    <div className="flex h-full flex-col justify-between border-r border-border-subtle bg-bg-surface">
      <div>
        {/* Brand Header */}
        <div
          className={`flex items-center border-b border-border-subtle py-3 ${
            isCollapsed ? "justify-center px-2" : "justify-between px-3.5"
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[2px] border border-accent-tone bg-bg-elevated text-accent">
              <Terminal className="h-3.5 w-3.5" strokeWidth={2} />
            </div>
            {!isCollapsed && (
              <div className="min-w-0">
                <div className="font-display text-xs font-bold tracking-[0.14em] text-text-primary leading-none">
                  FAIZANLENS
                </div>
                <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.14em] text-text-muted leading-none">
                  FORENSIC LAB
                </div>
              </div>
            )}
          </div>

          {isMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="cursor-pointer rounded-[2px] border border-border-subtle p-1 text-text-secondary hover:border-border-strong hover:text-text-primary lg:hidden"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {renderNavList(isCollapsed)}
      </div>

      {/* Bottom Collapse Toggle & Version */}
      <div className="border-t border-border-subtle p-2.5">
        {!isMobile && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={`mb-2 flex w-full cursor-pointer items-center rounded-[2px] border border-border-subtle bg-bg-elevated px-2 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary ${
              isCollapsed ? "justify-center" : "justify-between"
            }`}
          >
            {!isCollapsed && <span>COLLAPSE</span>}
            {isCollapsed ? (
              <ChevronRight className="h-3.5 w-3.5" />
            ) : (
              <ChevronLeft className="h-3.5 w-3.5" />
            )}
          </button>
        )}

        <div
          className={`flex items-center font-mono text-[10px] text-text-muted ${
            isCollapsed ? "justify-center" : "justify-between px-1"
          }`}
        >
          <span>v1.0</span>
          {!isCollapsed && <span>REV // 05</span>}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden shrink-0 transition-[width] duration-200 lg:block ${
          collapsed ? "w-[58px]" : "w-[220px]"
        }`}
      >
        {renderSidebarBody(collapsed, false)}
      </aside>

      {/* Mobile / Tablet Slide-over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-bg-base/75"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[236px] max-w-[82vw]">
            {renderSidebarBody(false, true)}
          </aside>
        </div>
      )}
    </>
  );
}

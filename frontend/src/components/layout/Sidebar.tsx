import {
  BookOpen,
  Code2,
  History,
  PlusSquare,
  Settings,
  X,
} from "lucide-react";
import type { NavSectionId } from "../../types/editor";

interface SidebarProps {
  activeNav: NavSectionId;
  onSelectNav: (nav: NavSectionId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  id: NavSectionId;
  label: string;
  icon: typeof PlusSquare;
  available: boolean;
}

const NAV_ITEMS: readonly NavItem[] = [
  { id: "new-analysis", label: "New Analysis", icon: PlusSquare, available: true },
  { id: "recent-analyses", label: "Recent Analyses", icon: History, available: false },
  { id: "documentation", label: "Documentation", icon: BookOpen, available: false },
  { id: "settings", label: "Settings", icon: Settings, available: false },
];

export function Sidebar({
  activeNav,
  onSelectNav,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleItemClick = (id: NavSectionId) => {
    onSelectNav(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-surface border-r border-border">
      {/* Top Brand + Navigation */}
      <div>
        <div className="flex items-center justify-between border-b border-border px-4 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-[4px] border border-border bg-surface-subtle text-accent">
              <Code2 className="h-4 w-4" strokeWidth={2} />
            </div>
            <div>
              <div className="text-sm font-semibold tracking-tight text-ink-primary leading-none">
                CodeLens
              </div>
              <div className="mt-1 text-[11px] font-medium text-ink-secondary leading-none">
                Code Intelligence
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-[4px] p-1 text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Primary navigation" className="px-2.5 py-3">
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleItemClick(item.id)}
                    aria-current={isActive ? "page" : undefined}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-[4px] px-2.5 py-2 text-left text-[13px] transition-colors ${
                      isActive
                        ? "border-l-2 border-accent bg-[#FBF4EE] font-medium text-accent"
                        : "border-l-2 border-transparent text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isActive ? "text-accent" : "text-ink-secondary"
                        }`}
                        strokeWidth={1.75}
                      />
                      <span>{item.label}</span>
                    </span>
                    {!item.available && (
                      <span className="text-[10px] font-medium uppercase tracking-wider text-ink-muted">
                        Soon
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {/* Bottom Version & Status */}
      <div className="border-t border-border px-4 py-3">
        <div className="flex items-center justify-between text-[11px] text-ink-secondary">
          <span className="font-mono text-ink-secondary">v1.0.0</span>
          <span className="inline-flex items-center gap-1.5 text-ink-secondary">
            <span
              className="h-1.5 w-1.5 rounded-full bg-semantic-success"
              aria-hidden="true"
            />
            <span>Ready</span>
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden w-[220px] shrink-0 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile / Tablet drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#242424]/30"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-[240px] max-w-[80vw] shadow-sm">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}


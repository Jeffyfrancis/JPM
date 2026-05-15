import { useState, useEffect, useRef, useLayoutEffect, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { useProjects } from "@/context/ProjectContext";
import {
  LayoutDashboard, FolderKanban, GanttChart, Table2, CalendarDays,
  Users, Clock, BookOpen, Zap, Bell, Shield, Activity,
  ChevronDown, ChevronRight, Settings, Search, Building2, Boxes,
  Flag, Link2, UserCheck, Briefcase, Star, BarChart3, User
} from "lucide-react";

interface NavItem {
  label: string;
  icon: React.ElementType;
  path?: string;
  children?: { label: string; path: string }[];
}

const navSections: { title: string; items: NavItem[] }[] = [
  {
    title: "OVERVIEW",
    items: [
      { label: "Executive Dashboard", icon: LayoutDashboard, path: "/" },
      { label: "My Tasks", icon: User, path: "/my-tasks" },
      { label: "Activity Feed", icon: Activity, path: "/activity" },
      { label: "Reports", icon: BarChart3, path: "/reports" },
    ],
  },
  {
    title: "PROJECT ENGINE",
    items: [
      {
        label: "Projects",
        icon: FolderKanban,
        children: [
          { label: "Kanban Board", path: "/projects/kanban" },
          { label: "Gantt Chart", path: "/projects/gantt" },
          { label: "Table View", path: "/projects/table" },
          { label: "Calendar", path: "/projects/calendar" },
        ],
      },
      { label: "Portfolios", icon: Boxes, path: "/portfolios" },
      { label: "Milestones", icon: Flag, path: "/milestones" },
    ],
  },
  {
    title: "PEOPLE",
    items: [
      { label: "Clients", icon: Briefcase, path: "/clients" },
      { label: "Employees", icon: UserCheck, path: "/employees" },
    ],
  },
  {
    title: "OPERATIONS",
    items: [
      { label: "Resource Heatmap", icon: Users, path: "/resources" },
      { label: "Time Tracking", icon: Clock, path: "/time" },
      { label: "Wiki / Docs", icon: BookOpen, path: "/wiki" },
    ],
  },
  {
    title: "SYSTEM",
    items: [
      { label: "Automations", icon: Zap, path: "/automations" },
      { label: "Integrations", icon: Link2, path: "/integrations" },
      { label: "Notifications", icon: Bell, path: "/notifications" },
      { label: "Access Control", icon: Shield, path: "/access" },
      { label: "Audit Log", icon: Activity, path: "/audit" },
    ],
  },
];

const getExpandedFromPath = (pathname: string): Record<string, boolean> => {
  const result: Record<string, boolean> = {};
  for (const section of navSections) {
    for (const item of section.items) {
      if (item.children?.some((c) => pathname.startsWith(c.path))) {
        result[item.label] = true;
      }
    }
  }
  return result;
};

export const AppSidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const navRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() => getExpandedFromPath(location.pathname));
  const [searchQuery, setSearchQuery] = useState("");
  const { projects, allTasks, clients, employees, favorites, toggleFavorite } = useProjects();

  const favoriteProjects = useMemo(() => projects.filter((p) => favorites.includes(p.id)), [projects, favorites]);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    const r: { label: string; sublabel: string; path: string; type: string }[] = [];
    projects.filter(p => p.name.toLowerCase().includes(q)).slice(0, 3).forEach(p =>
      r.push({ label: p.name, sublabel: p.department, path: "/projects/table", type: "project" })
    );
    allTasks.filter(t => t.title.toLowerCase().includes(q)).slice(0, 3).forEach(t =>
      r.push({ label: t.title, sublabel: projects.find(p => p.id === t.projectId)?.name || "", path: "/projects/kanban", type: "task" })
    );
    clients.filter(c => c.name.toLowerCase().includes(q)).slice(0, 2).forEach(c =>
      r.push({ label: c.name, sublabel: c.company, path: "/clients", type: "client" })
    );
    employees.filter(e => e.name.toLowerCase().includes(q)).slice(0, 2).forEach(e =>
      r.push({ label: e.name, sublabel: e.role, path: "/employees", type: "employee" })
    );
    return r;
  }, [searchQuery, projects, allTasks, clients, employees]);

  useLayoutEffect(() => {
    const el = navRef.current;
    if (!el) return;
    const saved = sessionStorage.getItem("sidebar-scroll");
    if (saved) el.scrollTop = Number(saved);
  }, []);

  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    const onScroll = () => sessionStorage.setItem("sidebar-scroll", String(el.scrollTop));
    el.addEventListener("scroll", onScroll);
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setExpanded((prev) => {
      const fromPath = getExpandedFromPath(location.pathname);
      return { ...prev, ...fromPath };
    });
  }, [location.pathname]);

  const toggleExpand = (label: string) => setExpanded((prev) => ({ ...prev, [label]: !prev[label] }));
  const isActive = (path: string) => location.pathname === path;

  const handleNavigate = (path: string) => {
    navigate(path);
  };

  return (
    <aside className="w-64 h-screen bg-sidebar border-r border-sidebar-border flex flex-col shrink-0 overflow-hidden">
      <div className="px-5 py-5 border-b border-sidebar-border">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <Building2 className="w-4 h-4 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-sidebar-accent-foreground tracking-tight">EPOMS</h1>
            <p className="text-[10px] text-sidebar-foreground tracking-widest uppercase">Enterprise Ops</p>
          </div>
        </div>
      </div>
      <div className="px-3 py-3 relative">
        <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-sidebar-accent text-sidebar-foreground text-xs">
          <Search className="w-3.5 h-3.5 shrink-0" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search..."
            className="border-0 bg-transparent focus-visible:ring-0 h-6 text-xs px-0 py-0"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery("")} className="text-sidebar-foreground/50 hover:text-sidebar-foreground">✕</button>
          )}
        </div>
        {searchResults.length > 0 && (
          <div className="absolute left-3 right-3 top-full mt-1 bg-sidebar border border-sidebar-border rounded-md shadow-lg z-50 max-h-[250px] overflow-y-auto">
            {searchResults.map((r, i) => (
              <button
                key={`${r.type}-${i}`}
                onClick={() => { navigate(r.path); setSearchQuery(""); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-accent/50 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-sidebar-accent-foreground truncate">{r.label}</p>
                  <p className="text-[10px] text-sidebar-foreground/60 truncate">{r.sublabel}</p>
                </div>
                <span className="text-[10px] text-sidebar-foreground/40 capitalize shrink-0">{r.type}</span>
              </button>
            ))}
          </div>
        )}
        {searchQuery.trim() && searchResults.length === 0 && (
          <div className="absolute left-3 right-3 top-full mt-1 bg-sidebar border border-sidebar-border rounded-md shadow-lg z-50 p-3">
            <p className="text-[10px] text-sidebar-foreground/50 text-center">No results found</p>
          </div>
        )}
      </div>

      {/* Favorites */}
      {favoriteProjects.length > 0 && (
        <div className="px-3 pb-2">
          <p className="text-[10px] font-semibold text-sidebar-foreground/50 tracking-widest px-3 mb-1.5">FAVORITES</p>
          <ul className="space-y-0.5">
            {favoriteProjects.map((p) => (
              <li key={p.id}>
                <button
                  onClick={() => handleNavigate("/projects/table")}
                  className="w-full flex items-center gap-2 px-3 py-1.5 rounded-md text-xs text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
                >
                  <Star className="w-3.5 h-3.5 text-warning fill-warning" />
                  <span className="truncate flex-1 text-left">{p.name}</span>
                  <button
                    onClick={(e) => { e.stopPropagation(); toggleFavorite(p.id); }}
                    className="text-muted-foreground hover:text-foreground shrink-0"
                  >
                    <Star className="w-3 h-3 fill-warning text-warning" />
                  </button>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div ref={navRef} className="flex-1 overflow-y-auto px-3 py-1 space-y-5">
        {navSections.map((section) => (
          <div key={section.title}>
            <p className="text-[10px] font-semibold text-sidebar-foreground/50 tracking-widest px-3 mb-1.5">{section.title}</p>
            <ul className="space-y-0.5">
              {section.items.map((item) => (
                <li key={item.label}>
                  {item.children ? (
                    <div>
                      <button onClick={() => toggleExpand(item.label)} className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-md text-xs text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors">
                        <item.icon className="w-4 h-4" />
                        <span className="flex-1 text-left">{item.label}</span>
                        {expanded[item.label] ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                      </button>
                      {expanded[item.label] && (
                        <ul className="ml-4 border-l border-sidebar-border pl-3 mt-0.5 space-y-0.5">
                          {item.children.map((child) => (
                            <li key={child.path}>
                              <button onClick={() => handleNavigate(child.path)} className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs transition-colors ${isActive(child.path) ? "bg-sidebar-accent text-sidebar-primary font-medium" : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"}`}>
                                {child.label}
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ) : (
                    <button onClick={() => item.path && handleNavigate(item.path)} className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded-md text-xs transition-colors ${item.path && isActive(item.path) ? "bg-sidebar-accent text-sidebar-primary font-medium" : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"}`}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="px-3 py-3 border-t border-sidebar-border space-y-1">
        <button onClick={() => handleNavigate("/settings")} className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded-md text-xs transition-colors ${isActive("/settings") ? "bg-sidebar-accent text-sidebar-primary font-medium" : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"}`}>
          <Settings className="w-4 h-4" />
          <span>Settings</span>
        </button>
      </div>
    </aside>
  );
};

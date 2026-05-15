import { useState, useEffect, useCallback } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useProjects } from "@/context/ProjectContext";
import { useNavigate } from "react-router-dom";
import { Search, FolderKanban, CheckSquare, Briefcase, UserCheck } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface SearchResult {
  type: "project" | "task" | "client" | "employee";
  label: string;
  sublabel: string;
  path: string;
  icon: React.ElementType;
}

export const SearchDialog = ({ open, onOpenChange }: Props) => {
  const { projects, allTasks, clients, employees } = useProjects();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  // Global Cmd+K
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        onOpenChange(true);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onOpenChange]);

  const results: SearchResult[] = (() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    const r: SearchResult[] = [];

    projects.filter(p => p.name.toLowerCase().includes(q) || p.department.toLowerCase().includes(q)).slice(0, 5).forEach(p => {
      r.push({ type: "project", label: p.name, sublabel: p.department, path: "/projects/table", icon: FolderKanban });
    });

    allTasks.filter(t => t.title.toLowerCase().includes(q) || t.assignee.toLowerCase().includes(q)).slice(0, 5).forEach(t => {
      const proj = projects.find(p => p.id === t.projectId);
      r.push({ type: "task", label: t.title, sublabel: proj?.name || "", path: "/projects/kanban", icon: CheckSquare });
    });

    clients.filter(c => c.name.toLowerCase().includes(q) || c.company.toLowerCase().includes(q)).slice(0, 3).forEach(c => {
      r.push({ type: "client", label: c.name, sublabel: c.company, path: "/clients", icon: Briefcase });
    });

    employees.filter(e => e.name.toLowerCase().includes(q) || e.role.toLowerCase().includes(q)).slice(0, 3).forEach(e => {
      r.push({ type: "employee", label: e.name, sublabel: e.role, path: "/employees", icon: UserCheck });
    });

    return r;
  })();

  const handleSelect = (result: SearchResult) => {
    navigate(result.path);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md p-0 gap-0">
        <DialogTitle className="sr-only">Search</DialogTitle>
        <div className="flex items-center gap-2 px-4 py-3 border-b border-border">
          <Search className="w-4 h-4 text-muted-foreground shrink-0" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects, tasks, clients, employees..."
            className="border-0 focus-visible:ring-0 h-8 text-sm px-0"
            autoFocus
          />
        </div>
        <div className="max-h-[300px] overflow-y-auto">
          {query.trim() && results.length === 0 && (
            <p className="text-xs text-muted-foreground text-center py-6">No results found</p>
          )}
          {results.map((r, i) => (
            <button
              key={`${r.type}-${i}`}
              onClick={() => handleSelect(r)}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-accent/50 transition-colors"
            >
              <r.icon className="w-4 h-4 text-muted-foreground shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-foreground truncate">{r.label}</p>
                <p className="text-[10px] text-muted-foreground truncate">{r.sublabel}</p>
              </div>
              <span className="text-[10px] text-muted-foreground capitalize shrink-0">{r.type}</span>
            </button>
          ))}
          {!query.trim() && (
            <p className="text-xs text-muted-foreground text-center py-6">Start typing to search...</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

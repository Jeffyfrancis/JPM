import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useProjects } from "@/context/ProjectContext";
import { AddProjectDialog } from "@/components/AddProjectDialog";
import { AddTaskDialog } from "@/components/AddTaskDialog";
import { EditProjectDialog } from "@/components/EditProjectDialog";
import { TaskDetailDialog } from "@/components/TaskDetailDialog";
import { motion } from "framer-motion";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronDown, ChevronRight, Trash2, ArrowUpDown, Pencil, Star, CheckSquare, X } from "lucide-react";
import { toast } from "sonner";
import type { Project, Task } from "@/context/ProjectContext";

const statusConfig: Record<string, { label: string; dotClass: string }> = {
  "on-track": { label: "On Track", dotClass: "bg-success" },
  "at-risk": { label: "At Risk", dotClass: "bg-warning" },
  delayed: { label: "Delayed", dotClass: "bg-destructive" },
  completed: { label: "Done", dotClass: "bg-info" },
};

type SortKey = "name" | "progress" | "priority" | "department" | "owner";

const TablePage = () => {
  const { projects, deleteProject, clients, favorites, toggleFavorite, bulkUpdateTasks, bulkDeleteTasks } = useProjects();
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortAsc, setSortAsc] = useState(true);
  const [editProject, setEditProject] = useState<Project | null>(null);
  const [detailTask, setDetailTask] = useState<Task | null>(null);
  const [selectedTasks, setSelectedTasks] = useState<Set<string>>(new Set());

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  };

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(true); }
  };

  const sorted = [...projects].sort((a, b) => {
    // Favorites first
    const aFav = favorites.includes(a.id) ? 0 : 1;
    const bFav = favorites.includes(b.id) ? 0 : 1;
    if (aFav !== bFav) return aFav - bFav;
    const dir = sortAsc ? 1 : -1;
    if (sortKey === "progress") return (a.progress - b.progress) * dir;
    return (a[sortKey] || "").localeCompare(b[sortKey] || "") * dir;
  });

  const toggleSelectTask = (taskId: string) => {
    setSelectedTasks((prev) => { const n = new Set(prev); n.has(taskId) ? n.delete(taskId) : n.add(taskId); return n; });
  };

  const SortHeader = ({ label, k }: { label: string; k: SortKey }) => (
    <th className="text-left px-5 py-2.5 text-muted-foreground font-medium cursor-pointer select-none" onClick={() => handleSort(k)}>
      <span className="inline-flex items-center gap-1">{label} <ArrowUpDown className="w-3 h-3" /></span>
    </th>
  );

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 max-w-[1400px] mx-auto space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-mono uppercase tracking-widest mb-1">Project Engine</p>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">Table View</h2>
          </div>
          <div className="flex gap-2">
            <AddTaskDialog />
            <AddProjectDialog />
          </div>
        </div>

        <EditProjectDialog project={editProject} open={!!editProject} onOpenChange={(o) => { if (!o) setEditProject(null); }} />
        <TaskDetailDialog task={detailTask} open={!!detailTask} onOpenChange={(o) => { if (!o) setDetailTask(null); }} />

        {/* Bulk action bar for tasks */}
        {selectedTasks.size > 0 && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3 bg-accent/50 rounded-lg px-4 py-2 border border-border/30">
            <CheckSquare className="w-4 h-4 text-primary" />
            <span className="text-xs font-medium text-foreground">{selectedTasks.size} tasks selected</span>
            <div className="flex gap-1.5 ml-auto">
              <Select onValueChange={(v) => { bulkUpdateTasks(Array.from(selectedTasks), { status: v as Task["status"] }); toast.success("Updated"); setSelectedTasks(new Set()); }}>
                <SelectTrigger className="h-7 text-[10px] w-28"><SelectValue placeholder="Set status" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todo">To Do</SelectItem>
                  <SelectItem value="in-progress">In Progress</SelectItem>
                  <SelectItem value="review">Review</SelectItem>
                  <SelectItem value="done">Done</SelectItem>
                </SelectContent>
              </Select>
              <Select onValueChange={(v) => { bulkUpdateTasks(Array.from(selectedTasks), { priority: v as any }); toast.success("Updated"); setSelectedTasks(new Set()); }}>
                <SelectTrigger className="h-7 text-[10px] w-28"><SelectValue placeholder="Set priority" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="critical">Critical</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
              <Button size="sm" variant="destructive" className="h-7 text-[10px]" onClick={() => { bulkDeleteTasks(Array.from(selectedTasks)); toast.success("Deleted"); setSelectedTasks(new Set()); }}>
                <Trash2 className="w-3 h-3 mr-1" /> Delete
              </Button>
              <Button size="sm" variant="ghost" className="h-7" onClick={() => setSelectedTasks(new Set())}><X className="w-3 h-3" /></Button>
            </div>
          </motion.div>
        )}

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border/30">
                  <th className="w-8 px-2" />
                  <th className="w-8 px-1" />
                  <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">ID</th>
                  <SortHeader label="Project" k="name" />
                  <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">Type</th>
                  <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">Client</th>
                  <SortHeader label="Owner" k="owner" />
                  <SortHeader label="Dept" k="department" />
                  <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">Status</th>
                  <SortHeader label="Progress" k="progress" />
                  <SortHeader label="Priority" k="priority" />
                  <th className="text-center px-5 py-2.5 text-muted-foreground font-medium">Tasks</th>
                  <th className="w-20" />
                </tr>
              </thead>
              <tbody>
                {sorted.map((p) => {
                  const cfg = statusConfig[p.status];
                  const isExpanded = expandedIds.has(p.id);
                  const client = clients.find((c) => c.id === p.clientId);
                  const isFav = favorites.includes(p.id);
                  return (
                    <> 
                      <tr key={p.id} className="border-b border-border/20 hover:bg-accent/30 transition-colors">
                        <td className="px-2">
                          <button onClick={() => toggleExpand(p.id)} className="text-muted-foreground hover:text-foreground">
                            {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                          </button>
                        </td>
                        <td className="px-1">
                          <button onClick={() => toggleFavorite(p.id)} className="text-muted-foreground hover:text-warning">
                            <Star className={`w-3.5 h-3.5 ${isFav ? "fill-warning text-warning" : ""}`} />
                          </button>
                        </td>
                        <td className="px-5 py-3 font-mono text-muted-foreground">{p.id}</td>
                        <td className="px-5 py-3 font-medium text-foreground">{p.name}</td>
                        <td className="px-5 py-3">
                          <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${p.type === "client" ? "bg-info/20 text-info" : "bg-muted text-muted-foreground"}`}>
                            {p.type === "client" ? "Client" : "Internal"}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-muted-foreground">{client?.name || "—"}</td>
                        <td className="px-5 py-3 text-muted-foreground">{p.owner}</td>
                        <td className="px-5 py-3 text-muted-foreground">{p.department}</td>
                        <td className="px-5 py-3">
                          <span className="inline-flex items-center gap-1.5">
                            <span className={`w-1.5 h-1.5 rounded-full ${cfg.dotClass}`} />
                            <span className="text-secondary-foreground">{cfg.label}</span>
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden">
                              <div className={`h-full rounded-full ${cfg.dotClass}`} style={{ width: `${p.progress}%` }} />
                            </div>
                            <span className="font-mono text-muted-foreground">{p.progress}%</span>
                          </div>
                        </td>
                        <td className="px-5 py-3 capitalize text-muted-foreground">{p.priority}</td>
                        <td className="px-5 py-3 text-center font-mono text-muted-foreground">{p.tasks.length}</td>
                        <td className="px-2 flex items-center gap-1 py-3">
                          <button onClick={() => setEditProject(p)} className="text-muted-foreground hover:text-foreground"><Pencil className="w-3.5 h-3.5" /></button>
                          <button onClick={() => { deleteProject(p.id); toast.success("Project deleted"); }} className="text-muted-foreground hover:text-destructive"><Trash2 className="w-3.5 h-3.5" /></button>
                        </td>
                      </tr>
                      {isExpanded && p.tasks.map((t) => (
                        <tr key={t.id} className="border-b border-border/10 bg-accent/10 hover:bg-accent/20 transition-colors">
                          <td className="px-2">
                            <Checkbox
                              checked={selectedTasks.has(t.id)}
                              onCheckedChange={() => toggleSelectTask(t.id)}
                            />
                          </td>
                          <td />
                          <td className="px-5 py-2 font-mono text-muted-foreground text-[10px]">{t.id}</td>
                          <td className="px-5 py-2 text-foreground/80 pl-10 cursor-pointer" onClick={() => setDetailTask(t)}>{t.title}</td>
                          <td />
                          <td />
                          <td className="px-5 py-2 text-muted-foreground">{t.assignee}</td>
                          <td />
                          <td className="px-5 py-2">
                            <span className="text-[10px] capitalize text-muted-foreground">{t.status}</span>
                          </td>
                          <td className="px-5 py-2 font-mono text-muted-foreground">{t.loggedHours}h / {t.estimatedHours}h</td>
                          <td className="px-5 py-2 capitalize text-muted-foreground">{t.priority}</td>
                          <td className="px-5 py-2 text-center font-mono text-muted-foreground">
                            {t.subTasks.length > 0 && <span className="text-[10px]">{t.subTasks.filter((s) => s.status === "done").length}/{t.subTasks.length}</span>}
                          </td>
                          <td />
                        </tr>
                      ))}
                    </>
                  );
                })}
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>
    </DashboardLayout>
  );
};

export default TablePage;

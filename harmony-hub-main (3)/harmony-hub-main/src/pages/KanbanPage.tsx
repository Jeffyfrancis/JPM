import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useProjects, Task, Priority } from "@/context/ProjectContext";
import { TaskDetailDialog } from "@/components/TaskDetailDialog";
import { motion } from "framer-motion";
import { AddProjectDialog } from "@/components/AddProjectDialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, ListChecks, Pencil, MessageSquare, CheckSquare, X } from "lucide-react";
import { AIImportDialog } from "@/components/AIImportDialog";
import { ProjectTimerWidget } from "@/components/ProjectTimerWidget";
import { toast } from "sonner";

const columns: { key: Task["status"]; label: string; color: string }[] = [
  { key: "todo", label: "To Do", color: "bg-muted-foreground" },
  { key: "in-progress", label: "In Progress", color: "bg-info" },
  { key: "review", label: "Review", color: "bg-warning" },
  { key: "done", label: "Done", color: "bg-success" },
];

const priorityColors: Record<string, string> = {
  critical: "text-destructive",
  high: "text-warning",
  medium: "text-info",
  low: "text-muted-foreground",
};

const KanbanPage = () => {
  const { projects, updateTaskStatus, addTask, deleteTask, employees, comments, bulkUpdateTasks, bulkDeleteTasks } = useProjects();
  const allTasks = projects.flatMap((p) => p.tasks);
  const [addOpen, setAddOpen] = useState(false);
  const [detailTask, setDetailTask] = useState<Task | null>(null);
  const [selectedTasks, setSelectedTasks] = useState<Set<string>>(new Set());
  const [timerProjectId, setTimerProjectId] = useState("");
  const [form, setForm] = useState({ title: "", assignee: "", priority: "medium" as Priority, dueDate: "", projectId: "", estimatedHours: "" });

  const handleDrop = (e: React.DragEvent, newStatus: Task["status"]) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData("taskId");
    if (taskId) updateTaskStatus(taskId, newStatus);
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !form.projectId) { toast.error("Title and project are required"); return; }
    addTask(form.projectId, {
      title: form.title, status: "todo", assignee: form.assignee || "Unassigned",
      priority: form.priority, dueDate: form.dueDate, tags: [],
      estimatedHours: Number(form.estimatedHours) || 0, loggedHours: 0,
    });
    toast.success(`Task "${form.title}" created`);
    setForm({ title: "", assignee: "", priority: "medium", dueDate: "", projectId: "", estimatedHours: "" });
    setAddOpen(false);
  };

  const toggleSelect = (taskId: string) => {
    setSelectedTasks((prev) => {
      const next = new Set(prev);
      next.has(taskId) ? next.delete(taskId) : next.add(taskId);
      return next;
    });
  };

  const handleBulkStatus = (status: Task["status"]) => {
    bulkUpdateTasks(Array.from(selectedTasks), { status });
    toast.success(`${selectedTasks.size} tasks updated`);
    setSelectedTasks(new Set());
  };

  const handleBulkDelete = () => {
    bulkDeleteTasks(Array.from(selectedTasks));
    toast.success(`${selectedTasks.size} tasks deleted`);
    setSelectedTasks(new Set());
  };

  const currentDetailTask = detailTask ? allTasks.find(t => t.id === detailTask.id) || detailTask : null;

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 space-y-6 h-full flex flex-col">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-mono uppercase tracking-widest mb-1">Project Engine</p>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">Kanban Board</h2>
          </div>
          <div className="flex gap-2">
            <Dialog open={addOpen} onOpenChange={setAddOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline" className="gap-1.5"><Plus className="w-4 h-4" /> Add Task</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Add Task</DialogTitle></DialogHeader>
                <form onSubmit={handleAddTask} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label>Title *</Label>
                    <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Task title" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>Project *</Label>
                      <Select value={form.projectId} onValueChange={(v) => setForm({ ...form, projectId: v })}>
                        <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                        <SelectContent>{projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Priority</Label>
                      <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v as Priority })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="critical">Critical</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="low">Low</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>Assignee</Label>
                      <Select value={form.assignee} onValueChange={(v) => setForm({ ...form, assignee: v })}>
                        <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Unassigned">Unassigned</SelectItem>
                          {employees.map((e) => <SelectItem key={e.id} value={e.name}>{e.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Due Date</Label>
                      <Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="ghost" onClick={() => setAddOpen(false)}>Cancel</Button>
                    <Button type="submit">Create</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
            <AIImportDialog mode="projects" />
            <AddProjectDialog />
          </div>
        </div>
        {/* Quick timer */}
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-xs text-muted-foreground font-medium">Quick Timer:</span>
          <Select value={timerProjectId} onValueChange={setTimerProjectId}>
            <SelectTrigger className="h-8 w-[180px] text-xs">
              <SelectValue placeholder="Select project..." />
            </SelectTrigger>
            <SelectContent>{projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
          </Select>
          <ProjectTimerWidget projectId={timerProjectId} />
        </div>

        {selectedTasks.size > 0 && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3 bg-accent/50 rounded-lg px-4 py-2 border border-border/30">
            <CheckSquare className="w-4 h-4 text-primary" />
            <span className="text-xs font-medium text-foreground">{selectedTasks.size} selected</span>
            <div className="flex gap-1.5 ml-auto">
              {columns.map((col) => (
                <Button key={col.key} size="sm" variant="outline" className="h-7 text-[10px]" onClick={() => handleBulkStatus(col.key)}>
                  → {col.label}
                </Button>
              ))}
              <Button size="sm" variant="destructive" className="h-7 text-[10px]" onClick={handleBulkDelete}>
                <Trash2 className="w-3 h-3 mr-1" /> Delete
              </Button>
              <Button size="sm" variant="ghost" className="h-7" onClick={() => setSelectedTasks(new Set())}>
                <X className="w-3 h-3" />
              </Button>
            </div>
          </motion.div>
        )}

        <TaskDetailDialog task={currentDetailTask} open={!!detailTask} onOpenChange={(o) => { if (!o) setDetailTask(null); }} />

        <div className="grid grid-cols-4 gap-4 flex-1 min-h-0">
          {columns.map((col) => {
            const tasks = allTasks.filter((t) => t.status === col.key);
            return (
              <div key={col.key} className="flex flex-col min-h-0" onDragOver={(e) => e.preventDefault()} onDrop={(e) => handleDrop(e, col.key)}>
                <div className="flex items-center gap-2 mb-3">
                  <span className={`w-2 h-2 rounded-full ${col.color}`} />
                  <span className="text-xs font-semibold text-foreground">{col.label}</span>
                  <span className="text-[10px] font-mono text-muted-foreground ml-auto">{tasks.length}</span>
                </div>
                <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                  {tasks.map((task, i) => {
                    const project = projects.find((p) => p.id === task.projectId);
                    const commentCount = comments.filter((c) => c.taskId === task.id).length;
                    const isSelected = selectedTasks.has(task.id);
                    return (
                      <motion.div
                        key={task.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.03 }}
                        draggable
                        onDragStart={(e: any) => e.dataTransfer?.setData("taskId", task.id)}
                        className={`glass-card rounded-lg p-3 cursor-grab active:cursor-grabbing hover:border-primary/30 transition-colors group ${isSelected ? "ring-1 ring-primary" : ""}`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-start gap-2">
                            <Checkbox
                              checked={isSelected}
                              onCheckedChange={() => toggleSelect(task.id)}
                              className="mt-0.5"
                              onClick={(e) => e.stopPropagation()}
                            />
                            <p className="text-xs font-medium text-foreground mb-1">{task.title}</p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button onClick={(e) => { e.stopPropagation(); setDetailTask(task); }} className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-foreground">
                              <Pencil className="w-3 h-3" />
                            </button>
                            <button onClick={(e) => { e.stopPropagation(); deleteTask(task.id); toast.success("Task deleted"); }} className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive/80">
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-muted-foreground">{project?.name}</span>
                          <span className={`text-[10px] font-mono ${priorityColors[task.priority]}`}>{task.priority}</span>
                        </div>
                        <div className="flex items-center justify-between mt-2">
                          <span className="text-[10px] text-muted-foreground">{task.assignee}</span>
                          <div className="flex items-center gap-1.5">
                            {commentCount > 0 && (
                              <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                                <MessageSquare className="w-3 h-3" />
                                {commentCount}
                              </span>
                            )}
                            {task.subTasks.length > 0 && (
                              <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                                <ListChecks className="w-3 h-3" />
                                {task.subTasks.filter((s) => s.status === "done").length}/{task.subTasks.length}
                              </span>
                            )}
                            <span className="text-[10px] font-mono text-muted-foreground">{task.id}</span>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default KanbanPage;

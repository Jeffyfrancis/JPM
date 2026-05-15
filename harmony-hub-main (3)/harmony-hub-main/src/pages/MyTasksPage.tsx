import { useState, useMemo } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useProjects, Task } from "@/context/ProjectContext";
import { TaskDetailDialog } from "@/components/TaskDetailDialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion } from "framer-motion";
import { CheckCircle2, Clock, AlertTriangle, Circle, Pencil } from "lucide-react";
import { isToday, isPast, isFuture, parseISO, differenceInDays } from "date-fns";

const MyTasksPage = () => {
  const { allTasks, projects, employees } = useProjects();
  const [selectedUser, setSelectedUser] = useState("All");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [detailTask, setDetailTask] = useState<Task | null>(null);

  const assignees = useMemo(() => {
    const set = new Set(allTasks.map((t) => t.assignee));
    return Array.from(set).sort();
  }, [allTasks]);

  const filtered = useMemo(() => {
    let tasks = allTasks;
    if (selectedUser !== "All") tasks = tasks.filter((t) => t.assignee === selectedUser);
    if (filterStatus !== "all") tasks = tasks.filter((t) => t.status === filterStatus);
    if (filterPriority !== "all") tasks = tasks.filter((t) => t.priority === filterPriority);
    return tasks;
  }, [allTasks, selectedUser, filterStatus, filterPriority]);

  const now = new Date();
  const overdue = filtered.filter((t) => t.dueDate && isPast(parseISO(t.dueDate)) && !isToday(parseISO(t.dueDate)) && t.status !== "done");
  const today = filtered.filter((t) => t.dueDate && isToday(parseISO(t.dueDate)) && t.status !== "done");
  const upcoming = filtered.filter((t) => t.dueDate && isFuture(parseISO(t.dueDate)) && t.status !== "done");
  const noDue = filtered.filter((t) => !t.dueDate && t.status !== "done");
  const done = filtered.filter((t) => t.status === "done");

  const sections = [
    { title: "Overdue", tasks: overdue, icon: AlertTriangle, color: "text-destructive" },
    { title: "Today", tasks: today, icon: Clock, color: "text-warning" },
    { title: "Upcoming", tasks: upcoming, icon: Circle, color: "text-info" },
    { title: "No Due Date", tasks: noDue, icon: Circle, color: "text-muted-foreground" },
    { title: "Completed", tasks: done, icon: CheckCircle2, color: "text-success" },
  ];

  const currentDetailTask = detailTask ? allTasks.find(t => t.id === detailTask.id) || detailTask : null;

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 max-w-[1000px] mx-auto space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-mono uppercase tracking-widest mb-1">Personal View</p>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">My Tasks</h2>
          </div>
          <div className="flex gap-2">
            <Select value={selectedUser} onValueChange={setSelectedUser}>
              <SelectTrigger className="w-40 h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Assignees</SelectItem>
                {assignees.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="todo">To Do</SelectItem>
                <SelectItem value="in-progress">In Progress</SelectItem>
                <SelectItem value="review">Review</SelectItem>
                <SelectItem value="done">Done</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterPriority} onValueChange={setFilterPriority}>
              <SelectTrigger className="w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priority</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <TaskDetailDialog task={currentDetailTask} open={!!detailTask} onOpenChange={(o) => { if (!o) setDetailTask(null); }} />

        <div className="space-y-4">
          {sections.map(({ title, tasks, icon: Icon, color }) => tasks.length > 0 && (
            <motion.div key={title} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-xl overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-2.5 border-b border-border/30">
                <Icon className={`w-3.5 h-3.5 ${color}`} />
                <span className="text-xs font-semibold text-foreground">{title}</span>
                <span className="text-[10px] font-mono text-muted-foreground ml-auto">{tasks.length}</span>
              </div>
              {tasks.map((task) => {
                const project = projects.find((p) => p.id === task.projectId);
                return (
                  <div
                    key={task.id}
                    onClick={() => setDetailTask(task)}
                    className="flex items-center gap-3 px-4 py-2.5 border-b border-border/10 hover:bg-accent/30 cursor-pointer transition-colors group"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">{task.title}</p>
                      <p className="text-[10px] text-muted-foreground">{project?.name} · {task.assignee}</p>
                    </div>
                    <span className="text-[10px] capitalize text-muted-foreground">{task.priority}</span>
                    <span className="text-[10px] font-mono text-muted-foreground">{task.dueDate || "—"}</span>
                    <Pencil className="w-3 h-3 text-muted-foreground opacity-0 group-hover:opacity-100" />
                  </div>
                );
              })}
            </motion.div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default MyTasksPage;

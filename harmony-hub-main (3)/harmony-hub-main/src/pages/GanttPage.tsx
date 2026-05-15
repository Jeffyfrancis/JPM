import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useProjects, Task } from "@/context/ProjectContext";
import { TaskDetailDialog } from "@/components/TaskDetailDialog";
import { AddProjectDialog } from "@/components/AddProjectDialog";
import { AddTaskDialog } from "@/components/AddTaskDialog";
import { motion } from "framer-motion";
import { differenceInDays, parseISO, format } from "date-fns";
import { ChevronDown, ChevronRight, Pencil } from "lucide-react";

const statusColors: Record<string, string> = {
  "on-track": "bg-success",
  "at-risk": "bg-warning",
  delayed: "bg-destructive",
  completed: "bg-info",
};

const taskStatusColors: Record<string, string> = {
  todo: "bg-muted-foreground",
  "in-progress": "bg-info",
  review: "bg-warning",
  done: "bg-success",
};

const GanttPage = () => {
  const { projects, allTasks } = useProjects();
  const withDates = projects.filter((p) => p.startDate && p.endDate);
  const withoutDates = projects.filter((p) => !p.startDate || !p.endDate);
  const active = withDates;
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [detailTask, setDetailTask] = useState<Task | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next; });
  };

  const allDates = active.flatMap((p) => [parseISO(p.startDate), parseISO(p.endDate)]);
  const hasData = allDates.length > 0;
  const minDate = hasData ? new Date(Math.min(...allDates.map((d) => d.getTime()))) : new Date();
  const maxDate = hasData ? new Date(Math.max(...allDates.map((d) => d.getTime()))) : new Date();
  const totalDays = differenceInDays(maxDate, minDate) || 1;

  const getBar = (startStr: string, endStr: string) => {
    const start = differenceInDays(parseISO(startStr), minDate);
    const duration = differenceInDays(parseISO(endStr), parseISO(startStr));
    return { leftPct: (start / totalDays) * 100, widthPct: (duration / totalDays) * 100 };
  };

  const currentDetailTask = detailTask ? allTasks.find(t => t.id === detailTask.id) || detailTask : null;

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 max-w-[1400px] mx-auto space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-mono uppercase tracking-widest mb-1">Project Engine</p>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">Gantt Chart</h2>
          </div>
          <div className="flex gap-2">
            <AddTaskDialog />
            <AddProjectDialog />
          </div>
        </div>

        <TaskDetailDialog task={currentDetailTask} open={!!detailTask} onOpenChange={(o) => { if (!o) setDetailTask(null); }} />

        {!hasData ? (
          <div className="glass-card rounded-xl p-12 text-center text-muted-foreground text-sm">
            No projects with start &amp; end dates yet — create one to populate the chart.
          </div>
        ) : (
        <div className="glass-card rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <div className="min-w-[800px]">
              <div className="flex border-b border-border/50 px-4 py-2">
                <div className="w-52 shrink-0 text-xs font-medium text-muted-foreground">Project / Task</div>
                <div className="flex-1 relative">
                  <div className="flex justify-between text-[10px] text-muted-foreground font-mono">
                    <span>{format(minDate, "MMM yyyy")}</span>
                    <span>{format(maxDate, "MMM yyyy")}</span>
                  </div>
                </div>
              </div>
              {active.map((project, i) => {
                const { leftPct, widthPct } = getBar(project.startDate, project.endDate);
                const isExpanded = expandedIds.has(project.id);
                return (
                  <div key={project.id}>
                    <motion.div
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="flex items-center border-b border-border/20 px-4 py-3 hover:bg-accent/30 transition-colors cursor-pointer"
                      onClick={() => toggleExpand(project.id)}
                    >
                      <div className="w-52 shrink-0 flex items-center gap-2">
                        {project.tasks.length > 0 ? (isExpanded ? <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" /> : <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />) : <div className="w-3.5" />}
                        <div>
                          <p className="text-xs font-medium text-foreground">{project.name}</p>
                          <p className="text-[10px] text-muted-foreground">{project.department}</p>
                        </div>
                      </div>
                      <div className="flex-1 relative h-6">
                        <div className={`absolute top-1 h-4 rounded-full ${statusColors[project.status]} opacity-80`} style={{ left: `${leftPct}%`, width: `${Math.max(widthPct, 2)}%` }}>
                          <div className="h-full rounded-full bg-foreground/20" style={{ width: `${project.progress}%` }} />
                        </div>
                        <span className="absolute top-0.5 text-[10px] font-mono text-foreground" style={{ left: `${leftPct + widthPct + 1}%` }}>{project.progress}%</span>
                      </div>
                    </motion.div>
                    {isExpanded && project.tasks.filter((t) => t.dueDate).map((task) => {
                      const taskBarStart = project.startDate;
                      const taskBarEnd = task.dueDate;
                      const tBar = getBar(taskBarStart, taskBarEnd);
                      return (
                        <div key={task.id} className="flex items-center border-b border-border/10 px-4 py-2 bg-accent/10 group">
                          <div className="w-52 shrink-0 pl-10 flex items-center gap-2">
                            <div className="flex-1 min-w-0">
                              <p className="text-[11px] text-foreground/80">{task.title}</p>
                              <p className="text-[10px] text-muted-foreground">{task.assignee}</p>
                            </div>
                            <button onClick={(e) => { e.stopPropagation(); setDetailTask(task); }} className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-foreground transition-opacity">
                              <Pencil className="w-3 h-3" />
                            </button>
                          </div>
                          <div className="flex-1 relative h-5">
                            <div className={`absolute top-1 h-3 rounded-full ${taskStatusColors[task.status]} opacity-70`} style={{ left: `${tBar.leftPct}%`, width: `${Math.max(tBar.widthPct, 1.5)}%` }} />
                            <span className="absolute top-0 text-[9px] font-mono text-muted-foreground whitespace-nowrap" style={{ left: `${tBar.leftPct + Math.max(tBar.widthPct, 1.5) + 1}%` }}>{task.status}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        )}

        {withoutDates.length > 0 && (
          <div className="glass-card rounded-xl p-4">
            <p className="text-xs font-medium text-muted-foreground mb-2">Projects without dates ({withoutDates.length}) — set Start &amp; End in Table view to show on chart</p>
            <ul className="space-y-1">
              {withoutDates.map((p) => (
                <li key={p.id} className="text-xs text-foreground/80 flex gap-2">
                  <span className="font-mono text-muted-foreground">{p.id}</span>
                  <span>{p.name}</span>
                  <span className="text-muted-foreground">— {p.department}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default GanttPage;

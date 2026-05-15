import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useProjects, Task } from "@/context/ProjectContext";
import { TaskDetailDialog } from "@/components/TaskDetailDialog";
import { motion } from "framer-motion";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, isSameDay, addMonths, subMonths } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const statusDot: Record<string, string> = {
  todo: "bg-muted-foreground",
  "in-progress": "bg-info",
  review: "bg-warning",
  done: "bg-success",
};

const CalendarPage = () => {
  const { allTasks, projects } = useProjects();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [detailTask, setDetailTask] = useState<Task | null>(null);
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startDow = getDay(monthStart);
  const now = new Date();

  const tasksByDate = allTasks.reduce<Record<string, typeof allTasks>>((acc, t) => {
    if (t.dueDate) {
      const key = t.dueDate;
      if (!acc[key]) acc[key] = [];
      acc[key].push(t);
    }
    return acc;
  }, {});

  const currentDetailTask = detailTask ? allTasks.find(t => t.id === detailTask.id) || detailTask : null;

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 max-w-[1200px] mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-mono uppercase tracking-widest mb-1">Project Engine</p>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">{format(currentMonth, "MMMM yyyy")}</h2>
          </div>
          <div className="flex items-center gap-2">
            <Button size="icon" variant="ghost" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}><ChevronLeft className="w-4 h-4" /></Button>
            <Button size="sm" variant="outline" onClick={() => setCurrentMonth(new Date())}>Today</Button>
            <Button size="icon" variant="ghost" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}><ChevronRight className="w-4 h-4" /></Button>
          </div>
        </div>

        <TaskDetailDialog task={currentDetailTask} open={!!detailTask} onOpenChange={(o) => { if (!o) setDetailTask(null); }} />

        <div className="glass-card rounded-xl overflow-hidden">
          <div className="grid grid-cols-7 border-b border-border/50">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="px-2 py-2 text-center text-[10px] font-medium text-muted-foreground">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {Array.from({ length: startDow }).map((_, i) => (
              <div key={`empty-${i}`} className="min-h-[100px] border-b border-r border-border/20" />
            ))}
            {days.map((day) => {
              const key = format(day, "yyyy-MM-dd");
              const tasks = tasksByDate[key] || [];
              const isToday = isSameDay(day, now);
              return (
                <motion.div key={key} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={`min-h-[100px] border-b border-r border-border/20 p-1.5 ${isToday ? "bg-accent/40" : ""}`}>
                  <span className={`text-[10px] font-mono ${isToday ? "text-primary font-bold" : "text-muted-foreground"}`}>{format(day, "d")}</span>
                  <div className="mt-1 space-y-0.5">
                    {tasks.slice(0, 2).map((t) => (
                      <button key={t.id} onClick={() => setDetailTask(t)} className="flex items-center gap-1 truncate w-full text-left hover:bg-accent/30 rounded px-0.5">
                        <span className={`w-1 h-1 rounded-full shrink-0 ${statusDot[t.status]}`} />
                        <span className="text-[9px] text-foreground truncate">{t.title}</span>
                      </button>
                    ))}
                    {tasks.length > 2 && <span className="text-[9px] text-muted-foreground">+{tasks.length - 2} more</span>}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default CalendarPage;

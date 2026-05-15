import { useState, useEffect, useRef } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useProjects } from "@/context/ProjectContext";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Play, Square, CheckCircle, Clock, XCircle } from "lucide-react";
import { toast } from "sonner";

const TimeTrackingPage = () => {
  const { timeEntries, projects, addTimeEntry, approveTimeEntry } = useProjects();
  const [timer, setTimer] = useState<{ running: boolean; start: number; projectId: string; taskId: string }>({
    running: false, start: 0, projectId: "", taskId: "",
  });
  const [elapsed, setElapsed] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const selectedProject = projects.find((p) => p.id === timer.projectId);
  const projectTasks = selectedProject?.tasks || [];

  useEffect(() => {
    if (timer.running) {
      intervalRef.current = setInterval(() => setElapsed(Math.floor((Date.now() - timer.start) / 1000)), 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
      setElapsed(0);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [timer.running, timer.start]);

  const formatElapsed = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  };

  const startTimer = () => {
    if (!timer.projectId) { toast.error("Select a project first"); return; }
    if (!timer.taskId) { toast.error("Select a task first"); return; }
    setTimer({ ...timer, running: true, start: Date.now() });
  };

  const stopTimer = () => {
    const hours = Math.max(0.25, Number(((Date.now() - timer.start) / 3600000).toFixed(2)));
    const task = projectTasks.find((t) => t.id === timer.taskId);
    addTimeEntry({
      taskId: timer.taskId, projectId: timer.projectId, user: "Admin",
      date: new Date().toISOString().slice(0, 10), hours, billable: true,
      description: task?.title || "Timer session", approved: false,
    });
    toast.success(`Logged ${hours}h`);
    setTimer({ running: false, start: 0, projectId: timer.projectId, taskId: "" });
  };

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 max-w-[1200px] mx-auto space-y-6">
        <div>
          <p className="text-xs text-muted-foreground font-mono uppercase tracking-widest mb-1">Operations</p>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">Time Tracking</h2>
        </div>

        <div className="glass-card rounded-xl p-5 flex flex-wrap items-end gap-4">
          <div className="space-y-1.5 flex-1 min-w-[200px]">
            <label className="text-xs text-muted-foreground">Project</label>
            <Select value={timer.projectId} onValueChange={(v) => setTimer({ ...timer, projectId: v, taskId: "" })}>
              <SelectTrigger><SelectValue placeholder="Select project..." /></SelectTrigger>
              <SelectContent>{projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5 flex-1 min-w-[200px]">
            <label className="text-xs text-muted-foreground">Task</label>
            <Select value={timer.taskId} onValueChange={(v) => setTimer({ ...timer, taskId: v })} disabled={!timer.projectId}>
              <SelectTrigger><SelectValue placeholder={timer.projectId ? "Select task..." : "Select a project first"} /></SelectTrigger>
              <SelectContent>
                {projectTasks.length === 0 ? (
                  <SelectItem value="_none" disabled>No tasks in this project</SelectItem>
                ) : (
                  projectTasks.map((t) => <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>)
                )}
              </SelectContent>
            </Select>
          </div>
          {timer.running && (
            <div className="text-2xl font-mono font-semibold text-primary">{formatElapsed(elapsed)}</div>
          )}
          {timer.running ? (
            <Button variant="destructive" onClick={stopTimer} className="gap-1.5"><Square className="w-4 h-4" /> Stop</Button>
          ) : (
            <Button onClick={startTimer} className="gap-1.5"><Play className="w-4 h-4" /> Start Timer</Button>
          )}
        </div>

        <div className="glass-card rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-border/50 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">Recent Entries</h3>
            <span className="text-xs text-muted-foreground font-mono">{timeEntries.length} entries</span>
          </div>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border/30">
                <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">Date</th>
                <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">Project</th>
                <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">Task</th>
                <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">User</th>
                <th className="text-center px-5 py-2.5 text-muted-foreground font-medium">Hours</th>
                <th className="text-center px-5 py-2.5 text-muted-foreground font-medium">Status</th>
                <th className="text-center px-5 py-2.5 text-muted-foreground font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {timeEntries.map((e) => {
                const proj = projects.find((p) => p.id === e.projectId);
                const task = proj?.tasks.find((t) => t.id === e.taskId);
                return (
                  <tr key={e.id} className="border-b border-border/20 hover:bg-accent/30 transition-colors">
                    <td className="px-5 py-3 font-mono text-muted-foreground">{e.date}</td>
                    <td className="px-5 py-3 text-foreground">{proj?.name || e.projectId}</td>
                    <td className="px-5 py-3 text-muted-foreground">{task?.title || e.description}</td>
                    <td className="px-5 py-3 text-muted-foreground">{e.user}</td>
                    <td className="px-5 py-3 text-center font-mono text-foreground">{e.hours}h</td>
                    <td className="px-5 py-3 text-center">
                      {e.approved ? <CheckCircle className="w-3.5 h-3.5 text-success inline" /> : <Clock className="w-3.5 h-3.5 text-warning inline" />}
                    </td>
                    <td className="px-5 py-3 text-center">
                      <Button size="sm" variant="ghost" className="h-6 text-[10px]" onClick={() => { approveTimeEntry(e.id); toast.success(e.approved ? "Unapproved" : "Approved"); }}>
                        {e.approved ? <XCircle className="w-3 h-3 mr-1" /> : <CheckCircle className="w-3 h-3 mr-1" />}
                        {e.approved ? "Revoke" : "Approve"}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default TimeTrackingPage;

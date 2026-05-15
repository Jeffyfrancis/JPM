import { useState, useEffect, useRef } from "react";
import { useProjects } from "@/context/ProjectContext";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Play, Square } from "lucide-react";
import { toast } from "sonner";

interface ProjectTimerWidgetProps {
  projectId?: string;
}

export const ProjectTimerWidget = ({ projectId }: ProjectTimerWidgetProps) => {
  const { projects, addTimeEntry } = useProjects();
  const [timer, setTimer] = useState<{ running: boolean; start: number; taskId: string }>({
    running: false, start: 0, taskId: "",
  });
  const [elapsed, setElapsed] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const project = projects.find((p) => p.id === projectId);
  const tasks = project?.tasks || [];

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
    if (!timer.taskId) { toast.error("Select a task first"); return; }
    setTimer({ ...timer, running: true, start: Date.now() });
  };

  const stopTimer = () => {
    if (!projectId) return;
    const hours = Math.max(0.25, Number(((Date.now() - timer.start) / 3600000).toFixed(2)));
    const task = tasks.find((t) => t.id === timer.taskId);
    addTimeEntry({
      taskId: timer.taskId, projectId, user: "Admin",
      date: new Date().toISOString().slice(0, 10), hours, billable: true,
      description: task?.title || "Timer session", approved: false,
    });
    toast.success(`Logged ${hours}h to ${project?.name}`);
    setTimer({ running: false, start: 0, taskId: "" });
  };

  if (!projectId || !project) return null;

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <Select value={timer.taskId} onValueChange={(v) => setTimer({ ...timer, taskId: v })}>
        <SelectTrigger className="h-8 w-[180px] text-xs">
          <SelectValue placeholder="Select task..." />
        </SelectTrigger>
        <SelectContent>
          {tasks.length === 0 ? (
            <SelectItem value="_none" disabled>No tasks</SelectItem>
          ) : (
            tasks.map((t) => <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>)
          )}
        </SelectContent>
      </Select>
      {timer.running && (
        <span className="text-sm font-mono font-semibold text-primary">{formatElapsed(elapsed)}</span>
      )}
      {timer.running ? (
        <Button size="sm" variant="destructive" onClick={stopTimer} className="h-8 gap-1 text-xs">
          <Square className="w-3 h-3" /> Stop
        </Button>
      ) : (
        <Button size="sm" onClick={startTimer} className="h-8 gap-1 text-xs">
          <Play className="w-3 h-3" /> Timer
        </Button>
      )}
    </div>
  );
};

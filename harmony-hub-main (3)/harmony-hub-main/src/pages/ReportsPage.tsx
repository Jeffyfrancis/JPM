import { useMemo } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useProjects } from "@/context/ProjectContext";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Download, BarChart3, Users, Clock, FolderKanban } from "lucide-react";
import { toast } from "sonner";

function downloadCSV(filename: string, headers: string[], rows: string[][]) {
  const csv = [headers.join(","), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
  toast.success(`${filename} downloaded`);
}

const ReportsPage = () => {
  const { projects, allTasks, timeEntries, employees } = useProjects();

  const projectHealth = useMemo(() => {
    const total = projects.length;
    const onTrack = projects.filter((p) => p.status === "on-track").length;
    const atRisk = projects.filter((p) => p.status === "at-risk").length;
    const delayed = projects.filter((p) => p.status === "delayed").length;
    const completed = projects.filter((p) => p.status === "completed").length;
    return { total, onTrack, atRisk, delayed, completed };
  }, [projects]);

  const teamUtil = useMemo(() => {
    const map: Record<string, { tasks: number; hours: number; done: number }> = {};
    allTasks.forEach((t) => {
      if (!map[t.assignee]) map[t.assignee] = { tasks: 0, hours: 0, done: 0 };
      map[t.assignee].tasks++;
      if (t.status === "done") map[t.assignee].done++;
    });
    timeEntries.forEach((e) => {
      if (!map[e.user]) map[e.user] = { tasks: 0, hours: 0, done: 0 };
      map[e.user].hours += e.hours;
    });
    return Object.entries(map).map(([name, data]) => ({ name, ...data })).sort((a, b) => b.tasks - a.tasks);
  }, [allTasks, timeEntries]);

  const totalHours = timeEntries.reduce((s, e) => s + e.hours, 0);
  const billableHours = timeEntries.filter((e) => e.billable).reduce((s, e) => s + e.hours, 0);

  const exportProjects = () => {
    downloadCSV("projects.csv",
      ["ID", "Name", "Department", "Owner", "Status", "Priority", "Progress", "Tasks", "Start", "End"],
      projects.map((p) => [p.id, p.name, p.department, p.owner, p.status, p.priority, String(p.progress), String(p.tasks.length), p.startDate, p.endDate])
    );
  };

  const exportTasks = () => {
    downloadCSV("tasks.csv",
      ["ID", "Title", "Project", "Assignee", "Status", "Priority", "Due Date", "Est Hours", "Logged Hours"],
      allTasks.map((t) => {
        const proj = projects.find((p) => p.id === t.projectId);
        return [t.id, t.title, proj?.name || "", t.assignee, t.status, t.priority, t.dueDate, String(t.estimatedHours), String(t.loggedHours)];
      })
    );
  };

  const exportTime = () => {
    downloadCSV("time_entries.csv",
      ["ID", "User", "Date", "Hours", "Billable", "Approved", "Description"],
      timeEntries.map((e) => [e.id, e.user, e.date, String(e.hours), e.billable ? "Yes" : "No", e.approved ? "Yes" : "No", e.description])
    );
  };

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 max-w-[1200px] mx-auto space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-mono uppercase tracking-widest mb-1">Analytics</p>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">Reports</h2>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" className="gap-1.5" onClick={exportProjects}><Download className="w-3.5 h-3.5" /> Projects CSV</Button>
            <Button size="sm" variant="outline" className="gap-1.5" onClick={exportTasks}><Download className="w-3.5 h-3.5" /> Tasks CSV</Button>
            <Button size="sm" variant="outline" className="gap-1.5" onClick={exportTime}><Download className="w-3.5 h-3.5" /> Time CSV</Button>
          </div>
        </div>

        {/* Project Health */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <FolderKanban className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Project Health Summary</h3>
          </div>
          <div className="grid grid-cols-5 gap-4">
            {[
              { label: "Total", value: projectHealth.total, color: "text-foreground" },
              { label: "On Track", value: projectHealth.onTrack, color: "text-success" },
              { label: "At Risk", value: projectHealth.atRisk, color: "text-warning" },
              { label: "Delayed", value: projectHealth.delayed, color: "text-destructive" },
              { label: "Completed", value: projectHealth.completed, color: "text-info" },
            ].map((item) => (
              <div key={item.label} className="text-center">
                <p className={`text-2xl font-bold ${item.color}`}>{item.value}</p>
                <p className="text-[10px] text-muted-foreground">{item.label}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Team Utilization */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="glass-card rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Team Utilization</h3>
          </div>
          {teamUtil.length === 0 ? (
            <p className="text-xs text-muted-foreground">No task data yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border/30">
                    <th className="text-left py-2 px-3 text-muted-foreground font-medium">Member</th>
                    <th className="text-center py-2 px-3 text-muted-foreground font-medium">Tasks</th>
                    <th className="text-center py-2 px-3 text-muted-foreground font-medium">Done</th>
                    <th className="text-center py-2 px-3 text-muted-foreground font-medium">Completion</th>
                    <th className="text-center py-2 px-3 text-muted-foreground font-medium">Hours</th>
                  </tr>
                </thead>
                <tbody>
                  {teamUtil.map((m) => (
                    <tr key={m.name} className="border-b border-border/10">
                      <td className="py-2 px-3 font-medium text-foreground">{m.name}</td>
                      <td className="py-2 px-3 text-center text-muted-foreground">{m.tasks}</td>
                      <td className="py-2 px-3 text-center text-success">{m.done}</td>
                      <td className="py-2 px-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <div className="w-12 h-1.5 rounded-full bg-muted overflow-hidden">
                            <div className="h-full bg-primary rounded-full" style={{ width: `${m.tasks > 0 ? (m.done / m.tasks * 100) : 0}%` }} />
                          </div>
                          <span className="font-mono text-muted-foreground">{m.tasks > 0 ? Math.round(m.done / m.tasks * 100) : 0}%</span>
                        </div>
                      </td>
                      <td className="py-2 px-3 text-center font-mono text-muted-foreground">{m.hours.toFixed(1)}h</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>

        {/* Time Summary */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <Clock className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Time Summary</h3>
          </div>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-2xl font-bold text-foreground">{totalHours.toFixed(1)}h</p>
              <p className="text-[10px] text-muted-foreground">Total Logged</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-info">{billableHours.toFixed(1)}h</p>
              <p className="text-[10px] text-muted-foreground">Billable</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-muted-foreground">{(totalHours - billableHours).toFixed(1)}h</p>
              <p className="text-[10px] text-muted-foreground">Non-Billable</p>
            </div>
          </div>
        </motion.div>
      </div>
    </DashboardLayout>
  );
};

export default ReportsPage;

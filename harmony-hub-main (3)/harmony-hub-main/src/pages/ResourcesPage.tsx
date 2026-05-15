import { DashboardLayout } from "@/components/DashboardLayout";
import { useProjects } from "@/context/ProjectContext";
import { motion } from "framer-motion";

const ResourcesPage = () => {
  const { allTasks } = useProjects();
  const assignees = [...new Set(allTasks.map((t) => t.assignee))];

  const data = assignees.map((name) => {
    const tasks = allTasks.filter((t) => t.assignee === name);
    const estimated = tasks.reduce((s, t) => s + t.estimatedHours, 0);
    const logged = tasks.reduce((s, t) => s + t.loggedHours, 0);
    const utilization = estimated > 0 ? Math.round((logged / estimated) * 100) : 0;
    return { name, tasks: tasks.length, estimated, logged, utilization };
  });

  const getColor = (u: number) => {
    if (u >= 100) return "bg-destructive";
    if (u >= 80) return "bg-warning";
    if (u >= 50) return "bg-success";
    return "bg-info";
  };

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 max-w-[1200px] mx-auto space-y-6">
        <div>
          <p className="text-xs text-muted-foreground font-mono uppercase tracking-widest mb-1">Operations</p>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">Resource Heatmap</h2>
        </div>
        <div className="glass-card rounded-xl overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border/30">
                <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">Team Member</th>
                <th className="text-center px-5 py-2.5 text-muted-foreground font-medium">Tasks</th>
                <th className="text-center px-5 py-2.5 text-muted-foreground font-medium">Est. Hours</th>
                <th className="text-center px-5 py-2.5 text-muted-foreground font-medium">Logged Hours</th>
                <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">Utilization</th>
              </tr>
            </thead>
            <tbody>
              {data.map((m, i) => (
                <motion.tr
                  key={m.name}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.03 }}
                  className="border-b border-border/20 hover:bg-accent/30 transition-colors"
                >
                  <td className="px-5 py-3 font-medium text-foreground">{m.name}</td>
                  <td className="px-5 py-3 text-center font-mono text-muted-foreground">{m.tasks}</td>
                  <td className="px-5 py-3 text-center font-mono text-muted-foreground">{m.estimated}h</td>
                  <td className="px-5 py-3 text-center font-mono text-muted-foreground">{m.logged}h</td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-24 h-2 rounded-full bg-muted overflow-hidden">
                        <div className={`h-full rounded-full ${getColor(m.utilization)}`} style={{ width: `${Math.min(m.utilization, 100)}%` }} />
                      </div>
                      <span className="font-mono text-muted-foreground">{m.utilization}%</span>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ResourcesPage;

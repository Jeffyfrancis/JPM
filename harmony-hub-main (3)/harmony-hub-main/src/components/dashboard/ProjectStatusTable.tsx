import { motion } from "framer-motion";
import { useProjects } from "@/context/ProjectContext";

const statusConfig = {
  "on-track": { label: "On Track", dotClass: "bg-success" },
  "at-risk": { label: "At Risk", dotClass: "bg-warning" },
  "delayed": { label: "Delayed", dotClass: "bg-destructive" },
  "completed": { label: "Done", dotClass: "bg-info" },
};

export const ProjectStatusTable = () => {
  const { projects } = useProjects();

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass-card rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-border/50 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">Active Projects</h3>
        <span className="text-xs text-muted-foreground font-mono">{projects.length} total</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border/30">
              <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">ID</th>
              <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">Project</th>
              <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">Dept</th>
              <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">Status</th>
              <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">Progress</th>
              <th className="text-right px-5 py-2.5 text-muted-foreground font-medium">Tasks</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((project) => {
              const config = statusConfig[project.status];
              return (
                <tr key={project.id} className="border-b border-border/20 hover:bg-accent/30 transition-colors cursor-pointer">
                  <td className="px-5 py-3 font-mono text-muted-foreground">{project.id}</td>
                  <td className="px-5 py-3 font-medium text-foreground">{project.name}</td>
                  <td className="px-5 py-3 text-muted-foreground">{project.department}</td>
                  <td className="px-5 py-3">
                    <span className="inline-flex items-center gap-1.5">
                      <span className={`w-1.5 h-1.5 rounded-full ${config.dotClass}`} />
                      <span className="text-secondary-foreground">{config.label}</span>
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden">
                        <div className={`h-full rounded-full ${config.dotClass}`} style={{ width: `${project.progress}%` }} />
                      </div>
                      <span className="font-mono text-muted-foreground">{project.progress}%</span>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-right font-mono text-muted-foreground">{project.tasks.length}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
};

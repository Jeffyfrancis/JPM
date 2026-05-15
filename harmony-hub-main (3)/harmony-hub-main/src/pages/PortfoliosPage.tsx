import { DashboardLayout } from "@/components/DashboardLayout";
import { useProjects } from "@/context/ProjectContext";
import { motion } from "framer-motion";
import { Boxes } from "lucide-react";

const PortfoliosPage = () => {
  const { projects } = useProjects();
  const departments = [...new Set(projects.map((p) => p.department))];

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 max-w-[1200px] mx-auto space-y-6">
        <div>
          <p className="text-xs text-muted-foreground font-mono uppercase tracking-widest mb-1">Project Engine</p>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">Portfolios</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {departments.map((dept, i) => {
            const deptProjects = projects.filter((p) => p.department === dept);
            const avgProgress = Math.round(deptProjects.reduce((s, p) => s + p.progress, 0) / deptProjects.length);
            const totalTasks = deptProjects.reduce((s, p) => s + p.tasks.length, 0);
            const doneTasks = deptProjects.reduce((s, p) => s + p.tasks.filter((t) => t.status === "done").length, 0);
            return (
              <motion.div key={dept} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="glass-card rounded-xl p-5 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
                    <Boxes className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">{dept}</h3>
                    <p className="text-[10px] text-muted-foreground">{deptProjects.length} projects</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Avg Progress</span>
                    <span className="font-mono text-foreground">{avgProgress}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${avgProgress}%` }} />
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Tasks</span>
                    <span className="font-mono text-muted-foreground">{doneTasks} / {totalTasks} done</span>
                  </div>
                </div>
                <div className="space-y-1 pt-1 border-t border-border/30">
                  {deptProjects.map((p) => (
                    <div key={p.id} className="flex items-center justify-between text-[10px]">
                      <span className="text-foreground">{p.name}</span>
                      <span className="font-mono text-muted-foreground">{p.progress}%</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default PortfoliosPage;

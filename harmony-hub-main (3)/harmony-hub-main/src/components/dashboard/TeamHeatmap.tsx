import { motion } from "framer-motion";
import { useProjects } from "@/context/ProjectContext";

const getHeatColor = (pct: number) => {
  if (pct >= 110) return "bg-destructive/80";
  if (pct >= 90) return "bg-warning/70";
  if (pct >= 60) return "bg-success/60";
  return "bg-info/40";
};

const getInitials = (name: string) => name.split(" ").map((n) => n[0]).join("");

export const TeamHeatmap = () => {
  const { allTasks } = useProjects();
  const assignees = [...new Set(allTasks.map((t) => t.assignee))];

  const team = assignees.map((name) => {
    const tasks = allTasks.filter((t) => t.assignee === name);
    const estimated = tasks.reduce((s, t) => s + t.estimatedHours, 0);
    const logged = tasks.reduce((s, t) => s + t.loggedHours, 0);
    const allocated = estimated > 0 ? Math.round((logged / estimated) * 100) : 0;
    const projectCount = new Set(tasks.map((t) => t.projectId)).size;
    return { name, allocated, projects: projectCount };
  });

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass-card rounded-xl">
      <div className="px-5 py-4 border-b border-border/50 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">Team Bandwidth</h3>
        <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-info/40" />Light</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-success/60" />Optimal</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-warning/70" />High</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-destructive/80" />Over</span>
        </div>
      </div>
      <div className="p-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {team.map((member) => (
          <div key={member.name} className={`rounded-lg p-3 ${getHeatColor(member.allocated)} transition-all hover:scale-[1.02] cursor-pointer`}>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-7 h-7 rounded-full bg-background/30 flex items-center justify-center text-[10px] font-semibold text-foreground">
                {getInitials(member.name)}
              </div>
              <p className="text-xs font-medium text-foreground truncate">{member.name}</p>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="font-mono text-lg font-semibold text-foreground">{member.allocated}%</span>
              <span className="text-[10px] text-foreground/50">{member.projects} proj</span>
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );
};

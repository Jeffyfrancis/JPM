import { motion } from "framer-motion";
import { useProjects } from "@/context/ProjectContext";
import { CheckCircle, AlertTriangle, MessageSquare, GitBranch, Clock, FileText } from "lucide-react";
import { format, parseISO } from "date-fns";

const iconMap: Record<string, React.ElementType> = {
  created: CheckCircle,
  updated: GitBranch,
  deleted: AlertTriangle,
  completed: CheckCircle,
  commented: MessageSquare,
};

const colorMap: Record<string, string> = {
  created: "text-success",
  updated: "text-primary",
  deleted: "text-destructive",
  completed: "text-info",
  commented: "text-info",
};

export const ActivityFeed = () => {
  const { auditLog } = useProjects();
  const recentEntries = auditLog.slice(0, 8);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.35 }}
      className="glass-card rounded-xl"
    >
      <div className="px-5 py-4 border-b border-border/50">
        <h3 className="text-sm font-semibold text-foreground">Recent Activity</h3>
      </div>
      {recentEntries.length === 0 ? (
        <div className="px-5 py-8 text-center text-muted-foreground text-xs">
          No activity yet. Create a project to get started.
        </div>
      ) : (
        <ul className="divide-y divide-border/20">
          {recentEntries.map((entry) => {
            const Icon = iconMap[entry.action] || FileText;
            const color = colorMap[entry.action] || "text-muted-foreground";
            return (
              <li key={entry.id} className="px-5 py-3 flex items-start gap-3 hover:bg-accent/20 transition-colors">
                <div className={`mt-0.5 ${color}`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-foreground">
                    <span className="font-medium">{entry.user}</span>{" "}
                    <span className="text-muted-foreground">{entry.action}</span>{" "}
                    <span className="font-medium">{entry.entity} {entry.entityId}</span>
                  </p>
                  <p className="text-[10px] text-muted-foreground truncate">{entry.details}</p>
                </div>
                <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                  {format(parseISO(entry.timestamp), "h:mm a")}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </motion.div>
  );
};

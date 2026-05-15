import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useProjects } from "@/context/ProjectContext";
import { motion } from "framer-motion";
import { MessageSquare, CheckCircle, Clock } from "lucide-react";
import { format, parseISO } from "date-fns";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const iconMap: Record<string, React.ElementType> = {
  updated: Clock,
  created: CheckCircle,
  completed: CheckCircle,
  deleted: MessageSquare,
};

const ActivityPage = () => {
  const { auditLog } = useProjects();
  const [filter, setFilter] = useState("all");
  const actions = [...new Set(auditLog.map((e) => e.action))];

  const filtered = filter === "all" ? auditLog : auditLog.filter((e) => e.action === filter);

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 max-w-[1000px] mx-auto space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-mono uppercase tracking-widest mb-1">System</p>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">Activity Feed</h2>
          </div>
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-36"><SelectValue placeholder="Filter" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              {actions.map((a) => <SelectItem key={a} value={a} className="capitalize">{a}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          {filtered.map((entry, i) => {
            const Icon = iconMap[entry.action] || MessageSquare;
            return (
              <motion.div key={entry.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="glass-card rounded-lg p-4 flex items-start gap-3">
                <div className="mt-0.5 w-8 h-8 rounded-full bg-accent flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-foreground">
                    <span className="font-medium">{entry.user}</span> <span className="text-muted-foreground">{entry.action}</span> <span className="text-info">{entry.entity} {entry.entityId}</span>
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">{entry.details}</p>
                </div>
                <span className="text-[10px] text-muted-foreground font-mono shrink-0">{format(parseISO(entry.timestamp), "MMM d, h:mm a")}</span>
              </motion.div>
            );
          })}
          {filtered.length === 0 && <p className="text-center text-muted-foreground text-sm py-8">No activity found</p>}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ActivityPage;

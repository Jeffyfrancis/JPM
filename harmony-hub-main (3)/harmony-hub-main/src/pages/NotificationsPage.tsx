import { DashboardLayout } from "@/components/DashboardLayout";
import { useProjects } from "@/context/ProjectContext";
import { motion } from "framer-motion";
import { Bell, AlertTriangle, CheckCircle, Info, XCircle } from "lucide-react";

const typeConfig = {
  info: { icon: Info, color: "text-info", bg: "bg-info/20" },
  warning: { icon: AlertTriangle, color: "text-warning", bg: "bg-warning/20" },
  success: { icon: CheckCircle, color: "text-success", bg: "bg-success/20" },
  error: { icon: XCircle, color: "text-destructive", bg: "bg-destructive/20" },
};

const NotificationsPage = () => {
  const { notifications, markNotificationRead } = useProjects();

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 max-w-[800px] mx-auto space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-mono uppercase tracking-widest mb-1">System</p>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">Notifications</h2>
          </div>
          <span className="text-xs text-muted-foreground font-mono">{notifications.filter((n) => !n.read).length} unread</span>
        </div>
        <div className="space-y-2">
          {notifications.map((n, i) => {
            const cfg = typeConfig[n.type];
            const Icon = cfg.icon;
            return (
              <motion.div
                key={n.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
                onClick={() => markNotificationRead(n.id)}
                className={`glass-card rounded-lg p-4 flex items-start gap-3 cursor-pointer transition-colors hover:bg-accent/30 ${!n.read ? "border-l-2 border-primary" : ""}`}
              >
                <div className={`w-8 h-8 rounded-full ${cfg.bg} flex items-center justify-center shrink-0`}>
                  <Icon className={`w-4 h-4 ${cfg.color}`} />
                </div>
                <div className="flex-1">
                  <p className={`text-xs font-medium ${!n.read ? "text-foreground" : "text-muted-foreground"}`}>{n.title}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{n.message}</p>
                </div>
                <span className="text-[10px] text-muted-foreground font-mono shrink-0">{new Date(n.timestamp).toLocaleDateString()}</span>
              </motion.div>
            );
          })}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default NotificationsPage;

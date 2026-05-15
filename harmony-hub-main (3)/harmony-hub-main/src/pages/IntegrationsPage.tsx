import { DashboardLayout } from "@/components/DashboardLayout";
import { motion } from "framer-motion";
import { useProjects } from "@/context/ProjectContext";
import { Send, MessageSquare, Mail, Webhook, Link2, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

interface Integration {
  id: string;
  name: string;
  description: string;
  icon: React.ElementType;
  color: string;
  category: string;
  status: "connected" | "available" | "coming-soon";
}

const IntegrationsPage = () => {
  const { integrations } = useProjects();
  const navigate = useNavigate();

  const allIntegrations: Integration[] = [
    {
      id: "telegram",
      name: "Telegram Bot",
      description: "Send real-time project notifications to Telegram channels and groups.",
      icon: Send,
      color: "text-info",
      category: "Messaging",
      status: integrations.telegram.enabled ? "connected" : "available",
    },
    {
      id: "slack",
      name: "Slack",
      description: "Push notifications and updates to Slack channels via webhooks.",
      icon: MessageSquare,
      color: "text-warning",
      category: "Messaging",
      status: "available",
    },
    {
      id: "email",
      name: "Email (SMTP)",
      description: "Send email notifications for task updates, deadlines, and reports.",
      icon: Mail,
      color: "text-primary",
      category: "Notifications",
      status: "available",
    },
    {
      id: "webhooks",
      name: "Custom Webhooks",
      description: "Send event data to any URL endpoint for custom integrations.",
      icon: Webhook,
      color: "text-success",
      category: "Developer",
      status: "available",
    },
    {
      id: "zoho",
      name: "Zoho Cliq",
      description: "Integrate with Zoho Cliq for team messaging and project updates.",
      icon: MessageSquare,
      color: "text-destructive",
      category: "Messaging",
      status: "coming-soon",
    },
    {
      id: "jira",
      name: "Jira Sync",
      description: "Two-way sync tasks and issues between EPOMS and Jira.",
      icon: Link2,
      color: "text-info",
      category: "Project Management",
      status: "coming-soon",
    },
  ];

  const categories = [...new Set(allIntegrations.map((i) => i.category))];

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 max-w-[1000px] mx-auto space-y-6">
        <div>
          <p className="text-xs text-muted-foreground font-mono uppercase tracking-widest mb-1">System</p>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">Integrations</h2>
          <p className="text-xs text-muted-foreground mt-1">Connect EPOMS with your favorite tools for seamless workflows.</p>
        </div>

        {categories.map((cat) => (
          <div key={cat} className="space-y-3">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{cat}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {allIntegrations.filter((i) => i.category === cat).map((integration, idx) => (
                <motion.div
                  key={integration.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="glass-card rounded-xl p-5 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-accent flex items-center justify-center">
                        <integration.icon className={`w-4.5 h-4.5 ${integration.color}`} />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-foreground">{integration.name}</h4>
                        <p className="text-[10px] text-muted-foreground">{integration.category}</p>
                      </div>
                    </div>
                    {integration.status === "connected" && (
                      <span className="flex items-center gap-1 text-[10px] text-success font-mono">
                        <CheckCircle className="w-3 h-3" /> Connected
                      </span>
                    )}
                    {integration.status === "coming-soon" && (
                      <span className="text-[10px] text-muted-foreground font-mono bg-muted px-2 py-0.5 rounded">Coming Soon</span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">{integration.description}</p>
                  <div className="flex justify-end">
                    {integration.id === "telegram" && (
                      <Button size="sm" variant={integration.status === "connected" ? "outline" : "default"} onClick={() => navigate("/settings")}>
                        {integration.status === "connected" ? "Configure" : "Connect"}
                      </Button>
                    )}
                    {integration.id !== "telegram" && integration.status === "available" && (
                      <Button size="sm" variant="outline" onClick={() => toast.info(`${integration.name} setup requires backend configuration`)}>
                        Setup
                      </Button>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
};

export default IntegrationsPage;

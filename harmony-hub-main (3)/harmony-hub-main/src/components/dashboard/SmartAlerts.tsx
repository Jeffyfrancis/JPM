import { useMemo, useState } from "react";
import { useProjects } from "@/context/ProjectContext";
import { useAI, callAI } from "@/context/AIContext";
import { motion } from "framer-motion";
import { AlertTriangle, Clock, TrendingUp, Sparkles, Loader2, ChevronRight, Link } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface Alert {
  type: "overdue" | "upcoming" | "workload" | "dependency";
  severity: "critical" | "warning" | "info";
  title: string;
  detail: string;
}

export const SmartAlerts = () => {
  const { allTasks, projects, employees } = useProjects();
  const { config, isConfigured } = useAI();
  const [aiInsights, setAiInsights] = useState<string | null>(null);
  const [loadingInsights, setLoadingInsights] = useState(false);

  const alerts = useMemo(() => {
    const result: Alert[] = [];
    const now = new Date();
    const threeDays = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

    // Overdue tasks
    const overdue = allTasks.filter(t => t.dueDate && new Date(t.dueDate) < now && t.status !== "done");
    if (overdue.length > 0) {
      result.push({
        type: "overdue",
        severity: "critical",
        title: `${overdue.length} Overdue Task${overdue.length > 1 ? "s" : ""}`,
        detail: overdue.slice(0, 3).map(t => t.title).join(", ") + (overdue.length > 3 ? `... +${overdue.length - 3} more` : ""),
      });
    }

    // Due within 3 days
    const upcoming = allTasks.filter(t => t.dueDate && new Date(t.dueDate) >= now && new Date(t.dueDate) <= threeDays && t.status !== "done");
    if (upcoming.length > 0) {
      result.push({
        type: "upcoming",
        severity: "warning",
        title: `${upcoming.length} Task${upcoming.length > 1 ? "s" : ""} Due Soon`,
        detail: upcoming.slice(0, 3).map(t => `${t.title} (${t.dueDate})`).join(", "),
      });
    }

    // Blocked tasks (dependencies not done)
    const blockedTasks = allTasks.filter(t => {
      if (t.status === "done" || !t.dependencies?.length) return false;
      return t.dependencies.some(depId => {
        const dep = allTasks.find(d => d.id === depId);
        return dep && dep.status !== "done";
      });
    });
    if (blockedTasks.length > 0) {
      result.push({
        type: "dependency",
        severity: "warning",
        title: `${blockedTasks.length} Blocked Task${blockedTasks.length > 1 ? "s" : ""}`,
        detail: blockedTasks.slice(0, 3).map(t => t.title).join(", "),
      });
    }

    // Workload imbalance
    const assigneeCounts: Record<string, number> = {};
    allTasks.filter(t => t.status !== "done").forEach(t => {
      assigneeCounts[t.assignee] = (assigneeCounts[t.assignee] || 0) + 1;
    });
    const counts = Object.values(assigneeCounts).filter(c => c > 0);
    if (counts.length > 1) {
      const max = Math.max(...counts);
      const min = Math.min(...counts);
      if (max > min * 2 && max >= 4) {
        const busiest = Object.entries(assigneeCounts).sort((a, b) => b[1] - a[1])[0];
        result.push({
          type: "workload",
          severity: "info",
          title: "Workload Imbalance",
          detail: `${busiest[0]} has ${busiest[1]} active tasks — consider redistributing.`,
        });
      }
    }

    // At-risk projects
    const atRisk = projects.filter(p => p.status === "at-risk" || p.status === "delayed");
    if (atRisk.length > 0) {
      result.push({
        type: "overdue",
        severity: atRisk.some(p => p.status === "delayed") ? "critical" : "warning",
        title: `${atRisk.length} Project${atRisk.length > 1 ? "s" : ""} At Risk`,
        detail: atRisk.map(p => p.name).join(", "),
      });
    }

    return result;
  }, [allTasks, projects]);

  const getAIInsights = async () => {
    if (!isConfigured) { toast.error("Configure AI API key in Settings"); return; }
    setLoadingInsights(true);
    try {
      const today = new Date().toISOString().split("T")[0];
      const prompt = `Analyze this project data and give 3-5 brief actionable recommendations:
- ${allTasks.length} total tasks, ${allTasks.filter(t => t.status === "done").length} done
- ${allTasks.filter(t => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== "done").length} overdue
- ${projects.length} projects (${projects.filter(p => p.status === "at-risk" || p.status === "delayed").length} at risk)
- Employees: ${employees.map(e => e.name).join(", ")}
Be concise, bullet points only.`;

      const result = await callAI(config, "You are a project management advisor. Be brief and actionable.", prompt);
      setAiInsights(result.choices?.[0]?.message?.content || "No insights generated.");
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setLoadingInsights(false);
    }
  };

  const severityStyles = {
    critical: "border-destructive/30 bg-destructive/5",
    warning: "border-warning/30 bg-warning/5",
    info: "border-info/30 bg-info/5",
  };

  const severityIcons = {
    critical: <AlertTriangle className="w-3.5 h-3.5 text-destructive" />,
    warning: <Clock className="w-3.5 h-3.5 text-warning" />,
    info: <TrendingUp className="w-3.5 h-3.5 text-info" />,
  };

  if (alerts.length === 0 && !aiInsights) return null;

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-xl p-5 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-warning" />
          <h3 className="text-xs font-semibold text-foreground">Smart Alerts</h3>
          <span className="text-[10px] font-mono text-muted-foreground">{alerts.length}</span>
        </div>
        <Button size="sm" variant="ghost" className="h-7 text-[10px] gap-1" onClick={getAIInsights} disabled={loadingInsights}>
          {loadingInsights ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
          AI Insights
        </Button>
      </div>

      <div className="space-y-2">
        {alerts.map((alert, i) => (
          <div key={i} className={`rounded-lg border p-2.5 ${severityStyles[alert.severity]}`}>
            <div className="flex items-start gap-2">
              {alert.type === "dependency" ? <Link className="w-3.5 h-3.5 text-warning" /> : severityIcons[alert.severity]}
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-medium text-foreground">{alert.title}</p>
                <p className="text-[10px] text-muted-foreground truncate">{alert.detail}</p>
              </div>
              <ChevronRight className="w-3 h-3 text-muted-foreground shrink-0" />
            </div>
          </div>
        ))}
      </div>

      {aiInsights && (
        <div className="border-t border-border/20 pt-3">
          <div className="flex items-center gap-1.5 mb-2">
            <Sparkles className="w-3 h-3 text-primary" />
            <span className="text-[10px] font-semibold text-foreground">AI Recommendations</span>
          </div>
          <p className="text-[10px] text-muted-foreground whitespace-pre-line leading-relaxed">{aiInsights}</p>
        </div>
      )}
    </motion.div>
  );
};

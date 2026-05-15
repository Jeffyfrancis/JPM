import { DashboardLayout } from "@/components/DashboardLayout";
import { KPICard } from "@/components/dashboard/KPICard";
import { ProjectStatusTable } from "@/components/dashboard/ProjectStatusTable";
import { TeamHeatmap } from "@/components/dashboard/TeamHeatmap";
import { ActivityFeed } from "@/components/dashboard/ActivityFeed";
import { TaskSummaryChart } from "@/components/dashboard/TaskSummaryChart";
import { SmartAlerts } from "@/components/dashboard/SmartAlerts";
import { BurndownChart } from "@/components/dashboard/BurndownChart";
import { AddProjectDialog } from "@/components/AddProjectDialog";
import { useProjects } from "@/context/ProjectContext";
import { FolderKanban, CheckCircle2, Users, Clock } from "lucide-react";

const Index = () => {
  const { projects, allTasks, timeEntries, milestones } = useProjects();
  const totalHours = timeEntries.reduce((s, e) => s + e.hours, 0);
  const uniqueAssignees = new Set(allTasks.map((t) => t.assignee)).size;
  const completedTasks = allTasks.filter((t) => t.status === "done").length;

  const hasData = projects.length > 0;

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 max-w-[1400px] mx-auto space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-mono uppercase tracking-widest mb-1">Executive Overview</p>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">Dashboard</h2>
          </div>
          <div className="flex items-center gap-3">
            <p className="text-xs text-muted-foreground font-mono">
              {new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", year: "numeric" })}
            </p>
            <AddProjectDialog />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard title="Active Projects" value={String(projects.filter((p) => p.status !== "completed").length)} change={0} subtitle={`${projects.length} total`} icon={FolderKanban} accentClass="text-primary" />
          <KPICard title="Tasks Completed" value={String(completedTasks)} change={0} subtitle={`${allTasks.length} total tasks`} icon={CheckCircle2} accentClass="text-success" />
          <KPICard title="Team Members" value={String(uniqueAssignees)} change={0} subtitle="Active assignees" icon={Users} accentClass="text-info" />
          <KPICard title="Hours Logged" value={totalHours.toFixed(0)} change={0} subtitle={`${milestones.filter((m) => m.completed).length} milestones done`} icon={Clock} accentClass="text-warning" />
        </div>

        <SmartAlerts />

        {!hasData ? (
          <div className="glass-card rounded-xl p-12 text-center space-y-3">
            <FolderKanban className="w-12 h-12 mx-auto text-muted-foreground/30" />
            <p className="text-lg font-medium text-foreground">Welcome to EPOMS</p>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Get started by creating your first project. All dashboards, charts, and reports will populate as you add projects, tasks, and log time.
            </p>
            <div className="pt-2">
              <AddProjectDialog />
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <TaskSummaryChart />
              <BurndownChart />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <TeamHeatmap />
            </div>
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              <div className="xl:col-span-2">
                <ProjectStatusTable />
              </div>
              <ActivityFeed />
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Index;

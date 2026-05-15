import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ProjectProvider } from "@/context/ProjectContext";
import { AIProvider_ } from "@/context/AIContext";
import { AIChatPanel } from "@/components/AIChatPanel";
import Index from "./pages/Index.tsx";
import NotFound from "./pages/NotFound.tsx";
import ActivityPage from "./pages/ActivityPage.tsx";
import KanbanPage from "./pages/KanbanPage.tsx";
import GanttPage from "./pages/GanttPage.tsx";
import TablePage from "./pages/TablePage.tsx";
import CalendarPage from "./pages/CalendarPage.tsx";
import PortfoliosPage from "./pages/PortfoliosPage.tsx";
import MilestonesPage from "./pages/MilestonesPage.tsx";
import ResourcesPage from "./pages/ResourcesPage.tsx";
import TimeTrackingPage from "./pages/TimeTrackingPage.tsx";
import WikiPage from "./pages/WikiPage.tsx";
import AutomationsPage from "./pages/AutomationsPage.tsx";
import NotificationsPage from "./pages/NotificationsPage.tsx";
import AccessControlPage from "./pages/AccessControlPage.tsx";
import AuditLogPage from "./pages/AuditLogPage.tsx";
import SettingsPage from "./pages/SettingsPage.tsx";
import IntegrationsPage from "./pages/IntegrationsPage.tsx";
import ClientsPage from "./pages/ClientsPage.tsx";
import EmployeesPage from "./pages/EmployeesPage.tsx";
import MyTasksPage from "./pages/MyTasksPage.tsx";
import ReportsPage from "./pages/ReportsPage.tsx";

const queryClient = new QueryClient();

const App = () => (

  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <ProjectProvider>
        <AIProvider_>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/activity" element={<ActivityPage />} />
              <Route path="/my-tasks" element={<MyTasksPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/projects/kanban" element={<KanbanPage />} />
              <Route path="/projects/gantt" element={<GanttPage />} />
              <Route path="/projects/table" element={<TablePage />} />
              <Route path="/projects/calendar" element={<CalendarPage />} />
              <Route path="/portfolios" element={<PortfoliosPage />} />
              <Route path="/milestones" element={<MilestonesPage />} />
              <Route path="/clients" element={<ClientsPage />} />
              <Route path="/employees" element={<EmployeesPage />} />
              <Route path="/resources" element={<ResourcesPage />} />
              <Route path="/time" element={<TimeTrackingPage />} />
              <Route path="/wiki" element={<WikiPage />} />
              <Route path="/automations" element={<AutomationsPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/access" element={<AccessControlPage />} />
              <Route path="/audit" element={<AuditLogPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/integrations" element={<IntegrationsPage />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
            <AIChatPanel />
          </BrowserRouter>
        </AIProvider_>
      </ProjectProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

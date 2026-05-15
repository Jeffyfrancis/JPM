import { createContext, useContext, useState, useEffect, useMemo, ReactNode, useCallback, useRef } from "react";
import { loadCollection, saveCollection } from "@/lib/storage";

export type ProjectStatus = "on-track" | "at-risk" | "delayed" | "completed";
export type Priority = "critical" | "high" | "medium" | "low";
export type ProjectType = "client" | "internal";

export interface SubTask {
  id: string;
  parentTaskId: string;
  title: string;
  status: "todo" | "in-progress" | "done";
  assignee: string;
  dueDate: string;
}

export interface FileAttachment {
  id: string;
  entityType: "project" | "task";
  entityId: string;
  name: string;
  size: number;
  url: string;
  folderPath: string;
  storagePath: string;
  uploadedAt: string;
}

export interface Client {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  address: string;
  notes: string;
  createdAt: string;
}

export interface Employee {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string;
  phone: string;
  avatar?: string;
  createdAt: string;
}

export interface TaskComment {
  id: string;
  taskId: string;
  user: string;
  content: string;
  timestamp: string;
}

export interface Milestone {
  id: string;
  projectId: string;
  title: string;
  dueDate: string;
  completed: boolean;
}

export interface Recurrence {
  type: "daily" | "weekly" | "monthly";
  interval: number;
  nextDue?: string;
}

export interface Task {
  id: string;
  title: string;
  status: "todo" | "in-progress" | "review" | "done";
  assignee: string;
  priority: Priority;
  dueDate: string;
  projectId: string;
  tags: string[];
  description?: string;
  estimatedHours: number;
  loggedHours: number;
  subTasks: SubTask[];
  dependencies?: string[];
  recurrence?: Recurrence;
}

export interface ProjectTemplate {
  id: string;
  name: string;
  department: string;
  description: string;
  type: ProjectType;
  priority: Priority;
  tasks: Omit<Task, "id" | "projectId" | "subTasks">[];
  createdAt: string;
}

export interface Project {
  id: string;
  name: string;
  department: string;
  progress: number;
  status: ProjectStatus;
  description: string;
  startDate: string;
  endDate: string;
  owner: string;
  priority: Priority;
  tasks: Task[];
  type: ProjectType;
  clientId?: string;
  customStatuses?: string[];
}

export interface TimeEntry {
  id: string;
  taskId: string;
  projectId: string;
  user: string;
  date: string;
  hours: number;
  billable: boolean;
  description: string;
  approved: boolean;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  user: string;
  action: string;
  entity: string;
  entityId: string;
  details: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: "info" | "warning" | "success" | "error";
}

export interface TelegramConfig {
  enabled: boolean;
  botToken: string;
  chatId: string;
  notifyOnTaskOverdue: boolean;
  notifyOnProjectStatusChange: boolean;
  notifyOnMilestoneComplete: boolean;
  notifyOnNewComment: boolean;
}

export interface IntegrationConfig {
  telegram: TelegramConfig;
  documentFolderPath: string;
}

interface ProjectContextType {
  projects: Project[];
  timeEntries: TimeEntry[];
  auditLog: AuditEntry[];
  notifications: Notification[];
  comments: TaskComment[];
  milestones: Milestone[];
  integrations: IntegrationConfig;
  clients: Client[];
  employees: Employee[];
  fileAttachments: FileAttachment[];
  favorites: string[];
  templates: ProjectTemplate[];
  addProject: (p: Omit<Project, "id" | "tasks" | "progress">) => void;
  updateProject: (id: string, fields: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  addTask: (projectId: string, task: Omit<Task, "id" | "projectId" | "subTasks">) => void;
  updateTask: (taskId: string, fields: Partial<Task>) => void;
  deleteTask: (taskId: string) => void;
  bulkUpdateTasks: (taskIds: string[], fields: Partial<Task>) => void;
  bulkDeleteTasks: (taskIds: string[]) => void;
  updateTaskStatus: (taskId: string, status: Task["status"]) => void;
  addSubTask: (parentTaskId: string, sub: Omit<SubTask, "id" | "parentTaskId">) => void;
  updateSubTask: (subId: string, fields: Partial<SubTask>) => void;
  deleteSubTask: (subId: string) => void;
  addTimeEntry: (entry: Omit<TimeEntry, "id">) => void;
  approveTimeEntry: (id: string) => void;
  markNotificationRead: (id: string) => void;
  addAuditEntry: (entry: Omit<AuditEntry, "id">) => void;
  addNotification: (n: Omit<Notification, "id">) => void;
  addComment: (comment: Omit<TaskComment, "id">) => void;
  addMilestone: (milestone: Omit<Milestone, "id">) => void;
  toggleMilestone: (id: string) => void;
  deleteMilestone: (id: string) => void;
  updateIntegrations: (config: Partial<IntegrationConfig>) => void;
  addClient: (c: Omit<Client, "id" | "createdAt">) => void;
  updateClient: (id: string, fields: Partial<Client>) => void;
  deleteClient: (id: string) => void;
  addEmployee: (e: Omit<Employee, "id" | "createdAt">) => void;
  updateEmployee: (id: string, fields: Partial<Employee>) => void;
  deleteEmployee: (id: string) => void;
  addFileAttachment: (f: Omit<FileAttachment, "id" | "uploadedAt" | "folderPath" | "storagePath">) => void;
  deleteFileAttachment: (id: string) => void;
  toggleFavorite: (projectId: string) => void;
  addTemplate: (t: Omit<ProjectTemplate, "id" | "createdAt">) => void;
  deleteTemplate: (id: string) => void;
  createProjectFromTemplate: (templateId: string, overrides?: Partial<Project>) => void;
  allTasks: Task[];
}

const ProjectContext = createContext<ProjectContextType | null>(null);


const defaultTelegramConfig: TelegramConfig = {
  enabled: false, botToken: "", chatId: "",
  notifyOnTaskOverdue: true, notifyOnProjectStatusChange: true,
  notifyOnMilestoneComplete: true, notifyOnNewComment: false,
};

const defaultIntegrationConfig: IntegrationConfig = {
  telegram: defaultTelegramConfig,
  documentFolderPath: "documents/attachments",
};

const normalizeFolderPath = (path: string) =>
  path
    .trim()
    .replace(/\\/g, "/")
    .replace(/^\/+|\/+$/g, "")
    .replace(/\/+/g, "/") || "documents/attachments";

const getSafeFileName = (name: string) => name.replace(/[\\/:*?"<>|]+/g, "-");

interface StoredData {
  projects: Project[];
  timeEntries: TimeEntry[];
  auditLog: AuditEntry[];
  notifications: Notification[];
  comments: TaskComment[];
  milestones: Milestone[];
  clients: Client[];
  employees: Employee[];
  fileAttachments: FileAttachment[];
  integrations: IntegrationConfig;
  favorites: string[];
  templates: ProjectTemplate[];
  counters: {
    project: number;
    time: number;
    task: number;
    audit: number;
    comment: number;
    milestone: number;
    notif: number;
    client: number;
    employee: number;
    subTask: number;
    file: number;
    template: number;
  };
}





export const ProjectProvider = ({ children }: { children: ReactNode }) => {
  const counters = useRef({
    project: 1, time: 1, task: 1, audit: 1, comment: 1,
    milestone: 1, notif: 1, client: 1, employee: 1, subTask: 1, file: 1, template: 1,
  });
  const initialLoadDone = useRef(false);

  const [projects, setProjects] = useState<Project[]>([]);
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([]);
  const [auditLog, setAuditLog] = useState<AuditEntry[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [comments, setComments] = useState<TaskComment[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const initialIntegrations: IntegrationConfig = {
    ...defaultIntegrationConfig,
    telegram: { ...defaultTelegramConfig },
  };
  const [fileAttachments, setFileAttachments] = useState<FileAttachment[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationConfig>(initialIntegrations);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [templates, setTemplates] = useState<ProjectTemplate[]>([]);

  useEffect(() => {
    async function load() {
      const [v0, v1, v2, v3, v4, v5, v6, v7, v8, v9, v10, v11] = await Promise.all([
    loadCollection<Project[]>("projects"),
    loadCollection<TimeEntry[]>("timeEntries"),
    loadCollection<AuditEntry[]>("auditLog"),
    loadCollection<Notification[]>("notifications"),
    loadCollection<TaskComment[]>("comments"),
    loadCollection<Milestone[]>("milestones"),
    loadCollection<Client[]>("clients"),
    loadCollection<Employee[]>("employees"),
    loadCollection<FileAttachment[]>("fileAttachments"),
    loadCollection<string[]>("favorites"),
    loadCollection<ProjectTemplate[]>("templates"),
    loadCollection<Partial<IntegrationConfig>>("integrations")
      ]);
    setProjects(v0);
    setTimeEntries(v1);
    setAuditLog(v2);
    setNotifications(v3);
    setComments(v4);
    setMilestones(v5);
    setClients(v6);
    setEmployees(v7);
    setFileAttachments(v8);
    setFavorites(v9);
    setTemplates(v10);
    if (v11 && Object.keys(v11).length > 0) {
      setIntegrations({
        ...defaultIntegrationConfig,
        ...v11,
        telegram: { ...defaultTelegramConfig, ...(v11.telegram || {}) },
      });
    }
      // Load counters
      const ctrs = await loadCollection("counters");
      if (ctrs?.project) counters.current = ctrs;
      initialLoadDone.current = true;
    }
    load();
  }, []);

  useEffect(() => { if (initialLoadDone.current) saveCollection("projects", projects); }, [projects]);
  useEffect(() => { if (initialLoadDone.current) saveCollection("timeEntries", timeEntries); }, [timeEntries]);
  useEffect(() => { if (initialLoadDone.current) saveCollection("auditLog", auditLog); }, [auditLog]);
  useEffect(() => { if (initialLoadDone.current) saveCollection("notifications", notifications); }, [notifications]);
  useEffect(() => { if (initialLoadDone.current) saveCollection("comments", comments); }, [comments]);
  useEffect(() => { if (initialLoadDone.current) saveCollection("milestones", milestones); }, [milestones]);
  useEffect(() => { if (initialLoadDone.current) saveCollection("clients", clients); }, [clients]);
  useEffect(() => { if (initialLoadDone.current) saveCollection("employees", employees); }, [employees]);
  useEffect(() => { if (initialLoadDone.current) saveCollection("fileAttachments", fileAttachments); }, [fileAttachments]);
  useEffect(() => { if (initialLoadDone.current) saveCollection("favorites", favorites); }, [favorites]);
  useEffect(() => { if (initialLoadDone.current) saveCollection("templates", templates); }, [templates]);
  useEffect(() => { if (initialLoadDone.current) saveCollection("integrations", integrations); }, [integrations]);

  const allTasks = useMemo(() => projects.flatMap((p) => p.tasks), [projects]);

  const nextId = (prefix: string, key: keyof typeof counters.current) => {
    const id = `${prefix}-${String(counters.current[key]).padStart(3, "0")}`;
    counters.current[key]++;
    saveCollection("counters", counters.current);
    return id;
  };

  const addAuditEntry = useCallback((entry: Omit<AuditEntry, "id">) => {
    setAuditLog((prev) => [{ ...entry, id: nextId("A", "audit") }, ...prev]);
  }, []);

  const addNotification = useCallback((n: Omit<Notification, "id">) => {
    setNotifications((prev) => [{ ...n, id: nextId("N", "notif") }, ...prev]);
  }, []);

  const addProject = useCallback((p: Omit<Project, "id" | "tasks" | "progress">) => {
    const id = nextId("PRJ", "project");
    setProjects((prev) => [...prev, { ...p, id, tasks: [], progress: 0 }]);
    addAuditEntry({ timestamp: new Date().toISOString(), user: "Admin", action: "created", entity: "Project", entityId: id, details: `Created project '${p.name}'` });
    addNotification({ title: "Project Created", message: `New project '${p.name}' has been created.`, timestamp: new Date().toISOString(), read: false, type: "success" });
  }, [addAuditEntry, addNotification]);

  const updateProject = useCallback((id: string, fields: Partial<Project>) => {
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...fields } : p)));
    addAuditEntry({ timestamp: new Date().toISOString(), user: "Admin", action: "updated", entity: "Project", entityId: id, details: `Updated project ${id}` });
  }, [addAuditEntry]);

  const deleteProject = useCallback((id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
    addAuditEntry({ timestamp: new Date().toISOString(), user: "Admin", action: "deleted", entity: "Project", entityId: id, details: `Deleted project ${id}` });
  }, [addAuditEntry]);

  const addTask = useCallback((projectId: string, task: Omit<Task, "id" | "projectId" | "subTasks">) => {
    const id = nextId("T", "task");
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        const updated = { ...p, tasks: [...p.tasks, { ...task, id, projectId, subTasks: [] }] };
        return recalcProgress(updated);
      })
    );
    addAuditEntry({ timestamp: new Date().toISOString(), user: "Admin", action: "created", entity: "Task", entityId: id, details: `Created task '${task.title}'` });
  }, [addAuditEntry]);

  const recalcProgress = (p: Project): Project => {
    if (p.tasks.length === 0) return p;
    const done = p.tasks.filter(t => t.status === "done").length;
    return { ...p, progress: Math.round((done / p.tasks.length) * 100) };
  };

  const updateTask = useCallback((taskId: string, fields: Partial<Task>) => {
    setProjects((prev) =>
      prev.map((p) => {
        const updated = { ...p, tasks: p.tasks.map((t) => (t.id === taskId ? { ...t, ...fields } : t)) };
        return p.tasks.some(t => t.id === taskId) ? recalcProgress(updated) : updated;
      })
    );
  }, []);

  const deleteTask = useCallback((taskId: string) => {
    setProjects((prev) => prev.map((p) => recalcProgress({ ...p, tasks: p.tasks.filter((t) => t.id !== taskId) })));
  }, []);

  const bulkUpdateTasks = useCallback((taskIds: string[], fields: Partial<Task>) => {
    const idSet = new Set(taskIds);
    setProjects((prev) =>
      prev.map((p) => ({ ...p, tasks: p.tasks.map((t) => idSet.has(t.id) ? { ...t, ...fields } : t) }))
    );
    addAuditEntry({ timestamp: new Date().toISOString(), user: "Admin", action: "bulk_updated", entity: "Task", entityId: taskIds.join(","), details: `Bulk updated ${taskIds.length} tasks` });
  }, [addAuditEntry]);

  const bulkDeleteTasks = useCallback((taskIds: string[]) => {
    const idSet = new Set(taskIds);
    setProjects((prev) => prev.map((p) => ({ ...p, tasks: p.tasks.filter((t) => !idSet.has(t.id)) })));
    addAuditEntry({ timestamp: new Date().toISOString(), user: "Admin", action: "bulk_deleted", entity: "Task", entityId: taskIds.join(","), details: `Bulk deleted ${taskIds.length} tasks` });
  }, [addAuditEntry]);

  const updateTaskStatus = useCallback((taskId: string, status: Task["status"]) => {
    setProjects((prev) =>
      prev.map((p) => recalcProgress({ ...p, tasks: p.tasks.map((t) => (t.id === taskId ? { ...t, status } : t)) }))
    );
    addAuditEntry({ timestamp: new Date().toISOString(), user: "Admin", action: "updated", entity: "Task", entityId: taskId, details: `Changed status to '${status}'` });
  }, [addAuditEntry]);

  const addSubTask = useCallback((parentTaskId: string, sub: Omit<SubTask, "id" | "parentTaskId">) => {
    const id = nextId("ST", "subTask");
    setProjects((prev) =>
      prev.map((p) => ({
        ...p, tasks: p.tasks.map((t) =>
          t.id === parentTaskId ? { ...t, subTasks: [...t.subTasks, { ...sub, id, parentTaskId }] } : t
        ),
      }))
    );
  }, []);

  const updateSubTask = useCallback((subId: string, fields: Partial<SubTask>) => {
    setProjects((prev) =>
      prev.map((p) => ({
        ...p, tasks: p.tasks.map((t) => ({
          ...t, subTasks: t.subTasks.map((s) => (s.id === subId ? { ...s, ...fields } : s)),
        })),
      }))
    );
  }, []);

  const deleteSubTask = useCallback((subId: string) => {
    setProjects((prev) =>
      prev.map((p) => ({
        ...p, tasks: p.tasks.map((t) => ({ ...t, subTasks: t.subTasks.filter((s) => s.id !== subId) })),
      }))
    );
  }, []);

  const addTimeEntry = useCallback((entry: Omit<TimeEntry, "id">) => {
    setTimeEntries((prev) => [...prev, { ...entry, id: nextId("TE", "time") }]);
  }, []);

  const approveTimeEntry = useCallback((id: string) => {
    setTimeEntries((prev) => prev.map((e) => (e.id === id ? { ...e, approved: !e.approved } : e)));
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const addComment = useCallback((comment: Omit<TaskComment, "id">) => {
    const id = nextId("C", "comment");
    setComments((prev) => [...prev, { ...comment, id }]);
    addAuditEntry({ timestamp: new Date().toISOString(), user: comment.user, action: "commented", entity: "Task", entityId: comment.taskId, details: comment.content.slice(0, 80) });
  }, [addAuditEntry]);

  const addMilestone = useCallback((milestone: Omit<Milestone, "id">) => {
    const id = nextId("MS", "milestone");
    setMilestones((prev) => [...prev, { ...milestone, id }]);
    addAuditEntry({ timestamp: new Date().toISOString(), user: "Admin", action: "created", entity: "Milestone", entityId: id, details: `Created milestone '${milestone.title}'` });
  }, [addAuditEntry]);

  const toggleMilestone = useCallback((id: string) => {
    setMilestones((prev) => prev.map((m) => (m.id === id ? { ...m, completed: !m.completed } : m)));
  }, []);

  const deleteMilestone = useCallback((id: string) => {
    setMilestones((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const updateIntegrations = useCallback((config: Partial<IntegrationConfig>) => {
    setIntegrations((prev) => ({ ...prev, ...config }));
  }, []);

  const addClient = useCallback((c: Omit<Client, "id" | "createdAt">) => {
    const id = nextId("CL", "client");
    setClients((prev) => [...prev, { ...c, id, createdAt: new Date().toISOString() }]);
    addAuditEntry({ timestamp: new Date().toISOString(), user: "Admin", action: "created", entity: "Client", entityId: id, details: `Added client '${c.name}'` });
  }, [addAuditEntry]);

  const updateClient = useCallback((id: string, fields: Partial<Client>) => {
    setClients((prev) => prev.map((c) => (c.id === id ? { ...c, ...fields } : c)));
  }, []);

  const deleteClient = useCallback((id: string) => {
    setClients((prev) => prev.filter((c) => c.id !== id));
    addAuditEntry({ timestamp: new Date().toISOString(), user: "Admin", action: "deleted", entity: "Client", entityId: id, details: `Deleted client ${id}` });
  }, [addAuditEntry]);

  const addEmployee = useCallback((e: Omit<Employee, "id" | "createdAt">) => {
    const id = nextId("EMP", "employee");
    setEmployees((prev) => [...prev, { ...e, id, createdAt: new Date().toISOString() }]);
    addAuditEntry({ timestamp: new Date().toISOString(), user: "Admin", action: "created", entity: "Employee", entityId: id, details: `Added employee '${e.name}'` });
  }, [addAuditEntry]);

  const updateEmployee = useCallback((id: string, fields: Partial<Employee>) => {
    setEmployees((prev) => prev.map((e) => (e.id === id ? { ...e, ...fields } : e)));
  }, []);

  const deleteEmployee = useCallback((id: string) => {
    setEmployees((prev) => prev.filter((e) => e.id !== id));
    addAuditEntry({ timestamp: new Date().toISOString(), user: "Admin", action: "deleted", entity: "Employee", entityId: id, details: `Deleted employee ${id}` });
  }, [addAuditEntry]);

  const addFileAttachment = useCallback((f: Omit<FileAttachment, "id" | "uploadedAt" | "folderPath" | "storagePath">) => {
    const id = nextId("F", "file");
    const folderPath = normalizeFolderPath(integrations.documentFolderPath);
    const storagePath = `${folderPath}/${f.entityType}s/${f.entityId}/${Date.now()}-${getSafeFileName(f.name)}`;
    setFileAttachments((prev) => [...prev, { ...f, id, folderPath, storagePath, uploadedAt: new Date().toISOString() }]);
  }, [integrations.documentFolderPath]);

  const deleteFileAttachment = useCallback((id: string) => {
    setFileAttachments((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const toggleFavorite = useCallback((projectId: string) => {
    setFavorites((prev) => prev.includes(projectId) ? prev.filter(id => id !== projectId) : [...prev, projectId]);
  }, []);

  const addTemplate = useCallback((t: Omit<ProjectTemplate, "id" | "createdAt">) => {
    const id = nextId("TPL", "template");
    setTemplates((prev) => [...prev, { ...t, id, createdAt: new Date().toISOString() }]);
  }, []);

  const deleteTemplate = useCallback((id: string) => {
    setTemplates((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const createProjectFromTemplate = useCallback((templateId: string, overrides?: Partial<Project>) => {
    const tpl = templates.find(t => t.id === templateId);
    if (!tpl) return;
    const projId = nextId("PRJ", "project");
    const tasksFromTpl: Task[] = tpl.tasks.map((t) => ({
      ...t, id: nextId("T", "task"), projectId: projId, subTasks: [],
    }));
    const newProject: Project = {
      id: projId,
      name: overrides?.name || `${tpl.name} (Copy)`,
      department: tpl.department,
      description: tpl.description,
      type: tpl.type,
      priority: tpl.priority,
      status: "on-track",
      progress: 0,
      startDate: overrides?.startDate || new Date().toISOString().split("T")[0],
      endDate: overrides?.endDate || "",
      owner: overrides?.owner || "",
      tasks: tasksFromTpl,
      ...overrides,
    };
    setProjects((prev) => [...prev, newProject]);
    addAuditEntry({ timestamp: new Date().toISOString(), user: "Admin", action: "created", entity: "Project", entityId: projId, details: `Created from template '${tpl.name}'` });
  }, [templates, addAuditEntry]);

  // Process recurring tasks on mount
  useEffect(() => {
    const now = new Date();
    const today = now.toISOString().split("T")[0];
    let needsUpdate = false;

    setProjects((prev) => prev.map((p) => {
      const newTasks = [...p.tasks];
      const toAdd: Task[] = [];
      newTasks.forEach((t) => {
        if (t.recurrence && t.status === "done" && t.recurrence.nextDue && t.recurrence.nextDue <= today) {
          const nextDate = new Date(t.recurrence.nextDue);
          let futureDate = new Date(nextDate);
          if (t.recurrence.type === "daily") futureDate.setDate(futureDate.getDate() + t.recurrence.interval);
          else if (t.recurrence.type === "weekly") futureDate.setDate(futureDate.getDate() + t.recurrence.interval * 7);
          else futureDate.setMonth(futureDate.getMonth() + t.recurrence.interval);

          toAdd.push({
            ...t,
            id: nextId("T", "task"),
            status: "todo",
            loggedHours: 0,
            subTasks: [],
            dueDate: t.recurrence.nextDue,
            recurrence: { ...t.recurrence, nextDue: futureDate.toISOString().split("T")[0] },
          });
          needsUpdate = true;
        }
      });
      return toAdd.length > 0 ? { ...p, tasks: [...newTasks, ...toAdd] } : p;
    }));
  }, []);

  return (
    <ProjectContext.Provider value={{
      projects, timeEntries, auditLog, notifications, comments, milestones, integrations,
      clients, employees, fileAttachments, favorites, templates,
      addProject, updateProject, deleteProject, addTask, updateTask, deleteTask,
      bulkUpdateTasks, bulkDeleteTasks,
      updateTaskStatus,
      addSubTask, updateSubTask, deleteSubTask,
      addTimeEntry, approveTimeEntry, markNotificationRead, addAuditEntry, addNotification,
      addComment, addMilestone, toggleMilestone, deleteMilestone, updateIntegrations,
      addClient, updateClient, deleteClient, addEmployee, updateEmployee, deleteEmployee,
      addFileAttachment, deleteFileAttachment, toggleFavorite,
      addTemplate, deleteTemplate, createProjectFromTemplate,
      allTasks,
    }}>
      {children}
    </ProjectContext.Provider>
  );
};

export const useProjects = () => {
  const ctx = useContext(ProjectContext);
  if (!ctx) throw new Error("useProjects must be used within ProjectProvider");
  return ctx;
};

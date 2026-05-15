import { useState, useRef, useEffect } from "react";
import { useAI, streamAIChat } from "@/context/AIContext";
import { useProjects } from "@/context/ProjectContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Bot, Send, X, Loader2, Settings } from "lucide-react";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import { useNavigate } from "react-router-dom";

interface Message {
  role: "user" | "assistant" | "system";
  content: string;
}

const AI_TOOLS = [
  {
    type: "function" as const,
    function: {
      name: "create_project",
      description: "Create a new project",
      parameters: {
        type: "object",
        properties: {
          name: { type: "string" },
          description: { type: "string" },
          department: { type: "string" },
          owner: { type: "string" },
          startDate: { type: "string", description: "YYYY-MM-DD" },
          endDate: { type: "string", description: "YYYY-MM-DD" },
          priority: { type: "string", enum: ["critical", "high", "medium", "low"] },
          status: { type: "string", enum: ["on-track", "at-risk", "delayed", "completed"] },
          type: { type: "string", enum: ["client", "internal"] },
          clientId: { type: "string" },
        },
        required: ["name"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "update_project",
      description: "Update fields of an existing project (name, status, dates, priority, owner, description, department, clientId, type)",
      parameters: {
        type: "object",
        properties: {
          projectId: { type: "string" },
          projectName: { type: "string", description: "Used to find the project if projectId unknown" },
          name: { type: "string" },
          description: { type: "string" },
          department: { type: "string" },
          owner: { type: "string" },
          startDate: { type: "string" },
          endDate: { type: "string" },
          priority: { type: "string", enum: ["critical", "high", "medium", "low"] },
          status: { type: "string", enum: ["on-track", "at-risk", "delayed", "completed"] },
          type: { type: "string", enum: ["client", "internal"] },
          clientId: { type: "string" },
        },
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "delete_project",
      description: "Delete a project by id or name",
      parameters: {
        type: "object",
        properties: {
          projectId: { type: "string" },
          projectName: { type: "string" },
        },
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "add_task",
      description: "Add a task to a project",
      parameters: {
        type: "object",
        properties: {
          projectId: { type: "string" },
          projectName: { type: "string", description: "Project name (used to find ID if projectId unknown)" },
          title: { type: "string" },
          description: { type: "string" },
          assignee: { type: "string" },
          status: { type: "string", enum: ["todo", "in-progress", "review", "done"] },
          priority: { type: "string", enum: ["critical", "high", "medium", "low"] },
          dueDate: { type: "string" },
          estimatedHours: { type: "number" },
          tags: { type: "array", items: { type: "string" } },
        },
        required: ["title"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "update_task",
      description: "Update task fields (title, description, status, priority, assignee, dueDate, estimatedHours)",
      parameters: {
        type: "object",
        properties: {
          taskId: { type: "string" },
          taskTitle: { type: "string", description: "Used to find task if taskId unknown" },
          title: { type: "string" },
          description: { type: "string" },
          status: { type: "string", enum: ["todo", "in-progress", "review", "done"] },
          priority: { type: "string", enum: ["critical", "high", "medium", "low"] },
          assignee: { type: "string" },
          dueDate: { type: "string" },
          estimatedHours: { type: "number" },
        },
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "delete_task",
      description: "Delete a task by id or title",
      parameters: {
        type: "object",
        properties: {
          taskId: { type: "string" },
          taskTitle: { type: "string" },
        },
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "add_client",
      description: "Add a new client",
      parameters: {
        type: "object",
        properties: {
          name: { type: "string" },
          email: { type: "string" },
          phone: { type: "string" },
          company: { type: "string" },
          address: { type: "string" },
          notes: { type: "string" },
        },
        required: ["name"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "update_client",
      description: "Update an existing client",
      parameters: {
        type: "object",
        properties: {
          clientId: { type: "string" },
          clientName: { type: "string", description: "Used to find client if clientId unknown" },
          name: { type: "string" },
          email: { type: "string" },
          phone: { type: "string" },
          company: { type: "string" },
          address: { type: "string" },
          notes: { type: "string" },
        },
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "delete_client",
      description: "Delete a client by id or name",
      parameters: {
        type: "object",
        properties: {
          clientId: { type: "string" },
          clientName: { type: "string" },
        },
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "add_employee",
      description: "Add a new employee/team member",
      parameters: {
        type: "object",
        properties: {
          name: { type: "string" },
          email: { type: "string" },
          role: { type: "string" },
          department: { type: "string" },
          phone: { type: "string" },
        },
        required: ["name"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "update_employee",
      description: "Update an existing employee",
      parameters: {
        type: "object",
        properties: {
          employeeId: { type: "string" },
          employeeName: { type: "string", description: "Used to find employee if id unknown" },
          name: { type: "string" },
          email: { type: "string" },
          role: { type: "string" },
          department: { type: "string" },
          phone: { type: "string" },
        },
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "delete_employee",
      description: "Delete an employee by id or name",
      parameters: {
        type: "object",
        properties: {
          employeeId: { type: "string" },
          employeeName: { type: "string" },
        },
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "add_milestone",
      description: "Add a milestone to a project",
      parameters: {
        type: "object",
        properties: {
          projectId: { type: "string" },
          projectName: { type: "string" },
          title: { type: "string" },
          dueDate: { type: "string" },
        },
        required: ["title"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "toggle_milestone",
      description: "Toggle a milestone's completed status",
      parameters: {
        type: "object",
        properties: {
          milestoneId: { type: "string" },
          milestoneTitle: { type: "string", description: "Used to find milestone if id unknown" },
        },
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "delete_milestone",
      description: "Delete a milestone by id or title",
      parameters: {
        type: "object",
        properties: {
          milestoneId: { type: "string" },
          milestoneTitle: { type: "string" },
        },
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "log_time",
      description: "Log a time entry against a task",
      parameters: {
        type: "object",
        properties: {
          taskId: { type: "string" },
          taskTitle: { type: "string", description: "Used to find task if id unknown" },
          hours: { type: "number" },
          date: { type: "string", description: "YYYY-MM-DD; defaults to today" },
          user: { type: "string" },
          description: { type: "string" },
          billable: { type: "boolean" },
        },
        required: ["hours"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "add_comment",
      description: "Post a comment on a task",
      parameters: {
        type: "object",
        properties: {
          taskId: { type: "string" },
          taskTitle: { type: "string" },
          content: { type: "string" },
          user: { type: "string" },
        },
        required: ["content"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "add_subtask",
      description: "Add a sub-task to a parent task",
      parameters: {
        type: "object",
        properties: {
          parentTaskId: { type: "string" },
          parentTaskTitle: { type: "string" },
          title: { type: "string" },
          assignee: { type: "string" },
          dueDate: { type: "string" },
          status: { type: "string", enum: ["todo", "in-progress", "done"] },
        },
        required: ["title"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "update_subtask",
      description: "Update sub-task fields (title, status, assignee, dueDate). Provide subTaskId.",
      parameters: {
        type: "object",
        properties: {
          subTaskId: { type: "string" },
          title: { type: "string" },
          status: { type: "string", enum: ["todo", "in-progress", "done"] },
          assignee: { type: "string" },
          dueDate: { type: "string" },
        },
        required: ["subTaskId"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "delete_subtask",
      description: "Delete a sub-task by id",
      parameters: {
        type: "object",
        properties: { subTaskId: { type: "string" } },
        required: ["subTaskId"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "set_task_dependencies",
      description: "Replace the blocking-task list of a task. Provide an array of task ids that must be done first.",
      parameters: {
        type: "object",
        properties: {
          taskId: { type: "string" },
          taskTitle: { type: "string" },
          dependencies: { type: "array", items: { type: "string" } },
        },
        required: ["dependencies"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "set_task_recurrence",
      description: "Configure recurrence on a task (daily/weekly/monthly with interval). Pass interval=0 to clear.",
      parameters: {
        type: "object",
        properties: {
          taskId: { type: "string" },
          taskTitle: { type: "string" },
          type: { type: "string", enum: ["daily", "weekly", "monthly"] },
          interval: { type: "number" },
        },
        required: ["type", "interval"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "bulk_update_tasks",
      description: "Update multiple tasks at once. Provide taskIds and the fields to set on all of them.",
      parameters: {
        type: "object",
        properties: {
          taskIds: { type: "array", items: { type: "string" } },
          status: { type: "string", enum: ["todo", "in-progress", "review", "done"] },
          priority: { type: "string", enum: ["critical", "high", "medium", "low"] },
          assignee: { type: "string" },
          dueDate: { type: "string" },
        },
        required: ["taskIds"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "bulk_delete_tasks",
      description: "Delete multiple tasks by id",
      parameters: {
        type: "object",
        properties: { taskIds: { type: "array", items: { type: "string" } } },
        required: ["taskIds"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "delete_file_attachment",
      description: "Remove an uploaded file attachment by id",
      parameters: {
        type: "object",
        properties: { attachmentId: { type: "string" } },
        required: ["attachmentId"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "toggle_favorite_project",
      description: "Pin or unpin a project for quick access",
      parameters: {
        type: "object",
        properties: {
          projectId: { type: "string" },
          projectName: { type: "string" },
        },
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "save_project_as_template",
      description: "Save an existing project (its tasks/structure) as a reusable template",
      parameters: {
        type: "object",
        properties: {
          projectId: { type: "string" },
          projectName: { type: "string" },
          templateName: { type: "string" },
        },
        required: ["templateName"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "delete_template",
      description: "Delete a project template by id or name",
      parameters: {
        type: "object",
        properties: {
          templateId: { type: "string" },
          templateName: { type: "string" },
        },
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "create_project_from_template",
      description: "Instantiate a new project from a saved template",
      parameters: {
        type: "object",
        properties: {
          templateId: { type: "string" },
          templateName: { type: "string" },
          name: { type: "string", description: "Override new project name" },
          startDate: { type: "string" },
          endDate: { type: "string" },
          owner: { type: "string" },
        },
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "update_integrations",
      description: "Update integration settings: Telegram bot config or document folder path",
      parameters: {
        type: "object",
        properties: {
          documentFolderPath: { type: "string" },
          telegramEnabled: { type: "boolean" },
          telegramBotToken: { type: "string" },
          telegramChatId: { type: "string" },
        },
      },
    },
  },
];

export const AIChatPanel = () => {
  const { config, isConfigured } = useAI();
  const {
    projects, employees, clients, allTasks, milestones, templates, fileAttachments, favorites, integrations,
    addProject, updateProject, deleteProject,
    addTask, updateTask, updateTaskStatus, deleteTask,
    bulkUpdateTasks, bulkDeleteTasks,
    addSubTask, updateSubTask, deleteSubTask,
    addClient, updateClient, deleteClient,
    addEmployee, updateEmployee, deleteEmployee,
    addMilestone, toggleMilestone, deleteMilestone,
    addTimeEntry, addComment,
    deleteFileAttachment, toggleFavorite,
    addTemplate, deleteTemplate, createProjectFromTemplate,
    updateIntegrations,
  } = useProjects();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const buildSystemPrompt = () => {
    const today = new Date().toISOString().split("T")[0];
    return `You are EPOMS AI Assistant, a project management AI. Today is ${today}.

Current data:
- Projects (${projects.length}): ${projects.map(p => `${p.id}: "${p.name}" (${p.status}, ${p.startDate} to ${p.endDate}, owner: ${p.owner}, ${p.tasks.length} tasks)`).join("; ")}
- Employees (${employees.length}): ${employees.map(e => `${e.name} (${e.role}, ${e.department})`).join("; ")}
- Clients (${clients.length}): ${clients.map(c => `${c.id}: "${c.name}" (${c.company})`).join("; ")}
- Milestones (${milestones.length}): ${milestones.slice(0,20).map(m => `${m.id}: "${m.title}" (${m.completed ? "done" : "open"}, due ${m.dueDate})`).join("; ")}
- Templates (${templates.length}): ${templates.map(t => `${t.id}: "${t.name}"`).join("; ")}
- Pinned projects: ${favorites.join(", ") || "none"}
- Document folder: ${integrations.documentFolderPath} | File attachments: ${fileAttachments.length}
- Total Tasks: ${allTasks.length}. Overdue: ${allTasks.filter(t => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== "done").length}.

You manage the ENTIRE EPOMS platform. Available tools cover: projects (CRUD, templates, favorites), tasks (CRUD, bulk ops, status, dependencies, recurrence), sub-tasks (CRUD), milestones (CRUD + toggle), clients (CRUD), employees (CRUD), comments, time entries, file attachments (delete), and integration settings (Telegram, document folder). When the user references an entity by name, find its ID from the lists above. For updates/deletes only include fields the user wants changed. Be concise and confirm actions taken.`;
  };

  const findProjectId = (args: any) => {
    if (args.projectId && projects.find(p => p.id === args.projectId)) return args.projectId;
    if (args.projectName) {
      const f = projects.find(p => p.name.toLowerCase().includes(String(args.projectName).toLowerCase()));
      if (f) return f.id;
    }
    if (projects.length === 1) return projects[0].id;
    return null;
  };
  const findTaskId = (args: any) => {
    if (args.taskId && allTasks.find(t => t.id === args.taskId)) return args.taskId;
    if (args.taskTitle) {
      const f = allTasks.find(t => t.title.toLowerCase().includes(String(args.taskTitle).toLowerCase()));
      if (f) return f.id;
    }
    return null;
  };
  const findClientId = (args: any) => {
    if (args.clientId && clients.find(c => c.id === args.clientId)) return args.clientId;
    if (args.clientName) {
      const f = clients.find(c => c.name.toLowerCase().includes(String(args.clientName).toLowerCase()));
      if (f) return f.id;
    }
    return null;
  };
  const findEmployeeId = (args: any) => {
    if (args.employeeId && employees.find(e => e.id === args.employeeId)) return args.employeeId;
    if (args.employeeName) {
      const f = employees.find(e => e.name.toLowerCase().includes(String(args.employeeName).toLowerCase()));
      if (f) return f.id;
    }
    return null;
  };
  const pickDefined = (obj: any, keys: string[]) => {
    const out: any = {};
    keys.forEach(k => { if (obj[k] !== undefined && obj[k] !== null && obj[k] !== "") out[k] = obj[k]; });
    return out;
  };

  const executeToolCall = (toolCall: { name: string; arguments: string }) => {
    try {
      const args = JSON.parse(toolCall.arguments);
      switch (toolCall.name) {
        case "create_project": {
          addProject({
            name: args.name,
            description: args.description || "",
            department: args.department || "General",
            owner: args.owner || "Admin",
            startDate: args.startDate || new Date().toISOString().split("T")[0],
            endDate: args.endDate || "",
            priority: args.priority || "medium",
            status: args.status || "on-track",
            type: args.type || "internal",
            clientId: args.clientId,
          });
          toast.success(`Project "${args.name}" created by AI`);
          return `✅ Project "${args.name}" created.`;
        }
        case "update_project": {
          const id = findProjectId(args);
          if (!id) return "❌ Project not found.";
          const fields = pickDefined(args, ["name","description","department","owner","startDate","endDate","priority","status","type","clientId"]);
          updateProject(id, fields);
          toast.success("Project updated by AI");
          return `✅ Project updated.`;
        }
        case "delete_project": {
          const id = findProjectId(args);
          if (!id) return "❌ Project not found.";
          deleteProject(id);
          toast.success("Project deleted by AI");
          return `✅ Project deleted.`;
        }
        case "add_task": {
          const projectId = findProjectId(args);
          if (!projectId) return "❌ Could not determine which project. Please specify the project name.";
          addTask(projectId, {
            title: args.title,
            description: args.description || "",
            status: args.status || "todo",
            assignee: args.assignee || "Unassigned",
            priority: args.priority || "medium",
            dueDate: args.dueDate || "",
            tags: args.tags || [],
            estimatedHours: args.estimatedHours || 0,
            loggedHours: 0,
          });
          toast.success(`Task "${args.title}" added by AI`);
          return `✅ Task "${args.title}" added.`;
        }
        case "update_task": {
          const id = findTaskId(args);
          if (!id) return "❌ Task not found.";
          const fields = pickDefined(args, ["title","description","status","priority","assignee","dueDate","estimatedHours"]);
          if (fields.status) updateTaskStatus(id, fields.status);
          delete fields.status;
          if (Object.keys(fields).length) updateTask(id, fields);
          toast.success("Task updated by AI");
          return `✅ Task updated.`;
        }
        case "delete_task": {
          const id = findTaskId(args);
          if (!id) return "❌ Task not found.";
          deleteTask(id);
          toast.success("Task deleted by AI");
          return `✅ Task deleted.`;
        }
        case "add_client": {
          addClient({
            name: args.name,
            email: args.email || "",
            phone: args.phone || "",
            company: args.company || "",
            address: args.address || "",
            notes: args.notes || "",
          });
          toast.success(`Client "${args.name}" added by AI`);
          return `✅ Client "${args.name}" added.`;
        }
        case "update_client": {
          const id = findClientId(args);
          if (!id) return "❌ Client not found.";
          updateClient(id, pickDefined(args, ["name","email","phone","company","address","notes"]));
          toast.success("Client updated by AI");
          return `✅ Client updated.`;
        }
        case "delete_client": {
          const id = findClientId(args);
          if (!id) return "❌ Client not found.";
          deleteClient(id);
          toast.success("Client deleted by AI");
          return `✅ Client deleted.`;
        }
        case "add_employee": {
          addEmployee({
            name: args.name,
            email: args.email || "",
            role: args.role || "Member",
            department: args.department || "General",
            phone: args.phone || "",
          });
          toast.success(`Employee "${args.name}" added by AI`);
          return `✅ Employee "${args.name}" added.`;
        }
        case "update_employee": {
          const id = findEmployeeId(args);
          if (!id) return "❌ Employee not found.";
          updateEmployee(id, pickDefined(args, ["name","email","role","department","phone"]));
          toast.success("Employee updated by AI");
          return `✅ Employee updated.`;
        }
        case "delete_employee": {
          const id = findEmployeeId(args);
          if (!id) return "❌ Employee not found.";
          deleteEmployee(id);
          toast.success("Employee deleted by AI");
          return `✅ Employee deleted.`;
        }
        case "add_milestone": {
          const projectId = findProjectId(args);
          if (!projectId) return "❌ Project not found for milestone.";
          addMilestone({
            projectId,
            title: args.title,
            dueDate: args.dueDate || "",
            completed: false,
          });
          toast.success(`Milestone "${args.title}" added by AI`);
          return `✅ Milestone "${args.title}" added.`;
        }
        case "toggle_milestone": {
          const m = args.milestoneId
            ? milestones.find(x => x.id === args.milestoneId)
            : milestones.find(x => x.title.toLowerCase().includes(String(args.milestoneTitle || "").toLowerCase()));
          if (!m) return "❌ Milestone not found.";
          toggleMilestone(m.id);
          toast.success("Milestone toggled by AI");
          return `✅ Milestone "${m.title}" marked ${m.completed ? "open" : "complete"}.`;
        }
        case "delete_milestone": {
          const m = args.milestoneId
            ? milestones.find(x => x.id === args.milestoneId)
            : milestones.find(x => x.title.toLowerCase().includes(String(args.milestoneTitle || "").toLowerCase()));
          if (!m) return "❌ Milestone not found.";
          deleteMilestone(m.id);
          toast.success("Milestone deleted by AI");
          return `✅ Milestone deleted.`;
        }
        case "log_time": {
          const taskId = findTaskId(args);
          if (!taskId) return "❌ Task not found.";
          const task = allTasks.find(t => t.id === taskId)!;
          addTimeEntry({
            taskId,
            projectId: task.projectId,
            user: args.user || "Admin",
            date: args.date || new Date().toISOString().split("T")[0],
            hours: Number(args.hours) || 0,
            billable: args.billable ?? true,
            description: args.description || "",
            approved: false,
          });
          toast.success(`Logged ${args.hours}h by AI`);
          return `✅ Logged ${args.hours}h on "${task.title}".`;
        }
        case "add_comment": {
          const taskId = findTaskId(args);
          if (!taskId) return "❌ Task not found.";
          addComment({
            taskId,
            user: args.user || "Admin",
            content: args.content,
            timestamp: new Date().toISOString(),
          });
          toast.success("Comment added by AI");
          return `✅ Comment posted.`;
        }
        case "add_subtask": {
          const parentId = args.parentTaskId
            ? args.parentTaskId
            : (allTasks.find(t => t.title.toLowerCase().includes(String(args.parentTaskTitle || "").toLowerCase()))?.id);
          if (!parentId) return "❌ Parent task not found.";
          addSubTask(parentId, {
            title: args.title,
            status: args.status || "todo",
            assignee: args.assignee || "Unassigned",
            dueDate: args.dueDate || "",
          });
          toast.success(`Sub-task "${args.title}" added by AI`);
          return `✅ Sub-task added.`;
        }
        case "update_subtask": {
          if (!args.subTaskId) return "❌ subTaskId required.";
          updateSubTask(args.subTaskId, pickDefined(args, ["title","status","assignee","dueDate"]));
          toast.success("Sub-task updated by AI");
          return `✅ Sub-task updated.`;
        }
        case "delete_subtask": {
          if (!args.subTaskId) return "❌ subTaskId required.";
          deleteSubTask(args.subTaskId);
          toast.success("Sub-task deleted by AI");
          return `✅ Sub-task deleted.`;
        }
        case "set_task_dependencies": {
          const id = findTaskId(args);
          if (!id) return "❌ Task not found.";
          updateTask(id, { dependencies: Array.isArray(args.dependencies) ? args.dependencies : [] });
          toast.success("Dependencies updated by AI");
          return `✅ Dependencies set (${(args.dependencies || []).length}).`;
        }
        case "set_task_recurrence": {
          const id = findTaskId(args);
          if (!id) return "❌ Task not found.";
          if (Number(args.interval) <= 0) {
            updateTask(id, { recurrence: undefined });
            return `✅ Recurrence cleared.`;
          }
          updateTask(id, { recurrence: { type: args.type, interval: Number(args.interval) } });
          toast.success("Recurrence set by AI");
          return `✅ Recurrence set: every ${args.interval} ${args.type}.`;
        }
        case "bulk_update_tasks": {
          const ids: string[] = Array.isArray(args.taskIds) ? args.taskIds : [];
          if (!ids.length) return "❌ taskIds required.";
          const fields = pickDefined(args, ["status","priority","assignee","dueDate"]);
          bulkUpdateTasks(ids, fields);
          toast.success(`Bulk updated ${ids.length} tasks by AI`);
          return `✅ Updated ${ids.length} tasks.`;
        }
        case "bulk_delete_tasks": {
          const ids: string[] = Array.isArray(args.taskIds) ? args.taskIds : [];
          if (!ids.length) return "❌ taskIds required.";
          bulkDeleteTasks(ids);
          toast.success(`Bulk deleted ${ids.length} tasks by AI`);
          return `✅ Deleted ${ids.length} tasks.`;
        }
        case "delete_file_attachment": {
          if (!args.attachmentId) return "❌ attachmentId required.";
          deleteFileAttachment(args.attachmentId);
          toast.success("Attachment deleted by AI");
          return `✅ Attachment removed.`;
        }
        case "toggle_favorite_project": {
          const id = findProjectId(args);
          if (!id) return "❌ Project not found.";
          toggleFavorite(id);
          const pinned = favorites.includes(id) ? "unpinned" : "pinned";
          toast.success(`Project ${pinned} by AI`);
          return `✅ Project ${pinned}.`;
        }
        case "save_project_as_template": {
          const id = findProjectId(args);
          if (!id) return "❌ Project not found.";
          const proj = projects.find(p => p.id === id)!;
          addTemplate({
            name: args.templateName || `${proj.name} Template`,
            department: proj.department,
            description: proj.description,
            type: proj.type,
            priority: proj.priority,
            tasks: proj.tasks.map(({ id: _i, projectId: _p, subTasks: _s, ...rest }) => rest),
          });
          toast.success("Template saved by AI");
          return `✅ Template "${args.templateName}" saved.`;
        }
        case "delete_template": {
          const t = args.templateId
            ? templates.find(x => x.id === args.templateId)
            : templates.find(x => x.name.toLowerCase().includes(String(args.templateName || "").toLowerCase()));
          if (!t) return "❌ Template not found.";
          deleteTemplate(t.id);
          toast.success("Template deleted by AI");
          return `✅ Template deleted.`;
        }
        case "create_project_from_template": {
          const t = args.templateId
            ? templates.find(x => x.id === args.templateId)
            : templates.find(x => x.name.toLowerCase().includes(String(args.templateName || "").toLowerCase()));
          if (!t) return "❌ Template not found.";
          createProjectFromTemplate(t.id, pickDefined(args, ["name","startDate","endDate","owner"]));
          toast.success("Project created from template by AI");
          return `✅ Project created from template "${t.name}".`;
        }
        case "update_integrations": {
          const cfg: any = {};
          if (args.documentFolderPath !== undefined) cfg.documentFolderPath = args.documentFolderPath;
          if (args.telegramEnabled !== undefined || args.telegramBotToken !== undefined || args.telegramChatId !== undefined) {
            cfg.telegram = {
              ...integrations.telegram,
              ...(args.telegramEnabled !== undefined ? { enabled: args.telegramEnabled } : {}),
              ...(args.telegramBotToken !== undefined ? { botToken: args.telegramBotToken } : {}),
              ...(args.telegramChatId !== undefined ? { chatId: args.telegramChatId } : {}),
            };
          }
          if (!Object.keys(cfg).length) return "❌ Nothing to update.";
          updateIntegrations(cfg);
          toast.success("Integrations updated by AI");
          return `✅ Integration settings updated.`;
        }
        default:
          return `Unknown tool: ${toolCall.name}`;
      }
    } catch (e: any) {
      return `❌ Error: ${e.message}`;
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    if (!isConfigured) {
      toast.error("Please configure your AI API key in Settings first");
      navigate("/settings");
      return;
    }

    const userMsg: Message = { role: "user", content: input.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    let assistantContent = "";
    const systemPrompt = buildSystemPrompt();

    try {
      const fullMessages = [
        { role: "system", content: systemPrompt },
        ...newMessages,
      ];

      const toolCall = await streamAIChat(
        config,
        fullMessages,
        (chunk) => {
          assistantContent += chunk;
          setMessages((prev) => {
            const last = prev[prev.length - 1];
            if (last?.role === "assistant") {
              return prev.map((m, i) => i === prev.length - 1 ? { ...m, content: assistantContent } : m);
            }
            return [...prev, { role: "assistant", content: assistantContent }];
          });
        },
        () => {},
        AI_TOOLS
      );

      if (toolCall) {
        const result = executeToolCall(toolCall);
        const toolResultMsg = assistantContent ? `${assistantContent}\n\n${result}` : result;
        setMessages((prev) => {
          const last = prev[prev.length - 1];
          if (last?.role === "assistant") {
            return prev.map((m, i) => i === prev.length - 1 ? { ...m, content: toolResultMsg } : m);
          }
          return [...prev, { role: "assistant", content: toolResultMsg }];
        });
      } else if (!assistantContent) {
        setMessages((prev) => [...prev, { role: "assistant", content: "I couldn't generate a response. Please try again." }]);
      }
    } catch (e: any) {
      toast.error(e.message || "AI request failed");
      setMessages((prev) => [...prev, { role: "assistant", content: `❌ Error: ${e.message}` }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-50 w-12 h-12 rounded-full bg-primary text-primary-foreground shadow-lg hover:shadow-xl transition-all hover:scale-105 flex items-center justify-center"
        title="AI Assistant"
      >
        <Bot className="w-5 h-5" />
      </button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-[420px] sm:w-[480px] flex flex-col p-0">
          <SheetHeader className="px-4 py-3 border-b border-border/30">
            <div className="flex items-center justify-between">
              <SheetTitle className="flex items-center gap-2 text-sm">
                <Bot className="w-4 h-4 text-primary" />
                EPOMS AI Assistant
              </SheetTitle>
              <div className="flex items-center gap-1">
                {!isConfigured && (
                  <Button size="sm" variant="ghost" onClick={() => { navigate("/settings"); setOpen(false); }}>
                    <Settings className="w-3.5 h-3.5" />
                  </Button>
                )}
              </div>
            </div>
            {!isConfigured && (
              <p className="text-[10px] text-warning">⚠ API key not set. Go to Settings to configure.</p>
            )}
          </SheetHeader>

          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.length === 0 && (
              <div className="text-center py-8 space-y-3">
                <Bot className="w-10 h-10 mx-auto text-muted-foreground/30" />
                <p className="text-xs text-muted-foreground">Ask me to create projects, add tasks, import data, or get insights about your work.</p>
                <div className="space-y-1.5">
                  {[
                    "Create a project for website redesign",
                    "Add 5 tasks to my latest project",
                    "What tasks are overdue?",
                    "Prioritize my tasks by deadline",
                  ].map((q) => (
                    <button
                      key={q}
                      onClick={() => { setInput(q); }}
                      className="block w-full text-left text-[11px] text-muted-foreground hover:text-foreground p-2 rounded-lg hover:bg-accent/30 transition-colors"
                    >
                      → {q}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] rounded-lg px-3 py-2 text-xs ${
                  m.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-accent/50 text-foreground"
                }`}>
                  {m.role === "assistant" ? (
                    <div className="prose prose-xs prose-invert max-w-none [&_p]:my-1 [&_ul]:my-1 [&_li]:my-0">
                      <ReactMarkdown>{m.content}</ReactMarkdown>
                    </div>
                  ) : (
                    m.content
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-accent/50 rounded-lg px-3 py-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-border/30 p-3">
            <form
              onSubmit={(e) => { e.preventDefault(); sendMessage(); }}
              className="flex items-center gap-2"
            >
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={isConfigured ? "Ask AI to help manage your projects..." : "Set API key in Settings first"}
                className="text-xs h-9"
                disabled={loading}
              />
              <Button type="submit" size="icon" className="h-9 w-9 shrink-0" disabled={loading || !input.trim()}>
                <Send className="w-3.5 h-3.5" />
              </Button>
            </form>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
};

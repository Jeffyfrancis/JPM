import { useState } from "react";
import { useAI, callAI } from "@/context/AIContext";
import { useProjects } from "@/context/ProjectContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Sparkles, Loader2, Check, X } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

interface ExtractedProject {
  name: string;
  description: string;
  department: string;
  owner: string;
  startDate: string;
  endDate: string;
  priority: string;
  type: string;
  clientName?: string;
  tasks: {
    title: string;
    assignee: string;
    priority: string;
    dueDate: string;
    estimatedHours: number;
  }[];
}

interface ExtractedClient {
  name: string;
  email: string;
  phone: string;
  company: string;
  address: string;
  notes: string;
}

interface ExtractedData {
  projects: ExtractedProject[];
  clients: ExtractedClient[];
}

const extractionTools = [
  {
    type: "function" as const,
    function: {
      name: "import_data",
      description: "Import extracted projects and clients from document text",
      parameters: {
        type: "object",
        properties: {
          projects: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                description: { type: "string" },
                department: { type: "string" },
                owner: { type: "string" },
                startDate: { type: "string" },
                endDate: { type: "string" },
                priority: { type: "string", enum: ["critical", "high", "medium", "low"] },
                type: { type: "string", enum: ["client", "internal"] },
                clientName: { type: "string" },
                tasks: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      title: { type: "string" },
                      assignee: { type: "string" },
                      priority: { type: "string", enum: ["critical", "high", "medium", "low"] },
                      dueDate: { type: "string" },
                      estimatedHours: { type: "number" },
                    },
                    required: ["title", "priority"],
                  },
                },
              },
              required: ["name", "description", "priority", "type"],
            },
          },
          clients: {
            type: "array",
            items: {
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
        required: ["projects", "clients"],
      },
    },
  },
];

export const AIImportDialog = ({ mode = "projects" }: { mode?: "projects" | "clients" }) => {
  const { config, isConfigured } = useAI();
  const { projects, employees, addProject, addTask, addClient, clients } = useProjects();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [extracted, setExtracted] = useState<ExtractedData | null>(null);

  const handleExtract = async () => {
    if (!text.trim()) { toast.error("Please paste document text"); return; }
    if (!isConfigured) { toast.error("Configure API key in Settings first"); navigate("/settings"); return; }

    setLoading(true);
    try {
      const today = new Date().toISOString().split("T")[0];
      const existingProjects = projects.map(p => `"${p.name}" (${p.startDate} to ${p.endDate})`).join(", ");
      const existingEmployees = employees.map(e => `${e.name} (${e.role})`).join(", ");

      const systemPrompt = `You are a project data extraction AI. Today is ${today}. Extract projects, tasks, and client information from the provided text. 
Existing projects: ${existingProjects || "none"}.
Existing employees: ${existingEmployees || "none"}.
When assigning dates, avoid conflicts with existing project timelines. Assign employees based on their roles when possible. If no specific dates are mentioned, create reasonable timelines starting from today.`;

      const result = await callAI(config, systemPrompt, text, extractionTools, { type: "function", function: { name: "import_data" } });

      const toolCall = result.choices?.[0]?.message?.tool_calls?.[0];
      if (toolCall) {
        const data = JSON.parse(toolCall.function.arguments);
        setExtracted(data);
      } else {
        toast.error("AI could not extract structured data. Try adding more detail.");
      }
    } catch (e: any) {
      toast.error(e.message || "AI extraction failed");
    } finally {
      setLoading(false);
    }
  };

  const handleImport = () => {
    if (!extracted) return;

    // Import clients first
    const clientMap: Record<string, string> = {};
    for (const c of extracted.clients) {
      const existing = clients.find(ec => ec.name.toLowerCase() === c.name.toLowerCase());
      if (!existing) {
        addClient({ name: c.name, email: c.email || "", phone: c.phone || "", company: c.company || "", address: c.address || "", notes: c.notes || "" });
      }
    }

    // Import projects and tasks
    for (const p of extracted.projects) {
      addProject({
        name: p.name,
        description: p.description || "",
        department: p.department || "General",
        owner: p.owner || "Admin",
        startDate: p.startDate || new Date().toISOString().split("T")[0],
        endDate: p.endDate || "",
        priority: (p.priority as any) || "medium",
        status: "on-track",
        type: (p.type as any) || "internal",
      });

      // We need the project ID - since addProject is async via state, we'll add tasks with a slight delay
      // For now tasks are added to the latest project
      if (p.tasks?.length) {
        setTimeout(() => {
          const latestProjects = JSON.parse(localStorage.getItem("epoms_data") || "{}").projects || [];
          const created = latestProjects.find((lp: any) => lp.name === p.name);
          if (created) {
            for (const t of p.tasks) {
              addTask(created.id, {
                title: t.title,
                status: "todo",
                assignee: t.assignee || "Unassigned",
                priority: (t.priority as any) || "medium",
                dueDate: t.dueDate || "",
                tags: [],
                estimatedHours: t.estimatedHours || 0,
                loggedHours: 0,
              });
            }
          }
        }, 500);
      }
    }

    const totalProjects = extracted.projects.length;
    const totalTasks = extracted.projects.reduce((s, p) => s + (p.tasks?.length || 0), 0);
    const totalClients = extracted.clients.length;
    toast.success(`Imported: ${totalProjects} projects, ${totalTasks} tasks, ${totalClients} clients`);
    setExtracted(null);
    setText("");
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setExtracted(null); setText(""); } }}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="gap-1.5">
          <Sparkles className="w-3.5 h-3.5" /> AI Import
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            AI Document Import
          </DialogTitle>
        </DialogHeader>

        {!extracted ? (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Paste quotation, proposal, or project document text</Label>
              <Textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste your document content here... The AI will extract projects, tasks, clients, and assign dates based on your existing data."
                rows={10}
                className="text-xs"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={handleExtract} disabled={loading || !text.trim()} className="gap-1.5">
                {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                {loading ? "Extracting..." : "Extract with AI"}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-xs text-muted-foreground">Review extracted data before importing:</p>

            {extracted.clients.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-foreground">Clients ({extracted.clients.length})</h4>
                {extracted.clients.map((c, i) => (
                  <div key={i} className="glass-card rounded-lg p-2.5 text-xs">
                    <span className="font-medium">{c.name}</span>
                    {c.company && <span className="text-muted-foreground ml-2">({c.company})</span>}
                  </div>
                ))}
              </div>
            )}

            {extracted.projects.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-foreground">Projects ({extracted.projects.length})</h4>
                {extracted.projects.map((p, i) => (
                  <div key={i} className="glass-card rounded-lg p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-foreground">{p.name}</span>
                      <span className="text-[10px] font-mono text-muted-foreground">{p.priority} · {p.type}</span>
                    </div>
                    {p.description && <p className="text-[10px] text-muted-foreground">{p.description}</p>}
                    <div className="text-[10px] text-muted-foreground">
                      {p.startDate} → {p.endDate} · Owner: {p.owner || "TBD"}
                    </div>
                    {p.tasks?.length > 0 && (
                      <div className="border-t border-border/20 pt-1.5 space-y-1">
                        <span className="text-[10px] font-medium text-muted-foreground">Tasks ({p.tasks.length}):</span>
                        {p.tasks.map((t, j) => (
                          <div key={j} className="flex items-center gap-2 text-[10px] text-muted-foreground">
                            <Check className="w-2.5 h-2.5" />
                            <span>{t.title}</span>
                            <span className="ml-auto">{t.assignee || "Unassigned"}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setExtracted(null)}>
                <X className="w-3.5 h-3.5 mr-1" /> Re-extract
              </Button>
              <Button onClick={handleImport} className="gap-1.5">
                <Check className="w-3.5 h-3.5" /> Import All
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

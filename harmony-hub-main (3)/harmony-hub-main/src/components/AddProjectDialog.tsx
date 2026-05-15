import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useProjects, Priority, ProjectType } from "@/context/ProjectContext";
import { Plus, Copy } from "lucide-react";
import { toast } from "sonner";

export const AddProjectDialog = () => {
  const { addProject, clients, templates, createProjectFromTemplate } = useProjects();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"blank" | "template">("blank");
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [form, setForm] = useState({
    name: "", department: "", description: "",
    startDate: "", endDate: "", owner: "", priority: "medium" as Priority, status: "on-track" as const,
    type: "internal" as ProjectType, clientId: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "template" && selectedTemplate) {
      createProjectFromTemplate(selectedTemplate, {
        name: form.name || undefined,
        startDate: form.startDate || undefined,
        endDate: form.endDate || undefined,
        owner: form.owner || undefined,
      });
      toast.success("Project created from template");
    } else {
      if (!form.name || !form.department) {
        toast.error("Please fill in required fields");
        return;
      }
      if (form.startDate && form.endDate && form.endDate < form.startDate) {
        toast.error("End date must be after start date");
        return;
      }
      addProject({ ...form, clientId: form.clientId || undefined });
      toast.success(`Project "${form.name}" created`);
    }
    setForm({ name: "", department: "", description: "", startDate: "", endDate: "", owner: "", priority: "medium", status: "on-track", type: "internal", clientId: "" });
    setSelectedTemplate("");
    setMode("blank");
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5">
          <Plus className="w-4 h-4" /> New Project
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create New Project</DialogTitle>
        </DialogHeader>

        {templates.length > 0 && (
          <div className="flex gap-2 mb-2">
            <Button size="sm" variant={mode === "blank" ? "default" : "outline"} onClick={() => setMode("blank")} className="text-xs">Blank Project</Button>
            <Button size="sm" variant={mode === "template" ? "default" : "outline"} onClick={() => setMode("template")} className="text-xs gap-1">
              <Copy className="w-3 h-3" /> From Template
            </Button>
          </div>
        )}

        {mode === "template" && (
          <div className="space-y-1.5 mb-4">
            <Label>Template</Label>
            <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
              <SelectTrigger><SelectValue placeholder="Choose template..." /></SelectTrigger>
              <SelectContent>
                {templates.map((t) => <SelectItem key={t.id} value={t.id}>{t.name} ({t.tasks.length} tasks)</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="name">Project Name {mode === "blank" && "*"}</Label>
              <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Cloud Migration" />
            </div>
            {mode === "blank" && (
              <div className="space-y-1.5">
                <Label htmlFor="dept">Department *</Label>
                <Select value={form.department} onValueChange={(v) => setForm({ ...form, department: v })}>
                  <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                  <SelectContent>
                    {["Engineering", "Marketing", "Product", "Security", "Data", "Design", "Operations"].map((d) => (
                      <SelectItem key={d} value={d}>{d}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          {mode === "blank" && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="desc">Description</Label>
                <Textarea id="desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Brief project description..." rows={2} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Type</Label>
                  <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v as ProjectType, clientId: v === "internal" ? "" : form.clientId })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="internal">Internal</SelectItem>
                      <SelectItem value="client">Client Project</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {form.type === "client" && (
                  <div className="space-y-1.5">
                    <Label>Client</Label>
                    <Select value={form.clientId} onValueChange={(v) => setForm({ ...form, clientId: v })}>
                      <SelectTrigger><SelectValue placeholder="Select client..." /></SelectTrigger>
                      <SelectContent>
                        {clients.length === 0 ? (
                          <SelectItem value="" disabled>No clients — add one first</SelectItem>
                        ) : (
                          clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="priority">Priority</Label>
                  <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v as Priority })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="critical">Critical</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="low">Low</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="owner">Owner</Label>
                  <Input id="owner" value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} placeholder="e.g. John Doe" />
                </div>
              </div>
            </>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="start">Start Date</Label>
              <Input id="start" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="end">End Date</Label>
              <Input id="end" type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">{mode === "template" ? "Create from Template" : "Create Project"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

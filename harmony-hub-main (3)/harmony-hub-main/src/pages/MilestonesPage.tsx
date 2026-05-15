import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useProjects } from "@/context/ProjectContext";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Flag, CheckCircle, Circle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { format, parseISO, isPast } from "date-fns";

const MilestonesPage = () => {
  const { projects, milestones, addMilestone, toggleMilestone, deleteMilestone } = useProjects();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: "", projectId: "", dueDate: "" });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !form.projectId || !form.dueDate) {
      toast.error("All fields are required");
      return;
    }
    addMilestone({ ...form, completed: false });
    toast.success(`Milestone "${form.title}" created`);
    setForm({ title: "", projectId: "", dueDate: "" });
    setOpen(false);
  };

  const grouped = projects
    .filter((p) => milestones.some((m) => m.projectId === p.id))
    .map((p) => ({
      project: p,
      projectMilestones: milestones.filter((m) => m.projectId === p.id),
    }));

  const unlinked = milestones.filter((m) => !projects.some((p) => p.id === m.projectId));

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 max-w-[1000px] mx-auto space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-mono uppercase tracking-widest mb-1">Project Engine</p>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">Milestones</h2>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1.5"><Plus className="w-4 h-4" /> Add Milestone</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>New Milestone</DialogTitle></DialogHeader>
              <form onSubmit={handleAdd} className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Title *</Label>
                  <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Beta Release" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Project *</Label>
                    <Select value={form.projectId} onValueChange={(v) => setForm({ ...form, projectId: v })}>
                      <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                      <SelectContent>{projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Due Date *</Label>
                    <Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
                  <Button type="submit">Create</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {milestones.length === 0 ? (
          <div className="glass-card rounded-xl p-12 text-center space-y-3">
            <Flag className="w-10 h-10 mx-auto text-muted-foreground/30" />
            <p className="text-sm text-muted-foreground">No milestones yet</p>
            <p className="text-xs text-muted-foreground/60">Create milestones to track key deliverables and deadlines.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {grouped.map(({ project, projectMilestones }) => (
              <div key={project.id} className="space-y-2">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{project.name}</h3>
                {projectMilestones.map((m, i) => {
                  const overdue = !m.completed && isPast(parseISO(m.dueDate));
                  return (
                    <motion.div key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                      className={`glass-card rounded-lg p-4 flex items-center gap-3 ${m.completed ? "opacity-60" : ""}`}
                    >
                      <button onClick={() => { toggleMilestone(m.id); toast.success(m.completed ? "Milestone reopened" : "Milestone completed! 🎉"); }}>
                        {m.completed ? <CheckCircle className="w-5 h-5 text-success" /> : <Circle className="w-5 h-5 text-muted-foreground hover:text-primary transition-colors" />}
                      </button>
                      <div className="flex-1">
                        <p className={`text-xs font-medium ${m.completed ? "line-through text-muted-foreground" : "text-foreground"}`}>{m.title}</p>
                        <p className={`text-[10px] font-mono ${overdue ? "text-destructive" : "text-muted-foreground"}`}>
                          Due {format(parseISO(m.dueDate), "MMM d, yyyy")} {overdue && "• OVERDUE"}
                        </p>
                      </div>
                      <button onClick={() => { deleteMilestone(m.id); toast.success("Milestone deleted"); }} className="text-muted-foreground hover:text-destructive transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </motion.div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default MilestonesPage;

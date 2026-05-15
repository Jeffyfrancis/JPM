import { useState, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useProjects, Task } from "@/context/ProjectContext";
import { Plus, Trash2, CheckCircle2, Circle, Paperclip, Download, X, MessageSquare, Link, Send } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

interface Props {
  task: Task | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const TaskDetailDialog = ({ task, open, onOpenChange }: Props) => {
  const { addSubTask, updateSubTask, deleteSubTask, updateTask, fileAttachments, addFileAttachment, deleteFileAttachment, employees, comments, addComment, allTasks, integrations } = useProjects();
  const [subForm, setSubForm] = useState({ title: "", assignee: "", dueDate: "" });
  const [commentText, setCommentText] = useState("");
  const [depSearch, setDepSearch] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  if (!task) return null;

  const taskFiles = fileAttachments.filter((f) => f.entityType === "task" && f.entityId === task.id);
  const taskComments = comments.filter((c) => c.taskId === task.id).sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  const deps = (task.dependencies || []).map((id) => allTasks.find((t) => t.id === id)).filter(Boolean);
  const blockedBy = allTasks.filter((t) => (t.dependencies || []).includes(task.id));

  const handleAddSub = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subForm.title) return;
    addSubTask(task.id, { title: subForm.title, status: "todo", assignee: subForm.assignee || "Unassigned", dueDate: subForm.dueDate });
    setSubForm({ title: "", assignee: "", dueDate: "" });
    toast.success("Sub-task added");
  };

  const toggleSub = (subId: string, current: string) => {
    updateSubTask(subId, { status: current === "done" ? "todo" : "done" });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        addFileAttachment({ entityType: "task", entityId: task.id, name: file.name, size: file.size, url: reader.result as string });
        toast.success(`File "${file.name}" attached`);
      };
      reader.readAsDataURL(file);
    });
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    addComment({ taskId: task.id, user: "Admin", content: commentText.trim(), timestamp: new Date().toISOString() });
    setCommentText("");
  };

  const addDependency = (depId: string) => {
    if (depId === task.id) return;
    const current = task.dependencies || [];
    if (!current.includes(depId)) {
      updateTask(task.id, { dependencies: [...current, depId] });
      toast.success("Dependency added");
    }
    setDepSearch("");
  };

  const removeDependency = (depId: string) => {
    updateTask(task.id, { dependencies: (task.dependencies || []).filter((id) => id !== depId) });
  };

  const depSearchResults = depSearch.trim()
    ? allTasks.filter((t) => t.id !== task.id && !(task.dependencies || []).includes(t.id) && (t.title.toLowerCase().includes(depSearch.toLowerCase()) || t.id.includes(depSearch))).slice(0, 5)
    : [];

  const doneCount = task.subTasks.filter((s) => s.status === "done").length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="font-mono text-xs text-muted-foreground">{task.id}</span>
            {task.title}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          {/* Task info */}
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div>
              <span className="text-muted-foreground block mb-0.5">Status</span>
              <Select value={task.status} onValueChange={(v) => updateTask(task.id, { status: v as Task["status"] })}>
                <SelectTrigger className="h-7 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todo">To Do</SelectItem>
                  <SelectItem value="in-progress">In Progress</SelectItem>
                  <SelectItem value="review">Review</SelectItem>
                  <SelectItem value="done">Done</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <span className="text-muted-foreground block mb-0.5">Priority</span>
              <Select value={task.priority} onValueChange={(v) => updateTask(task.id, { priority: v as Task["priority"] })}>
                <SelectTrigger className="h-7 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="critical">Critical</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <span className="text-muted-foreground block mb-0.5">Assignee</span>
              <Select value={task.assignee} onValueChange={(v) => updateTask(task.id, { assignee: v })}>
                <SelectTrigger className="h-7 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Unassigned">Unassigned</SelectItem>
                  {employees.map((e) => <SelectItem key={e.id} value={e.name}>{e.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><span className="text-muted-foreground block mb-0.5">Due Date</span><Input type="date" value={task.dueDate || ""} onChange={(e) => updateTask(task.id, { dueDate: e.target.value })} className="h-7 text-xs font-mono" /></div>
            <div><span className="text-muted-foreground block mb-0.5">Estimated</span><span className="font-mono">{task.estimatedHours}h</span></div>
            <div><span className="text-muted-foreground block mb-0.5">Logged</span><span className="font-mono">{task.loggedHours}h</span></div>
          </div>

          {/* Description */}
          <div>
            <h4 className="text-xs font-semibold text-foreground mb-1.5">Description</h4>
            <Textarea
              value={task.description || ""}
              onChange={(e) => updateTask(task.id, { description: e.target.value })}
              placeholder="Add a description..."
              rows={2}
              className="text-xs"
            />
          </div>

          {/* Dependencies */}
          <div>
            <h4 className="text-xs font-semibold text-foreground mb-2 flex items-center gap-1.5">
              <Link className="w-3 h-3" /> Dependencies
            </h4>
            {deps.length > 0 && (
              <div className="space-y-1 mb-2">
                {deps.map((d) => d && (
                  <div key={d.id} className="flex items-center gap-2 text-xs group">
                    <span className="text-muted-foreground font-mono">{d.id}</span>
                    <span className={`flex-1 ${d.status === "done" ? "line-through text-muted-foreground" : "text-foreground"}`}>{d.title}</span>
                    <span className="text-[10px] text-muted-foreground capitalize">{d.status}</span>
                    <button onClick={() => removeDependency(d.id)} className="opacity-0 group-hover:opacity-100 text-destructive"><X className="w-3 h-3" /></button>
                  </div>
                ))}
              </div>
            )}
            {blockedBy.length > 0 && (
              <div className="mb-2">
                <span className="text-[10px] text-muted-foreground">Blocking: </span>
                {blockedBy.map((t) => <span key={t.id} className="text-[10px] font-mono text-warning mr-1">{t.id}</span>)}
              </div>
            )}
            <div className="relative">
              <Input value={depSearch} onChange={(e) => setDepSearch(e.target.value)} placeholder="Search tasks to add dependency..." className="h-7 text-xs" />
              {depSearchResults.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-popover border border-border rounded-md shadow-lg z-50 max-h-32 overflow-y-auto">
                  {depSearchResults.map((t) => (
                    <button key={t.id} onClick={() => addDependency(t.id)} className="w-full text-left px-2 py-1.5 hover:bg-accent/50 text-xs flex gap-2">
                      <span className="font-mono text-muted-foreground">{t.id}</span>
                      <span className="truncate">{t.title}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sub-tasks */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-semibold text-foreground">Sub-tasks {task.subTasks.length > 0 && <span className="text-muted-foreground font-normal">({doneCount}/{task.subTasks.length})</span>}</h4>
            </div>
            {task.subTasks.length > 0 && (
              <div className="space-y-1 mb-3">
                {task.subTasks.map((s) => (
                  <div key={s.id} className="flex items-center gap-2 text-xs group">
                    <button onClick={() => toggleSub(s.id, s.status)}>
                      {s.status === "done" ? <CheckCircle2 className="w-3.5 h-3.5 text-success" /> : <Circle className="w-3.5 h-3.5 text-muted-foreground" />}
                    </button>
                    <span className={s.status === "done" ? "line-through text-muted-foreground" : "text-foreground"}>{s.title}</span>
                    <span className="text-muted-foreground ml-auto">{s.assignee}</span>
                    <button onClick={() => deleteSubTask(s.id)} className="opacity-0 group-hover:opacity-100 text-destructive"><Trash2 className="w-3 h-3" /></button>
                  </div>
                ))}
              </div>
            )}
            <form onSubmit={handleAddSub} className="flex gap-2">
              <Input value={subForm.title} onChange={(e) => setSubForm({ ...subForm, title: e.target.value })} placeholder="Sub-task title" className="h-7 text-xs flex-1" />
              <Select value={subForm.assignee} onValueChange={(v) => setSubForm({ ...subForm, assignee: v })}>
                <SelectTrigger className="h-7 text-xs w-32"><SelectValue placeholder="Assignee" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Unassigned">Unassigned</SelectItem>
                  {employees.map((e) => <SelectItem key={e.id} value={e.name}>{e.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button type="submit" size="sm" variant="outline" className="h-7 px-2"><Plus className="w-3 h-3" /></Button>
            </form>
          </div>

          {/* Comments */}
          <div>
            <h4 className="text-xs font-semibold text-foreground mb-2 flex items-center gap-1.5">
              <MessageSquare className="w-3 h-3" /> Comments ({taskComments.length})
            </h4>
            {taskComments.length > 0 && (
              <div className="space-y-2 mb-3 max-h-40 overflow-y-auto">
                {taskComments.map((c) => (
                  <div key={c.id} className="bg-accent/30 rounded-md p-2">
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="text-[10px] font-medium text-foreground">{c.user}</span>
                      <span className="text-[9px] text-muted-foreground">{format(new Date(c.timestamp), "MMM dd, HH:mm")}</span>
                    </div>
                    <p className="text-[11px] text-foreground/80">{c.content}</p>
                  </div>
                ))}
              </div>
            )}
            <form onSubmit={handleAddComment} className="flex gap-2">
              <Input value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder="Add a comment..." className="h-7 text-xs flex-1" />
              <Button type="submit" size="sm" variant="outline" className="h-7 px-2"><Send className="w-3 h-3" /></Button>
            </form>
          </div>

          {/* Files */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-semibold text-foreground">Attachments ({taskFiles.length})</h4>
              <Button size="sm" variant="outline" className="h-7 px-2 gap-1" onClick={() => fileRef.current?.click()}>
                <Paperclip className="w-3 h-3" /> Attach
              </Button>
              <input ref={fileRef} type="file" multiple className="hidden" onChange={handleFileUpload} />
            </div>
            {taskFiles.length > 0 && (
              <div className="space-y-1">
                {taskFiles.map((f) => (
                  <div key={f.id} className="flex items-center gap-2 text-xs group">
                    <Paperclip className="w-3 h-3 text-muted-foreground" />
                    <span className="text-foreground truncate flex-1" title={f.storagePath}>{f.name}</span>
                    <span className="text-muted-foreground">{(f.size / 1024).toFixed(1)}KB</span>
                    <a href={f.url} download={f.name} className="text-info hover:underline"><Download className="w-3 h-3" /></a>
                    <button onClick={() => deleteFileAttachment(f.id)} className="opacity-0 group-hover:opacity-100 text-destructive"><X className="w-3 h-3" /></button>
                  </div>
                ))}
              </div>
            )}
            <p className="text-[10px] text-muted-foreground mt-2">Folder: {integrations.documentFolderPath}</p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

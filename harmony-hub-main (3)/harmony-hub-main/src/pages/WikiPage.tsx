import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useProjects } from "@/context/ProjectContext";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, FileText, Trash2, BookOpen } from "lucide-react";
import { toast } from "sonner";

interface WikiDoc {
  id: string;
  title: string;
  content: string;
  projectId?: string;
  updatedAt: string;
}

let wikiCounter = 1;

const WikiPage = () => {
  const { projects } = useProjects();
  const [pages, setPages] = useState<WikiDoc[]>([]);
  const [selected, setSelected] = useState<WikiDoc | null>(null);
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState("");

  const handleNew = () => {
    const page: WikiDoc = {
      id: `W-${String(wikiCounter++).padStart(3, "0")}`,
      title: "Untitled",
      content: "",
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    setPages([page, ...pages]);
    setSelected(page);
    setEditing(true);
    setEditContent("");
  };

  const handleDelete = (id: string) => {
    setPages(pages.filter((p) => p.id !== id));
    if (selected?.id === id) setSelected(null);
    toast.success("Page deleted");
  };

  return (
    <DashboardLayout>
      <div className="flex h-full">
        <div className="w-64 border-r border-border/50 flex flex-col shrink-0 overflow-hidden">
          <div className="p-4 border-b border-border/50 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">Wiki / Docs</h3>
            <Button size="icon" variant="ghost" onClick={handleNew} className="h-7 w-7"><Plus className="w-4 h-4" /></Button>
          </div>
          <div className="flex-1 overflow-y-auto">
            {pages.length === 0 ? (
              <div className="px-4 py-8 text-center space-y-2">
                <BookOpen className="w-8 h-8 mx-auto text-muted-foreground/40" />
                <p className="text-xs text-muted-foreground">No documents yet</p>
                <Button size="sm" variant="outline" onClick={handleNew} className="gap-1 text-xs">
                  <Plus className="w-3 h-3" /> Create first doc
                </Button>
              </div>
            ) : (
              pages.map((p) => {
                const proj = projects.find((pr) => pr.id === p.projectId);
                return (
                  <div key={p.id} className={`flex items-center border-b border-border/20 hover:bg-accent/30 transition-colors ${selected?.id === p.id ? "bg-accent/40" : ""}`}>
                    <button onClick={() => { setSelected(p); setEditing(false); }} className="flex-1 text-left px-4 py-3">
                      <div className="flex items-center gap-2">
                        <FileText className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                        <span className="text-xs font-medium text-foreground truncate">{p.title}</span>
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-0.5 ml-5">
                        {p.updatedAt}{proj ? ` • ${proj.name}` : ""}
                      </p>
                    </button>
                    <button onClick={() => handleDelete(p.id)} className="px-2 text-muted-foreground hover:text-destructive">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
        <div className="flex-1 p-6 overflow-y-auto">
          {selected ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-2xl mx-auto space-y-4">
              {editing ? (
                <>
                  <Input value={selected.title} onChange={(e) => { const updated = { ...selected, title: e.target.value }; setSelected(updated); setPages(pages.map((p) => (p.id === updated.id ? updated : p))); }} className="text-lg font-semibold" />
                  <div className="space-y-1.5">
                    <label className="text-xs text-muted-foreground">Link to Project</label>
                    <Select value={selected.projectId || "none"} onValueChange={(v) => { const updated = { ...selected, projectId: v === "none" ? undefined : v }; setSelected(updated); setPages(pages.map((p) => (p.id === updated.id ? updated : p))); }}>
                      <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {projects.map((pr) => <SelectItem key={pr.id} value={pr.id}>{pr.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <textarea value={editContent} onChange={(e) => setEditContent(e.target.value)} className="w-full min-h-[400px] bg-transparent border border-border/50 rounded-lg p-4 text-sm text-foreground font-mono resize-none focus:outline-none focus:ring-1 focus:ring-ring" placeholder="Write your documentation here..." />
                  <Button size="sm" onClick={() => { const updated = { ...selected, content: editContent, updatedAt: new Date().toISOString().slice(0, 10) }; setSelected(updated); setPages(pages.map((p) => (p.id === updated.id ? updated : p))); setEditing(false); toast.success("Saved"); }}>Save</Button>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <h1 className="text-xl font-semibold text-foreground">{selected.title}</h1>
                    <Button size="sm" variant="outline" onClick={() => { setEditing(true); setEditContent(selected.content); }}>Edit</Button>
                  </div>
                  <div className="prose prose-invert prose-sm max-w-none">
                    <pre className="whitespace-pre-wrap text-sm text-foreground/80 font-sans leading-relaxed">{selected.content || "Empty document. Click Edit to add content."}</pre>
                  </div>
                  <p className="text-[10px] text-muted-foreground font-mono">
                    Last updated: {selected.updatedAt}
                    {selected.projectId && ` • Linked to ${projects.find((p) => p.id === selected.projectId)?.name || selected.projectId}`}
                  </p>
                </>
              )}
            </motion.div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground text-sm gap-2">
              <BookOpen className="w-12 h-12 text-muted-foreground/30" />
              <p>Select a document or create a new one</p>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default WikiPage;

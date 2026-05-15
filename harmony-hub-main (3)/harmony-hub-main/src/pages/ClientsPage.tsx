import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useProjects } from "@/context/ProjectContext";
import { motion } from "framer-motion";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Trash2, Pencil, ChevronDown, ChevronRight, Briefcase, Building2, Search } from "lucide-react";
import { AIImportDialog } from "@/components/AIImportDialog";
import { toast } from "sonner";
import React from "react";

interface ClientFormProps {
  form: { name: string; email: string; phone: string; company: string; address: string; notes: string };
  setForm: (f: ClientFormProps["form"]) => void;
}

const ClientFormFields = ({ form, setForm }: ClientFormProps) => (
  <>
    <div className="grid grid-cols-2 gap-4">
      <div className="space-y-1.5"><Label>Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Client name" /></div>
      <div className="space-y-1.5"><Label>Company</Label><Input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="Company name" /></div>
    </div>
    <div className="grid grid-cols-2 gap-4">
      <div className="space-y-1.5"><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@example.com" /></div>
      <div className="space-y-1.5"><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+1 234 567 890" /></div>
    </div>
    <div className="space-y-1.5"><Label>Address</Label><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Address" /></div>
    <div className="space-y-1.5"><Label>Notes</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Additional notes..." rows={2} /></div>
  </>
);

const ClientsPage = () => {
  const { clients, addClient, updateClient, deleteClient, projects } = useProjects();
  const [addOpen, setAddOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const emptyForm = { name: "", email: "", phone: "", company: "", address: "", notes: "" };
  const [form, setForm] = useState(emptyForm);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name) { toast.error("Name is required"); return; }
    addClient(form);
    toast.success(`Client "${form.name}" added`);
    setForm(emptyForm);
    setAddOpen(false);
  };

  const handleEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editId || !form.name) return;
    updateClient(editId, form);
    toast.success("Client updated");
    setEditId(null);
    setForm(emptyForm);
  };

  const openEdit = (c: typeof clients[0]) => {
    setForm({ name: c.name, email: c.email, phone: c.phone, company: c.company, address: c.address, notes: c.notes });
    setEditId(c.id);
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  };

  const filtered = clients.filter((c) =>
    !searchQuery || c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.company.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 max-w-[1400px] mx-auto space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-mono uppercase tracking-widest mb-1">People</p>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">Clients</h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <Input className="pl-8 h-8 text-xs w-48" placeholder="Search clients..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            </div>
            <AIImportDialog mode="clients" />
            <Dialog open={addOpen} onOpenChange={(o) => { setAddOpen(o); if (o) setForm(emptyForm); }}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-1.5"><Plus className="w-4 h-4" /> Add Client</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Add Client</DialogTitle></DialogHeader>
                <form onSubmit={handleAdd} className="space-y-4">
                  <ClientFormFields form={form} setForm={setForm} />
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="ghost" onClick={() => setAddOpen(false)}>Cancel</Button>
                    <Button type="submit">Add Client</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <Dialog open={!!editId} onOpenChange={(o) => { if (!o) setEditId(null); }}>
          <DialogContent>
            <DialogHeader><DialogTitle>Edit Client</DialogTitle></DialogHeader>
            <form onSubmit={handleEdit} className="space-y-4">
              <ClientFormFields form={form} setForm={setForm} />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setEditId(null)}>Cancel</Button>
                <Button type="submit">Save Changes</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-xl overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-12 text-center">
              <Briefcase className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">
                {clients.length === 0 ? "No clients yet. Add your first client to get started." : "No clients match your search."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border/30">
                    <th className="w-8 px-2" />
                    <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">ID</th>
                    <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">Name</th>
                    <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">Company</th>
                    <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">Email</th>
                    <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">Phone</th>
                    <th className="text-center px-5 py-2.5 text-muted-foreground font-medium">Projects</th>
                    <th className="w-20" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((c) => {
                    const clientProjects = projects.filter((p) => p.clientId === c.id);
                    const isExpanded = expandedIds.has(c.id);
                    return (
                      <React.Fragment key={c.id}>
                        <tr className="border-b border-border/20 hover:bg-accent/30 transition-colors">
                          <td className="px-2">
                            <button onClick={() => toggleExpand(c.id)} className="text-muted-foreground hover:text-foreground">
                              {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                            </button>
                          </td>
                          <td className="px-5 py-3 font-mono text-muted-foreground">{c.id}</td>
                          <td className="px-5 py-3 font-medium text-foreground">{c.name}</td>
                          <td className="px-5 py-3 text-muted-foreground">{c.company || "—"}</td>
                          <td className="px-5 py-3 text-muted-foreground">{c.email || "—"}</td>
                          <td className="px-5 py-3 text-muted-foreground">{c.phone || "—"}</td>
                          <td className="px-5 py-3 text-center font-mono text-muted-foreground">{clientProjects.length}</td>
                          <td className="px-2 flex items-center gap-1 py-3">
                            <button onClick={() => openEdit(c)} className="text-muted-foreground hover:text-foreground"><Pencil className="w-3.5 h-3.5" /></button>
                            <button onClick={() => { deleteClient(c.id); toast.success("Client deleted"); }} className="text-muted-foreground hover:text-destructive"><Trash2 className="w-3.5 h-3.5" /></button>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr className="border-b border-border/10 bg-accent/10">
                            <td colSpan={8} className="px-10 py-3">
                              {clientProjects.length === 0 ? (
                                <p className="text-[10px] text-muted-foreground">No projects assigned to this client.</p>
                              ) : (
                                <div className="space-y-1">
                                  {clientProjects.map((p) => (
                                    <div key={p.id} className="flex items-center gap-3 text-[11px]">
                                      <Building2 className="w-3 h-3 text-muted-foreground" />
                                      <span className="font-mono text-muted-foreground">{p.id}</span>
                                      <span className="text-foreground">{p.name}</span>
                                      <span className="text-muted-foreground capitalize">{p.status}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>
      </div>
    </DashboardLayout>
  );
};

export default ClientsPage;

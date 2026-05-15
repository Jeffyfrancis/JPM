import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useProjects } from "@/context/ProjectContext";
import { motion } from "framer-motion";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, Pencil, UserCheck, Search } from "lucide-react";
import { toast } from "sonner";

const departments = ["Engineering", "Marketing", "Product", "Security", "Data", "Design", "Operations", "HR", "Finance"];

interface EmployeeFormProps {
  form: { name: string; email: string; role: string; department: string; phone: string };
  setForm: (f: { name: string; email: string; role: string; department: string; phone: string }) => void;
}

const EmployeeFormFields = ({ form, setForm }: EmployeeFormProps) => (
  <>
    <div className="grid grid-cols-2 gap-4">
      <div className="space-y-1.5">
        <Label>Name *</Label>
        <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full name" />
      </div>
      <div className="space-y-1.5">
        <Label>Email</Label>
        <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@company.com" />
      </div>
    </div>
    <div className="grid grid-cols-2 gap-4">
      <div className="space-y-1.5">
        <Label>Role</Label>
        <Input value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} placeholder="e.g. Senior Developer" />
      </div>
      <div className="space-y-1.5">
        <Label>Department *</Label>
        <Select value={form.department} onValueChange={(v) => setForm({ ...form, department: v })}>
          <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
          <SelectContent>{departments.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
        </Select>
      </div>
    </div>
    <div className="space-y-1.5">
      <Label>Phone</Label>
      <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+1 234 567 890" />
    </div>
  </>
);

const EmployeesPage = () => {
  const { employees, addEmployee, updateEmployee, deleteEmployee, allTasks } = useProjects();
  const [addOpen, setAddOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const emptyForm = { name: "", email: "", role: "", department: "", phone: "" };
  const [form, setForm] = useState(emptyForm);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.department) { toast.error("Name and department are required"); return; }
    addEmployee(form);
    toast.success(`Employee "${form.name}" added`);
    setForm(emptyForm);
    setAddOpen(false);
  };

  const handleEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editId || !form.name) return;
    updateEmployee(editId, form);
    toast.success("Employee updated");
    setEditId(null);
    setForm(emptyForm);
  };

  const openEdit = (emp: typeof employees[0]) => {
    setForm({ name: emp.name, email: emp.email, role: emp.role, department: emp.department, phone: emp.phone });
    setEditId(emp.id);
  };

  const filtered = employees.filter((emp) =>
    !searchQuery || emp.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    emp.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
    emp.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 max-w-[1400px] mx-auto space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-mono uppercase tracking-widest mb-1">People</p>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">Employees</h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <Input className="pl-8 h-8 text-xs w-48" placeholder="Search employees..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            </div>
            <Dialog open={addOpen} onOpenChange={(o) => { setAddOpen(o); if (o) setForm(emptyForm); }}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-1.5"><Plus className="w-4 h-4" /> Add Employee</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Add Employee</DialogTitle></DialogHeader>
                <form onSubmit={handleAdd} className="space-y-4">
                  <EmployeeFormFields form={form} setForm={setForm} />
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="ghost" onClick={() => setAddOpen(false)}>Cancel</Button>
                    <Button type="submit">Add Employee</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <Dialog open={!!editId} onOpenChange={(o) => { if (!o) setEditId(null); }}>
          <DialogContent>
            <DialogHeader><DialogTitle>Edit Employee</DialogTitle></DialogHeader>
            <form onSubmit={handleEdit} className="space-y-4">
              <EmployeeFormFields form={form} setForm={setForm} />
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
              <UserCheck className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">
                {employees.length === 0 ? "No employees yet. Add your first employee to get started." : "No employees match your search."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border/30">
                    <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">ID</th>
                    <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">Name</th>
                    <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">Role</th>
                    <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">Department</th>
                    <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">Email</th>
                    <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">Phone</th>
                    <th className="text-center px-5 py-2.5 text-muted-foreground font-medium">Tasks</th>
                    <th className="w-20" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((emp) => {
                    const taskCount = allTasks.filter((t) => t.assignee === emp.name).length;
                    return (
                      <tr key={emp.id} className="border-b border-border/20 hover:bg-accent/30 transition-colors">
                        <td className="px-5 py-3 font-mono text-muted-foreground">{emp.id}</td>
                        <td className="px-5 py-3 font-medium text-foreground">{emp.name}</td>
                        <td className="px-5 py-3 text-muted-foreground">{emp.role || "—"}</td>
                        <td className="px-5 py-3 text-muted-foreground">{emp.department}</td>
                        <td className="px-5 py-3 text-muted-foreground">{emp.email || "—"}</td>
                        <td className="px-5 py-3 text-muted-foreground">{emp.phone || "—"}</td>
                        <td className="px-5 py-3 text-center font-mono text-muted-foreground">{taskCount}</td>
                        <td className="px-2 flex items-center gap-1 py-3">
                          <button onClick={() => openEdit(emp)} className="text-muted-foreground hover:text-foreground"><Pencil className="w-3.5 h-3.5" /></button>
                          <button onClick={() => { deleteEmployee(emp.id); toast.success("Employee deleted"); }} className="text-muted-foreground hover:text-destructive"><Trash2 className="w-3.5 h-3.5" /></button>
                        </td>
                      </tr>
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

export default EmployeesPage;

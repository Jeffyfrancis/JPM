import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { motion } from "framer-motion";
import { Shield, Plus, X, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

interface Role {
  name: string;
  users: string[];
  color: string;
  permissions: string[];
}

const defaultRoles: Role[] = [
  { name: "Admin", users: [], color: "text-destructive", permissions: ["Full access", "Manage users", "Audit logs", "Delete projects"] },
  { name: "Manager", users: [], color: "text-warning", permissions: ["Create projects", "Assign tasks", "Approve timesheets"] },
  { name: "Member", users: [], color: "text-info", permissions: ["View assigned projects", "Log time", "Comment", "Upload files"] },
  { name: "Guest", users: [], color: "text-muted-foreground", permissions: ["View shared projects", "Comment (restricted)"] },
];

const AccessControlPage = () => {
  const [roles, setRoles] = useState(defaultRoles);
  const [addingTo, setAddingTo] = useState<string | null>(null);
  const [newUser, setNewUser] = useState("");
  const [showPerms, setShowPerms] = useState<Record<string, boolean>>({ Admin: true, Manager: true, Member: true, Guest: true });

  const addUser = (roleName: string) => {
    if (!newUser.trim()) return;
    setRoles((prev) => prev.map((r) => r.name === roleName ? { ...r, users: [...r.users, newUser.trim()] } : r));
    toast.success(`Added ${newUser} to ${roleName}`);
    setNewUser("");
    setAddingTo(null);
  };

  const removeUser = (roleName: string, user: string) => {
    setRoles((prev) => prev.map((r) => r.name === roleName ? { ...r, users: r.users.filter((u) => u !== user) } : r));
    toast.success(`Removed ${user} from ${roleName}`);
  };

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 max-w-[1000px] mx-auto space-y-6">
        <div>
          <p className="text-xs text-muted-foreground font-mono uppercase tracking-widest mb-1">System</p>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">Access Control (RBAC)</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {roles.map((role, i) => (
            <motion.div key={role.name} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="glass-card rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Shield className={`w-5 h-5 ${role.color}`} />
                  <h3 className="text-sm font-semibold text-foreground">{role.name}</h3>
                </div>
                <span className="text-xs text-muted-foreground font-mono">{role.users.length} users</span>
              </div>

              <div className="space-y-1">
                <button onClick={() => setShowPerms((p) => ({ ...p, [role.name]: !p[role.name] }))} className="text-[10px] text-muted-foreground uppercase tracking-wider hover:text-foreground">
                  {showPerms[role.name] ? "▾" : "▸"} Permissions
                </button>
                {showPerms[role.name] && role.permissions.map((p) => (
                  <div key={p} className="flex items-center gap-1.5 text-xs text-secondary-foreground">
                    <span className="w-1 h-1 rounded-full bg-primary" />{p}
                  </div>
                ))}
              </div>

              <div className="border-t border-border/30 pt-2 space-y-1">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Members</p>
                {role.users.length === 0 ? (
                  <p className="text-[10px] text-muted-foreground/50 italic">No users assigned</p>
                ) : (
                  <div className="flex flex-wrap gap-1">
                    {role.users.map((u) => (
                      <span key={u} className="inline-flex items-center gap-1 text-[10px] bg-accent/40 text-foreground rounded px-1.5 py-0.5">
                        {u}
                        <button onClick={() => removeUser(role.name, u)} className="hover:text-destructive"><X className="w-2.5 h-2.5" /></button>
                      </span>
                    ))}
                  </div>
                )}
                {addingTo === role.name ? (
                  <div className="flex gap-1 mt-1">
                    <Input className="h-6 text-xs" value={newUser} onChange={(e) => setNewUser(e.target.value)} placeholder="User name" onKeyDown={(e) => e.key === "Enter" && addUser(role.name)} />
                    <Button size="sm" className="h-6 text-[10px]" onClick={() => addUser(role.name)}>Add</Button>
                  </div>
                ) : (
                  <button onClick={() => setAddingTo(role.name)} className="flex items-center gap-1 text-[10px] text-primary hover:text-primary/80 mt-1">
                    <UserPlus className="w-3 h-3" /> Add user
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AccessControlPage;

import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useProjects } from "@/context/ProjectContext";
import { motion } from "framer-motion";
import { format, parseISO } from "date-fns";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search } from "lucide-react";

const AuditLogPage = () => {
  const { auditLog } = useProjects();
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("all");

  const actions = [...new Set(auditLog.map((e) => e.action))];

  const filtered = auditLog.filter((entry) => {
    const matchesSearch = !search || [entry.user, entry.entity, entry.entityId, entry.details].some((f) => f.toLowerCase().includes(search.toLowerCase()));
    const matchesAction = actionFilter === "all" || entry.action === actionFilter;
    return matchesSearch && matchesAction;
  });

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 max-w-[1200px] mx-auto space-y-6">
        <div>
          <p className="text-xs text-muted-foreground font-mono uppercase tracking-widest mb-1">System</p>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">Audit Log</h2>
        </div>
        <div className="flex gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input className="pl-9" placeholder="Search logs..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Select value={actionFilter} onValueChange={setActionFilter}>
            <SelectTrigger className="w-40"><SelectValue placeholder="Filter action" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Actions</SelectItem>
              {actions.map((a) => <SelectItem key={a} value={a} className="capitalize">{a}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-xl overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border/30">
                <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">Timestamp</th>
                <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">User</th>
                <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">Action</th>
                <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">Entity</th>
                <th className="text-left px-5 py-2.5 text-muted-foreground font-medium">Details</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((entry, i) => (
                <motion.tr key={entry.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }} className="border-b border-border/20 hover:bg-accent/30 transition-colors">
                  <td className="px-5 py-3 font-mono text-muted-foreground">{format(parseISO(entry.timestamp), "MMM d, h:mm a")}</td>
                  <td className="px-5 py-3 font-medium text-foreground">{entry.user}</td>
                  <td className="px-5 py-3 capitalize text-info">{entry.action}</td>
                  <td className="px-5 py-3 text-muted-foreground">{entry.entity} <span className="font-mono">{entry.entityId}</span></td>
                  <td className="px-5 py-3 text-muted-foreground">{entry.details}</td>
                </motion.tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={5} className="px-5 py-8 text-center text-muted-foreground">No matching entries</td></tr>
              )}
            </tbody>
          </table>
        </motion.div>
      </div>
    </DashboardLayout>
  );
};

export default AuditLogPage;

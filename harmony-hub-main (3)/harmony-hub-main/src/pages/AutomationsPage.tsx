import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Zap, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface Automation {
  id: string;
  name: string;
  trigger: string;
  condition: string;
  action: string;
  enabled: boolean;
}

let autoCounter = 1;

const AutomationsPage = () => {
  const [automations, setAutomations] = useState<Automation[]>([]);
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ name: "", trigger: "", condition: "", action: "" });

  const handleAdd = () => {
    if (!form.name || !form.trigger || !form.action) { toast.error("Fill required fields"); return; }
    setAutomations([...automations, { ...form, id: `AU-${String(autoCounter++).padStart(3, "0")}`, enabled: true }]);
    setForm({ name: "", trigger: "", condition: "", action: "" });
    setShowNew(false);
    toast.success("Automation created");
  };

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 max-w-[1000px] mx-auto space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-mono uppercase tracking-widest mb-1">System</p>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">Automations</h2>
          </div>
          <Button size="sm" className="gap-1.5" onClick={() => setShowNew(true)}>
            <Plus className="w-4 h-4" /> New Rule
          </Button>
        </div>

        {showNew && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-foreground">New Automation Rule</h3>
            <div className="grid grid-cols-2 gap-4">
              <Input placeholder="Rule name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <Input placeholder="Trigger (e.g. Task Status = Done) *" value={form.trigger} onChange={(e) => setForm({ ...form, trigger: e.target.value })} />
              <Input placeholder="Condition (e.g. Dept = QA)" value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })} />
              <Input placeholder="Action (e.g. Notify Manager) *" value={form.action} onChange={(e) => setForm({ ...form, action: e.target.value })} />
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="ghost" size="sm" onClick={() => setShowNew(false)}>Cancel</Button>
              <Button size="sm" onClick={handleAdd}>Create</Button>
            </div>
          </motion.div>
        )}

        {automations.length === 0 && !showNew ? (
          <div className="glass-card rounded-xl p-12 text-center space-y-3">
            <Zap className="w-10 h-10 mx-auto text-muted-foreground/30" />
            <p className="text-sm text-muted-foreground">No automation rules yet</p>
            <p className="text-xs text-muted-foreground/60">Create rules to automate task assignments, notifications, and status updates.</p>
            <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setShowNew(true)}>
              <Plus className="w-4 h-4" /> Create First Rule
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            {automations.map((a, i) => (
              <motion.div key={a.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} className="glass-card rounded-lg p-4 flex items-center gap-4">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${a.enabled ? "bg-primary/20" : "bg-muted"}`}>
                  <Zap className={`w-4 h-4 ${a.enabled ? "text-primary" : "text-muted-foreground"}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-foreground">{a.name}</p>
                  <p className="text-[10px] text-muted-foreground">IF {a.trigger} {a.condition && `AND ${a.condition}`} → {a.action}</p>
                </div>
                <button
                  onClick={() => setAutomations(automations.map((x) => (x.id === a.id ? { ...x, enabled: !x.enabled } : x)))}
                  className={`text-[10px] font-mono px-2 py-1 rounded ${a.enabled ? "bg-success/20 text-success" : "bg-muted text-muted-foreground"}`}
                >
                  {a.enabled ? "Active" : "Disabled"}
                </button>
                <button onClick={() => setAutomations(automations.filter((x) => x.id !== a.id))} className="text-muted-foreground hover:text-destructive transition-colors">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AutomationsPage;

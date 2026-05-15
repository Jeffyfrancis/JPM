import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useProjects, TelegramConfig } from "@/context/ProjectContext";
import { useAI, getModelsForProvider, AIProvider as AIProviderType } from "@/context/AIContext";
import { motion } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Send, Bell, Globe, Bot, Loader2, Copy, Trash2, FolderOpen } from "lucide-react";

const SettingsPage = () => {
  const { integrations, updateIntegrations, projects, addTemplate, templates, deleteTemplate } = useProjects();
  const { config: aiConfig, updateConfig: updateAIConfig, isConfigured: aiConfigured } = useAI();
  const [testingAI, setTestingAI] = useState(false);
  const [orgName, setOrgName] = useState("");
  const [email, setEmail] = useState("");
  const [notifSettings, setNotifSettings] = useState({
    emailNotifications: true,
    inAppNotifications: true,
    weeklyDigest: false,
  });
  const [telegramForm, setTelegramForm] = useState<TelegramConfig>(integrations.telegram);
  const [documentFolderPath, setDocumentFolderPath] = useState(integrations.documentFolderPath);
  const [saveTemplateProject, setSaveTemplateProject] = useState("");

  const saveTelegram = () => {
    updateIntegrations({ telegram: telegramForm });
    toast.success("Telegram integration saved");
  };

  const saveDocumentFolder = () => {
    const normalized = documentFolderPath.trim().replace(/\\/g, "/").replace(/^\/+|\/+$/g, "").replace(/\/+/g, "/") || "documents/attachments";
    setDocumentFolderPath(normalized);
    updateIntegrations({ documentFolderPath: normalized });
    toast.success("Document folder path saved");
  };

  const handleSaveTemplate = () => {
    const project = projects.find((p) => p.id === saveTemplateProject);
    if (!project) return;
    addTemplate({
      name: project.name,
      department: project.department,
      description: project.description,
      type: project.type,
      priority: project.priority,
      tasks: project.tasks.map(({ id, projectId, subTasks, ...rest }) => rest),
    });
    toast.success(`Template "${project.name}" saved`);
    setSaveTemplateProject("");
  };

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 max-w-[800px] mx-auto space-y-6">
        <div>
          <p className="text-xs text-muted-foreground font-mono uppercase tracking-widest mb-1">System</p>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">Settings</h2>
        </div>

        {/* Organization */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-xl p-6 space-y-6">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Organization</h3>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Organization Name</Label>
              <Input value={orgName} onChange={(e) => setOrgName(e.target.value)} placeholder="Enter org name" />
            </div>
            <div className="space-y-1.5">
              <Label>Admin Email</Label>
              <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@company.com" />
            </div>
          </div>
        </motion.div>

        {/* Document Storage */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="glass-card rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Document Storage</h3>
          </div>
          <p className="text-xs text-muted-foreground">Choose the folder path used for new task and project attachments.</p>
          <div className="flex gap-2">
            <div className="space-y-1.5 flex-1">
              <Label>Database Folder Path</Label>
              <Input value={documentFolderPath} onChange={(e) => setDocumentFolderPath(e.target.value)} placeholder="documents/attachments" />
              <p className="text-[10px] text-muted-foreground">New uploads will be indexed under this path; existing attachments keep their original path.</p>
            </div>
            <Button size="sm" className="self-end" onClick={saveDocumentFolder}>Save Path</Button>
          </div>
        </motion.div>

        {/* Notifications */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="glass-card rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Notifications</h3>
          </div>
          <div className="space-y-3">
            {Object.entries(notifSettings).map(([key, enabled]) => {
              const labels: Record<string, string> = {
                emailNotifications: "Email Notifications",
                inAppNotifications: "In-App Notifications",
                weeklyDigest: "Weekly Digest",
              };
              return (
                <div key={key} className="flex items-center justify-between">
                  <span className="text-xs text-foreground">{labels[key]}</span>
                  <Switch checked={enabled} onCheckedChange={(checked) => { setNotifSettings((prev) => ({ ...prev, [key]: checked })); toast.success(`${labels[key]} ${checked ? "enabled" : "disabled"}`); }} />
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* AI Configuration */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Bot className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">AI Assistant</h3>
            {aiConfigured && <span className="text-[10px] text-success font-mono ml-auto">● Connected</span>}
          </div>
          <p className="text-xs text-muted-foreground">
            Connect your API key to enable AI-powered features. Uses OpenRouter's free models by default.
          </p>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Provider</Label>
              <Select value={aiConfig.provider} onValueChange={(v) => {
                const provider = v as AIProviderType;
                updateAIConfig({ provider, model: getModelsForProvider(provider)[0] });
              }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="openrouter">OpenRouter (Free)</SelectItem>
                  <SelectItem value="openai">OpenAI</SelectItem>
                  <SelectItem value="gemini">Google Gemini</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Model</Label>
              <Select value={aiConfig.model} onValueChange={(v) => updateAIConfig({ model: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {getModelsForProvider(aiConfig.provider).map((m) => (
                    <SelectItem key={m} value={m}>{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>API Key</Label>
            <Input
              type="password"
              value={aiConfig.apiKey}
              onChange={(e) => updateAIConfig({ apiKey: e.target.value })}
              placeholder={aiConfig.provider === "openrouter" ? "sk-or-..." : aiConfig.provider === "openai" ? "sk-..." : "AIza..."}
            />
            <p className="text-[10px] text-muted-foreground">
              {aiConfig.provider === "openrouter" ? "Get from openrouter.ai/keys" : aiConfig.provider === "openai" ? "Get from platform.openai.com/api-keys" : "Get from aistudio.google.com/apikey"}. Stored only in your browser.
            </p>
          </div>
          <div className="flex justify-end">
            <Button size="sm" variant="outline" disabled={!aiConfig.apiKey || testingAI} onClick={async () => {
              setTestingAI(true);
              try {
                const { callAI } = await import("@/context/AIContext");
                await callAI(aiConfig, "You are a test bot.", "Say 'Connected!' in one word.");
                toast.success("AI connection successful!");
              } catch (e: any) {
                toast.error(`Connection failed: ${e.message}`);
              } finally {
                setTestingAI(false);
              }
            }}>
              {testingAI ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" /> : null}
              Test Connection
            </Button>
          </div>
        </motion.div>

        {/* Project Templates */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="glass-card rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Copy className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Project Templates</h3>
          </div>
          <p className="text-xs text-muted-foreground">Save existing projects as templates for quick reuse.</p>
          <div className="flex gap-2">
            <Select value={saveTemplateProject} onValueChange={setSaveTemplateProject}>
              <SelectTrigger className="flex-1"><SelectValue placeholder="Select project to save as template..." /></SelectTrigger>
              <SelectContent>
                {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name} ({p.tasks.length} tasks)</SelectItem>)}
              </SelectContent>
            </Select>
            <Button size="sm" variant="outline" onClick={handleSaveTemplate} disabled={!saveTemplateProject}>Save as Template</Button>
          </div>
          {templates.length > 0 && (
            <div className="space-y-1 border-t border-border/20 pt-3">
              <p className="text-[10px] text-muted-foreground font-semibold mb-1">Saved Templates</p>
              {templates.map((t) => (
                <div key={t.id} className="flex items-center justify-between text-xs py-1 group">
                  <span className="text-foreground">{t.name} <span className="text-muted-foreground">({t.tasks.length} tasks)</span></span>
                  <button onClick={() => { deleteTemplate(t.id); toast.success("Template deleted"); }} className="opacity-0 group-hover:opacity-100 text-destructive">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Telegram Integration */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass-card rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Send className="w-4 h-4 text-info" />
              <h3 className="text-sm font-semibold text-foreground">Telegram Bot Integration</h3>
            </div>
            <Switch checked={telegramForm.enabled} onCheckedChange={(checked) => setTelegramForm({ ...telegramForm, enabled: checked })} />
          </div>
          <p className="text-xs text-muted-foreground">Connect a Telegram bot to receive real-time notifications.</p>
          {telegramForm.enabled && (
            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Bot Token</Label>
                  <Input type="password" value={telegramForm.botToken} onChange={(e) => setTelegramForm({ ...telegramForm, botToken: e.target.value })} placeholder="123456:ABC-DEF..." />
                  <p className="text-[10px] text-muted-foreground">Get from @BotFather on Telegram</p>
                </div>
                <div className="space-y-1.5">
                  <Label>Chat ID</Label>
                  <Input value={telegramForm.chatId} onChange={(e) => setTelegramForm({ ...telegramForm, chatId: e.target.value })} placeholder="-1001234567890" />
                  <p className="text-[10px] text-muted-foreground">Group or channel chat ID</p>
                </div>
              </div>
              <div className="border-t border-border/30 pt-3">
                <p className="text-xs font-medium text-foreground mb-3">Notification Triggers</p>
                <div className="space-y-2.5">
                  {[
                    { key: "notifyOnTaskOverdue" as const, label: "Task Overdue Alerts" },
                    { key: "notifyOnProjectStatusChange" as const, label: "Project Status Changes" },
                    { key: "notifyOnMilestoneComplete" as const, label: "Milestone Completions" },
                    { key: "notifyOnNewComment" as const, label: "New Task Comments" },
                  ].map(({ key, label }) => (
                    <div key={key} className="flex items-center justify-between">
                      <span className="text-xs text-foreground">{label}</span>
                      <Switch checked={telegramForm[key]} onCheckedChange={(checked) => setTelegramForm({ ...telegramForm, [key]: checked })} />
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button size="sm" variant="outline" onClick={() => toast.info("Test message sent (requires backend)")}>Test Connection</Button>
                <Button size="sm" onClick={saveTelegram}>Save Telegram Settings</Button>
              </div>
            </div>
          )}
        </motion.div>

        <div className="flex justify-end pt-2">
          <Button onClick={() => toast.success("Settings saved")}>Save All Changes</Button>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default SettingsPage;

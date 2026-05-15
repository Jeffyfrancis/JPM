import { motion } from "framer-motion";
import { useProjects } from "@/context/ProjectContext";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload) return null;
  return (
    <div className="bg-popover border border-border rounded-lg px-3 py-2 text-xs shadow-xl">
      <p className="font-medium text-foreground mb-1">{label}</p>
      {payload.map((entry: any, i: number) => (
        <p key={i} className="text-muted-foreground">
          Tasks: <span className="font-mono font-medium text-foreground">{entry.value}</span>
        </p>
      ))}
    </div>
  );
};

const colors = [
  "hsl(215 15% 50% / 0.6)",
  "hsl(210 80% 55% / 0.8)",
  "hsl(45 93% 58% / 0.8)",
  "hsl(142 71% 45% / 0.8)",
];

export const TaskSummaryChart = () => {
  const { allTasks } = useProjects();

  const data = [
    { status: "To Do", count: allTasks.filter((t) => t.status === "todo").length },
    { status: "In Progress", count: allTasks.filter((t) => t.status === "in-progress").length },
    { status: "Review", count: allTasks.filter((t) => t.status === "review").length },
    { status: "Done", count: allTasks.filter((t) => t.status === "done").length },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.25 }}
      className="glass-card rounded-xl"
    >
      <div className="px-5 py-4 border-b border-border/50 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">Task Summary</h3>
        <span className="text-xs text-muted-foreground font-mono">{allTasks.length} total</span>
      </div>
      <div className="p-5 h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={4}>
            <XAxis dataKey="status" axisLine={false} tickLine={false} tick={{ fill: "hsl(215 15% 50%)", fontSize: 11, fontFamily: "'JetBrains Mono'" }} />
            <YAxis axisLine={false} tickLine={false} tick={{ fill: "hsl(215 15% 50%)", fontSize: 11, fontFamily: "'JetBrains Mono'" }} />
            <Tooltip content={<CustomTooltip />} cursor={false} />
            <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={36}>
              {data.map((_, i) => (
                <Cell key={i} fill={colors[i]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
};

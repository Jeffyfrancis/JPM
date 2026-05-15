import { useMemo } from "react";
import { useProjects } from "@/context/ProjectContext";
import { motion } from "framer-motion";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { TrendingDown } from "lucide-react";
import { format, subDays, eachDayOfInterval, parseISO, isBefore, isEqual } from "date-fns";

export const BurndownChart = () => {
  const { allTasks, projects } = useProjects();

  const data = useMemo(() => {
    if (allTasks.length === 0) return [];

    const totalTasks = allTasks.length;
    const endDate = new Date();
    const startDate = subDays(endDate, 13);
    const days = eachDayOfInterval({ start: startDate, end: endDate });

    // Simulate completion over time based on task due dates and statuses
    return days.map((day) => {
      const dayStr = format(day, "yyyy-MM-dd");
      // Tasks that were "done" with dueDate on or before this day
      const completedByDay = allTasks.filter((t) => {
        if (t.status !== "done") return false;
        if (!t.dueDate) return true; // assume already done
        return isBefore(parseISO(t.dueDate), day) || isEqual(parseISO(t.dueDate), day);
      }).length;

      const remaining = totalTasks - completedByDay;
      const ideal = Math.max(0, totalTasks - Math.round((totalTasks / 13) * days.indexOf(days.find(d => format(d, "yyyy-MM-dd") === dayStr)!)));

      return {
        date: format(day, "MMM dd"),
        remaining: Math.max(0, remaining),
        ideal,
      };
    });
  }, [allTasks]);

  if (data.length === 0) return null;

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-xl p-5">
      <div className="flex items-center gap-2 mb-4">
        <TrendingDown className="w-4 h-4 text-primary" />
        <h3 className="text-xs font-semibold text-foreground">Burndown (14 Days)</h3>
      </div>
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
          <XAxis dataKey="date" tick={{ fontSize: 9 }} className="text-muted-foreground" />
          <YAxis tick={{ fontSize: 9 }} className="text-muted-foreground" />
          <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
          <Line type="monotone" dataKey="ideal" stroke="hsl(var(--muted-foreground))" strokeDasharray="5 5" dot={false} strokeWidth={1} name="Ideal" />
          <Line type="monotone" dataKey="remaining" stroke="hsl(var(--primary))" dot={false} strokeWidth={2} name="Actual" />
        </LineChart>
      </ResponsiveContainer>
    </motion.div>
  );
};

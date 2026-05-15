import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface KPICardProps {
  title: string;
  value: string;
  change: number;
  subtitle: string;
  icon: React.ElementType;
  accentClass?: string;
}

export const KPICard = ({ title, value, change, subtitle, icon: Icon, accentClass = "text-primary" }: KPICardProps) => {
  const trend = change > 0 ? "up" : change < 0 ? "down" : "neutral";
  const TrendIcon = trend === "up" ? TrendingUp : trend === "down" ? TrendingDown : Minus;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card rounded-xl p-5 hover:border-border transition-all group"
    >
      <div className="flex items-start justify-between mb-3">
        <div className={`p-2 rounded-lg bg-muted ${accentClass}`}>
          <Icon className="w-4 h-4" />
        </div>
        <div
          className={`flex items-center gap-1 text-xs font-mono ${
            trend === "up" ? "text-success" : trend === "down" ? "text-destructive" : "text-muted-foreground"
          }`}
        >
          <TrendIcon className="w-3 h-3" />
          <span>{Math.abs(change)}%</span>
        </div>
      </div>
      <p className="text-2xl font-semibold tracking-tight text-foreground">{value}</p>
      <p className="text-xs text-muted-foreground mt-1">{title}</p>
      <p className="text-[10px] text-muted-foreground/60 mt-0.5">{subtitle}</p>
    </motion.div>
  );
};

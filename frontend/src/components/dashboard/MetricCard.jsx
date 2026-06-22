import { motion } from "framer-motion";
import AnimatedNumber from "../ui/AnimatedNumber";
import GlassPanel from "../ui/GlassPanel";

export default function MetricCard({
  decimals,
  icon: Icon,
  label,
  suffix,
  tone = "primary",
  value,
}) {
  const toneClasses = {
    amber: "bg-warning/10 text-warning",
    emerald: "bg-accent/10 text-accent",
    rose: "bg-danger/10 text-danger",
    primary: "bg-primary/10 text-primary",
  };

  return (
    <motion.div whileHover={{ y: -3 }} transition={{ duration: 0.18 }}>
      <GlassPanel className="p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-semibold text-muted-foreground">{label}</span>
          <span
            className={`inline-flex size-9 items-center justify-center rounded-lg ${toneClasses[tone]}`}
          >
            <Icon aria-hidden="true" className="size-4" />
          </span>
        </div>
        <p className="mt-3 text-2xl font-black text-foreground sm:text-3xl">
          <AnimatedNumber decimals={decimals} suffix={suffix} value={value ?? 0} />
        </p>
      </GlassPanel>
    </motion.div>
  );
}

import { LoaderCircle } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "../../utils/cn";

const variants = {
  primary:
    "bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 disabled:bg-primary/45",
  secondary:
    "border border-border/70 bg-panel/75 text-foreground hover:bg-muted/70 disabled:text-muted-foreground",
  ghost:
    "text-muted-foreground hover:bg-muted/70 hover:text-foreground disabled:text-muted-foreground/70",
  danger:
    "border border-danger/30 bg-danger/10 text-danger hover:bg-danger/15 disabled:text-danger/60",
};

const sizes = {
  sm: "h-9 px-3 text-sm",
  md: "h-10 px-4 text-sm",
  lg: "h-11 px-5 text-base",
};

export default function Button({
  children,
  className,
  disabled = false,
  icon: Icon,
  loading = false,
  size = "md",
  type = "button",
  variant = "primary",
  ...props
}) {
  return (
    <motion.button
      className={cn(
        "focus-ring inline-flex items-center justify-center gap-2 rounded-lg font-semibold",
        "transition disabled:cursor-not-allowed disabled:shadow-none",
        variants[variant],
        sizes[size],
        className,
      )}
      disabled={disabled || loading}
      whileHover={disabled || loading ? undefined : { y: -1 }}
      whileTap={disabled || loading ? undefined : { scale: 0.98 }}
      type={type}
      {...props}
    >
      {loading ? (
        <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
      ) : Icon ? (
        <Icon aria-hidden="true" className="size-4" />
      ) : null}
      <span>{children}</span>
    </motion.button>
  );
}

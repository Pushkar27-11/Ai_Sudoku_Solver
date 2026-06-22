import { motion } from "framer-motion";
import { cn } from "../../utils/cn";

export default function IconButton({
  className,
  icon: Icon,
  label,
  type = "button",
  ...props
}) {
  return (
    <motion.button
      aria-label={label}
      className={cn(
        "focus-ring inline-flex size-10 items-center justify-center rounded-lg",
        "border border-border/70 bg-panel/75 text-muted-foreground shadow-sm",
        "hover:bg-muted/70 hover:text-foreground",
        "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-panel/75 disabled:hover:text-muted-foreground",
        className,
      )}
      title={label}
      whileHover={props.disabled ? undefined : { y: -1 }}
      whileTap={props.disabled ? undefined : { scale: 0.96 }}
      type={type}
      {...props}
    >
      <Icon aria-hidden="true" className="size-5" />
    </motion.button>
  );
}

import { cn } from "../../utils/cn";

export default function GlassPanel({ as: Component = "section", className, ...props }) {
  return (
    <Component className={cn("glass-surface rounded-lg", className)} {...props} />
  );
}

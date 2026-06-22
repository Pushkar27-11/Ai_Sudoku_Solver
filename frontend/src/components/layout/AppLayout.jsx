import { BrainCircuit, Moon, Sun } from "lucide-react";
import { appNavigation } from "../../config/theme";
import { useTheme } from "../../context/ThemeContext";
import IconButton from "../ui/IconButton";

export default function AppLayout({ children }) {
  const { isDark, toggleTheme } = useTheme();
  const ThemeIcon = isDark ? Sun : Moon;

  return (
    <div className="app-background relative min-h-screen overflow-hidden text-foreground" id="top">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="container flex h-16 max-w-7xl items-center justify-between gap-4">
          <a className="focus-ring flex items-center gap-3 rounded-lg" href="#top">
            <span className="flex size-10 items-center justify-center rounded-lg border border-primary/30 bg-primary/10 text-primary shadow-sm">
              <BrainCircuit aria-hidden="true" className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-bold text-foreground sm:text-base">
                AI Sudoku Solver
              </span>
              <span className="hidden text-xs font-medium text-muted-foreground sm:inline-flex sm:items-center sm:gap-1">
                Start Solving!!
              </span>
            </span>
          </a>

          <div className="flex items-center gap-2">
            <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
              {appNavigation.map((item) => (
                <a
                  className="focus-ring rounded-lg px-2.5 py-2 text-sm font-semibold text-muted-foreground hover:bg-muted/70 hover:text-foreground lg:px-3"
                  href={item.href}
                  key={item.href}
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <IconButton
              icon={ThemeIcon}
              label={isDark ? "Use light mode" : "Use dark mode"}
              onClick={toggleTheme}
            />
          </div>
        </div>
      </header>

      <main className="container relative z-10 max-w-7xl py-6 sm:py-8 lg:py-10">
        {children}
      </main>

      <footer className="container relative z-10 flex max-w-7xl justify-end pb-5">
        <span className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground/20">
          <BrainCircuit aria-hidden="true" className="size-4 text-primary/20" />
          Oogway.
        </span>
      </footer>
    </div>
  );
}

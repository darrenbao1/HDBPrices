import { Monitor, Moon, Sun } from "lucide-react";
import { useLayoutEffect, useState } from "react";

const modes = { light: Sun, dark: Moon, system: Monitor };
type Theme = keyof typeof modes;
const preference = matchMedia("(prefers-color-scheme: dark)");
function read(): Theme {
  try {
    const stored = localStorage.getItem("hdb-theme");
    if (stored === "light" || stored === "dark") return stored;
  } catch {
    /* Storage may be disabled. */
  }
  return "system";
}
export function useTheme() {
  const [mode, setMode] = useState<Theme>(read);
  const [system, setSystem] = useState(preference.matches);
  const dark = mode === "dark" || (mode === "system" && system);
  useLayoutEffect(() => {
    const change = () => setSystem(preference.matches);
    const sync = () => setMode(read());
    preference.addEventListener("change", change);
    window.addEventListener("storage", sync);
    return () => {
      preference.removeEventListener("change", change);
      window.removeEventListener("storage", sync);
    };
  }, []);
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", dark ? "#101a28" : "#ffffff");
  }, [dark]);
  function choose(next: Theme) {
    setMode(next);
    try {
      localStorage.setItem("hdb-theme", next);
    } catch {
      /* Use the in-memory selection. */
    }
  }
  return { mode, dark, choose };
}
export function Appearance({ mode, choose }: ReturnType<typeof useTheme>) {
  return (
    <div className="appearance" role="group" aria-label="Appearance">
      {(Object.keys(modes) as Theme[]).map((key) => {
        const Icon = modes[key];
        const label = key[0].toUpperCase() + key.slice(1);
        return (
          <button
            key={key}
            title={label}
            aria-label={label}
            aria-pressed={mode === key}
            onClick={() => choose(key)}
          >
            <Icon />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}

"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";

// Click cicla: system → light → dark → system.
const THEMES = {
  system: { next: "light", Icon: Monitor },
  light: { next: "dark", Icon: Sun },
  dark: { next: "system", Icon: Moon },
} as const;

const noop = () => () => {};

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  // El tema solo se conoce en el cliente: hasta la hidratación renderizamos
  // "system", igual que el servidor, para evitar un mismatch.
  const hydrated = useSyncExternalStore(noop, () => true, () => false);

  const current = hydrated && theme && theme in THEMES ? (theme as keyof typeof THEMES) : "system";
  const { next, Icon } = THEMES[current];
  const label = `Theme: ${current}. Switch to ${next}`;

  return (
    <Button variant="ghost" size="icon" onClick={() => setTheme(next)} aria-label={label} title={label}>
      <Icon aria-hidden="true" />
    </Button>
  );
}

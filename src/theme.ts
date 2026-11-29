// Catppuccin flavors. Colors live in style.css under [data-theme="..."].

export const THEMES = [
  { id: "mocha", label: "Mocha" },
  { id: "macchiato", label: "Macchiato" },
  { id: "frappe", label: "Frappé" },
  { id: "latte", label: "Latte" },
] as const;

type Theme = (typeof THEMES)[number];
const KEY = "betucciny-theme";

export function getTheme(): Theme {
  const id = document.documentElement.dataset.theme;
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

export function setTheme(id: Theme["id"]) {
  document.documentElement.dataset.theme = id;
  try {
    localStorage.setItem(KEY, id);
  } catch {
    /* private mode, whatever */
  }
}

export function loadTheme() {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {
    /* ignore */
  }
  const t = THEMES.find((x) => x.id === saved);
  document.documentElement.dataset.theme = t ? t.id : "mocha";
}

import "./style.css";
import { createShell } from "./commands";
import { runMatrix } from "./matrix";
import { h, sleep, Terminal } from "./terminal";
import { loadTheme } from "./theme";
import { profile } from "./config";

loadTheme();

const win = document.querySelector<HTMLElement>(".window")!;
const body = document.querySelector<HTMLElement>(".term-body")!;
const reopen = document.querySelector<HTMLButtonElement>(".reopen")!;
document.documentElement.classList.add("js");

const term = new Terminal(body);

async function boot() {
  term.setBusy(true);
  term.clear();
  const ok = (msg: string) =>
    h("div", "line boot", h("span", "c-overlay", "["), h("span", "c-green", "  OK  "), h("span", "c-overlay", "] "), msg);
  const steps = [
    "Reached target Coffee.",
    "Mounted /home/" + profile.handle + ".",
    "Started Catppuccin Mocha Theme Daemon.",
    "Loaded anime backlog (too long to display).",
    "Started bsh, the betucciny shell.",
  ];
  term.print(h("div", "line c-overlay", `${location.host || "localhost"} — booting...`));
  for (const s of steps) {
    await sleep(140);
    term.print(ok(s));
  }
  await sleep(350);
  term.print("");
  await term.exec("whoami", true);
  await sleep(200);
  term.print(
    "",
    h(
      "div",
      "line c-overlay",
      "type ",
      h("span", "c-green", "help"),
      " to look around",
      h("span", "hint-touch", ", or tap a command below"),
      ".",
    ),
  );
  term.ready();
}

term.shell = createShell(term, {
  reboot: async () => {
    await sleep(200);
    await boot();
  },
  exit: () => {
    win.classList.add("closed");
    reopen.hidden = false;
    reopen.focus();
  },
  matrix: () => runMatrix(win),
  glitch: (on) => win.classList.toggle("glitch", on),
});

reopen.addEventListener("click", () => {
  reopen.hidden = true;
  win.classList.remove("closed");
  void boot();
});

// Traffic-light buttons, because people will click them.
document.querySelector(".dot.red")?.addEventListener("click", () => void term.exec("exit"));
document.querySelector(".dot.yellow")?.addEventListener("click", () => win.classList.toggle("minimized"));
document.querySelector(".dot.green")?.addEventListener("click", () => win.classList.toggle("maximized"));

// Command chips (mostly for phones).
document.querySelectorAll<HTMLButtonElement>(".chips button").forEach((b) =>
  b.addEventListener("click", () => {
    if (win.classList.contains("closed")) return;
    void term.exec(b.dataset.cmd!);
  }),
);

void boot();

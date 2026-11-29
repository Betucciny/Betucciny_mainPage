import { email, links, profile } from "./config";
import { h, link, sleep, type Shell, type Terminal } from "./terminal";
import { THEMES, getTheme, setTheme } from "./theme";

export interface Hooks {
  reboot(): Promise<void>;
  exit(): void;
  matrix(): Promise<void>;
  glitch(on: boolean): void;
}

type Cmd = {
  desc?: string; // listed in `help` when present
  run(args: string[], raw: string): Promise<void> | void;
};

const startedAt = Date.now();

const FILES: Record<string, () => (string | Node)[]> = {
  "about.txt": () => aboutLines(),
  "socials.txt": () => socialLines(),
  "README.md": () => [
    "# betucciny.com",
    "",
    "A tiny terminal that lives in your browser.",
    "No frameworks were harmed. Built with Vite + TypeScript,",
    "served from S3 through CloudFront.",
    "",
    "Try: neofetch, matrix, theme, pacman -Syu ... and maybe sudo.",
  ],
};
const HIDDEN_DIR = ".secrets";

const ARCH = String.raw`                   -${"`"}
                  .o+${"`"}
                 ${"`"}ooo/
                ${"`"}+oooo:
               ${"`"}+oooooo:
               -+oooooo+:
             ${"`"}/:-:++oooo+:
            ${"`"}/++++/+++++++:
           ${"`"}/++++++++++++++:
          ${"`"}/+++ooooooooooooo/${"`"}
         ./ooosssso++osssssso+${"`"}
        .oossssso-${"````"}/ossssss+${"`"}
       -osssssso.      :ssssssso.
      :osssssss/        osssso+++.
     /ossssssss/        +ssssooo/-
   ${"`"}/ossssso+/:-        -:/+osssso+-
  ${"`"}+sso+:-${"`"}                 ${"`"}.-/+oso:
 ${"`"}++:.                           ${"`"}-/+/
 .${"`"}                                 ${"`"}/`;

const COFFEE = String.raw`      ( (
       ) )
    ........
    |      |]
    \      /
     ${"`"}----'`;

function aboutLines(): (string | Node)[] {
  return [
    h("div", "line", h("span", "c-mauve bold", profile.name), h("span", "c-overlay", "  aka  "), h("span", "c-green bold", profile.handle)),
    h("div", "line c-text", profile.tagline),
  ];
}

function socialLines(): (string | Node)[] {
  const rows = [
    ...links.map((l) => [l.label, link(l.text, l.url)] as const),
    ["email", link(email(), `mailto:${email()}`)] as const,
  ];
  return rows.map(([label, a]) => h("div", "line", h("span", "c-blue label", label.padEnd(10)), a));
}

function uptime(): string {
  const s = Math.floor((Date.now() - startedAt) / 1000);
  const m = Math.floor(s / 60);
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  return m ? `${plural(m, "min")}, ${plural(s % 60, "sec")}` : plural(s, "sec");
}

function browserName(): string {
  const ua = navigator.userAgent;
  if (/Edg\//.test(ua)) return "Edge";
  if (/Firefox\//.test(ua)) return "Firefox";
  if (/Chrome\//.test(ua)) return "Chromium";
  if (/Safari\//.test(ua)) return "Safari";
  return "a browser";
}

function neofetch(): HTMLElement {
  const title = `${profile.handle}@${profile.host}`;
  const info: [string, string][] = [
    ["Name", profile.name],
    ["Role", "Software Engineer"],
    ["OS", "Arch Linux x86_64 (btw)"],
    ["Host", location.host || "localhost"],
    ["Uptime", `${uptime()} (since you got here)`],
    ["Shell", "bsh 3.0 (betucciny shell)"],
    ["Resolution", `${window.innerWidth}x${window.innerHeight}`],
    ["Theme", `Catppuccin ${getTheme().label}`],
    ["Terminal", browserName()],
    ["Hobbies", profile.hobbies.join(", ")],
  ];
  const right = h(
    "div",
    "neo-info",
    h("div", "line", h("span", "c-green bold", profile.handle), "@", h("span", "c-blue bold", profile.host)),
    h("div", "line c-overlay", "-".repeat(title.length)),
    ...info.map(([k, v]) => h("div", "line", h("span", "c-mauve bold", `${k}: `), v)),
    h("div", "line", ""),
    h(
      "div",
      "line swatches",
      ...["red", "peach", "yellow", "green", "teal", "blue", "mauve", "pink"].map((c) => h("span", `swatch bg-${c}`)),
    ),
  );
  return h("div", "neofetch", h("pre", "neo-logo c-blue", ARCH), right);
}

function progress(label: string, pct: number): HTMLElement {
  const width = 24;
  const n = Math.round((pct / 100) * width);
  return h(
    "div",
    "line",
    label.padEnd(22).slice(0, 22),
    h("span", "c-blue", " [" + "#".repeat(n)),
    h("span", "c-overlay", "-".repeat(width - n) + "] "),
    `${String(pct).padStart(3)}%`,
  );
}

export function createShell(term: Terminal, hooks: Hooks): Shell {
  const err = (msg: string) => term.print(h("div", "line c-red", msg));

  const cmds: Record<string, Cmd> = {
    help: {
      desc: "you're looking at it",
      run() {
        term.print(h("div", "line c-subtext", "available commands:"));
        for (const [name, c] of Object.entries(cmds)) {
          if (!c.desc) continue;
          term.print(h("div", "line", h("span", "c-green", "  " + name.padEnd(12)), h("span", "c-subtext", c.desc)));
        }
        term.print("", h("div", "line c-overlay", "…and a few secrets. tab completes, ↑/↓ for history."));
      },
    },
    whoami: { desc: "who is this guy", run: () => term.print(...aboutLines()) },
    neofetch: { desc: "system info, the important stuff", run: () => term.print(neofetch()) },
    socials: { desc: "where to find me", run: () => term.print(...socialLines()) },
    email: {
      desc: "send me an email",
      run() {
        term.print(h("div", "line", "opening mail client → ", link(email(), `mailto:${email()}`)));
        window.location.href = `mailto:${email()}`;
      },
    },
    ls: {
      desc: "list files",
      run(args) {
        const all = args.some((a) => /^-\w*a/.test(a));
        const target = args.find((a) => !a.startsWith("-"));
        if (target === HIDDEN_DIR) return err(`ls: cannot open directory '${HIDDEN_DIR}': Permission denied`);
        if (target && !FILES[target]) return err(`ls: cannot access '${target}': No such file or directory`);
        const names = [...(all ? [".", "..", HIDDEN_DIR] : []), ...Object.keys(FILES)];
        term.print(
          h("div", "line", ...names.map((n) => h("span", n.startsWith(".") ? "c-blue bold" : "c-text", n + "   "))),
        );
      },
    },
    cat: {
      desc: "read a file",
      run(args) {
        if (!args.length) return err("cat: missing file operand (try: ls)");
        for (const f of args) {
          if (f === HIDDEN_DIR) err(`cat: ${f}: Is a directory`);
          else if (FILES[f]) term.print(...FILES[f]());
          else err(`cat: ${f}: No such file or directory`);
        }
      },
    },
    theme: {
      desc: "switch catppuccin flavor",
      run([name]) {
        if (!name) {
          term.print(h("div", "line c-subtext", "usage: theme <flavor>"));
          for (const t of THEMES) {
            const active = t.id === getTheme().id;
            term.print(h("div", "line", h("span", active ? "c-green" : "c-overlay", active ? "  ● " : "  ○ "), t.id));
          }
          return;
        }
        const t = THEMES.find((x) => x.id === name.toLowerCase());
        if (!t) return err(`theme: unknown flavor '${name}'`);
        setTheme(t.id);
        term.print(h("div", "line", "theme set to ", h("span", "c-mauve", `Catppuccin ${t.label}`)));
      },
    },
    matrix: { desc: "follow the white rabbit", run: () => hooks.matrix() },
    history: {
      desc: "what you've typed",
      run: () => term.getHistory().forEach((c, i) => term.print(h("div", "line", h("span", "c-overlay", String(i + 1).padStart(4) + "  "), c))),
    },
    clear: { desc: "clean slate (ctrl+l)", run: () => term.clear() },
    exit: { desc: "close the terminal", run: () => hooks.exit() },

    // --- not listed in help ---
    pwd: { run: () => term.print(`/home/${profile.handle}`) },
    cd: {
      run([dir]) {
        if (dir === HIDDEN_DIR) return err(`cd: permission denied: ${dir}`);
        if (dir && FILES[dir]) return err(`cd: not a directory: ${dir}`);
        if (!dir || dir === "~" || dir === "." || dir === "/home/" + profile.handle) return;
        term.print(h("div", "line c-subtext", "there's nowhere else to go. this is it. this is the whole website."));
      },
    },
    echo: { run: (_a, raw) => term.print(raw.replace(/^\s*echo\s?/, "")) },
    date: { run: () => term.print(new Date().toString()) },
    reboot: { run: () => hooks.reboot() },
    coffee: {
      run: () => term.print(h("pre", "c-peach", COFFEE), h("div", "line c-subtext", "here, you look like you need this.")),
    },
    sudo: {
      async run(args) {
        if (args[0] === "rm") return cmds.rm.run(args.slice(1), args.join(" "));
        term.print(h("div", "line c-subtext", `[sudo] password for ${profile.handle}: `));
        await sleep(900);
        err(`${profile.handle} is not in the sudoers file. This incident will be reported.`);
      },
    },
    rm: {
      async run(args) {
        const nuke = args.some((a) => /^-\w*r/.test(a)) && args.some((a) => a === "/" || a === "/*");
        if (!nuke) return err("rm: let's not.");
        const paths = ["/usr/bin/vim", "/usr/lib/libc.so.6", "/etc/pacman.conf", "/boot/vmlinuz-linux", "/home/betucciny/anime", "/home/betucciny/saves", "/usr/share/fonts", "/var/lib/pacman", "/opt/steam", "/etc/fstab", "/usr/bin/bash", "/lib/modules", "/usr/bin/ls", "/proc/self", "/dev/null (somehow)"];
        hooks.glitch(true);
        for (const p of paths) {
          term.print(h("div", "line c-red", `removed '${p}'`));
          await sleep(70);
        }
        await sleep(300);
        term.print("", h("div", "line c-red bold", "Kernel panic - not syncing: Attempted to kill the whole website!"));
        await sleep(1800);
        hooks.glitch(false);
        await hooks.reboot();
      },
    },
    pacman: {
      async run(args) {
        if (!args.some((a) => /^-S/.test(a))) return err("error: no operation specified (use -h for help)");
        term.print(h("div", "line c-blue bold", ":: Synchronizing package databases..."));
        for (const db of ["core", "extra", "multilib"]) {
          for (let p = 0; p <= 100; p += 25) {
            const row = progress(` ${db}`, p);
            term.print(row);
            await sleep(60);
            if (p < 100) row.remove();
          }
        }
        term.print(h("div", "line c-blue bold", ":: Starting full system upgrade..."));
        for (const pkg of ["anime-backlog-2026", "coffee-latest", "motivation-git", "sleep (downgrade)"]) {
          for (let p = 0; p <= 100; p += 20) {
            const row = progress(` ${pkg}`, p);
            term.print(row);
            await sleep(70);
            if (p < 100) row.remove();
          }
        }
        term.print(h("div", "line c-green", ":: system is up to date. (you use arch, btw)"));
      },
    },
    vim: {
      async run() {
        term.print(h("div", "line c-subtext", "entering vim..."));
        await sleep(700);
        term.print(h("div", "line c-subtext", "trying :q ... :q! ... :wq ... ESC ESC ESC"));
        await sleep(900);
        term.print(h("div", "line c-green", "escaped. that's more than most people manage."));
      },
    },
    nano: { run: () => err("nano: not on this machine. we use vim here.") },
  };
  cmds.contact = { run: (a, r) => cmds.socials.run(a, r) };
  cmds.links = cmds.contact;
  cmds.cls = cmds.clear;
  cmds.vi = cmds.vim;
  cmds.nvim = cmds.vim;
  cmds.fastfetch = cmds.neofetch;

  return {
    term,
    async run(input) {
      const raw = input.trim();
      if (!raw) return;
      const [name, ...args] = raw.split(/\s+/);
      const cmd = cmds[name.toLowerCase()];
      if (!cmd) {
        err(`bsh: command not found: ${name}`);
        term.print(h("div", "line c-overlay", "type 'help' to see what's here."));
        return;
      }
      await cmd.run(args, raw);
    },
    complete(input) {
      const parts = input.split(/\s+/);
      if (parts.length <= 1) {
        return Object.keys(cmds).filter((c) => c.startsWith(parts[0] ?? "")).sort();
      }
      const [name] = parts;
      const last = parts[parts.length - 1];
      const head = parts.slice(0, -1).join(" ");
      let pool: string[] = [];
      if (["cat", "ls", "cd"].includes(name)) pool = [...Object.keys(FILES), HIDDEN_DIR];
      if (name === "theme") pool = THEMES.map((t) => t.id);
      return pool.filter((p) => p.startsWith(last)).map((p) => `${head} ${p}`);
    },
  };
}

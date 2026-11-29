// A tiny terminal: output log, prompt with a block cursor, history and tab completion.
import { profile } from "./config";

export type Line = string | Node;

export interface Shell {
  term: Terminal;
  run(input: string): Promise<void> | void;
  complete(input: string): string[];
}

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const sleep = (ms: number) =>
  new Promise<void>((r) => setTimeout(r, reducedMotion ? 0 : ms));

/** Build an element: h("span", "class", child, child...) */
export function h(tag: string, cls = "", ...children: (string | Node)[]): HTMLElement {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  for (const c of children) el.append(c);
  return el;
}

export function link(text: string, href: string): HTMLAnchorElement {
  const a = h("a", "link", text) as HTMLAnchorElement;
  a.href = href;
  if (href.startsWith("http")) {
    a.target = "_blank";
    a.rel = "noopener noreferrer";
  }
  return a;
}

export class Terminal {
  readonly output: HTMLElement;
  private readonly promptLine: HTMLElement;
  private readonly input: HTMLInputElement;
  private readonly display: HTMLElement;
  private readonly scroller: HTMLElement;
  private history: string[] = [];
  private histIdx = 0;
  private busy = true;
  private skip = false;
  shell?: Shell;

  constructor(root: HTMLElement) {
    this.scroller = root;
    this.output = h("div", "output");
    this.output.setAttribute("aria-live", "polite");
    this.input = h("input", "real-input") as HTMLInputElement;
    Object.assign(this.input, {
      type: "text",
      autocapitalize: "off",
      autocomplete: "off",
      spellcheck: false,
    });
    this.input.setAttribute("autocorrect", "off");
    this.input.setAttribute("aria-label", "Terminal command");
    this.input.enterKeyHint = "go";
    this.display = h("span", "typed");
    this.promptLine = h("div", "line prompt-line hidden", this.prompt(), this.display, this.input);
    root.append(this.output, this.promptLine);

    root.addEventListener("click", () => {
      if (window.getSelection()?.toString()) return; // let people copy text
      this.focus();
    });
    this.input.addEventListener("input", () => this.render());
    this.input.addEventListener("keydown", (e) => this.onKey(e));
    document.addEventListener("selectionchange", () => {
      if (document.activeElement === this.input) this.render();
    });
    // Any key or tap skips animations while busy.
    window.addEventListener("keydown", () => this.busy && (this.skip = true));
    root.addEventListener("pointerdown", () => this.busy && (this.skip = true));
  }

  prompt(): HTMLElement {
    return h(
      "span",
      "prompt",
      h("span", "c-green", profile.handle),
      h("span", "c-overlay", "@"),
      h("span", "c-blue", profile.host),
      " ",
      h("span", "c-mauve", "~"),
      h("span", "c-overlay", " ❯ "),
    );
  }

  get skipping() {
    return this.skip || reducedMotion;
  }

  focus() {
    if (!this.busy) this.input.focus({ preventScroll: true });
  }

  print(...lines: Line[]) {
    for (const l of lines) {
      this.output.append(typeof l === "string" ? h("div", "line", l || " ") : l);
    }
    this.scroll();
  }

  /** Print text a character at a time (skippable). */
  async type(text: string, cls = "", speed = 18) {
    const el = h("div", `line ${cls}`);
    this.output.append(el);
    for (const ch of text) {
      if (this.skipping) {
        el.textContent = text;
        break;
      }
      el.textContent += ch;
      this.scroll();
      await sleep(speed);
    }
    this.scroll();
  }

  clear() {
    this.output.replaceChildren();
  }

  scroll() {
    this.scroller.scrollTop = this.scroller.scrollHeight;
  }

  setBusy(b: boolean) {
    this.busy = b;
    if (!b) this.skip = false;
    this.promptLine.classList.toggle("hidden", b);
    if (!b) {
      this.scroll();
      // Don't pop the keyboard on phones unless they tapped the terminal.
      if (window.matchMedia("(pointer: fine)").matches) this.focus();
    }
  }

  /** Run a command as if typed: echo it, then execute. */
  async exec(cmd: string, animate = false) {
    if (!this.shell) return;
    this.setBusy(true);
    const echo = h("div", "line", this.prompt());
    this.output.append(echo);
    if (animate && !this.skipping) {
      const t = h("span", "");
      echo.append(t);
      for (const ch of cmd) {
        if (this.skipping) break;
        t.textContent += ch;
        await sleep(60);
      }
      t.textContent = cmd;
      await sleep(150);
    } else {
      echo.append(cmd);
    }
    if (cmd.trim()) {
      this.history.push(cmd);
      this.histIdx = this.history.length;
    }
    await this.shell.run(cmd);
    this.setBusy(false);
  }

  getHistory() {
    return [...this.history];
  }

  private render() {
    const v = this.input.value;
    const pos = this.input.selectionStart ?? v.length;
    const at = v[pos] ?? " ";
    this.display.replaceChildren(v.slice(0, pos), h("span", "cursor", at), v.slice(pos + 1));
    this.scroll();
  }

  private setValue(v: string) {
    this.input.value = v;
    this.input.setSelectionRange(v.length, v.length);
    this.render();
  }

  private onKey(e: KeyboardEvent) {
    if (this.busy) return e.preventDefault();
    switch (e.key) {
      case "Enter": {
        e.preventDefault();
        e.stopPropagation(); // don't let this keypress count as "skip animation"
        const cmd = this.input.value;
        this.setValue("");
        void this.exec(cmd);
        break;
      }
      case "ArrowUp":
        e.preventDefault();
        if (this.histIdx > 0) this.setValue(this.history[--this.histIdx]);
        break;
      case "ArrowDown":
        e.preventDefault();
        this.histIdx = Math.min(this.histIdx + 1, this.history.length);
        this.setValue(this.history[this.histIdx] ?? "");
        break;
      case "Tab": {
        e.preventDefault();
        const opts = this.shell?.complete(this.input.value) ?? [];
        if (opts.length === 1) this.setValue(opts[0] + " ");
        else if (opts.length > 1) {
          this.print(h("div", "line", this.prompt(), this.input.value));
          this.print(h("div", "line c-subtext", opts.map((o) => o.split(" ").pop()).join("   ")));
        }
        break;
      }
      case "l":
      case "c":
        if (e.ctrlKey) {
          e.preventDefault();
          if (e.key === "l") this.clear();
          else {
            this.print(h("div", "line", this.prompt(), this.input.value + "^C"));
            this.setValue("");
          }
        }
        break;
    }
  }

  /** Show the prompt with an initial (blinking) cursor. */
  ready() {
    this.render();
    this.setBusy(false);
  }
}

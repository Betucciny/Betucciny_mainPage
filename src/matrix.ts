// Falling-glyph rain drawn on a canvas over the terminal. Resolves when dismissed.

export function runMatrix(host: HTMLElement): Promise<void> {
  return new Promise((resolve) => {
    const canvas = document.createElement("canvas");
    canvas.className = "matrix";
    canvas.setAttribute("aria-hidden", "true");
    host.append(canvas);
    const ctx = canvas.getContext("2d")!;
    const css = getComputedStyle(document.documentElement);
    const color = (n: string) => css.getPropertyValue(`--${n}`).trim();
    const palette = ["green", "teal", "mauve", "blue", "pink"].map(color);
    const bg = color("crust");
    const glyphs = "アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789ABCDEF<>/=*+";
    const size = 16;
    const dpr = window.devicePixelRatio || 1;
    let drops: number[] = [];

    const resize = () => {
      canvas.width = host.clientWidth * dpr;
      canvas.height = host.clientHeight * dpr;
      ctx.scale(dpr, dpr);
      drops = Array.from({ length: Math.ceil(host.clientWidth / size) }, () => Math.random() * -50);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, host.clientWidth, host.clientHeight);
    };
    resize();

    let raf = 0;
    let last = 0;
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      if (t - last < 50) return;
      last = t;
      ctx.fillStyle = bg + "22"; // translucent wipe leaves trails
      ctx.fillRect(0, 0, host.clientWidth, host.clientHeight);
      ctx.font = `${size}px "Cascadia Code", monospace`;
      drops.forEach((y, i) => {
        ctx.fillStyle = palette[i % palette.length];
        ctx.fillText(glyphs[(Math.random() * glyphs.length) | 0], i * size, y * size);
        drops[i] = y * size > host.clientHeight && Math.random() > 0.975 ? 0 : y + 1;
      });
    };
    raf = requestAnimationFrame(frame);

    const hint = document.createElement("div");
    hint.className = "matrix-hint";
    hint.textContent = "press any key or tap to exit";
    host.append(hint);

    const stop = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      cancelAnimationFrame(raf);
      canvas.remove();
      hint.remove();
      window.removeEventListener("keydown", stop, true);
      host.removeEventListener("pointerdown", stop, true);
      resolve();
    };
    // Small delay so the Enter that launched it doesn't close it.
    setTimeout(() => {
      window.addEventListener("keydown", stop, true);
      host.addEventListener("pointerdown", stop, true);
    }, 300);
  });
}

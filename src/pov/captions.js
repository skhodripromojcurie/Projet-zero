import { smooth } from "../animations/curves.js";

export const CAPTION_FONT = "Montserrat";
const LINE = 0.041;

/**
 * Written for a phone: one word at a time with the voice, plain and white, so
 * that the System stays the only thing that glows. Kept clear of the bands
 * covered by TikTok and Instagram (bottom fifth, right edge).
 */
export function drawText(canvas, time, { caption, title, card, note }) {
  const { width: w, height: h } = canvas;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, w, h);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.lineJoin = "round";
  const type = (size, spacing = 0) => {
    ctx.font = `800 ${size * w}px ${CAPTION_FONT}, Arial, sans-serif`;
    ctx.letterSpacing = `${spacing * w}px`;
  };
  const write = (text, x, y, colour, opacity, size) => {
    ctx.globalAlpha = opacity;
    ctx.shadowColor = "rgba(0,0,0,0.9)";
    ctx.shadowBlur = w * 0.034;
    ctx.strokeStyle = "rgba(4,8,14,0.75)";
    ctx.lineWidth = size * w * 0.09;
    ctx.strokeText(text, x, y);
    ctx.shadowBlur = 0;
    ctx.fillStyle = colour;
    ctx.fillText(text, x, y);
    ctx.globalAlpha = 1;
  };
  const centred = (text, y, size, opacity, spacing) => {
    type(size, spacing);
    const x = (w - ctx.measureText(text).width + spacing * w) / 2;
    write(text, x, y * h, "#f4f4f0", opacity, size * 0.5);
  };

  if (caption) {
    const size = 0.064;
    type(size);
    const gap = ctx.measureText(" ").width;
    caption.lines.forEach((words, row) => {
      const widths = words.map((word) => ctx.measureText(word.text).width);
      let x =
        (w - widths.reduce((a, b) => a + b, 0) - gap * (words.length - 1)) / 2;
      const y = (0.72 + (row - (caption.lines.length - 1) / 2) * LINE) * h;
      words.forEach((word, i) => {
        const shown = smooth(word.start - 0.06, word.start + 0.1, time);
        if (shown > 0)
          write(word.text, x, y, "#ffffff", shown * caption.opacity, size);
        x += widths[i] + gap;
      });
    });
  }

  // The first image is already a promise: the hour, over the scream.
  const hour = title ? 1 - smooth(1.8, 2.15, time) : 0;
  if (hour > 0) {
    // As big as the hour of the first episode, or as wide as the picture allows.
    type(0.13, 0.006);
    const wide = ctx.measureText(title[0]).width / w;
    const size = 0.13 * Math.min(1, 0.84 / wide);
    // `title[2]`: higher, when something happens in the middle of the picture.
    const y = title[2] ?? 0.43;
    centred(title[0], y, size, hour, 0.006);
    centred(title[1], y + 0.035, 0.032, hour * 0.8, 0.006);
  }
  // Small and plain: where or when, never how he feels about it.
  if (note) {
    const shown =
      smooth(note.start, note.start + 0.35, time) *
      (1 - smooth(note.end - 0.35, note.end, time));
    if (shown > 0)
      centred(note.text, note.y ?? 0.17, 0.036, shown * 0.85, 0.01);
  }
  // Cut to black, nothing, then two words.
  const { text, start, end, size = 0.057 } = card;
  const opacity =
    smooth(start, start + 0.3, time) * (1 - smooth(end - 0.2, end, time));
  if (opacity > 0) centred(text, 0.5, size, opacity * 0.9, 0.014);
}

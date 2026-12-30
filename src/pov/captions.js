import { smooth } from "../animations/curves.js";
import { CUES, DURATION, captionAt } from "./timeline.js";

/** Few words, one sentence at a time, then the title of the episode. */
export function drawCaptions(canvas, time) {
  const { width: w, height: h } = canvas;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, w, h);
  ctx.textAlign = "center";
  const write = (text, y, size, opacity, spacing = 0) => {
    ctx.font = `${size * w}px "Iowan Old Style", Georgia, "Liberation Serif", serif`;
    ctx.letterSpacing = `${spacing * w}px`;
    ctx.shadowColor = "rgba(0,0,0,0.85)";
    ctx.shadowBlur = w * 0.02;
    ctx.fillStyle = `rgba(244,244,240,${opacity})`;
    ctx.fillText(text, w / 2, y * h);
  };
  const caption = captionAt(time);
  caption?.text.forEach((line, i) =>
    write(line, 0.77 + i * 0.035, 0.05, caption.opacity),
  );
  const start = CUES.end + 0.25;
  const opacity =
    smooth(start, start + 0.4, time) *
    (1 - smooth(DURATION - 0.3, DURATION, time));
  if (opacity > 0) {
    write("PROJET ZÉRO", 0.49, 0.075, opacity, 0.014);
    write("L’ÉVEIL", 0.535, 0.034, opacity * 0.75, 0.016);
  }
}

// Run node app/case-study/signal-sphere.mjs to bake the glass reflections.
// A fixed-view material capture (https://threejs.org/docs/#MeshMatcapMaterial).
// Store light/shade as a translucent layer so CSS owns the pigment and read state.
import sharp from "sharp";
import { fileURLToPath } from "node:url";

const spot = (x, y) => Math.exp(-(x * x + y * y));
// A face-on view with light from the left, 24 degrees above horizontal.
const angle = 24 * Math.PI / 180;
const dx = Math.cos(angle);
const dy = Math.sin(angle);
const size = 128;
const pixels = Buffer.alloc(size * size * 4);
for (let y = 0; y < size; y++) {
  for (let x = 0; x < size; x++) {
    const u = (2 * x + 1) / size - 1;
    const v = (2 * y + 1) / size - 1;
    if (u * u + v * v > 1) continue;
    const z = Math.sqrt(1 - u * u - v * v);
    // Fixed camera. The lamp and its transmitted light share a diagonal.
    const axis = dx * u + dy * v;
    const across = dy * u - dx * v;
    const pane = spot((axis + 0.71) / 0.084, (across / 0.42) ** 2);
    const window = spot(((u + 0.66) / 0.14) ** 2, ((v - 0.15) / 0.22) ** 2);
    const glint = spot((u + 0.38) / 0.105, (v + 0.55) / 0.078);
    const sky = spot((z - 0.61) / 0.10, (u - 0.14) / 0.46) * Math.max(0, -v);
    const caustic = spot((z - 0.62) / 0.16, across / 0.48) * Math.max(0, axis);
    // A lamp above the glass, with a dark strip of room beside it. Keep
    // the reflections local so the reduced image never forms a solid outline.
    const crown = spot((z - 0.34) / 0.17, (u - 0.12) / 0.43) * Math.max(0, -v);
    const flank = spot((z - 0.43) / 0.26, (v - 0.24) / 0.52) * Math.max(0, -u);
    const shade = 0.82 * crown + 0.49 * flank
      + 0.32 * spot((axis - 0.62) / 0.36, across / 0.94);
    const light = Math.min(1, 0.8 * pane + 0.43 * window + 0.95 * glint + 0.42 * sky
      + 0.64 * caustic + 0.17 * (1 - z) ** 3);
    // A narrow cool reflection opposite the lamp and warm light on the side.
    const cool = 0.93 * spot((z - 0.39) / 0.12, (u - 0.25) / 0.38) * Math.max(0, v);
    const warm = 0.66 * spot((z - 0.39) / 0.15, v / 0.34) * Math.max(0, u);
    const alpha = light + (1 - light) * (cool + warm + shade * (1 - cool - warm));
    const i = (y * size + x) * 4;
    for (const [channel, dark] of [9, 18, 41].entries()) {
      const reflected = cool * [106, 222, 255][channel] + warm * [255, 209, 164][channel];
      const color = light * 255 + (1 - light) * (reflected + dark * shade * (1 - cool - warm));
      pixels[i + channel] = Math.round(color / (alpha || 1));
    }
    pixels[i + 3] = Math.round(255 * alpha);
  }
}
await sharp(pixels, { raw: { width: size, height: size, channels: 4 } })
  .png()
  .toFile(fileURLToPath(new URL("./signal-sphere.png", import.meta.url)));

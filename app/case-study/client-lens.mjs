// Run with node app/case-study/client-lens.mjs to refresh the fixed studio reflection.
// Circular adaptation of @liquidglassjs/core's displacement.ts and glass-lens.ts.
// https://github.com/Amir-Abushanab/liquid-glass-js/tree/main/packages/core/src
/*
MIT License

Copyright (c) 2026 Amir Abushanab

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
import sharp from 'sharp';

// Bake a single light map for all badge sizes. Red/green displace the reflection,
// blue encodes signed light. The page supplies the live tint and lettering.
const size = 256;
const pixels = Buffer.alloc(size * size * 3, 128);
const encode = value => Math.round(128 + 127 * Math.max(-1, Math.min(1, value)));
for (let y = 0; y < size; y++) {
  for (let x = 0; x < size; x++) {
    const u = (2 * x + 1) / size - 1;
    const v = (2 * y + 1) / size - 1;
    const depth = 1 - Math.hypot(u, v);
    if (depth < 0 || depth > 0.32) continue;
    const t = 1 - depth / 0.32;
    const bend = 1 - Math.sqrt(1 - t * t);
    const axis = -0.56 * u - 0.83 * v;
    const band = Math.max(0, 1 - depth / 0.058);
    // Light passing through the dome gathers in a crescent inside the far edge.
    const caustic = Math.max(0, -axis) ** 6 * Math.exp(-(((depth - 0.065) / 0.024) ** 2));
    const light = 0.95 * Math.max(0, axis) ** 1.5 - 0.64 * Math.max(0, -axis) ** 1.5;
    const i = (y * size + x) * 3;
    pixels[i] = encode(-u * bend);
    pixels[i + 1] = encode(-v * bend);
    pixels[i + 2] = encode(light * band + 0.32 * caustic);
  }
}
const map = await sharp(pixels, {raw: {width: size, height: size, channels: 3}}).png().toBuffer();
const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 256 256">
  <defs>
    <filter id="lens" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse" x="0" y="0" width="256" height="256">
      <feImage xlink:href="data:image/png;base64,${map.toString('base64')}" width="256" height="256" result="map"/>
      <feDisplacementMap in="SourceGraphic" in2="map" scale="20" xChannelSelector="R" yChannelSelector="G" result="reflection"/>
      <feColorMatrix in="map" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 2 0 -1.004" result="light"/>
      <feColorMatrix in="map" values="0 0 0 0 .09  0 0 0 0 .16  0 0 0 0 .26  0 0 -2 0 1.004" result="shade"/>
      <feMerge><feMergeNode in="reflection"/><feMergeNode in="shade"/><feMergeNode in="light"/></feMerge>
    </filter>
    <radialGradient id="lamp">
      <stop stop-color="white"/>
      <stop offset=".42" stop-color="white" stop-opacity=".92"/>
      <stop offset="1" stop-color="white" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="window" x2="0.25" y2="1">
      <stop stop-color="white" stop-opacity=".44"/>
      <stop offset="1" stop-color="white" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <g filter="url(#lens)">
    <path d="M 8 83 Q 60 -15 176 12 Q 176 54 105 81 Q 39 105 8 83" fill="url(#window)"/>
    <ellipse cx="64" cy="40" rx="32" ry="6" transform="rotate(-37 64 40)" fill="url(#lamp)"/>
    <path d="M22 82 Q40 27 106 17 Q45 35 22 82" fill="white" opacity=".84"/>

  </g>
  <!-- Narrow reflections inside the curved edge, separate from the soft window. -->
  <path d="M18 78 Q34 37 85 17 Q38 40 18 78" fill="white"/>
  <path d="M132 250 Q195 247 231 191 Q198 249 132 250" fill="#d9fbff" opacity=".72"/>
</svg>`;
// Rasterize the static SVG once so mobile browsers need no filter or animation loop.
await sharp(Buffer.from(svg), {density: 144}).png().toFile(new URL('./client-lens.png', import.meta.url).pathname);

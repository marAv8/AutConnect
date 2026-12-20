import { team, type Role } from "./case";
type Point = { x: number; y: number };
type Lane = "left" | "center" | "right";
export type Destination = {
  playing: boolean;
  reading: boolean;
  provider?: Role;
  action: boolean;
  side: Lane;
  lower: boolean;
  client: boolean;
  carousel: boolean;
};
type Flight = Point & {
  entry?: number;
  zone: "upper" | "lower" | "reading" | "rest";
  edge: number;
  strip: number;
};
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

// All coordinates are relative to the reserved strip. Text never participates
// in choosing the destination, including when a tip wraps or disappears.
function layout(row: HTMLElement, target: Destination) {
  const frame = row.parentElement!;
  const box = row.getBoundingClientRect();
  const width = box.width,
    mid = width / 2;
  const rect = (selector: string) => frame.querySelector(selector)?.getBoundingClientRect();
  const dock = rect(".dashboard-utility-controls");
  const panel = rect("[data-screen],[role=dialog]");
  const nav = target.carousel && rect('[aria-label="Previous client"]');
  const navTop = nav ? nav.top - box.top : 0;
  const strip = navTop > 74 ? Math.round(navTop * 0.59) : box.height / 2;
  const bottom = frame.getBoundingClientRect().bottom - box.top;
  const side = target.side === "right" ? 1 : -1;
  const margin = clamp(width * 0.12, 28, 94);
  const obstacles = Array.from(
    frame.querySelectorAll(
      panel
        ? "[role=dialog],[data-screen]"
        : ".provider-orbit-node,.provider-action-hit-target,.client-orbit-center-hit-target,[role=menu],.dashboard-inbox-menu,#provider-dashboard-more-menu,.dashboard-utility-controls",
    ),
  )
    .map((el) => el.getBoundingClientRect())
    .filter((r) => r.width && r.height);
  const free = (x: number, y: number, w: number, h: number, pad = 4) =>
    x - w / 2 >= 3 &&
    x + w / 2 <= width - 3 &&
    y - h / 2 >= 0 &&
    y + h / 2 < bottom &&
    !obstacles.some(
      (r) =>
        r.left - box.left < x + w / 2 + pad &&
        r.right - box.left > x - w / 2 - pad &&
        r.top - box.top < y + h / 2 + pad &&
        r.bottom - box.top > y - h / 2 - pad,
    );
  const providers = Array.from(frame.querySelectorAll(".provider-orbit-node"));
  const providerNode = (role: Role) =>
    providers.find((n) => n.textContent?.trim().startsWith(team[role].name.split(" ")[0]));
  const badge = target.provider
    ? providerNode(target.provider)?.getBoundingClientRect()
    : target.client
      ? rect(".client-orbit-center-hit-target")
      : undefined;
  const kit = providerNode("SpeechPathologist")?.getBoundingClientRect();
  const dockTop = (dock?.top ?? box.bottom) - box.top;
  // One resting place for the entire orbit. Only the caption follows the badge.
  const home = target.carousel && !panel && !target.lower && (!!badge || target.side === "center");
  const upper: Flight = {
    x: home ? mid : side < 0 ? margin : width - margin,
    y: home && nav ? navTop - 10 : strip,
    zone: "upper",
    strip,
    edge: bottom + 25,
  };
  const lower = (x: number, y: number): Flight | undefined => {
    if (!free(x, y, 44, 44)) return;
    // Start below an empty lane, then curve in once clear of the utilities.
    const sign = x <= mid ? -1 : 1;
    const lane = mid + sign * clamp((dock?.width ?? 156) / 2 + 33, 113, mid - 26);
    const entry = free(x, (bottom + y) / 2, 44, bottom - y - 2) ? x : lane;
    if (entry !== x && !free(lane, (bottom + y) / 2, 44, bottom - y - 2)) return;
    return { ...upper, x, y, entry, zone: "lower" };
  };
  function destination(): Flight {
    if (target.playing) {
      // Short landscape sheets share the identity row. Park there throughout
      // playback so inserting and removing a sheet cannot shift the light.
      const header = window.matchMedia("(max-height: 490px) and (min-width: 670px)").matches
        ? rect(".dashboard-client-list-control")
        : null;
      const y = header ? header.top + header.height / 2 - box.top : box.height / 2;
      return { ...upper, x: mid, y, zone: "rest" };
    }
    // Approach the reading edge from above, independent of the caption's size.
    if (target.reading && panel) {
      const clearance = panel.top - box.top;
      if (clearance >= 66 && box.height >= 52) {
        const x = clamp(panel.left + panel.width / 2 - box.left, 28, width - 28);
        return {
          ...upper,
          x,
          y: Math.min(clearance - 22, Math.max(54, clearance - 36)),
          zone: "reading",
        };
      }
    }
    if (target.lower && dock && dock.width) {
      // Share More's anchor. On short phones the only horizontal text lane
      // is the narrow gap between Kit and the dock.
      const top = panel ? bottom : dockTop;
      const offset = clamp(Math.max(dock.width / 2 + 32, 116), 100, mid - 29);
      const tight = kit && mid - offset < 160 && kit.bottom - box.top > top - 64;
      for (const y of [
        tight ? (kit.bottom - box.top + top) / 2 : top - 40,
        top - 40,
        bottom - 34,
      ]) {
        const dest = lower(mid - offset, y);
        if (dest) return dest;
      }
    }
    return upper;
  }
  return {
    box,
    width,
    mid,
    strip,
    navTop,
    free,
    kit,
    dockTop,
    badge,
    center: rect(".client-orbit-center-hit-target"),
    point: destination(),
    target,
    home,
  };
}

type Geometry = ReturnType<typeof layout>;
function caption(label: HTMLElement, g: Geometry, p: Flight) {
  const { width, mid, free, navTop, strip } = g;
  const right = p.x < mid;
  const compact = p.zone === "lower" && g.dockTop - p.y < 54;
  label.style.lineHeight = compact ? "1.1" : "";
  label.style.fontSize = compact && width <= 360 ? "12px" : "";
  function tryAt(x: number, y: number, w: number, align: "center" | "start" | "end") {
    if (w < 82) return false;
    label.style.maxWidth = Math.min(w, 390) + "px";
    const size = label.offsetWidth,
      h = label.offsetHeight;
    const center =
      align === "center"
        ? clamp(x, 8 + size / 2, width - 8 - size / 2)
        : x + ((align === "start" ? 1 : -1) * size) / 2;
    if (
      (g.target.carousel &&
        Math.abs(mid - center) < size / 2 + 26 &&
        Math.abs(navTop + 22 - y) < h / 2 + 13) ||
      !free(center, y, size, h, p.zone === "lower" ? 0 : 2) ||
      (Math.abs(center - p.x) < size / 2 + 23 && Math.abs(y - p.y) < h / 2 + 17)
    )
      return false;
    label.style.left = center + "px";
    label.style.top = y + "px";
    label.style.textAlign = align;
    return true;
  }
  if (p.zone === "reading") {
    // Fit two short lines even in the compact gap above a full-height sheet.
    label.style.maxWidth = Math.min(width - 24, 388) + "px";
    label.style.textAlign = "center";
    label.style.left = p.x + "px";
    label.style.top = Math.max(label.offsetHeight / 2, p.y - 39) + "px";
    return;
  }
  if (g.home && g.badge) {
    const badge = g.badge;
    if (width <= 360) label.style.fontSize = "12px";
    const x = badge.left - g.box.left + badge.width / 2;
    const top = badge.top - g.box.top;
    const bottom = top + badge.height;
    const below = !g.target.client && badge.top > (g.center?.top ?? Infinity);
    // Keep the caption on the outward side of the hovered badge. On short
    // screens the counter or dock can occupy that space, so try its sides.
    for (const w of [g.target.action && below ? 102 : 174, 115, 96]) {
      label.style.maxWidth = w + "px";
      const h = label.offsetHeight;
      for (const gap of [10, 5, 2]) {
        const y = below ? bottom + gap + h / 2 : top - gap - h / 2;
        if (tryAt(x, y, w, "center")) return;
      }
      for (const sign of [x < mid ? -1 : 1, x < mid ? 1 : -1]) {
        const edge = x + sign * (badge.width / 2 + 10);
        for (const y of [top + badge.height / 2, below ? bottom - 4 : top + 4]) {
          if (
            tryAt(
              edge,
              y,
              Math.min(w, sign < 0 ? edge - 8 : width - edge - 8),
              sign < 0 ? "end" : "start",
            )
          )
            return;
        }
      }
    }
    if (tryAt(mid, p.y - 32, width - 16, "center")) return;
  }
  if (g.target.lower && p.zone === "lower") {
    if (
      tryAt(p.x + 24, p.y, Math.min(264, width - p.x - 32), "start") ||
      tryAt(p.x - 24, p.y, Math.min(224, p.x - 32), "end")
    )
      return;
  }
  if (g.home) {
    if (tryAt(mid, Math.min(strip, p.y - 36), width - 22, "center")) return;
    if (tryAt(mid, p.y - 34, width - 14, "center")) return;
  }
  if (p.zone === "lower") {
    if (tryAt(p.x, p.y - 51, Math.min(width - 20, 220), "center")) return;
    // Narrow columns beside the team leave the middle of the carousel clear.
    if (
      tryAt(
        p.x + (right ? -1 : 1) * 23,
        p.y,
        right ? p.x - 32 : width - p.x - 32,
        right ? "end" : "start",
      )
    )
      return;
  }
  const start = right ? p.x + 24 : p.x - 24;
  if (tryAt(start, p.y, right ? width - start - 8 : start - 8, right ? "start" : "end")) return;
  if (tryAt(p.x, strip, width - 16, "center")) return;
  // The reserved strip is always available, including in short landscape sheets.
  label.style.maxWidth = Math.max(80, width - 58) + "px";
  label.style.left = mid + (right ? 21 : -21) + "px";
  label.style.top = strip + "px";
  label.style.textAlign = "center";
}

const transform = (p: Point) => "translate3d(" + p.x + "px," + p.y + "px,0)";
// Round the turns in an open lane. Sample by distance so the orb does not
// speed up along the long side of the curve or pause at a waypoint.
function route(points: Point[], radius = 38) {
  const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
  const mix = (a: Point, b: Point, t: number) => ({
    x: a.x * (1 - t) + b.x * t,
    y: a.y * (1 - t) + b.y * t,
  });
  const samples = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1],
      b = points[i],
      c = points[i + 1];
    const start = mix(b, a, Math.min(0.48, radius / Math.max(1, distance(a, b))));
    const end = mix(b, c, Math.min(0.48, radius / Math.max(1, distance(b, c))));
    for (let j = 0; j <= 12; j++) {
      const t = j / 12;
      samples.push(mix(mix(start, b, t), mix(b, end, t), t));
    }
  }
  samples.push(points[points.length - 1]);
  const lengths = [0];
  for (let i = 1; i < samples.length; i++)
    lengths.push(lengths[i - 1] + distance(samples[i - 1], samples[i]));
  const length = lengths[lengths.length - 1];
  let i = 1;
  return Array.from({ length: 61 }, (_, step) => {
    const d = (length * step) / 60;
    while (i < samples.length - 1 && lengths[i] < d) i++;
    return mix(
      samples[i - 1],
      samples[i],
      (d - lengths[i - 1]) / Math.max(0.0001, lengths[i] - lengths[i - 1]),
    );
  });
}

function clearRoute(g: Geometry, from: Point, p: Point) {
  const band = Math.min(g.strip, from.y, p.y);
  const dx = p.x - from.x;
  const dy = p.y - from.y;
  // A lower flight stays in the open space under the badges.
  if (g.point.zone === "lower") {
    const y = Math.min(g.dockTop - 25, Math.max(from.y, p.y) + 12);
    for (const via of [
      [{ x: from.x + dx * 0.48, y }],
      [
        { x: from.x, y },
        { x: p.x, y },
      ],
      [],
    ]) {
      const path = route([from, ...via, p]);
      if (path.every((q) => g.free(q.x, q.y, 44, 44, 0))) return path;
    }
    return null;
  }
  const options = [
    [
      {
        x: from.x + dx * 0.5,
        y: Math.max(23, from.y + dy * 0.5 - Math.min(18, Math.abs(dx) * 0.18)),
      },
    ],
    [
      { x: from.x + dx * 0.32, y: g.navTop - 12 },
      { x: from.x + dx * 0.68, y: g.navTop - 12 },
    ],
    [
      { x: from.x, y: Math.min(from.y, p.y) },
      { x: p.x, y: Math.min(from.y, p.y) },
    ],
    [
      { x: from.x, y: band },
      { x: p.x, y: band },
    ],
    [{ x: p.x, y: from.y }],
    [{ x: from.x, y: p.y }],
  ];
  for (const corners of options) {
    const line = route([from, ...corners, p]);
    if (
      line.every(
        ({ x, y }) =>
          g.free(x, y, 44, 44, 0) &&
          !(g.navTop && Math.abs(x - g.mid) < 39 && Math.abs(y - g.navTop - 22) < 22),
      )
    )
      return line;
  }
  return null;
}
// Read the interpolated position before canceling an interrupted flight.
export function guideMotion(row: HTMLElement, orb: HTMLElement, label: HTMLElement) {
  let previous: Flight | undefined, flight: Animation | undefined;
  let timer = 0,
    lastSize = "",
    lastOrigin: Point | undefined;
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  function move(g: Geometry, p: Flight) {
    const last = previous;
    const size = [window.innerWidth, window.innerHeight].join("/");
    const origin = { x: g.box.left, y: g.box.top };
    const priorOrigin = lastOrigin ?? origin;
    lastOrigin = origin;
    const resized = !!lastSize && size !== lastSize;
    lastSize = size;
    const current = orb.getBoundingClientRect();
    const opacity = Number(getComputedStyle(orb).opacity);
    const from = {
      x: current.left + current.width / 2 - g.box.left + priorOrigin.x - origin.x,
      y: current.top + current.height / 2 - g.box.top + priorOrigin.y - origin.y,
    };
    if (
      !media.matches &&
      !resized &&
      last &&
      last.zone === p.zone &&
      priorOrigin.x === origin.x &&
      priorOrigin.y === origin.y &&
      last.x === p.x &&
      last.y === p.y &&
      flight?.playState === "running"
    ) {
      return Math.max(0, Number(flight.effect?.getTiming().duration) - Number(flight.currentTime));
    }
    previous = p;
    flight?.cancel();
    orb.style.transform = transform(p);
    row.dataset.zone = p.zone;
    if (g.target.playing || resized || media.matches || (!last && p.zone !== "lower")) return 0;
    // Panels appear beneath the light. Follow through from the currently
    // visible position instead of fading out when a new sheet covers the path.
    if (p.zone === "reading" || last?.zone === "reading") {
      const distance = Math.hypot(p.x - from.x, p.y - from.y);
      if (distance < 2) return 0;
      const duration = clamp(390 + distance * 1.05, 440, 890);
      const bend = {
        x: from.x + (p.x - from.x) * 0.52 + Math.min(14, distance * 0.08),
        y: from.y + (p.y - from.y) * 0.55,
      };
      flight = orb.animate(
        route([from, bend, p], 80).map((pos) => ({ transform: transform(pos) })),
        { duration, easing: "cubic-bezier(.33,.02,.18,1)" },
      );
      return duration;
    }
    // During a quick retarget, the previous destination can already be below
    // the orbit while the light itself is still fading out at the top.
    const inLowerLane = last?.zone === "lower" && (!g.kit || from.y >= g.kit.top - g.box.top - 30);
    const rises = p.zone === "lower" && !inLowerLane;
    const leaves = inLowerLane && p.zone !== "lower";
    const distance = Math.hypot(p.x - from.x, p.y - from.y);
    if (distance < 2 && !rises) return 0;
    let frames: Keyframe[];
    const duration = rises || leaves ? 760 : clamp(360 + distance * 1.2, 410, 900);
    const line = !rises && !leaves ? clearRoute(g, from, p) : null;
    if (!line) {
      // Leave the old lane before rising through clear space beside the dock.
      const start = rises ? { x: p.entry ?? p.x, y: p.edge } : { x: p.x, y: p.y - 13 };
      frames = [
        { transform: transform(from), opacity: last ? opacity : 0, offset: 0 },
        {
          transform: transform({ x: from.x, y: from.y + (last?.zone === "lower" ? 1 : -3) }),
          opacity: 0,
          offset: 0.18,
        },
        ...route([start, { x: start.x, y: p.y }, p], 12).map((pos, i) => {
          const t = i / 60;
          return {
            transform: transform(pos),
            opacity: Math.min(1, t * 2),
            offset: 0.19 + 0.81 * (1 - Math.pow(1 - t, 0.48)),
          };
        }),
      ];
    } else {
      frames = line.map((pos) => ({ transform: transform(pos) }));
    }
    if (opacity < 1 && line) {
      frames.forEach((f, i) => {
        f.opacity = opacity + (1 - opacity) * Math.min(1, i / 18);
      });
    }
    flight = orb.animate(frames, {
      duration,
      easing: !line ? "linear" : "cubic-bezier(.38,.04,.24,1)",
    });
    return duration;
  }
  function update(target: Destination, lit: boolean, recall: boolean) {
    window.clearTimeout(timer);
    const g = layout(row, target);
    let p = g.point;
    if (recall && previous) {
      const r = orb.getBoundingClientRect();
      p = { ...previous, x: r.left + 22 - g.box.left, y: r.top + 22 - g.box.top };
    }
    // Keep the utility light still when crossing the gaps in the dock.
    if (
      !lit &&
      g.home &&
      previous?.zone === "lower" &&
      !recall &&
      !media.matches &&
      lastSize === [window.innerWidth, window.innerHeight].join("/")
    ) {
      timer = window.setTimeout(() => move(g, p), 300);
      return;
    }
    const duration = move(g, p);
    if (lit) caption(label, g, p);
    row.style.setProperty("--arrival", duration + "ms");
  }
  return {
    update,
    stop() {
      window.clearTimeout(timer);
      flight?.cancel();
    },
  };
}

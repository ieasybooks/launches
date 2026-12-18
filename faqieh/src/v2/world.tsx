import React from "react";

// A small 3D world in CSS: objects placed in space and one camera that moves through it, so a scene is one
// continuous shot instead of cuts and fades. Units are px; +z comes toward the viewer, the camera looks down -z.

/** The camera looks at the target (x, y, z) and shows it at scale `s` (1 = world size), turned by rx/ry/rz (degrees)
 *  around that target: whatever the camera looks at stays exactly centred however it turns. */
export type Pose = { x: number; y: number; z: number; s: number; rx: number; ry: number; rz: number; focus: number };
export const POSE0: Pose = { x: 0, y: 0, z: 0, s: 1, rx: 0, ry: 0, rz: 0, focus: 0 };
const KEYS = Object.keys(POSE0) as (keyof Pose)[];

/** Monotone cubic interpolation (Fritsch–Carlson) of one value over the keys: the curve passes through every key
 *  with continuous velocity and never overshoots. Velocity is zero at the first and last key and at holds. */
const monotone = (ts: number[], ys: number[], holds: boolean[]) => {
  const n = ts.length;
  const delta = ts.slice(0, -1).map((t, i) => (ys[i + 1] - ys[i]) / (ts[i + 1] - t));
  const m = ys.map((_, i) => {
    if (i === 0 || i === n - 1 || holds[i]) return 0;
    const a = delta[i - 1];
    const b = delta[i];
    return a * b <= 0 ? 0 : (a + b) / 2;
  });
  for (let i = 0; i < n - 1; i++) {
    if (delta[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / delta[i];
    const b = m[i + 1] / delta[i];
    const s = a * a + b * b;
    if (s > 9) {
      const k = 3 / Math.sqrt(s);
      m[i] = k * a * delta[i];
      m[i + 1] = k * b * delta[i];
    }
  }
  return (t: number) => {
    if (t <= ts[0]) return ys[0];
    if (t >= ts[n - 1]) return ys[n - 1];
    let i = 0;
    while (t > ts[i + 1]) i++;
    const h = ts[i + 1] - ts[i];
    const s = (t - ts[i]) / h;
    const s2 = s * s;
    const s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * ys[i] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * ys[i + 1] + (s3 - s2) * h * m[i + 1];
  };
};

/** Minimum-jerk progress 0→1: leaves rest and comes to rest with no jolt at either end. */
export const settle = (x: number) => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * k * (10 - 15 * k + 6 * k * k);
};

/** A camera path through poses at times. A key can change only what it names; `hold` stops the camera there. */
export const path = (keys: { t: number; pose: Partial<Pose>; hold?: boolean }[]) => {
  const poses: Pose[] = [];
  keys.forEach((k, i) => poses.push({ ...(i ? poses[i - 1] : POSE0), ...k.pose }));
  const ts = keys.map((k) => k.t);
  const holds = keys.map((k) => !!k.hold);
  // zoom is interpolated in log space, so pushing in and pulling out feel even at every scale
  const curves = Object.fromEntries(
    KEYS.map((key) => [key, key === "s" ? monotone(ts, poses.map((p) => Math.log(p.s)), holds) : monotone(ts, poses.map((p) => p[key]), holds)]),
  ) as Record<keyof Pose, (t: number) => number>;
  return (t: number): Pose => Object.fromEntries(KEYS.map((key) => [key, key === "s" ? Math.exp(curves.s(t)) : curves[key](t)])) as Pose;
};

/** Blur (px) for something at depth z when the camera focuses at `focus`: a gentle depth of field. */
export const dof = (z: number, focus: number, strength = 0.012, max = 14) => Math.min(max, Math.abs(z - focus) * strength);

/** The world, seen by `cam`. `f` is the lens (CSS perspective, px). Children are placed with <Obj>.
 *
 *  Objects are not put in one shared 3D context: Chrome would sort them against each other and split any plane that
 *  crosses another's depth, and a split live page loses its pieces (half a search page went missing mid-shot).
 *  Instead each object carries the whole camera transform itself, under one perspective, and objects are drawn in
 *  the order they are given: list them back to front. */
type Lens = { cam: Pose; W: number; H: number; f: number; mirror: boolean };
const LensCtx = React.createContext<Lens | null>(null);

/** `mirror` shows the whole world left to right reversed, every object in it still the right way round: a scene laid
 *  out for a right-to-left page plays as its mirror image for the same page in a left-to-right language. */
export const World: React.FC<{ cam: Pose; W: number; H: number; f?: number; children: React.ReactNode; style?: React.CSSProperties; mirror?: boolean }> = ({ cam, W, H, f = 1800, children, style, mirror = false }) => (
  <div style={{ position: "absolute", inset: 0, overflow: "hidden", perspective: f, perspectiveOrigin: "50% 50%", ...(mirror ? { transform: "scaleX(-1)" } : {}), ...style }}>
    <LensCtx.Provider value={{ cam, W, H, f, mirror }}>{children}</LensCtx.Provider>
  </div>
);

const body = (blur: number | undefined, children: React.ReactNode) =>
  blur !== undefined ? <div style={{ position: "absolute", inset: 0, filter: `blur(${Math.max(0, blur).toFixed(2)}px)` }}>{children}</div> : children;

/** Something in the world, `w`×`h`, centred at (x, y, z) and turned by rx/ry/rz (degrees). A `blur` prop keeps its
 *  filter on even at 0, so focus changes never pop; the filter is on an inner element in the object's own plane
 *  (on the 3D-transformed element itself, Chrome can clip the filtered surface as the object turns). */
export const Obj: React.FC<{
  x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; s?: number;
  w: number; h: number; opacity?: number; blur?: number; flat?: boolean; style?: React.CSSProperties; children?: React.ReactNode;
}> = ({ x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, w, h, opacity = 1, blur, style, children }) => {
  const lens = React.useContext(LensCtx);
  if (!lens) throw new Error("Obj outside World");
  if (opacity <= 0.001) return null;
  const { cam, W, H, f, mirror } = lens;
  // the target to the origin, turned around it, then brought toward the lens until it appears at scale s
  const camera = `translateZ(${f - f / cam.s}px) rotateZ(${-cam.rz}deg) rotateX(${-cam.rx}deg) rotateY(${-cam.ry}deg) translate3d(${-cam.x}px, ${-cam.y}px, ${-cam.z}px)`;
  return (
    <div
      style={{
        position: "absolute", left: W / 2 - w / 2, top: H / 2 - h / 2, width: w, height: h, opacity, transformOrigin: `${w / 2}px ${h / 2}px`,
        transform: `${camera} translate3d(${x}px, ${y}px, ${z}px) rotateZ(${rz}deg) rotateY(${ry}deg) rotateX(${rx}deg) scale(${s})`,
        ...style,
      }}
    >
      {mirror ? <div style={{ position: "absolute", inset: 0, transform: "scaleX(-1)" }}>{body(blur, children)}</div> : body(blur, children)}
    </div>
  );
};

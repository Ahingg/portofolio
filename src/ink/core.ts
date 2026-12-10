/**
 * The brush engine behind every hand-drawn mark on the site: bristle paint,
 * graphite, a broad nib, splatter, petals. Plain canvas 2D, no dependencies.
 * Ported from the ink mock (claude.ai artifact) so the look stays identical.
 */

export type Pt = { x: number; y: number };
export type Ctx = CanvasRenderingContext2D;
export type Bristle = { o: number; w: number; a: number; load: number; dec: number };
/** A deferred graphite segment: kind, from, to, dab size, alpha. */
export type Seg = ["s" | "g", Pt, Pt, number, number];

let seed = (Date.now() % 2147483646) + 1;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const ease = (t: number) => t * t * (3 - 2 * t);
/** interpolate(x, [in0, in1], [out0, out1]), clamped, with optional easing. */
export const interpolate = (
    x: number,
    [a, b]: [number, number],
    [c, d]: [number, number],
    e?: (t: number) => number,
) => {
    let t = clamp((x - a) / (b - a), 0, 1);
    if (e) t = e(t);
    return c + (d - c) * t;
};

export const reducedMotion = () =>
    typeof matchMedia !== "undefined" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---- Colours come from CSS variables, resolved through a hidden probe so
        light-dark() and theme switches are honoured. ---- */
let probe: HTMLElement | null = null;
const css = (v: string) => {
    if (!probe) {
        probe = document.createElement("i");
        probe.style.display = "none";
        document.body.appendChild(probe);
    }
    probe.style.color = `var(${v})`;
    return getComputedStyle(probe).color;
};
export type Palette = { ink: string; red: string; paint: string; name: string; sink: string; sred: string };
export const C: Palette = { ink: "", red: "", paint: "", name: "", sink: "", sred: "" };
export function readColors() {
    C.ink = css("--c-ink");
    C.red = css("--c-red");
    C.paint = css("--c-paint");
    C.name = css("--c-name");
    C.sink = css("--c-sink");
    C.sred = css("--c-sred");
    return C;
}

/** Size a canvas to its CSS box at device pixel ratio. */
export function fit(cv: HTMLCanvasElement): [Ctx, number, number] {
    const r = devicePixelRatio || 1,
        W = cv.clientWidth,
        H = cv.clientHeight;
    cv.width = Math.round(W * r);
    cv.height = Math.round(H * r);
    const c = cv.getContext("2d")!;
    c.setTransform(r, 0, 0, r, 0, 0);
    return [c, W, H];
}

const stamps: Record<string, HTMLCanvasElement> = {};
export const clearStamps = () => {
    for (const k in stamps) delete stamps[k];
};
function stamp(color: string) {
    if (stamps[color]) return stamps[color];
    const s = document.createElement("canvas");
    s.width = s.height = 18;
    const x = s.getContext("2d")!;
    x.fillStyle = color;
    for (let i = 0; i < 70; i++) {
        const a = rnd() * 6.283,
            r = Math.sqrt(rnd()) * 8;
        x.globalAlpha = 0.15 + rnd() * 0.7;
        x.fillRect(9 + Math.cos(a) * r, 9 + Math.sin(a) * r, rnd() < 0.3 ? 1.6 : 1, 1);
    }
    return (stamps[color] = s);
}

export function bristles(n: number, load: number): Bristle[] {
    const b: Bristle[] = [];
    for (let i = 0; i < n; i++)
        b.push({
            o: rnd() - 0.5,
            w: 0.6 + rnd() * 1.4,
            a: 0.55 + rnd() * 0.45,
            load: load * (0.75 + rnd() * 0.25),
            dec: 0.002 + rnd() * 0.008,
        });
    return b;
}

/** Draw points i0..i1-1 of pts as continuous bristle paths; total>0 tapers the ends. */
export function paintRun(c: Ctx, pts: Pt[], i0: number, i1: number, br: Bristle[], width: number, color: string, total: number) {
    if (i1 <= i0) return;
    c.strokeStyle = color;
    c.lineCap = "round";
    c.lineJoin = "round";
    const lw = (width / br.length) * 2.4;
    const at = (k: number, b: Bristle) => {
        const p = pts[k],
            q = pts[Math.min(k + 1, pts.length - 1)],
            o = pts[Math.max(k - 1, 0)],
            dx = q.x - o.x,
            dy = q.y - o.y,
            l = Math.hypot(dx, dy) || 1;
        const f = total ? Math.min(1, k / (total * 0.06) + 0.25, (total - k) / (total * 0.1) + 0.15) : 1,
            w = width * f * (1 + Math.sin(k * 0.21 + b.o * 9) * 0.05);
        return { x: p.x - (dy / l) * b.o * w, y: p.y + (dx / l) * b.o * w };
    };
    for (const b of br) {
        c.globalAlpha = b.a;
        c.lineWidth = lw * b.w;
        let on = false;
        c.beginPath();
        for (let k = i0 - 1; k < i1; k++) {
            const seg = k > 0 ? Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y) : 0;
            b.load -= (b.dec * seg) / 30;
            const dryGap = b.load <= 0 || rnd() > b.load + 0.55;
            const q = at(Math.max(k, 0), b);
            if (dryGap) {
                on = false;
                continue;
            }
            if (!on) {
                c.moveTo(q.x, q.y);
                on = true;
            } else c.lineTo(q.x, q.y);
        }
        c.stroke();
    }
    c.globalAlpha = 1;
}
export const paintSeg = (c: Ctx, p0: Pt, p1: Pt, br: Bristle[], width: number, color: string) =>
    paintRun(c, [p0, p1], 1, 2, br, width, color, 0);

export function graphiteSeg(c: Ctx, p0: Pt, p1: Pt, size: number, color: string, alpha: number) {
    const s = stamp(color),
        l = Math.hypot(p1.x - p0.x, p1.y - p0.y),
        n = Math.max(1, Math.ceil(l / 1.6));
    for (let i = 0; i < n; i++) {
        const t = i / n;
        c.globalAlpha = alpha * (0.5 + rnd() * 0.5);
        c.drawImage(s, p0.x + (p1.x - p0.x) * t - size / 2 + (rnd() - 0.5), p0.y + (p1.y - p0.y) * t - size / 2 + (rnd() - 0.5), size, size);
    }
    c.globalAlpha = 1;
}

export function nibSeg(c: Ctx, p0: Pt, p1: Pt, w: number, color: string) {
    const nib = -Math.PI / 4,
        ex = (Math.cos(nib) * w) / 2,
        ey = (Math.sin(nib) * w) / 2;
    c.globalAlpha = 0.95;
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(p0.x - ex, p0.y - ey);
    c.lineTo(p0.x + ex, p0.y + ey);
    c.lineTo(p1.x + ex, p1.y + ey);
    c.lineTo(p1.x - ex, p1.y - ey);
    c.closePath();
    c.fill();
    c.globalAlpha = 1;
}

export function splat(c: Ctx, x: number, y: number, r: number, color: string, dir: number) {
    c.fillStyle = color;
    for (let i = 0; i < 18; i++) {
        const a = dir + (rnd() - 0.5) * 2.2,
            d = r * (0.3 + rnd() * 2.4),
            s = r * (0.05 + rnd() * 0.22) * (1 - d / (r * 3));
        if (s < 0.6) continue;
        const px = x + Math.cos(a) * d,
            py = y + Math.sin(a) * d;
        c.globalAlpha = 0.85;
        c.beginPath();
        c.ellipse(px, py, s * (1 + rnd() * 1.5), s, a, 0, 6.283);
        c.fill();
    }
    c.globalAlpha = 1;
}

/** Smooth a few control points into a dense list of points. */
export function trace(pts: Pt[], step: number): Pt[] {
    const out: Pt[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i],
            b = pts[i + 1],
            l = Math.hypot(b.x - a.x, b.y - a.y),
            n = Math.max(2, Math.ceil(l / step));
        for (let k = 0; k < n; k++) {
            const t = k / n,
                e = t * t * (3 - 2 * t);
            out.push({
                x: a.x + (b.x - a.x) * t + Math.sin(t * 3.1 + i) * step * 0.6,
                y: a.y + (b.y - a.y) * (i % 2 ? t : e) + (rnd() - 0.5) * step * 0.4,
            });
        }
    }
    out.push(pts[pts.length - 1]);
    return out;
}

/** A petal outline: base at c, pointing along ang, length L, half-width w, notch at the tip. */
export function petalPts(cx: number, cy: number, ang: number, L: number, w: number): Pt[] {
    const ca = Math.cos(ang),
        sa = Math.sin(ang),
        out: Pt[] = [],
        P = (u: number, v: number) => ({ x: cx + u * ca - v * sa, y: cy + u * sa + v * ca });
    const half = (t: number) => w * Math.sin(Math.PI * Math.pow(t, 0.8)) * (1 - 0.25 * t) + (rnd() - 0.5) * w * 0.06;
    for (let t = 0; t <= 0.97; t += 0.06) out.push(P(L * t, half(t)));
    out.push(P(L * 0.9, 0));
    for (let t = 0.97; t >= 0; t -= 0.06) out.push(P(L * t, -half(t)));
    out.push(P(0, 0));
    return out;
}

/**
 * A graphite flower: petal outlines, veins, a scribbled centre, a stem and a
 * few loose petals. Every segment is checked against `near` (the letters) and
 * `edge` (distance to the frame) so nothing is drawn over the name or clipped.
 */
export function flowerSegs(
    out: Seg[],
    cx: number,
    cy: number,
    R: number,
    near: (x: number, y: number, g: number) => boolean,
    edge: (x: number, y: number) => number,
    mg: number,
) {
    const n = 5 + Math.floor(rnd() * 2),
        a0 = rnd() * 6.283,
        segs: Seg[] = [],
        ok = (p: Pt) => !near(p.x, p.y, 4) && edge(p.x, p.y) > 3;
    const line = (pts: Pt[], sz: number, al: number) => {
        for (let i = 1; i < pts.length; i++) if (ok(pts[i]) && ok(pts[i - 1])) segs.push(["s", pts[i - 1], pts[i], sz, al]);
    };
    for (let k = 0; k < n; k++) {
        const a = a0 + (k * 6.283) / n + (rnd() - 0.5) * 0.25,
            L = R * (0.85 + rnd() * 0.3),
            w = R * (0.36 + rnd() * 0.1);
        const pts = petalPts(cx, cy, a, L, w);
        if (pts.some((p) => !ok(p))) continue;
        line(pts, 2.8, 0.75);
        if (rnd() < 0.8) line(petalPts(cx, cy, a + (rnd() - 0.5) * 0.08, L * (0.96 + rnd() * 0.06), w * 0.95), 1.6, 0.25);
        const v: Pt[] = [];
        for (let t = 0.1; t <= 0.7; t += 0.1) v.push({ x: cx + Math.cos(a) * L * t, y: cy + Math.sin(a) * L * t });
        line(v, 1.5, 0.3);
    }
    const c: Pt[] = [];
    for (let t = 0; t < 6.283 * 2.2; t += 0.35) {
        const r = R * 0.04 + t * R * 0.012;
        c.push({ x: cx + Math.cos(t) * r, y: cy + Math.sin(t) * r });
    }
    line(c, 2.4, 0.7);
    let x = cx,
        y = cy,
        a = Math.PI / 2 + (rnd() - 0.5) * 0.9;
    const bend = (rnd() - 0.5) * 0.03,
        st: Pt[] = [{ x, y }];
    for (let k = 0; k < (R * 2.4) / 3; k++) {
        a += bend + (rnd() - 0.5) * 0.08;
        x += Math.cos(a) * 3;
        y += Math.sin(a) * 3;
        if (near(x, y, 6) || edge(x, y) < mg * 0.5) break;
        st.push({ x, y });
    }
    if (st.length > R / 3) line(st.slice(Math.round(R / 3)), 2, 0.5);
    for (let i = 0; i < 3; i++) {
        const d = R * (1.4 + rnd() * 1.2),
            b = rnd() * 6.283;
        const pts = petalPts(cx + Math.cos(b) * d, cy + Math.sin(b) * d, rnd() * 6.283, R * 0.5, R * 0.2);
        if (pts.every(ok)) line(pts, 1.8, 0.45);
    }
    out.push(...segs);
    return segs.length;
}

/** Red paint swash across a canvas: flat, ragged ends, spatter on both sides. */
export function swash(cv: HTMLCanvasElement, color: string) {
    const [c, W, H] = fit(cv);
    if (!W) return;
    const y0 = H * 0.5,
        pts = trace(
            [
                { x: W * 0.04, y: y0 + H * 0.03 },
                { x: W * 0.5, y: y0 - H * 0.02 },
                { x: W * 0.96, y: y0 + H * 0.02 },
            ],
            5,
        ).map((p) => ({ x: p.x, y: y0 + (p.y - y0) * 0.35 }));
    paintRun(c, pts, 1, pts.length, bristles(46, 1.2), H * 0.66, color, pts.length);
    splat(c, W * 0.03, y0, H * 0.12, color, Math.PI);
    splat(c, W * 0.97, y0, H * 0.12, color, 0);
    grain(c, W, H, 60, 0.5);
}

/** Knock out random speckles so paint reads as dry and grainy. */
export function grain(c: Ctx, W: number, H: number, per: number, alpha: number) {
    c.globalCompositeOperation = "destination-out";
    for (let i = 0; i < (W * H) / per; i++) {
        c.globalAlpha = rnd() * alpha;
        c.fillRect(rnd() * W, rnd() * H, 1.2, 1.2);
    }
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
}

/** Back-and-forth red scribble, like a marker filling an area fast. */
export function zigzag(cv: HTMLCanvasElement) {
    const [c, W, H] = fit(cv);
    if (!W) return;
    for (let pass = 0; pass < 2; pass++) {
        let prev = { x: W * 0.04, y: H * (0.2 + rnd() * 0.2) },
            up = true;
        const br = bristles(8, 3);
        for (let x = W * 0.04; x < W * 0.96; x += W * (0.025 + rnd() * 0.03)) {
            const p = { x: x + (rnd() - 0.5) * 10, y: up ? H * (0.04 + rnd() * 0.15) : H * (0.8 + rnd() * 0.18) };
            paintSeg(c, prev, p, br, 9 + pass * 4, C.paint);
            prev = p;
            up = !up;
        }
    }
    for (let i = 0; i < 3; i++) {
        let prev: Pt | null = null;
        const cx = W * (0.2 + rnd() * 0.6),
            cy = H * (0.3 + rnd() * 0.4);
        for (let a = 0; a < 6.3 * 1.5; a += 0.2) {
            const p = { x: cx + Math.cos(a) * W * 0.12 * (1 + a * 0.05), y: cy + Math.sin(a) * H * 0.22 };
            if (prev) graphiteSeg(c, prev, p, 4, C.sred, 0.6);
            prev = p;
        }
    }
}

/** Red tongues rising from the bottom, swaying wider toward the tip, then curling over. */
export function flames(cv: HTMLCanvasElement) {
    const [c, W, H] = fit(cv);
    if (!W) return;
    const n = Math.round(W / 42);
    for (let i = 0; i < n; i++) {
        if (rnd() < 0.18) continue;
        const x0 = (W * (i + 0.5)) / n + (rnd() - 0.5) * 40,
            top = H * (0.02 + rnd() * 0.55),
            amp = 8 + rnd() * 26,
            fq = 0.012 + rnd() * 0.02,
            ph = rnd() * 6.28,
            dir = rnd() < 0.5 ? -1 : 1;
        const pts: Pt[] = [];
        for (let y = H + 20; y > top; y -= 6) {
            const u = (H + 20 - y) / (H + 20 - top);
            pts.push({ x: x0 + Math.sin(y * fq * (1 + u) + ph) * amp * u * u * 1.6 + dir * u * u * 30, y });
        }
        const e = pts[pts.length - 1];
        for (let k = 1; k <= 8; k++) {
            const a = -Math.PI / 2 + dir * k * 0.32;
            pts.push({ x: e.x + Math.cos(a) * k * 4, y: e.y + Math.sin(a) * k * 2.5 + k * k * 0.6 });
        }
        paintRun(c, pts, 1, pts.length, bristles(22, 1.1 + rnd() * 0.9), 4 + rnd() * 16, C.sred, pts.length);
    }
}

/** Re-render hand-drawn marks when the colour scheme or the accent changes. */
export function onSchemeChange(fn: () => void) {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const h = () => {
        clearStamps();
        fn();
    };
    mq.addEventListener("change", h);
    addEventListener("ink-accent", h);
    return () => {
        mq.removeEventListener("change", h);
        removeEventListener("ink-accent", h);
    };
}

/* ---- Title menu marks ---- */

/** Scrape and hatch over a painted swash: scratched-off diagonals and a few bone graphite strokes. */
export function hatchOver(cv: HTMLCanvasElement) {
    const c = cv.getContext("2d")!,
        W = cv.clientWidth,
        H = cv.clientHeight;
    if (!W) return;
    c.save();
    c.globalCompositeOperation = "destination-out";
    c.strokeStyle = "#000";
    c.lineCap = "round";
    const x0 = W * (0.55 + rnd() * 0.2);
    for (let i = 0; i < 22; i++) {
        const x = x0 + i * 7 + (rnd() - 0.5) * 4;
        c.globalAlpha = 0.25 + rnd() * 0.35;
        c.lineWidth = 0.8 + rnd() * 1.4;
        c.beginPath();
        c.moveTo(x, H * (0.15 + rnd() * 0.1));
        c.lineTo(x - H * 0.35, H * (0.85 - rnd() * 0.1));
        c.stroke();
    }
    c.restore();
    for (let k = 0; k < 2; k++) {
        let prev: Pt = { x: W * (0.02 + rnd() * 0.05), y: H * (0.25 + rnd() * 0.5) };
        for (let i = 0; i < 14; i++) {
            const p = { x: prev.x + W * (0.01 + rnd() * 0.025), y: H * (0.2 + rnd() * 0.6) };
            graphiteSeg(c, prev, p, 2.6, C.ink, 0.45);
            prev = p;
        }
    }
}

/** Always-visible ink under a menu row: a scribbled underline, hatch ticks and a thorn. */
export function rowScratch(cv: HTMLCanvasElement, nameW: number) {
    const [c, W, H] = fit(cv);
    if (!W) return;
    const y = H * 0.78,
        x0 = W * 0.04,
        x1 = x0 + Math.min(W * 0.6, nameW * (0.8 + rnd() * 0.3));
    let prev: Pt = { x: x0, y: y + (rnd() - 0.5) * 4 };
    for (let x = x0; x < x1; x += 10 + rnd() * 14) {
        const p = { x, y: y + (rnd() - 0.5) * 6 - (x - x0) * 0.04 };
        graphiteSeg(c, prev, p, 2.4, C.sink, 0.55);
        prev = p;
    }
    if (rnd() < 0.7) {
        const hx = x1 + 6 + rnd() * 20;
        for (let i = 0; i < 6 + rnd() * 6; i++) {
            const x = hx + i * 5;
            graphiteSeg(c, { x, y: H * 0.3 }, { x: x + 9, y: H * 0.62 }, 2, C.sink, 0.5);
        }
    }
    if (rnd() < 0.5) {
        const tx = x0 + rnd() * (x1 - x0);
        graphiteSeg(c, { x: tx, y }, { x: tx + 4, y: y + 12 }, 2.2, C.sred, 0.7);
        graphiteSeg(c, { x: tx + 4, y: y + 12 }, { x: tx - 2, y: y + 6 }, 2, C.sred, 0.7);
    }
}

/** Behind the menu: one big dry-brush slash on a diagonal, with thorny graphite vines riding it. */
export function menuBackdrop(cv: HTMLCanvasElement) {
    const [c, W, H] = fit(cv);
    if (!W) return;
    const pts = trace(
        [
            { x: W * 1.02, y: H * 0.12 },
            { x: W * 0.55, y: H * 0.5 },
            { x: W * 0.08, y: H * 0.98 },
        ],
        8,
    );
    paintRun(c, pts, 1, pts.length, bristles(70, 1.3), Math.min(W, H) * 0.32, C.sred, pts.length);
    grain(c, W, H, 30, 0.7);
    for (let v = 0; v < 3; v++) {
        let prev: Pt | null = null;
        const off = (v - 1) * Math.min(W, H) * 0.12;
        for (let i = 0; i < pts.length; i += 3) {
            const p = { x: pts[i].x + off + Math.sin(i * 0.11 + v) * 18, y: pts[i].y + off * 0.4 + Math.cos(i * 0.09 + v) * 14 };
            if (prev) graphiteSeg(c, prev, p, 2.4, C.ink, 0.35);
            if (prev && rnd() < 0.08) {
                const a = Math.atan2(p.y - prev.y, p.x - prev.x) + (rnd() < 0.5 ? 1 : -1) * (0.9 + rnd() * 0.4);
                graphiteSeg(c, p, { x: p.x + Math.cos(a) * 11, y: p.y + Math.sin(a) * 11 }, 2, C.ink, 0.45);
            }
            prev = p;
        }
    }
    for (let b = 0; b < 3; b++) {
        const bx = W * (0.1 + rnd() * 0.8),
            by = H * (0.1 + rnd() * 0.8);
        for (let i = 0; i < 14; i++) graphiteSeg(c, { x: bx + i * 5, y: by }, { x: bx + i * 5 + 16, y: by + 40 }, 2, C.sink, 0.35);
    }
}

/** Letters of a title fly apart and settle back into their knocked-out places. */
export function scatterLetters(el: HTMLElement) {
    if (reducedMotion()) return;
    el.querySelectorAll<HTMLElement>(".ch").forEach((ch, i) => {
        const base = ch.dataset.base ?? "";
        const dx = (Math.random() - 0.5) * 80,
            dy = (Math.random() - 0.5) * 60,
            r = (Math.random() - 0.5) * 70;
        ch.animate(
            [
                { transform: `translate(${dx}px, ${dy}px) rotate(${r}deg)`, opacity: 0.15 },
                { transform: base, opacity: 1 },
            ],
            { duration: 460, delay: i * 22, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "backwards" },
        );
    });
}

/** A pencil rule: a long wavering graphite line with a double stroke, a red nick and hatch ticks at one end. */
export function inkRule(cv: HTMLCanvasElement) {
    const [c, W, H] = fit(cv);
    if (!W) return;
    readColors();
    const y = H / 2;
    for (let pass = 0; pass < 2; pass++) {
        let prev: Pt = { x: 0, y: y + pass * 3 };
        for (let x = 12; x <= W * (pass ? 0.7 : 1); x += 12) {
            const p = { x, y: y + pass * 3 + Math.sin(x * 0.012 + pass) * 2.5 + (rnd() - 0.5) * 2 };
            graphiteSeg(c, prev, p, pass ? 1.8 : 2.6, C.ink, pass ? 0.35 : 0.6);
            prev = p;
        }
    }
    const hx = W * (0.75 + rnd() * 0.15);
    for (let i = 0; i < 9; i++) graphiteSeg(c, { x: hx + i * 5, y: y - 6 }, { x: hx + i * 5 + 7, y: y + 6 }, 1.8, C.ink, 0.5);
    const nx = W * (0.1 + rnd() * 0.5);
    graphiteSeg(c, { x: nx, y: y - 5 }, { x: nx + 4, y: y + 8 }, 2.6, C.sred, 0.85);
}

import { C, flowerSegs, graphiteSeg, interpolate, petalPts, readColors, reducedMotion, rnd, type Pt, type Seg } from "./core";

/**
 * Margin sketches: a pencil that keeps drawing small things down the side of
 * a section (flowers, thorny vines, moths, a crescent moon, an eye). Each one
 * is drawn stroke by stroke, held for a while, fades, and the next begins.
 */

type Box = { w: number; h: number };
const line = (out: Seg[], pts: Pt[], sz = 2.3, al = 0.55) => {
    for (let i = 1; i < pts.length; i++) out.push(["s", pts[i - 1], pts[i], sz, al]);
};
const free = () => false;

function flower(b: Box): Seg[] {
    const out: Seg[] = [],
        R = Math.min(b.w, b.h) * (0.16 + rnd() * 0.08),
        cx = b.w * (0.35 + rnd() * 0.3),
        cy = b.h * (0.25 + rnd() * 0.3);
    const edge = (x: number, y: number) => Math.min(x, y, b.w - x, b.h - y);
    flowerSegs(out, cx, cy, R, free, edge, 8);
    /* A long stem with two leaves down to the bottom. */
    let x = cx,
        y = cy;
    const st: Pt[] = [{ x, y }];
    while (y < b.h * 0.95) {
        x += Math.sin(y * 0.03) * 1.6;
        y += 4;
        st.push({ x, y });
    }
    line(out, st.slice(Math.round(R / 4)), 2, 0.5);
    for (let k = 0; k < 2; k++) {
        const p = st[Math.round(st.length * (0.45 + k * 0.2))];
        if (p) line(out, petalPts(p.x, p.y, k ? -0.6 : Math.PI + 0.6, R * 0.9, R * 0.3), 1.8, 0.45);
    }
    return out;
}

function vine(b: Box): Seg[] {
    const out: Seg[] = [];
    let x = b.w * (0.3 + rnd() * 0.4),
        y = b.h;
    const pts: Pt[] = [{ x, y }];
    let a = -Math.PI / 2;
    while (y > b.h * 0.05 && pts.length < 600) {
        a += Math.sin(pts.length * 0.06) * 0.08 + (rnd() - 0.5) * 0.1;
        x += Math.cos(a) * 4;
        y += Math.sin(a) * 4;
        x = Math.max(10, Math.min(b.w - 10, x));
        pts.push({ x, y });
    }
    line(out, pts, 2.4, 0.55);
    /* Thorns on alternating sides, and a curl at the top. */
    for (let i = 8; i < pts.length; i += 9) {
        const p = pts[i],
            q = pts[i - 1],
            d = Math.atan2(p.y - q.y, p.x - q.x) + ((i / 9) % 2 ? 1 : -1) * 1.1;
        line(out, [p, { x: p.x + Math.cos(d) * 10, y: p.y + Math.sin(d) * 10 }], 2, 0.6);
    }
    const e = pts[pts.length - 1],
        c: Pt[] = [];
    for (let t = 0; t < 9; t += 0.3) c.push({ x: e.x + Math.cos(t) * (14 - t * 1.4), y: e.y + Math.sin(t) * (14 - t * 1.4) });
    line(out, c, 2, 0.5);
    return out;
}

function moth(b: Box): Seg[] {
    const out: Seg[] = [],
        cx = b.w / 2,
        cy = b.h * (0.3 + rnd() * 0.3),
        R = Math.min(b.w, b.h) * 0.28;
    for (const [ang, L, w] of [
        [-2.5, R, R * 0.45],
        [-0.64, R, R * 0.45],
        [2.3, R * 0.7, R * 0.3],
        [0.84, R * 0.7, R * 0.3],
    ] as const) {
        line(out, petalPts(cx, cy, ang, L, w), 2.2, 0.55);
        const inner = petalPts(cx, cy, ang, L * 0.6, w * 0.5);
        line(out, inner, 1.4, 0.3);
    }
    const body: Pt[] = [];
    for (let t = -1; t <= 1; t += 0.1) body.push({ x: cx + Math.sin(t * 9) * 2, y: cy + t * R * 0.45 });
    line(out, body, 3, 0.7);
    for (const s of [-1, 1]) {
        const an: Pt[] = [];
        for (let t = 0; t <= 1; t += 0.1) an.push({ x: cx + s * t * R * 0.35, y: cy - R * 0.45 - t * R * 0.4 + t * t * R * 0.15 });
        line(out, an, 1.6, 0.5);
    }
    /* Eyespots in dim red. */
    for (const s of [-1, 1]) {
        const ex = cx + s * R * 0.55,
            ey = cy - R * 0.35,
            ring: Pt[] = [];
        for (let t = 0; t <= 6.3; t += 0.4) ring.push({ x: ex + Math.cos(t) * R * 0.1, y: ey + Math.sin(t) * R * 0.1 });
        for (let i = 1; i < ring.length; i++) out.push(["g", ring[i - 1], ring[i], 2.4, 0.8]);
    }
    return out;
}

function moon(b: Box): Seg[] {
    const out: Seg[] = [],
        cx = b.w / 2,
        cy = b.h * (0.25 + rnd() * 0.3),
        R = Math.min(b.w, b.h) * 0.25;
    const o: Pt[] = [],
        i2: Pt[] = [];
    for (let t = -1.9; t <= 1.9; t += 0.08) o.push({ x: cx + Math.cos(t + Math.PI / 2) * R * -1, y: cy + Math.sin(t + Math.PI / 2) * R });
    for (let t = -1.9; t <= 1.9; t += 0.08) i2.push({ x: cx + R * 0.45 + Math.cos(t + Math.PI / 2) * R * -0.8, y: cy + Math.sin(t + Math.PI / 2) * R * 0.9 });
    line(out, o, 2.4, 0.6);
    line(out, i2, 2, 0.5);
    for (let k = -R; k < R; k += 6) {
        const half = Math.sqrt(Math.max(0, R * R - k * k));
        out.push(["s", { x: cx - half * 0.95, y: cy + k }, { x: cx - half * 0.55, y: cy + k + 6 }, 1.5, 0.35]);
    }
    for (let s = 0; s < 5; s++) {
        const sx = rnd() * b.w,
            sy = cy + R + 20 + rnd() * (b.h * 0.3);
        line(out, [{ x: sx - 5, y: sy }, { x: sx + 5, y: sy }], 1.6, 0.5);
        line(out, [{ x: sx, y: sy - 5 }, { x: sx, y: sy + 5 }], 1.6, 0.5);
    }
    return out;
}

function eye(b: Box): Seg[] {
    const out: Seg[] = [],
        cx = b.w / 2,
        cy = b.h * (0.3 + rnd() * 0.3),
        R = Math.min(b.w, b.h) * 0.3;
    const up: Pt[] = [],
        dn: Pt[] = [],
        iris: Pt[] = [];
    for (let t = -1; t <= 1; t += 0.06) {
        up.push({ x: cx + t * R, y: cy - (1 - t * t) * R * 0.45 });
        dn.push({ x: cx + t * R, y: cy + (1 - t * t) * R * 0.35 });
    }
    line(out, up, 2.4, 0.6);
    line(out, dn, 2.2, 0.55);
    for (let t = 0; t <= 6.4; t += 0.3) iris.push({ x: cx + Math.cos(t) * R * 0.28, y: cy + Math.sin(t) * R * 0.28 });
    line(out, iris, 2, 0.55);
    for (let t = 0; t <= 6.4; t += 0.5) out.push(["g", { x: cx, y: cy }, { x: cx + Math.cos(t) * R * 0.12, y: cy + Math.sin(t) * R * 0.12 }, 2.4, 0.85]);
    for (let k = 0; k < 7; k++) {
        const t = -0.8 + k * 0.27,
            p = { x: cx + t * R, y: cy - (1 - t * t) * R * 0.45 };
        line(out, [p, { x: p.x + t * 8, y: p.y - 12 }], 1.6, 0.5);
    }
    /* A tear of red running down. */
    const tear: Pt[] = [];
    for (let y = cy + R * 0.35; y < cy + R * 1.4; y += 4) tear.push({ x: cx + Math.sin(y * 0.1) * 2, y });
    for (let i = 1; i < tear.length; i++) out.push(["g", tear[i - 1], tear[i], 2.6, 0.8]);
    return out;
}

const KINDS = [flower, vine, moth, flower, moon, eye];

export function createMarginSketch(cv: HTMLCanvasElement, startAt = 0) {
    const ctx = cv.getContext("2d")!;
    const reduce = reducedMotion();
    let W = 0,
        H = 0,
        dead = false,
        seen = false,
        k = startAt,
        segs: Seg[] = [],
        i = 0,
        doneAt = 0;
    const size = () => {
        const r = devicePixelRatio || 1;
        W = cv.clientWidth;
        H = cv.clientHeight;
        cv.width = Math.round(W * r);
        cv.height = Math.round(H * r);
        ctx.setTransform(r, 0, 0, r, 0, 0);
    };
    const next = () => {
        ctx.clearRect(0, 0, W, H);
        cv.style.setProperty("--fade", "1");
        readColors();
        segs = KINDS[k++ % KINDS.length]({ w: W, h: H });
        i = 0;
        doneAt = 0;
    };
    const drawSome = (n: number) => {
        const e = Math.min(segs.length, i + n);
        for (; i < e; i++) {
            const d = segs[i];
            graphiteSeg(ctx, d[1], d[2], d[3] * 1.15, d[0] === "g" ? C.sred : C.ink, Math.min(1, d[4] * 1.35));
        }
    };
    const loop = (now: number) => {
        if (dead) return;
        requestAnimationFrame(loop);
        if (!seen || document.hidden || !W) return;
        if (i < segs.length) {
            drawSome(5);
            if (i >= segs.length) doneAt = now;
        } else if (doneAt) {
            const a = interpolate(now - doneAt, [7000, 9000], [1, 0]);
            cv.style.setProperty("--fade", a.toFixed(3));
            if (a <= 0) next();
        }
    };
    const io = new IntersectionObserver((es) => (seen = es[0].isIntersecting), { rootMargin: "-10% 0px" });
    io.observe(cv);
    size();
    next();
    if (reduce) drawSome(1e9);
    else requestAnimationFrame(loop);
    const onResize = () => {
        size();
        k--;
        next();
        if (reduce) drawSome(1e9);
    };
    addEventListener("resize", onResize);
    return {
        destroy() {
            dead = true;
            io.disconnect();
            removeEventListener("resize", onResize);
        },
    };
}

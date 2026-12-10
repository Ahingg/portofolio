import { C, clamp, readColors, reducedMotion, type Pt } from "./core";

/**
 * A sea drawn in ink, played like a flipbook behind the hero: light rays from
 * the surface, a whale shark gliding through, a school of fish, plankton and
 * kelp. Every frame is redrawn at about 10 fps with a little jitter on every
 * line ("line boil"), which is what makes hand-drawn animation feel alive.
 * Lines only, in the site's bone and blood red.
 */
export function createSea(cv: HTMLCanvasElement) {
    const ctx = cv.getContext("2d")!;
    const reduce = reducedMotion();
    let W = 0,
        H = 0,
        dead = false,
        seen = true,
        last = 0,
        frame = 0;
    const FPS = 10;

    /* Per-frame noise: same inputs give the same wobble within one frame,
       a new wobble on the next, so lines boil instead of shimmer. */
    let fs = 1;
    const fr = () => (fs = (fs * 16807) % 2147483647) / 2147483647;
    const j = (a: number) => (fr() - 0.5) * a;

    type Fish = { x: number; y: number; s: number; v: number; ph: number; red: boolean };
    type Mote = { x: number; y: number; r: number; v: number; red: boolean };
    let fish: Fish[] = [],
        motes: Mote[] = [];
    const kelp: { x: number; h: number; ph: number }[] = [];
    let shark = { x: 0, y: 0, len: 0, v: 0 };

    function size() {
        const r = devicePixelRatio || 1;
        W = cv.clientWidth;
        H = cv.clientHeight;
        cv.width = Math.round(W * r);
        cv.height = Math.round(H * r);
        ctx.setTransform(r, 0, 0, r, 0, 0);
        const rnd = Math.random;
        fish = Array.from({ length: Math.round(clamp(W / 40, 14, 40)) }, () => ({
            x: rnd() * W,
            y: H * (0.45 + rnd() * 0.45),
            s: 8 + rnd() * 10,
            v: 0.6 + rnd() * 0.8,
            ph: rnd() * 6.28,
            red: rnd() < 0.12,
        }));
        motes = Array.from({ length: Math.round(clamp(W / 18, 30, 90)) }, () => ({
            x: rnd() * W,
            y: rnd() * H,
            r: 0.8 + rnd() * 2.4,
            v: 0.15 + rnd() * 0.5,
            red: rnd() < 0.15,
        }));
        kelp.length = 0;
        for (let x = rnd() * 60; x < W; x += 50 + rnd() * 90) kelp.push({ x, h: H * (0.12 + rnd() * 0.25), ph: rnd() * 6.28 });
        shark = { x: W * 0.75, y: H * 0.7, len: clamp(W * 0.42, 260, 640), v: 0.9 };
    }

    /** A wobbly polyline, drawn twice slightly apart like a pencil going over it again. */
    function rough(pts: Pt[], width: number, color: string, alpha: number, wob = 1.4) {
        ctx.strokeStyle = color;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        for (let pass = 0; pass < 2; pass++) {
            ctx.globalAlpha = alpha * (pass ? 0.55 : 1);
            ctx.lineWidth = width * (pass ? 0.7 : 1);
            ctx.beginPath();
            pts.forEach((p, i) => {
                const x = p.x + j(wob),
                    y = p.y + j(wob);
                if (i) ctx.lineTo(x, y);
                else ctx.moveTo(x, y);
            });
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
    }

    function rays(t: number) {
        for (let i = 0; i < 7; i++) {
            const x0 = W * (0.08 + i * 0.14) + Math.sin(t * 0.0003 + i) * 30,
                w = 30 + (i % 3) * 22,
                slant = H * 0.35;
            /* Hatching inside each ray, sparse toward the bottom. */
            for (let k = 0; k < w; k += 7) {
                const len = H * (0.45 + ((i * 7 + k) % 5) * 0.08);
                rough(
                    [
                        { x: x0 + k, y: -4 },
                        { x: x0 + k - slant * (len / H), y: len },
                    ],
                    1,
                    C.ink,
                    0.2,
                    1.2,
                );
            }
        }
    }

    function surface(t: number) {
        for (let row = 0; row < 3; row++) {
            const pts: Pt[] = [];
            for (let x = -10; x <= W + 10; x += 18) pts.push({ x, y: 8 + row * 12 + Math.sin(x * 0.02 + t * 0.002 + row) * 4 });
            rough(pts, 1.1, C.ink, 0.22 - row * 0.05);
        }
    }

    function whaleShark(t: number) {
        const L = shark.len,
            cx = shark.x,
            cy = shark.y + Math.sin(t * 0.0006) * 10,
            sway = (u: number) => Math.sin(t * 0.004 - u * 4) * u * u * L * 0.06;
        /* Spine from head (u=0, left: it swims left) to tail (u=1). */
        const at = (u: number, side: number) => {
            const thick = L * 0.15 * Math.sin(Math.PI * Math.pow(u, 0.55)) * (1 - u * 0.55);
            return { x: cx + u * L, y: cy + sway(u) + side * thick };
        };
        const top: Pt[] = [],
            bot: Pt[] = [];
        for (let u = 0; u <= 0.86; u += 0.04) {
            top.push(at(u, -1));
            bot.push(at(u, 1));
        }
        rough(top, 2, C.ink, 0.75);
        rough(bot, 2, C.ink, 0.75);
        /* Hatched shading along the belly. */
        for (let u = 0.06; u < 0.8; u += 0.025) {
            const a = at(u, 0.35),
                b = at(u + 0.03, 0.95);
            rough([a, b], 1, C.ink, 0.28, 0.8);
        }
        /* Blunt head. */
        rough([at(0, -1), { x: cx - L * 0.015, y: cy + sway(0) }, at(0, 1)], 2, C.ink, 0.75);
        /* Tail: a tall crescent. */
        const tb = at(0.86, 0),
            tw = sway(1);
        rough([at(0.86, -1), { x: tb.x + L * 0.12, y: tb.y - L * 0.16 + tw }, { x: tb.x + L * 0.06, y: tb.y + tw * 0.5 }, { x: tb.x + L * 0.1, y: tb.y + L * 0.1 + tw }, at(0.86, 1)], 2, C.ink, 0.7);
        /* Dorsal and pectoral fins. */
        const d = at(0.42, -1);
        rough([d, { x: d.x + L * 0.05, y: d.y - L * 0.08 }, { x: d.x + L * 0.1, y: d.y + 2 }], 1.8, C.ink, 0.65);
        const p = at(0.22, 1);
        rough([p, { x: p.x + L * 0.02, y: p.y + L * 0.1 }, { x: p.x + L * 0.09, y: p.y + 4 }], 1.8, C.ink, 0.65);
        /* Gill slits and the spots that make it a whale shark. */
        for (let g = 0; g < 4; g++) {
            const a = at(0.12 + g * 0.018, -0.6),
                b = at(0.12 + g * 0.018, 0.6);
            rough([a, b], 1.2, C.ink, 0.5);
        }
        let s = 7;
        const sr = () => (s = (s * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < 70; i++) {
            const u = 0.08 + sr() * 0.72,
                side = (sr() - 0.5) * 1.6,
                q = at(u, side);
            ctx.globalAlpha = 0.55;
            ctx.fillStyle = C.ink;
            ctx.beginPath();
            ctx.arc(q.x + j(0.8), q.y + j(0.8), 1 + sr() * 1.8, 0, 6.283);
            ctx.fill();
        }
        /* A red eye, the only colour on it. */
        const e = at(0.05, -0.35);
        ctx.globalAlpha = 0.8;
        ctx.fillStyle = C.red;
        ctx.beginPath();
        ctx.arc(e.x, e.y, 2.2, 0, 6.283);
        ctx.fill();
        ctx.globalAlpha = 1;
    }

    function school(t: number) {
        for (const f of fish) {
            const y = f.y + Math.sin(t * 0.0015 + f.ph) * 14,
                x = f.x,
                s = f.s,
                flick = Math.sin(t * 0.02 + f.ph) * s * 0.25;
            const col = f.red ? C.red : C.ink,
                a = f.red ? 0.8 : 0.6;
            rough(
                [
                    { x, y },
                    { x: x + s * 0.5, y: y - s * 0.3 },
                    { x: x + s, y },
                    { x: x + s * 0.5, y: y + s * 0.3 },
                    { x, y },
                ],
                1,
                col,
                a,
                0.8,
            );
            rough(
                [
                    { x: x + s, y },
                    { x: x + s * 1.35, y: y - s * 0.28 + flick },
                    { x: x + s * 1.35, y: y + s * 0.28 + flick },
                    { x: x + s, y },
                ],
                1,
                col,
                a,
                0.8,
            );
        }
    }

    function plankton() {
        for (const m of motes) {
            ctx.globalAlpha = m.red ? 0.55 : 0.3;
            ctx.strokeStyle = m.red ? C.red : C.ink;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(m.x + j(1), m.y + j(1), m.r, 0, 6.283);
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
    }

    function seabed(t: number) {
        for (const k of kelp) {
            const pts: Pt[] = [];
            for (let i = 0; i <= 10; i++) {
                const u = i / 10;
                pts.push({ x: k.x + Math.sin(t * 0.0012 + k.ph + u * 3) * u * 18, y: H - u * k.h });
            }
            rough(pts, 1.4, C.sink, 0.45);
        }
    }

    function step(dt: number) {
        shark.x -= shark.v * dt;
        if (shark.x < -shark.len * 1.3) {
            shark.x = W + shark.len * 0.2;
            shark.y = H * (0.62 + Math.random() * 0.14);
        }
        for (const f of fish) {
            f.x -= f.v * dt;
            if (f.x < -30) {
                f.x = W + 20 + Math.random() * 60;
                f.y = H * (0.45 + Math.random() * 0.45);
            }
        }
        for (const m of motes) {
            m.y -= m.v * dt;
            m.x += Math.sin(m.y * 0.03) * 0.2;
            if (m.y < -5) {
                m.y = H + 5;
                m.x = Math.random() * W;
            }
        }
    }

    function draw(t: number) {
        fs = (frame % 3) + 11; /* three boil states, cycled */
        ctx.clearRect(0, 0, W, H);
        rays(t);
        surface(t);
        seabed(t);
        whaleShark(t);
        school(t);
        plankton();
    }

    const loop = (now: number) => {
        if (dead) return;
        requestAnimationFrame(loop);
        if (!seen || document.hidden || now - last < 1000 / FPS) return;
        const dt = last ? Math.min(3, (now - last) / 100) * 1.6 : 1;
        last = now;
        frame++;
        step(dt);
        draw(now);
    };
    const io = new IntersectionObserver((es) => (seen = es[0].isIntersecting));
    io.observe(cv);
    const onResize = () => {
        size();
        draw(performance.now());
    };
    readColors();
    size();
    draw(0);
    if (!reduce) requestAnimationFrame(loop);
    addEventListener("resize", onResize);
    return {
        redraw: () => {
            readColors();
            draw(performance.now());
        },
        destroy() {
            dead = true;
            io.disconnect();
            removeEventListener("resize", onResize);
        },
    };
}

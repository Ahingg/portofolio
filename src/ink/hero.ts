import {
    C,
    bristles,
    ease,
    flowerSegs,
    graphiteSeg,
    interpolate,
    paintRun,
    readColors,
    reducedMotion,
    rnd,
    splat,
    trace,
    type Pt,
    type Seg,
} from "./core";
import { drawWith, getBrush, type StrokeState } from "./brush";

/**
 * The hero name. Two paint strokes splash across (grey from the top, red from
 * the bottom), dry into the name, then graphite strands and flowers grow in the
 * empty space around the letters, never over them. After the intro the canvas
 * keeps sketching a new strand bundle or flower every few seconds, each one
 * fading out again. Brushing over the name scratches a layer that fades too.
 *
 * Layers: P paint, T name texture, M text mask, X = T∩M, D decoration,
 * I idle sketches, S scratch. Composited onto the visible canvas each frame.
 */
export function createNameInk(box: HTMLElement, nc: HTMLCanvasElement, linesFor: (w: number) => string[]) {
    const nx = nc.getContext("2d")!;
    const mk = (): [HTMLCanvasElement, CanvasRenderingContext2D] => {
        const c = document.createElement("canvas");
        return [c, c.getContext("2d")!];
    };
    const [P, px] = mk(),
        [T, tx] = mk(),
        [M, mx] = mk(),
        [X, xx] = mk(),
        [D, dx] = mk(),
        [S, sx] = mk(),
        [I, ix] = mk();
    const reduce = reducedMotion();
    let W = 0,
        H = 0,
        fs = 0,
        pad = 0,
        job = 0,
        pA = 1,
        tA = 0,
        scratching = false,
        sfade = 0,
        heroSeen = true,
        dead = false;

    function layout() {
        const r = devicePixelRatio || 1;
        W = box.clientWidth;
        const lines = linesFor(W);
        mx.font = '900 100px "Playfair Display"';
        const widest = Math.max(...lines.map((l) => mx.measureText(l).width));
        fs = Math.min(180, ((W * 0.96) / widest) * 100);
        pad = fs * 0.32;
        H = Math.ceil(fs * 0.95 * lines.length + pad * 2);
        for (const c of [nc, P, T, M, X, D, S, I]) {
            c.width = Math.round(W * r);
            c.height = Math.round(H * r);
            c.getContext("2d")!.setTransform(r, 0, 0, r, 0, 0);
        }
        nc.style.height = H + "px";
        mx.font = `900 ${fs}px "Playfair Display"`;
        mx.fillStyle = "#000";
        lines.forEach((l, i) => mx.fillText(l, W * 0.01, pad + fs * 0.8 + i * fs * 0.95));
        tx.fillStyle = C.name;
        tx.globalAlpha = 0.6;
        tx.fillRect(0, 0, W, H);
        tx.globalAlpha = 1;
        for (let y = -10; y < H + 10; y += fs * 0.16) {
            const br = bristles(24, 1.4),
                pts = trace(
                    [
                        { x: -20, y },
                        { x: W * 0.5, y: y + (rnd() - 0.5) * fs * 0.1 },
                        { x: W + 20, y: y + (rnd() - 0.5) * fs * 0.1 },
                    ],
                    8,
                );
            paintRun(tx, pts, 1, pts.length, br, fs * 0.22, C.name, 0);
        }
        tx.globalCompositeOperation = "destination-out";
        for (let i = 0; i < (W * H) / 14; i++) {
            tx.globalAlpha = rnd() * 0.6;
            tx.fillRect(rnd() * W, rnd() * H, 1.3, 1.3);
        }
        tx.globalCompositeOperation = "source-over";
        tx.globalAlpha = 1;
        xx.drawImage(T, 0, 0, W, H);
        xx.globalCompositeOperation = "destination-in";
        xx.drawImage(M, 0, 0, W, H);
        xx.globalCompositeOperation = "source-over";
    }

    function compose() {
        nx.clearRect(0, 0, W, H);
        nx.globalAlpha = pA;
        nx.drawImage(P, 0, 0, W, H);
        nx.globalAlpha = 0.7;
        nx.drawImage(S, 0, 0, W, H);
        nx.globalAlpha = 0.8;
        nx.drawImage(D, 0, 0, W, H);
        nx.drawImage(I, 0, 0, W, H);
        nx.globalAlpha = tA;
        nx.drawImage(X, 0, 0, W, H);
        nx.globalAlpha = 1;
    }

    function plan() {
        const A = trace([{ x: W * 0.01, y: H * 0.2 }, { x: W * 0.93, y: H * 0.24 }, { x: W * 0.05, y: H * 0.86 }], 6);
        const B = trace([{ x: W * 0.03, y: H * 0.84 }, { x: W * 0.96, y: H * 0.74 }, { x: W * 0.12, y: H * 0.12 }], 6);
        const deco: Seg[] = [];
        const r = devicePixelRatio || 1,
            img = mx.getImageData(0, 0, M.width, M.height).data,
            mw = M.width,
            mh = M.height;
        const solid = (x: number, y: number) => {
            const ix2 = Math.round(x * r),
                iy = Math.round(y * r);
            if (ix2 < 0 || iy < 0 || ix2 >= mw || iy >= mh) return false;
            return img[(iy * mw + ix2) * 4 + 3] > 20;
        };
        const near = (x: number, y: number, g: number) =>
            solid(x, y) || solid(x + g, y) || solid(x - g, y) || solid(x, y + g) || solid(x, y - g) || solid(x + g * 0.7, y + g * 0.7) || solid(x - g * 0.7, y - g * 0.7);
        const mg = Math.max(18, fs * 0.28),
            edge = (x: number, y: number) => Math.min(x, y, W - x, H - y);
        const free: Pt[] = [];
        for (let i = 0; i < 4000 && free.length < 60; i++) {
            const x = rnd() * W,
                y = rnd() * H;
            if (!near(x, y, fs * 0.18)) free.push({ x, y });
        }
        free.sort((a, b) => b.x / W - b.y / H - (a.x / W - a.y / H));

        /* A bundle of graphite hairs that steer around letters and turn back
           from the frame instead of running off it. */
        const bundle = (s0: Pt, out: Seg[], scale = 1) => {
            const a0 = rnd() * 6.283,
                hairs = 5 + Math.floor(rnd() * 6),
                len = (140 + rnd() * 220) * scale,
                curl = (rnd() - 0.5) * 0.08;
            for (let h = 0; h < hairs; h++) {
                let inZone = 0,
                    x = s0.x + (rnd() - 0.5) * 14,
                    y = s0.y + (rnd() - 0.5) * 14,
                    a = a0 + (rnd() - 0.5) * 0.3,
                    prev = { x, y },
                    bend = curl + (rnd() - 0.5) * 0.03;
                const sz = 2 + rnd() * 2.6,
                    al = 0.35 + rnd() * 0.4;
                for (let k = 0; k < len; k++) {
                    a += bend + Math.sin(k * 0.07 + h) * 0.05 + (rnd() - 0.5) * 0.25;
                    if (rnd() < 0.01) bend = -bend;
                    let nxp = x + Math.cos(a) * 3,
                        nyp = y + Math.sin(a) * 3,
                        tries = 0;
                    while (near(nxp, nyp, fs * 0.07) && tries < 8) {
                        a += (tries % 2 ? -1 : 1) * 0.5 * (tries + 1);
                        nxp = x + Math.cos(a) * 3;
                        nyp = y + Math.sin(a) * 3;
                        tries++;
                    }
                    if (tries >= 8) break;
                    const em = edge(nxp, nyp);
                    if (em < mg) {
                        if (++inZone > 18) break;
                        let d = Math.atan2(H / 2 - y, W / 2 - x) - a;
                        d = Math.atan2(Math.sin(d), Math.cos(d));
                        a += d * interpolate(em, [mg, 0], [0.12, 0.7]);
                        nxp = x + Math.cos(a) * 3;
                        nyp = y + Math.sin(a) * 3;
                        if (edge(nxp, nyp) < 4 || near(nxp, nyp, fs * 0.07)) break;
                    }
                    const p = { x: nxp, y: nyp };
                    out.push(["s", prev, p, sz, al]);
                    prev = p;
                    x = nxp;
                    y = nyp;
                }
            }
        };

        /* Flowers first, so they claim the open space before the strands. */
        const spots: Pt[] = [];
        for (let i = 0; i < 1500 && spots.length < 3; i++) {
            const R = fs * (0.18 + rnd() * 0.12),
                x = rnd() * W,
                y = rnd() * H;
            if (edge(x, y) < R * 1.1 + mg * 0.3 || near(x, y, R * 0.85) || spots.some((s) => Math.hypot(s.x - x, s.y - y) < R * 5)) continue;
            spots.push({ x, y });
            flowerSegs(deco, x, y, R, near, edge, mg);
        }
        const bundles = Math.min(6, free.length);
        for (let b = 0; b < bundles; b++) bundle(free[Math.floor((b * free.length) / bundles)], deco);
        for (let i = 0; i < 26; i++) {
            const x = W * 0.72 + i * W * 0.008,
                y = pad * 0.25 + rnd() * 8,
                l = fs * 0.35 + rnd() * 14;
            const a = { x, y },
                b = { x: x + l * 0.45, y: y + l },
                m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
            if (!near(b.x, b.y, 4)) {
                deco.push(["g", a, m, 3, 0.6]);
                deco.push(["g", m, b, 3, 0.6]);
            }
        }
        const freePt = (g: number) => {
            for (let i = 0; i < 400; i++) {
                const x = mg + rnd() * (W - 2 * mg),
                    y = mg + rnd() * (H - 2 * mg);
                if (!near(x, y, g)) return { x, y };
            }
            return null;
        };
        return { A, B, deco, near, edge, mg, bundle, freePt };
    }
    type Plan = ReturnType<typeof plan>;

    function startIdle(pl: Plan, my: number) {
        type Piece = { cv: HTMLCanvasElement; c: CanvasRenderingContext2D; segs: Seg[]; i: number; done: number };
        const pieces: Piece[] = [];
        let next = performance.now() + 1500,
            turn = 0;
        const loop = (now: number) => {
            if (my !== job || dead) return;
            requestAnimationFrame(loop);
            if (!heroSeen || document.hidden) return;
            if (now > next && pieces.length < 3) {
                const segs: Seg[] = [];
                if (turn++ % 3 === 1) {
                    const p = pl.freePt(fs * 0.45);
                    if (p) flowerSegs(segs, p.x, p.y, fs * (0.16 + rnd() * 0.1), pl.near, pl.edge, pl.mg);
                } else {
                    const p = pl.freePt(fs * 0.18);
                    if (p) pl.bundle(p, segs, 0.7);
                }
                if (segs.length) {
                    const [cv, c] = mk();
                    const r = devicePixelRatio || 1;
                    cv.width = I.width;
                    cv.height = I.height;
                    c.setTransform(r, 0, 0, r, 0, 0);
                    pieces.push({ cv, c, segs, i: 0, done: 0 });
                }
                next = now + 3500 + rnd() * 3000;
            }
            for (const p of pieces) {
                if (p.i < p.segs.length) {
                    const e = Math.min(p.segs.length, p.i + 6);
                    for (; p.i < e; p.i++) {
                        const d = p.segs[p.i];
                        graphiteSeg(p.c, d[1], d[2], d[3], C.ink, d[4]);
                    }
                    if (p.i >= p.segs.length) p.done = now;
                }
            }
            ix.clearRect(0, 0, W, H);
            for (let k = pieces.length - 1; k >= 0; k--) {
                const p = pieces[k],
                    a = p.done ? interpolate(now - p.done, [5000, 9000], [1, 0]) : 1;
                if (a <= 0) {
                    pieces.splice(k, 1);
                    continue;
                }
                ix.globalAlpha = a;
                ix.drawImage(p.cv, 0, 0, W, H);
            }
            ix.globalAlpha = 1;
            compose();
        };
        if (!reduce) requestAnimationFrame(loop);
    }

    function inkName() {
        readColors();
        layout();
        const my = ++job;
        for (const c of [px, dx, sx, ix]) c.clearRect(0, 0, W, H);
        const pl = plan(),
            bA = bristles(90, 2.2),
            bB = bristles(90, 2.2),
            bw = H * 0.34;
        let iA = 1,
            iB = 1,
            iD = 0,
            splashed = false;
        const step = (tgtA: number, tgtB: number, tgtD: number) => {
            const nA = Math.min(Math.floor(tgtA), pl.A.length);
            if (nA > iA) {
                paintRun(px, pl.A, iA, nA, bA, bw, C.sink, pl.A.length);
                iA = nA;
            }
            const nB = Math.min(Math.floor(tgtB), pl.B.length);
            if (nB > iB) {
                paintRun(px, pl.B, iB, nB, bB, bw, C.paint, pl.B.length);
                iB = nB;
            }
            if (!splashed && tgtB >= pl.B.length) {
                splashed = true;
                const e = pl.B[pl.B.length - 1],
                    e2 = pl.A[pl.A.length - 1];
                splat(px, e.x, e.y, fs * 0.5, C.paint, -2.4);
                splat(px, e2.x, e2.y, fs * 0.4, C.sink, 2.4);
                splat(px, W * 0.95, H * 0.25, fs * 0.3, C.paint, 0);
            }
            for (; iD < Math.min(tgtD, pl.deco.length); iD++) {
                const d = pl.deco[iD];
                graphiteSeg(dx, d[1], d[2], d[3], C.ink, d[4]);
            }
        };
        if (reduce) {
            step(1e9, 1e9, 1e9);
            pA = 0.12;
            tA = 1;
            compose();
            return;
        }
        pA = 0.85;
        tA = 0;
        const t0 = performance.now();
        const f = (now: number) => {
            if (my !== job || dead) return;
            const t = now - t0;
            step(
                1 + interpolate(t, [0, 1000], [0, 1]) * pl.A.length,
                1 + interpolate(t, [700, 1700], [0, 1]) * pl.B.length,
                interpolate(t, [3200, 7200], [0, 1]) * pl.deco.length,
            );
            pA = interpolate(t, [2100, 3500], [0.85, 0.12], ease);
            tA = interpolate(t, [2100, 3500], [0, 1], ease);
            compose();
            if (t < 7400) requestAnimationFrame(f);
            else startIdle(pl, my);
        };
        requestAnimationFrame(f);
    }

    /* Scratching over the name with the active brush. */
    const fadeScratch = () => {
        if (!scratching || dead) return;
        if (++sfade > 50) {
            sx.save();
            sx.globalCompositeOperation = "destination-out";
            sx.globalAlpha = 0.035;
            sx.fillRect(0, 0, W, H);
            sx.restore();
        }
        compose();
        if (sfade > 320) {
            sx.clearRect(0, 0, W, H);
            compose();
            scratching = false;
            return;
        }
        requestAnimationFrame(fadeScratch);
    };
    let nl: (Pt & { t: number }) | null = null,
        ns: StrokeState | null = null;
    const onMove = (e: PointerEvent) => {
        const brush = getBrush();
        if (brush === "off") return;
        const r = box.getBoundingClientRect(),
            p = { x: e.clientX - r.left, y: e.clientY - r.top, t: e.timeStamp };
        if (nl && ns && p.t - nl.t < 90) {
            const v = (Math.hypot(p.x - nl.x, p.y - nl.y) / Math.max(1, p.t - nl.t)) * 16;
            drawWith(sx, brush, nl, p, v, ns);
            if (rnd() < 0.05) splat(sx, p.x, p.y, 10, C.sred, Math.atan2(p.y - nl.y, p.x - nl.x));
            sfade = 0;
            if (!scratching) {
                scratching = true;
                requestAnimationFrame(fadeScratch);
            } else compose();
        } else {
            readColors();
            ns = { br: bristles(18, 1), red: rnd() < 0.5 };
        }
        nl = p;
    };
    const onLeave = () => {
        nl = null;
    };
    box.addEventListener("pointermove", onMove);
    box.addEventListener("pointerleave", onLeave);
    const io = new IntersectionObserver((es) => {
        heroSeen = es[0].isIntersecting;
    });
    io.observe(box);

    inkName();
    return {
        redraw: inkName,
        destroy() {
            dead = true;
            job++;
            box.removeEventListener("pointermove", onMove);
            box.removeEventListener("pointerleave", onLeave);
            io.disconnect();
        },
    };
}

import { C, bristles, clamp, fit, graphiteSeg, petalPts, readColors, reducedMotion, rnd, type Pt } from "./core";
import { drawWith, getBrush, type StrokeState } from "./brush";

/**
 * Pointer ink: the visitor draws on the page background with the active brush.
 * Strokes sit behind content (never over text or controls) and dry away after a
 * few idle seconds.
 */
export function createPointerInk(cv: HTMLCanvasElement) {
    const ctx = cv.getContext("2d")!;
    const reduce = reducedMotion();
    let idle = 0,
        running = false,
        dead = false;
    const size = () => {
        fit(cv);
    };
    size();
    const dry = () => {
        if (dead) return;
        if (idle++ > 300) {
            ctx.clearRect(0, 0, innerWidth, innerHeight);
            running = false;
            return;
        }
        if (idle > 40) {
            ctx.save();
            ctx.globalCompositeOperation = "destination-out";
            ctx.globalAlpha = reduce ? 0.25 : 0.04;
            ctx.fillRect(0, 0, innerWidth, innerHeight);
            ctx.restore();
        }
        requestAnimationFrame(dry);
    };
    const wake = () => {
        idle = 0;
        if (!running) {
            running = true;
            requestAnimationFrame(dry);
        }
    };
    let last: (Pt & { t: number }) | null = null,
        st: StrokeState | null = null;
    const skip = ".ink-tools,.namebox,nav,a,button,.contact-band";
    const onMove = (e: PointerEvent) => {
        const brush = getBrush(),
            el = e.target as Element | null;
        if (brush === "off" || el?.closest?.(skip)) {
            last = null;
            return;
        }
        const p = { x: e.clientX, y: e.clientY, t: e.timeStamp };
        if (last && st && p.t - last.t < 90) {
            const v = (Math.hypot(p.x - last.x, p.y - last.y) / Math.max(1, p.t - last.t)) * 16;
            drawWith(ctx, brush, last, p, v, st);
            wake();
        } else {
            readColors();
            st = { br: bristles(18, 1), red: rnd() < 0.3 };
        }
        last = p;
    };
    const onScroll = () => {
        last = null;
    };
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", size);
    return {
        clear: () => ctx.clearRect(0, 0, innerWidth, innerHeight),
        destroy() {
            dead = true;
            removeEventListener("pointermove", onMove);
            removeEventListener("scroll", onScroll);
            removeEventListener("resize", size);
        },
    };
}

/**
 * Falling petals: graphite outlines (a few dim red) drifting down behind
 * everything, fluttering as they turn. The pointer stirs the ones it passes.
 */
export function createPetals(pc: HTMLCanvasElement) {
    const reduce = reducedMotion();
    const pctx = pc.getContext("2d")!;
    type Petal = { x: number; y: number; s: number; vy: number; vx: number; amp: number; fq: number; ph: number; rot: number; spin: number; fl: number; flv: number; sp: number };
    const petals: Petal[] = [];
    let sprites: HTMLCanvasElement[] = [],
        pw = 0,
        ph = 0,
        dead = false;
    const wind = { x: -999, y: -999, vx: 0, vy: 0 };

    function makeSprites() {
        readColors();
        sprites = [];
        const r = devicePixelRatio || 1;
        for (let i = 0; i < 8; i++) {
            const red = i % 4 === 3,
                sz = 48,
                cv = document.createElement("canvas");
            cv.width = cv.height = sz * r;
            const c = cv.getContext("2d")!;
            c.setTransform(r, 0, 0, r, 0, 0);
            const col = red ? C.sred : C.ink,
                L = sz * 0.8,
                w = sz * (0.22 + rnd() * 0.08),
                pts = petalPts(sz / 2, sz * 0.9, -Math.PI / 2 + (rnd() - 0.5) * 0.3, L, w);
            for (let k = 1; k < pts.length; k++) graphiteSeg(c, pts[k - 1], pts[k], 2.8, col, red ? 0.9 : 0.75);
            for (let h = 0; h < 4; h++) {
                const y = sz * 0.9 - L * (0.25 + h * 0.14);
                graphiteSeg(c, { x: sz / 2 - w * 0.5, y: y + 3 }, { x: sz / 2 + w * 0.4, y: y - 3 }, 1.6, col, 0.3);
            }
            sprites.push(cv);
        }
    }
    const newPetal = (any: boolean): Petal => ({
        x: rnd() * pw,
        y: any ? rnd() * ph : -40 - rnd() * 120,
        s: 22 + rnd() * 22,
        vy: 0.25 + rnd() * 0.5,
        vx: 0,
        amp: 0.4 + rnd() * 0.8,
        fq: 0.004 + rnd() * 0.006,
        ph: rnd() * 6.28,
        rot: rnd() * 6.28,
        spin: (rnd() - 0.5) * 0.02,
        fl: rnd() * 6.28,
        flv: 0.01 + rnd() * 0.03,
        sp: Math.floor(rnd() * 8),
    });
    function size() {
        [, pw, ph] = fit(pc);
        const n = Math.round(clamp(pw / 85, 8, 18));
        while (petals.length < n) petals.push(newPetal(true));
        petals.length = n;
    }
    const onMove = (e: PointerEvent) => {
        wind.vx = e.clientX - wind.x;
        wind.vy = e.clientY - wind.y;
        wind.x = e.clientX;
        wind.y = e.clientY;
    };
    function fall(now: number) {
        if (dead) return;
        requestAnimationFrame(fall);
        if (document.hidden || !sprites.length) return;
        pctx.clearRect(0, 0, pw, ph);
        for (const p of petals) {
            p.y += p.vy;
            p.x += Math.sin(now * p.fq + p.ph) * p.amp + p.vx;
            p.vx *= 0.94;
            p.rot += p.spin;
            p.fl += p.flv;
            const d = Math.hypot(p.x - wind.x, p.y - wind.y);
            if (d < 110) {
                const k = (1 - d / 110) * 0.06;
                p.vx += clamp(wind.vx, -40, 40) * k;
                p.y += clamp(wind.vy, -40, 40) * k * 0.5;
            }
            if (p.y > ph + 50 || p.x < -80 || p.x > pw + 80) Object.assign(p, newPetal(false));
            pctx.save();
            pctx.translate(p.x, p.y);
            pctx.rotate(p.rot);
            pctx.scale(1, 0.35 + Math.abs(Math.cos(p.fl)) * 0.65);
            pctx.drawImage(sprites[p.sp], -p.s / 2, -p.s / 2, p.s, p.s);
            pctx.restore();
        }
        wind.vx *= 0.8;
        wind.vy *= 0.8;
    }
    /* Reduced motion: the petals lie still where they fell. */
    const still = () => {
        pctx.clearRect(0, 0, pw, ph);
        for (const p of petals) {
            pctx.save();
            pctx.translate(p.x, p.y);
            pctx.rotate(p.rot);
            pctx.scale(1, 0.35 + Math.abs(Math.cos(p.fl)) * 0.65);
            pctx.drawImage(sprites[p.sp], -p.s / 2, -p.s / 2, p.s, p.s);
            pctx.restore();
        }
    };
    const onResize = () => {
        size();
        if (reduce) still();
    };
    makeSprites();
    size();
    addEventListener("resize", onResize);
    if (reduce) still();
    else {
        addEventListener("pointermove", onMove, { passive: true });
        requestAnimationFrame(fall);
    }
    return {
        redraw: () => {
            makeSprites();
            if (reduce) still();
        },
        destroy() {
            dead = true;
            removeEventListener("resize", onResize);
            removeEventListener("pointermove", onMove);
        },
    };
}

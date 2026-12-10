import { C, readColors, reducedMotion, type Pt } from "./core";
export type { Pt };

/**
 * Shared flipbook runner: redraws a scene about 10 times a second with a new
 * wobble on every line each frame ("line boil"), pauses off screen, and draws
 * one still frame under reduced motion.
 */
export type Pen = {
    /** Wobbly polyline, gone over twice like a pencil. */
    rough(pts: Pt[], width: number, color: string, alpha: number, wob?: number): void;
    dot(x: number, y: number, r: number, color: string, alpha: number, fill?: boolean): void;
    j(a: number): number;
    ctx: CanvasRenderingContext2D;
};
export type Scene = {
    size(W: number, H: number): void;
    step(dt: number, t: number): void;
    draw(pen: Pen, W: number, H: number, t: number): void;
};

export function runFlipbook(cv: HTMLCanvasElement, scene: Scene, fps = 10) {
    const ctx = cv.getContext("2d")!;
    const reduce = reducedMotion();
    let W = 0,
        H = 0,
        dead = false,
        seen = true,
        last = 0,
        frame = 0,
        fs = 1;
    const fr = () => (fs = (fs * 16807) % 2147483647) / 2147483647;
    const j = (a: number) => (fr() - 0.5) * a;
    const pen: Pen = {
        ctx,
        j,
        rough(pts, width, color, alpha, wob = 1.4) {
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
        },
        dot(x, y, r, color, alpha, fill = false) {
            ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.arc(x + j(1), y + j(1), r, 0, 6.283);
            if (fill) {
                ctx.fillStyle = color;
                ctx.fill();
            } else {
                ctx.strokeStyle = color;
                ctx.lineWidth = 1;
                ctx.stroke();
            }
            ctx.globalAlpha = 1;
        },
    };
    const size = () => {
        const r = devicePixelRatio || 1;
        W = cv.clientWidth;
        H = cv.clientHeight;
        cv.width = Math.round(W * r);
        cv.height = Math.round(H * r);
        ctx.setTransform(r, 0, 0, r, 0, 0);
        scene.size(W, H);
    };
    const draw = (t: number) => {
        fs = (frame % 3) + 11;
        ctx.clearRect(0, 0, W, H);
        scene.draw(pen, W, H, t);
    };
    const loop = (now: number) => {
        if (dead) return;
        requestAnimationFrame(loop);
        if (!seen || document.hidden || now - last < 1000 / fps) return;
        const dt = last ? Math.min(3, (now - last) / 100) * 1.6 : 1;
        last = now;
        frame++;
        scene.step(dt, now);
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
        redraw() {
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

export { C };

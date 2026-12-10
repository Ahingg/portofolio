import { C, type Pen, type Scene } from "./flipbook";
import type { Pt } from "./core";

/**
 * A flower garden in ink, swaying in gusts of wind: sunflowers with red seed
 * spirals, daisies, tulips and grass, a moth looping over them, and now and
 * then a petal torn off and carried away.
 */
type Plant = { x: number; h: number; kind: "sun" | "daisy" | "tulip"; ph: number; r: number };
type Blade = { x: number; h: number; ph: number };
type Petal = { x: number; y: number; vx: number; vy: number; rot: number; life: number };

export function gardenScene(): Scene {
    let plants: Plant[] = [],
        grass: Blade[] = [],
        petals: Petal[] = [],
        W = 0,
        H = 0,
        gust = 0,
        gustT = 0;
    const rnd = Math.random;
    const wind = (t: number, x: number) => Math.sin(t * 0.0012 + x * 0.015) * 0.5 + gust;

    return {
        size(w, h) {
            W = w;
            H = h;
            plants = [];
            for (let x = 18; x < W - 10; x += 34 + rnd() * 40) {
                const roll = rnd(),
                    kind = roll < 0.4 ? "sun" : roll < 0.75 ? "daisy" : "tulip";
                plants.push({ x, h: H * (kind === "sun" ? 0.45 + rnd() * 0.35 : 0.2 + rnd() * 0.25), kind, ph: rnd() * 6.28, r: kind === "sun" ? 16 + rnd() * 12 : 7 + rnd() * 5 });
            }
            plants.sort((a, b) => b.h - a.h);
            grass = [];
            for (let x = 0; x < W; x += 6 + rnd() * 8) grass.push({ x, h: 14 + rnd() * 36, ph: rnd() * 6.28 });
            petals = [];
        },
        step(dt, t) {
            gustT -= dt;
            if (gustT <= 0) {
                gustT = 40 + rnd() * 60;
                gust = 0.6 + rnd() * 0.8;
            }
            gust *= 0.97;
            if (rnd() < 0.08 * dt) {
                const p = plants[Math.floor(rnd() * plants.length)];
                if (p) petals.push({ x: p.x, y: H - p.h, vx: 0.8 + rnd() * 1.2, vy: -0.3 + rnd() * 0.5, rot: rnd() * 6, life: 120 });
            }
            for (const p of petals) {
                p.x += (p.vx + wind(t, p.x) * 0.8) * dt;
                p.y += (p.vy + 0.25) * dt;
                p.rot += 0.15 * dt;
                p.life -= dt;
            }
            petals = petals.filter((p) => p.life > 0 && p.x < W + 20 && p.y < H);
        },
        draw(pen: Pen, _w, _h, t) {
            const stemAt = (p: Plant, u: number): Pt => {
                const bend = wind(t, p.x) * 0.35 + Math.sin(t * 0.002 + p.ph) * 0.06;
                return { x: p.x + bend * u * u * p.h * 0.5, y: H - u * p.h };
            };
            for (const p of plants) {
                const stem: Pt[] = [];
                for (let i = 0; i <= 12; i++) stem.push(stemAt(p, i / 12));
                pen.rough(stem, p.kind === "sun" ? 1.8 : 1.3, C.ink, 0.55);
                /* Leaves. */
                for (const [u, s] of [
                    [0.35, -1],
                    [0.55, 1],
                ] as const) {
                    const b = stemAt(p, u),
                        L = p.r * (p.kind === "sun" ? 1.6 : 1.3);
                    pen.rough([b, { x: b.x + s * L * 0.6, y: b.y - L * 0.5 }, { x: b.x + s * L, y: b.y - L * 0.1 }, b], 1.1, C.ink, 0.4);
                }
                const top = stemAt(p, 1),
                    tilt = wind(t, p.x) * 0.4;
                if (p.kind === "sun") {
                    const n = 16;
                    for (let k = 0; k < n; k++) {
                        const a = (k / n) * 6.283 + tilt,
                            a2 = a + 0.2,
                            r0 = p.r * 0.55;
                        pen.rough(
                            [
                                { x: top.x + Math.cos(a - 0.12) * r0, y: top.y + Math.sin(a - 0.12) * r0 * 0.8 },
                                { x: top.x + Math.cos(a2 - 0.1) * p.r * 1.25, y: top.y + Math.sin(a2 - 0.1) * p.r },
                                { x: top.x + Math.cos(a + 0.12) * r0, y: top.y + Math.sin(a + 0.12) * r0 * 0.8 },
                            ],
                            1.1,
                            C.ink,
                            0.6,
                            0.8,
                        );
                    }
                    /* Seed head: a little phyllotaxis spiral in red. */
                    for (let k = 0; k < 40; k++) {
                        const a = k * 2.399 + tilt,
                            rr = Math.sqrt(k / 40) * p.r * 0.5;
                        pen.dot(top.x + Math.cos(a) * rr, top.y + Math.sin(a) * rr * 0.85, 0.9, C.red, 0.7, true);
                    }
                } else if (p.kind === "daisy") {
                    for (let k = 0; k < 9; k++) {
                        const a = (k / 9) * 6.283 + tilt;
                        pen.rough([top, { x: top.x + Math.cos(a) * p.r, y: top.y + Math.sin(a) * p.r }], 1.6, C.ink, 0.55, 0.8);
                    }
                    pen.dot(top.x, top.y, 2.2, C.ink, 0.7, true);
                } else {
                    const r = p.r;
                    pen.rough(
                        [
                            { x: top.x - r, y: top.y - r * 1.4 },
                            { x: top.x - r * 0.9, y: top.y },
                            { x: top.x, y: top.y + r * 0.4 },
                            { x: top.x + r * 0.9, y: top.y },
                            { x: top.x + r, y: top.y - r * 1.4 },
                            { x: top.x + r * 0.4, y: top.y - r * 0.7 },
                            { x: top.x, y: top.y - r * 1.5 },
                            { x: top.x - r * 0.4, y: top.y - r * 0.7 },
                            { x: top.x - r, y: top.y - r * 1.4 },
                        ],
                        1.3,
                        C.sred,
                        0.85,
                        0.8,
                    );
                }
            }
            for (const g of grass) {
                const s = wind(t, g.x) * 0.5 + Math.sin(t * 0.003 + g.ph) * 0.15;
                pen.rough([{ x: g.x, y: H }, { x: g.x + s * g.h * 0.4, y: H - g.h * 0.6 }, { x: g.x + s * g.h, y: H - g.h }], 1, C.sink, 0.5, 0.8);
            }
            /* A moth looping over the flowers. */
            const mx = W * 0.5 + Math.sin(t * 0.0007) * W * 0.35,
                my = H * 0.25 + Math.sin(t * 0.0014) * H * 0.12,
                flap = Math.abs(Math.sin(t * 0.02)) * 7 + 2;
            pen.rough([{ x: mx, y: my }, { x: mx - 9, y: my - flap }, { x: mx - 11, y: my + 2 }, { x: mx, y: my }], 1.1, C.ink, 0.7, 0.6);
            pen.rough([{ x: mx, y: my }, { x: mx + 9, y: my - flap }, { x: mx + 11, y: my + 2 }, { x: mx, y: my }], 1.1, C.ink, 0.7, 0.6);
            for (const p of petals) {
                const a = p.rot;
                pen.rough(
                    [
                        { x: p.x, y: p.y },
                        { x: p.x + Math.cos(a) * 6 - Math.sin(a) * 2, y: p.y + Math.sin(a) * 6 + Math.cos(a) * 2 },
                        { x: p.x + Math.cos(a) * 8, y: p.y + Math.sin(a) * 8 },
                        { x: p.x + Math.cos(a) * 6 + Math.sin(a) * 2, y: p.y + Math.sin(a) * 6 - Math.cos(a) * 2 },
                        { x: p.x, y: p.y },
                    ],
                    1,
                    C.ink,
                    Math.min(0.6, p.life / 60),
                    0.5,
                );
            }
        },
    };
}

/** Droplets and specks rising from the red band below, like bubbles from a source. */
export function risingScene(): Scene {
    type Drop = { x: number; y: number; r: number; v: number; wob: number; red: boolean; trail: Pt[] };
    let drops: Drop[] = [],
        W = 0,
        H = 0;
    const rnd = Math.random;
    const spawn = (any: boolean): Drop => ({
        x: rnd() * W,
        y: any ? H * (0.3 + rnd() * 0.7) : H + 10,
        r: 1.2 + rnd() * 3.2,
        v: 0.6 + rnd() * 1.4,
        wob: rnd() * 6.28,
        red: rnd() < 0.6,
        trail: [],
    });
    return {
        size(w, h) {
            W = w;
            H = h;
            drops = Array.from({ length: Math.round(Math.min(90, W / 18)) }, () => spawn(true));
        },
        step(dt) {
            for (const d of drops) {
                d.trail.push({ x: d.x, y: d.y });
                if (d.trail.length > 5) d.trail.shift();
                d.y -= d.v * dt * (0.6 + (d.y / H) * 0.8);
                d.x += Math.sin(d.y * 0.03 + d.wob) * 0.6;
                if (d.y < H * (0.05 + rnd() * 0.4)) Object.assign(d, spawn(false));
            }
        },
        draw(pen) {
            for (const d of drops) {
                const fade = Math.min(1, (d.y / H) * 1.4);
                if (d.trail.length > 1) pen.rough(d.trail, 0.9, d.red ? C.red : C.ink, 0.25 * fade, 0.6);
                pen.dot(d.x, d.y, d.r, d.red ? C.red : C.ink, 0.75 * fade, d.r < 2);
            }
        },
    };
}

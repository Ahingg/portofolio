import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { MarginSketch } from "./InkScenes";
import type { Project } from "../data/types";
import {
    C,
    ease,
    hatchOver,
    interpolate,
    menuBackdrop,
    onSchemeChange,
    readColors,
    reducedMotion,
    rowScratch,
    swash,
} from "../ink/core";

/** Stable pseudo-random numbers per project, so letters sit the same way on every render. */
function hashRand(key: string) {
    let h = 2166136261;
    for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
    return () => {
        h = Math.imul(h ^ (h >>> 15), 2246822507);
        h = Math.imul(h ^ (h >>> 13), 3266489909);
        return ((h ^= h >>> 16) >>> 0) / 4294967296;
    };
}

/** Each letter knocked a little out of line: offset, tilt, now and then bigger, smaller or italic. */
function Letters({ text, seed }: { text: string; seed: string }) {
    const r = hashRand(seed);
    return (
        <>
            {[...text].map((ch, i) => {
                const y = (r() - 0.5) * 0.16,
                    rot = (r() - 0.5) * 10,
                    roll = r(),
                    size = roll < 0.14 ? 1.2 : roll > 0.9 ? 0.84 : 1,
                    italic = r() < 0.1;
                const base = `translateY(${y.toFixed(3)}em) rotate(${rot.toFixed(1)}deg)`;
                return ch === " " ? (
                    <span key={i}> </span>
                ) : (
                    <span
                        key={i}
                        className={italic ? "ch it" : "ch"}
                        data-base={base}
                        style={{ transform: base, fontSize: size !== 1 ? `${size}em` : undefined }}
                    >
                        {ch}
                    </span>
                );
            })}
        </>
    );
}

/**
 * "Things I built" as a stacked title menu: big names with letters out of
 * line, stepping down a diagonal. Picking a row (hover or focus) scatters its
 * letters and lets them fall back into place, wipes red paint across with
 * scraped hatching, and drops a slanted tag on the name.
 */
export function WorkMenu({ projects }: { projects: Project[] }) {
    const listRef = useRef<HTMLDivElement>(null);
    const bgRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const list = listRef.current!;
        const items = [...list.querySelectorAll<HTMLAnchorElement>(".item")];
        const hov = items.map(() => ({ h: 0, t: 0, x: 0 }));
        const reduce = reducedMotion();
        const N = items.length;
        let animating = false;

        const paintItems = () =>
            items.forEach((el, i) => {
                const s = hov[i],
                    e = ease(s.h);
                el.style.marginLeft = `${s.x.toFixed(1)}px`;
                el.style.transform = `translateX(${interpolate(e, [0, 1], [0, 16]).toFixed(1)}px)`;
                el.querySelector<HTMLCanvasElement>("canvas.paint")!.style.clipPath = `inset(0 ${interpolate(e, [0, 1], [100, 0]).toFixed(1)}% 0 0)`;
                el.classList.toggle("on", s.h > 0.45);
            });
        /* Diagonal: the first row sits furthest right, each next one steps left. */
        const layout = () => {
            const step = innerWidth < 600 ? 0 : Math.min(56, innerWidth * 0.035);
            hov.forEach((s, i) => (s.x = (N - 1 - i) * step));
            paintItems();
        };
        const tick = () => {
            let moving = false;
            for (const s of hov) {
                const d = s.t - s.h;
                if (Math.abs(d) > 0.002) {
                    s.h += d * (reduce ? 1 : 0.16);
                    moving = true;
                } else s.h = s.t;
            }
            paintItems();
            if (moving) requestAnimationFrame(tick);
            else animating = false;
        };
        const scatter = (el: HTMLElement) => {
            if (reduce) return;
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
        };
        const setHover = (i: number, v: number) => {
            if (v && !hov[i].t) scatter(items[i]);
            hov[i].t = v;
            if (!animating) {
                animating = true;
                requestAnimationFrame(tick);
            }
        };
        const paint = () => {
            readColors();
            items.forEach((el) => {
                const pc = el.querySelector<HTMLCanvasElement>("canvas.paint")!;
                swash(pc, C.paint);
                hatchOver(pc);
                rowScratch(el.querySelector<HTMLCanvasElement>("canvas.scratch")!, el.querySelector("h3")!.getBoundingClientRect().width);
            });
            if (bgRef.current) menuBackdrop(bgRef.current);
        };
        const offs = items.map((el, i) => {
            const on = () => setHover(i, 1),
                off = () => setHover(i, 0);
            el.addEventListener("pointerenter", on);
            el.addEventListener("pointerleave", off);
            el.addEventListener("focus", on);
            el.addEventListener("blur", off);
            return () => {
                el.removeEventListener("pointerenter", on);
                el.removeEventListener("pointerleave", off);
                el.removeEventListener("focus", on);
                el.removeEventListener("blur", off);
            };
        });
        let timer = 0,
            lastW = 0;
        const ro = new ResizeObserver(() => {
            if (list.clientWidth === lastW) return;
            lastW = list.clientWidth;
            clearTimeout(timer);
            timer = window.setTimeout(() => {
                paint();
                layout();
            }, 150);
        });
        ro.observe(list);
        document.fonts.ready.then(() => {
            paint();
            layout();
        });
        const offScheme = onSchemeChange(paint);
        return () => {
            offs.forEach((f) => f());
            ro.disconnect();
            clearTimeout(timer);
            offScheme();
        };
    }, [projects]);

    return (
        <>
            <canvas ref={bgRef} className="work-bg" aria-hidden="true" />
            <MarginSketch side="left" start={0} />
            <div className="menu" ref={listRef}>
                {projects.map((p) => (
                    <Link key={p.slug} className="item" to={`/projects/${p.slug}`} aria-label={`${p.name}: ${p.tagline}`}>
                        <canvas className="scratch" aria-hidden="true" />
                        <canvas className="paint" aria-hidden="true" />
                        <div className="nm">
                            <h3 aria-hidden="true">
                                <Letters text={p.name} seed={p.slug} />
                            </h3>
                            {p.menuTag && (
                                <span className="tag" aria-hidden="true">
                                    {p.menuTag}
                                </span>
                            )}
                        </div>
                        <div className="info">
                            <p className="what">{p.tagline}</p>
                            <p className="meta">
                                {p.platform} · {p.year}
                            </p>
                        </div>
                    </Link>
                ))}
            </div>
        </>
    );
}

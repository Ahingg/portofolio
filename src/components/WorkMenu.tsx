import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import type { Project } from "../data/types";
import { C, ease, interpolate, onSchemeChange, readColors, reducedMotion, swash } from "../ink/core";

/**
 * "Things I built": every row visible at once, laid on a gentle arc. Hovering
 * or focusing a row eases it in with interpolate: red paint wipes across it,
 * the row slides out and grows a touch.
 */
export function WorkMenu({ projects }: { projects: Project[] }) {
    const listRef = useRef<HTMLDivElement>(null);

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
                el.style.transform = `translateX(${(s.x + interpolate(e, [0, 1], [0, 18])).toFixed(1)}px) scale(${interpolate(e, [0, 1], [1, 1.025]).toFixed(3)})`;
                el.querySelector("canvas")!.style.clipPath = `inset(0 ${interpolate(e, [0, 1], [100, 0]).toFixed(1)}% 0 0)`;
                el.classList.toggle("on", s.h > 0.45);
            });
        const arc = () => {
            const narrow = innerWidth < 600,
                mid = (N - 1) / 2,
                R = N * 1.6;
            hov.forEach((s, i) => {
                const y = i - mid;
                s.x = narrow ? 0 : (Math.sqrt(R * R - y * y) - Math.sqrt(R * R - mid * mid)) * 90;
            });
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
        const setHover = (i: number, v: number) => {
            hov[i].t = v;
            if (!animating) {
                animating = true;
                requestAnimationFrame(tick);
            }
        };
        const paint = () => {
            readColors();
            items.forEach((el) => swash(el.querySelector("canvas")!, C.paint));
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
        let timer = 0;
        const ro = new ResizeObserver(() => {
            clearTimeout(timer);
            timer = window.setTimeout(() => {
                paint();
                arc();
            }, 150);
        });
        ro.observe(list);
        paint();
        arc();
        const offScheme = onSchemeChange(paint);
        return () => {
            offs.forEach((f) => f());
            ro.disconnect();
            clearTimeout(timer);
            offScheme();
        };
    }, [projects]);

    return (
        <div className="menu" ref={listRef}>
            {projects.map((p) => (
                <Link key={p.slug} className="item" to={`/projects/${p.slug}`}>
                    <canvas aria-hidden="true" />
                    <h3>{p.name}</h3>
                    <p className="what">{p.tagline}</p>
                    <p className="meta">
                        {p.platform} · {p.year}
                    </p>
                </Link>
            ))}
        </div>
    );
}

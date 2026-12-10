import { useEffect, useRef } from "react";
import { C, clamp, fit, readColors, reducedMotion, rnd, splat, type Ctx } from "../ink/core";

/**
 * Reading progress as an ink line down the right edge. It fills as the page
 * scrolls and splashes paint at each section it passes.
 */
export function PageTrack({ sections }: { sections: string[] }) {
    const boxRef = useRef<HTMLDivElement>(null);
    const svgRef = useRef<SVGSVGElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const trk = svgRef.current!,
            tc = canvasRef.current!;
        const reduce = reducedMotion();
        let tctx: Ctx | null = null,
            tlen = 0,
            miles: number[] = [],
            splashed: boolean[] = [];
        const marks = sections.map((id) => document.getElementById(id)).filter((m): m is HTMLElement => !!m);
        const pageProg = () => {
            const max = document.documentElement.scrollHeight - innerHeight;
            return max > 0 ? clamp(scrollY / max, 0, 1) : 0;
        };
        const update = () => {
            if (!tlen) return;
            const pr = pageProg(),
                off = tlen * (1 - pr);
            trk.querySelectorAll<SVGPathElement>(".tk").forEach((el) => {
                el.style.strokeDasharray = String(tlen);
                el.style.strokeDashoffset = String(off);
            });
            const h = trk.clientHeight,
                w = trk.clientWidth;
            miles.forEach((m, i) => {
                if (!splashed[i] && pr >= m - 0.003 && tctx) {
                    splashed[i] = true;
                    readColors();
                    const x = 46 + w / 2,
                        y = 46 + m * h,
                        c = tctx;
                    let k = 0;
                    const grow = () => {
                        splat(c, x, y, 6 + k * 3, k % 2 ? C.red : C.paint, rnd() * 6.28);
                        if (++k < 4 && !reduce) requestAnimationFrame(grow);
                    };
                    grow();
                }
            });
        };
        const build = () => {
            const h = trk.clientHeight,
                w = trk.clientWidth;
            if (!h) return;
            [tctx] = fit(tc);
            let d = `M${w / 2} 0`;
            for (let y = 0; y <= h; y += h / 50) d += ` L${(w / 2 + Math.sin(y * 0.045) * 5 + (rnd() - 0.5) * 2.5).toFixed(1)} ${y.toFixed(1)}`;
            const max = document.documentElement.scrollHeight - innerHeight;
            miles = marks.map((m) => clamp((m.getBoundingClientRect().top + scrollY - 72) / Math.max(1, max), 0, 1));
            splashed = miles.map(() => false);
            trk.innerHTML =
                `<path d="${d}" fill="none" stroke="var(--c-line)" stroke-width="2"/>` +
                `<path class="tk" d="${d}" fill="none" stroke="var(--c-paint)" stroke-width="7" stroke-linecap="round"/>` +
                `<path class="tk" d="${d}" fill="none" stroke="var(--c-red)" stroke-width="1.4" stroke-linecap="round" transform="translate(4 0)"/>` +
                miles.map((m) => `<circle cx="${w / 2}" cy="${(m * h).toFixed(1)}" r="4.5" fill="var(--c-bg)" stroke="var(--c-mute)" stroke-width="1.5"/>`).join("");
            tlen = trk.querySelector<SVGPathElement>(".tk")!.getTotalLength();
            update();
        };
        let timer = 0;
        const ro = new ResizeObserver(() => {
            clearTimeout(timer);
            timer = window.setTimeout(build, 200);
        });
        ro.observe(document.body);
        addEventListener("scroll", update, { passive: true });
        addEventListener("ink-accent", build);
        build();
        return () => {
            ro.disconnect();
            clearTimeout(timer);
            removeEventListener("scroll", update);
            removeEventListener("ink-accent", build);
        };
    }, [sections]);

    return (
        <div className="track" aria-hidden="true" ref={boxRef}>
            <canvas ref={canvasRef} />
            <svg ref={svgRef} />
        </div>
    );
}

import { useEffect, useRef } from "react";
import { Github, Instagram, Linkedin, Mail } from "lucide-react";
import { PROFILE } from "../data/profile";
import { MarginSketch, RisingScene } from "./InkScenes";
import { Letters } from "./Letters";
import { flames, inkRule, onSchemeChange, readColors, scatterLetters, zigzag } from "../ink/core";

/** Redraws a canvas painter on mount, on resize and when the scheme flips. */
function usePainted(paint: (root: HTMLElement) => void) {
    const ref = useRef<HTMLElement>(null);
    useEffect(() => {
        const el = ref.current!;
        const run = () => {
            readColors();
            paint(el);
        };
        let timer = 0;
        const ro = new ResizeObserver(() => {
            clearTimeout(timer);
            timer = window.setTimeout(run, 150);
        });
        ro.observe(el);
        run();
        const off = onSchemeChange(run);
        return () => {
            ro.disconnect();
            clearTimeout(timer);
            off();
        };
    }, [paint]);
    return ref;
}

const paintRecord = (el: HTMLElement) => {
    el.querySelectorAll<HTMLCanvasElement>(".num canvas").forEach(zigzag);
    el.querySelectorAll<HTMLCanvasElement>("canvas.rule").forEach(inkRule);
    flames(el.querySelector<HTMLCanvasElement>("canvas.bg")!);
};

/**
 * Where I've been: the lab, the Academy and LeetCode, each drawn like the work
 * menu (big names with letters out of line, a slanted tag) with its numbers
 * handwritten over red scribbles. A pencil rule separates the rows, and
 * droplets rise from the red band below.
 */
export function Record() {
    const ref = usePainted(paintRecord);
    useEffect(() => {
        const el = ref.current!;
        const rows = [...el.querySelectorAll<HTMLElement>(".rec")];
        const offs = rows.map((row) => {
            const on = () => scatterLetters(row);
            row.addEventListener("pointerenter", on);
            return () => row.removeEventListener("pointerenter", on);
        });
        return () => offs.forEach((f) => f());
    }, [ref]);
    return (
        <section className="band rec-band above-ink" id="experience" ref={ref}>
            <canvas className="bg" aria-hidden="true" />
            <RisingScene />
            <MarginSketch side="left" start={2} />
            <div className="wrap">
                <h2 className="work-head">Where I&rsquo;ve been</h2>
                <div className="recs">
                    {PROFILE.record.map((r, i) => (
                        <article className="rec" key={r.org} style={{ marginLeft: `calc(${i} * min(56px, 3.5vw))` }}>
                            <div className="rec-name">
                                <h3 aria-label={r.org}>
                                    <span aria-hidden="true">
                                        <Letters text={r.org} seed={r.org} />
                                    </span>
                                </h3>
                                <span className="tag">{r.tag}</span>
                                <p className="rec-note">{r.note}</p>
                            </div>
                            <ul className="nums">
                                {r.numbers.map((n) => (
                                    <li className="num" key={n.label}>
                                        <canvas aria-hidden="true" />
                                        <b>{n.value}</b>
                                        <span>{n.label}</span>
                                    </li>
                                ))}
                            </ul>
                            <canvas className="rule" aria-hidden="true" />
                        </article>
                    ))}
                </div>
            </div>
        </section>
    );
}

const ICONS = { mail: Mail, github: Github, linkedin: Linkedin, instagram: Instagram };

export function Contact() {
    return (
        <>
            <section className="band contact-band above-ink" id="contact">
                <div className="wrap grid2">
                    <h2>Let&rsquo;s make something</h2>
                    <ul>
                        {PROFILE.links.map((link) => {
                            const Icon = ICONS[link.icon];
                            return (
                                <li key={link.label}>
                                    <a href={link.href} target="_blank" rel="noreferrer noopener">
                                        <span className="inline-flex items-center gap-2">
                                            <Icon size={16} aria-hidden="true" />
                                            {link.label}
                                        </span>
                                        <span>{link.value}</span>
                                    </a>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            </section>
            <footer className="site-foot above-ink">
                <span>
                    © {new Date().getFullYear()} {PROFILE.name}
                </span>
                <span>The page takes your strokes; they dry in a few seconds.</span>
            </footer>
        </>
    );
}

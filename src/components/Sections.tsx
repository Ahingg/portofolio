import { useEffect, useRef } from "react";
import { Github, Instagram, Linkedin, Mail } from "lucide-react";
import { PROFILE } from "../data/profile";
import { MarginSketch } from "./InkScenes";
import { flames, onSchemeChange, readColors, zigzag } from "../ink/core";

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

const paintStats = (el: HTMLElement) => el.querySelectorAll<HTMLCanvasElement>(".stat canvas").forEach(zigzag);
const paintFlames = (el: HTMLElement) => flames(el.querySelector<HTMLCanvasElement>("canvas.bg")!);

export function Stats() {
    const ref = usePainted(paintStats);
    return (
        <section className="band above-ink" aria-label="Numbers" ref={ref}>
            <MarginSketch side="right" start={1} />
            <div className="wrap stats">
                {PROFILE.stats.map((s) => (
                    <div className="stat" key={s.label}>
                        <canvas aria-hidden="true" />
                        <b>{s.value}</b>
                        <span>{s.label}</span>
                    </div>
                ))}
            </div>
        </section>
    );
}

export function Experience() {
    const ref = usePainted(paintFlames);
    return (
        <section className="band exp-band above-ink" id="experience" ref={ref}>
            <canvas className="bg" aria-hidden="true" />
            <MarginSketch side="left" start={2} />
            <h2 className="sr-only-name">Experience</h2>
            <div className="wrap exp">
                {PROFILE.experience.map((job) => (
                    <div className="job" key={job.org}>
                        <h3>{job.org}</h3>
                        <span className="when">{job.when}</span>
                        <ul>
                            {job.points.map((p) => (
                                <li key={p}>{p}</li>
                            ))}
                        </ul>
                    </div>
                ))}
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

import { useEffect, useRef } from "react";
import { createNameInk } from "../ink/hero";
import { onSchemeChange } from "../ink/core";

/**
 * The painted name. The real heading stays in the DOM for screen readers and
 * search; the canvas is decoration.
 */
export function NameInk({ name }: { name: string }) {
    const boxRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const box = boxRef.current!,
            cv = canvasRef.current!;
        const words = name.split(" ");
        const linesFor = (w: number) =>
            w < 560 ? words : [words[0], words.slice(1).join(" ")];
        let ink: ReturnType<typeof createNameInk> | null = null;
        let lastW = 0,
            timer = 0,
            alive = true;
        const ro = new ResizeObserver(() => {
            clearTimeout(timer);
            timer = window.setTimeout(() => {
                if (ink && box.clientWidth !== lastW) {
                    lastW = box.clientWidth;
                    ink.redraw();
                }
            }, 150);
        });
        document.fonts
            .load('900 100px "Playfair Display"')
            .catch(() => undefined)
            .then(() => document.fonts.ready)
            .then(() => {
                if (!alive) return;
                lastW = box.clientWidth;
                ink = createNameInk(box, cv, linesFor);
                ro.observe(box);
            });
        const off = onSchemeChange(() => ink?.redraw());
        return () => {
            alive = false;
            clearTimeout(timer);
            ro.disconnect();
            off();
            ink?.destroy();
        };
    }, [name]);

    return (
        <>
            <h1 className="sr-only-name">{name}</h1>
            <div className="namebox" ref={boxRef}>
                <canvas ref={canvasRef} aria-hidden="true" />
            </div>
        </>
    );
}

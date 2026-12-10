import { useEffect, useRef, useState } from "react";
import { createPetals, createPointerInk } from "../ink/background";
import { getBrush, setBrush, subscribeBrush, type Brush } from "../ink/brush";
import { onSchemeChange } from "../ink/core";
import { getAccent, setAccent, type Accent } from "../ink/accent";

const TOOLS: { id: Brush; label: string; path: React.ReactNode }[] = [
    {
        id: "graphite",
        label: "Graphite",
        path: (
            <>
                <path d="M4 20l1.2-4.8L15.5 4.9a2 2 0 0 1 2.8 0l.8.8a2 2 0 0 1 0 2.8L8.8 18.8z" />
                <path d="M13.5 6.9l3.6 3.6" />
                <path d="M4 20l3-.8" />
            </>
        ),
    },
    {
        id: "nib",
        label: "Calligraphy nib",
        path: (
            <>
                <path d="M12 2.5l5.5 8.5L12 21.5 6.5 11z" />
                <circle cx="12" cy="11" r="1.6" />
                <path d="M12 12.6v8.9" />
            </>
        ),
    },
    {
        id: "paint",
        label: "Paint brush",
        path: (
            <>
                <path d="M20.5 3.5l-9 9" />
                <path d="M13.8 7.2l3 3" />
                <path d="M10.5 12.5c-2.6-.6-4.9 1.1-5 3.8-.1 1.8-1.2 3-2.5 3.7 3.4 1.2 8.6.4 9.3-3.6.2-1.4-.4-3.1-1.8-3.9z" />
            </>
        ),
    },
    {
        id: "off",
        label: "No brush",
        path: (
            <>
                <circle cx="12" cy="12" r="8.5" />
                <path d="M6 18L18 6" />
            </>
        ),
    },
];

/**
 * Site-wide ink: falling petals, the visitor's own brush strokes, and the
 * brush picker. Both canvases sit behind content.
 */
export function InkLayers() {
    const petalsRef = useRef<HTMLCanvasElement>(null);
    const strokesRef = useRef<HTMLCanvasElement>(null);
    const clearRef = useRef<() => void>(() => {});
    const [brush, setLocal] = useState<Brush>(getBrush());

    const [accent, setAcc] = useState<Accent>(getAccent());
    useEffect(() => subscribeBrush(setLocal), []);

    useEffect(() => {
        const petals = createPetals(petalsRef.current!);
        const strokes = createPointerInk(strokesRef.current!);
        clearRef.current = strokes.clear;
        const off = onSchemeChange(petals.redraw);
        return () => {
            off();
            petals.destroy();
            strokes.destroy();
        };
    }, []);

    return (
        <>
            <canvas ref={petalsRef} className="ink-layer petals" aria-hidden="true" />
            <canvas ref={strokesRef} className="ink-layer strokes" aria-hidden="true" />
            <div className="ink-tools" role="toolbar" aria-label="Brush" aria-orientation="vertical">
                {TOOLS.map((t) => (
                    <button
                        key={t.id}
                        type="button"
                        aria-pressed={brush === t.id}
                        aria-label={t.label}
                        title={t.label}
                        onClick={() => {
                            setBrush(t.id);
                            if (t.id === "off") clearRef.current();
                        }}
                    >
                        <svg viewBox="0 0 24 24">{t.path}</svg>
                    </button>
                ))}
                <span className="ink-tools-sep" aria-hidden="true" />
                {(["red", "blue"] as const).map((a) => (
                    <button
                        key={a}
                        type="button"
                        className={`swatch ${a}`}
                        aria-pressed={accent === a}
                        aria-label={a === "red" ? "Red ink" : "Blue ink"}
                        title={a === "red" ? "Red ink" : "Blue ink"}
                        onClick={() => {
                            setAccent(a);
                            setAcc(a);
                        }}
                    >
                        <span />
                    </button>
                ))}
            </div>
        </>
    );
}

import { useEffect, useRef } from "react";
import { createSea } from "../ink/sea";
import { createMarginSketch } from "../ink/doodles";
import { onSchemeChange } from "../ink/core";

/** The flipbook sea behind the hero. */
export function SeaScene() {
    const ref = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        const sea = createSea(ref.current!);
        const off = onSchemeChange(sea.redraw);
        return () => {
            off();
            sea.destroy();
        };
    }, []);
    return <canvas ref={ref} className="sea" aria-hidden="true" />;
}

/** A pencil that keeps sketching down one side of a section. */
export function MarginSketch({ side, start = 0 }: { side: "left" | "right"; start?: number }) {
    const ref = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        const s = createMarginSketch(ref.current!, start);
        return () => s.destroy();
    }, [start]);
    return <canvas ref={ref} className={`margin-sketch ${side}`} aria-hidden="true" />;
}

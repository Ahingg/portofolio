import { useEffect, useRef } from "react";
import { createSea } from "../ink/sea";
import { createMarginSketch } from "../ink/doodles";
import { onSchemeChange } from "../ink/core";
import { runFlipbook, type Scene } from "../ink/flipbook";
import { gardenScene, risingScene } from "../ink/garden";

function Flipbook({ make, className }: { make: () => Scene; className: string }) {
    const ref = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        const fb = runFlipbook(ref.current!, make());
        const off = onSchemeChange(fb.redraw);
        return () => {
            off();
            fb.destroy();
        };
    }, [make]);
    return <canvas ref={ref} className={className} aria-hidden="true" />;
}

/** A flower garden swaying in the wind, left of the work menu. */
export const GardenScene = () => <Flipbook make={gardenScene} className="garden" />;
/** Droplets rising from the red band at the bottom of the page. */
export const RisingScene = () => <Flipbook make={risingScene} className="rising" />;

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

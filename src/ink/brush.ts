import { C, graphiteSeg, nibSeg, paintSeg, type Bristle, type Ctx, type Pt } from "./core";

export type Brush = "graphite" | "nib" | "paint" | "off";
const KEY = "pf-brush";
const listeners = new Set<(b: Brush) => void>();
let current: Brush = (() => {
    try {
        const v = localStorage.getItem(KEY);
        if (v === "graphite" || v === "nib" || v === "paint" || v === "off") return v;
    } catch {
        /* storage blocked */
    }
    return "graphite";
})();

export const getBrush = () => current;
export function setBrush(b: Brush) {
    current = b;
    try {
        localStorage.setItem(KEY, b);
    } catch {
        /* storage blocked */
    }
    listeners.forEach((l) => l(b));
}
export function subscribeBrush(l: (b: Brush) => void) {
    listeners.add(l);
    return () => {
        listeners.delete(l);
    };
}

export type StrokeState = { br: Bristle[]; red: boolean };

/** One pointer segment with the active brush; v is pointer speed. */
export function drawWith(c: Ctx, kind: Brush, p0: Pt, p1: Pt, v: number, st: StrokeState) {
    const col = st.red ? C.sred : C.sink;
    if (kind === "graphite") graphiteSeg(c, p0, p1, Math.max(5, 11 - v / 6), col, 0.6);
    else if (kind === "nib") nibSeg(c, p0, p1, Math.max(2.5, 15 - v / 4), col);
    else if (kind === "paint") paintSeg(c, p0, p1, st.br, 22, col);
}

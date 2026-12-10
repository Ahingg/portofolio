/** Site accent: blood red by default, ink blue as the alternative. */
export type Accent = "red" | "blue";
const KEY = "pf-accent";

export function getAccent(): Accent {
    try {
        return localStorage.getItem(KEY) === "blue" ? "blue" : "red";
    } catch {
        return "red";
    }
}

/** Applies the accent to the root and tells every canvas to repaint. */
export function setAccent(a: Accent) {
    document.documentElement.dataset.accent = a;
    try {
        localStorage.setItem(KEY, a);
    } catch {
        /* storage blocked */
    }
    dispatchEvent(new Event("ink-accent"));
}

/** Call once before the first render so there is no flash of the wrong colour. */
export function applyStoredAccent() {
    document.documentElement.dataset.accent = getAccent();
}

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

/** Points the tab icon at the brush X in the current accent colour. */
function applyIcon(a: Accent) {
    const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (link) link.href = a === "blue" ? "/icon-blue.svg" : "/icon.svg";
}

/** Applies the accent to the root and tells every canvas to repaint. */
export function setAccent(a: Accent) {
    document.documentElement.dataset.accent = a;
    applyIcon(a);
    try {
        localStorage.setItem(KEY, a);
    } catch {
        /* storage blocked */
    }
    dispatchEvent(new Event("ink-accent"));
}

/** Call once before the first render so there is no flash of the wrong colour. */
export function applyStoredAccent() {
    const a = getAccent();
    document.documentElement.dataset.accent = a;
    applyIcon(a);
}

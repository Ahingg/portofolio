import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

// Self-hosted, so there is no render-blocking request to a font CDN.
// Playfair Display for names and titles, Caveat for handwritten numbers,
// Instrument Sans for reading.
import "@fontsource/playfair-display/700.css";
import "@fontsource/playfair-display/900.css";
import "@fontsource/playfair-display/900-italic.css";
import "@fontsource/caveat/700.css";
import "@fontsource-variable/instrument-sans";

import "./index.css";
import App from "./App.tsx";
import { applyStoredAccent } from "./ink/accent";

applyStoredAccent();

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <App />
    </StrictMode>,
);

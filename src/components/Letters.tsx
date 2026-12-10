/** Stable pseudo-random numbers per project, so letters sit the same way on every render. */
function hashRand(key: string) {
    let h = 2166136261;
    for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
    return () => {
        h = Math.imul(h ^ (h >>> 15), 2246822507);
        h = Math.imul(h ^ (h >>> 13), 3266489909);
        return ((h ^= h >>> 16) >>> 0) / 4294967296;
    };
}

/** Each letter knocked a little out of line: offset, tilt, now and then bigger, smaller or italic. */
export function Letters({ text, seed }: { text: string; seed: string }) {
    const r = hashRand(seed);
    /* Letters are grouped per word so a long name wraps between words, never inside one. */
    const words = text.split(" ");
    return (
        <>
            {words.map((word, w) => (
                <span key={w} className="word">
                    {w > 0 && " "}
                    <span className="nowrap">
                        {[...word].map((ch, i) => {
                            const y = (r() - 0.5) * 0.16,
                                rot = (r() - 0.5) * 10,
                                roll = r(),
                                size = roll < 0.14 ? 1.2 : roll > 0.9 ? 0.84 : 1,
                                italic = r() < 0.1;
                            const base = `translateY(${y.toFixed(3)}em) rotate(${rot.toFixed(1)}deg)`;
                            return (
                                <span
                                    key={i}
                                    className={italic ? "ch it" : "ch"}
                                    data-base={base}
                                    style={{ transform: base, fontSize: size !== 1 ? `${size}em` : undefined }}
                                >
                                    {ch}
                                </span>
                            );
                        })}
                    </span>
                </span>
            ))}
        </>
    );
}

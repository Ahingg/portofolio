import { Link } from "react-router-dom";

export function Nav() {
    return (
        <nav className="ink-nav" aria-label="Main">
            <Link className="sig" to="/">
                Xaviero<span>.</span>
            </Link>
            <Link className="l" to="/#work">
                Work
            </Link>
            <Link className="l hide" to="/#experience">
                Experience
            </Link>
            <Link className="l" to="/#contact">
                Contact
            </Link>
        </nav>
    );
}

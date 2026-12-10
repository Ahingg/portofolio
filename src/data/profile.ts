export const PROFILE = {
    /** One line under the painted name. */
    headline: "iOS developer and software engineer.",
    intro: "Final-year Computer Science at BINUS, Apple Developer Academy learner, two years teaching 10+ courses as a lab assistant.",
    /**
     * CV downloads shown as hero buttons. Drop the PDFs into `public/cv/` and
     * list them here; an empty list hides the buttons.
     */
    cv: [] as { label: string; href: string }[],
    /**
     * "Where I've been": each place with its numbers, drawn like the work menu.
     * Numbers are handwritten over red scribbles.
     */
    record: [
        {
            org: "BINUS Software Laboratory",
            tag: "Lab assistant · 2024 to 2026",
            note: "Taught Software Engineering, iOS and more; built the reference apps for web, Android, Rust desktop and RabbitMQ.",
            numbers: [
                { value: "10+", label: "courses taught" },
                { value: "30+", label: "courses qualified to teach" },
                { value: "2×", label: "Best Teaching Index" },
            ],
        },
        {
            org: "Apple Developer Academy",
            tag: "Learner · Mar to Dec 2026",
            note: "Taggo and Chemzy shipped to App Store Connect; tech lead of Ataraxia, a Unity roguelite on TestFlight.",
            numbers: [
                { value: "5", label: "team projects" },
                { value: "2", label: "apps on App Store Connect" },
                { value: "Lead", label: "tech lead on most teams" },
            ],
        },
        {
            org: "LeetCode",
            tag: "Every single day",
            note: "79 easy, 148 medium, 61 hard, all archived in a repo.",
            numbers: [
                { value: "288", label: "problems solved" },
                { value: "300", label: "day streak" },
                { value: "61", label: "hard ones" },
            ],
        },
    ],
    name: "Xaviero Yamin Loganta",
    shortName: "Xaviero",
    /** Hero thesis — dual positioning, iOS and general software engineering. */
    role: "iOS Developer & Software Engineer",
    location: "Jakarta / Tangerang, Indonesia",
    statement:
        "Curious About Everything, i has always encouraged to develop various type of technologies, varying from Competitive Programming, Web, iOS, AR, Database, Game, and more. Love to solve problems both in teamwork and individual project. Open to any opportunities to improve my self.",
    bio: [
        "I'm a Computer Science student at BINUS University Jakarta and a Learner at the Apple Developer Academy @ BINUS in Tangerang, where I work across iOS development, UI/UX design and research.",
        "Most of my recent work is Swift: SwiftUI, ARKit and RealityKit on iOS and iPadOS, AppKit and Core Graphics on macOS. Before that, and still, when a project needs it — I work full-stack: Go and PostgreSQL on the backend, React and TypeScript on the front, Unity when the thing is a game.",
        "What I care about in a codebase is that the layers stay honest: a domain that cannot import a renderer, a view that cannot fetch, a single source of truth for anything a user can see.",
    ],
    academy: {
        title: "Learner",
        org: "Apple Developer Academy @ BINUS",
        place: "Tangerang",
        period: "Mar – Dec 2026",
        focus: ["iOS Development", "UI/UX Design", "Research"],
    },
    education: {
        title: "Computer Science",
        org: "BINUS University",
        place: "Jakarta",
    },
    skills: [
        {
            group: "Apple platforms",
            items: [
                "Swift 6",
                "SwiftUI",
                "ARKit",
                "RealityKit",
                "AppKit",
                "Core Graphics",
                "CloudKit",
                "App Clips",
            ],
        },
        {
            group: "Backend & web",
            items: [
                "Go",
                "Gin",
                "PostgreSQL",
                "React",
                "TypeScript",
                "Tailwind CSS",
                "RabbitMQ",
            ],
        },
        {
            group: "Practice",
            items: [
                "MVVM",
                "Protocol-oriented design",
                "async/await",
                "Unit testing",
                "UI/UX design",
                "Git workflow",
            ],
        },
    ],
    links: [
        {
            label: "Email",
            value: "xaviero.yamin28@gmail.com",
            href: "mailto:xaviero.yamin28@gmail.com",
            icon: "mail" as const,
        },
        {
            label: "GitHub",
            value: "github.com/Ahingg",
            href: "https://github.com/Ahingg",
            icon: "github" as const,
        },
        {
            label: "LinkedIn",
            value: "in/xavieroyamin",
            href: "https://linkedin.com/in/xavieroyamin/",
            icon: "linkedin" as const,
        },
        {
            label: "Instagram",
            value: "@ahingsiapa",
            href: "https://instagram.com/ahingsiapa",
            icon: "instagram" as const,
        },
    ],
};

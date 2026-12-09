export const PROFILE = {
    /** One line under the painted name. */
    headline: "iOS developer and software engineer.",
    intro: "Final-year Computer Science at BINUS, Apple Developer Academy learner, two years teaching 10+ courses as a lab assistant.",
    /**
     * CV downloads shown as hero buttons. Drop the PDFs into `public/cv/` and
     * list them here; an empty list hides the buttons.
     */
    cv: [] as { label: string; href: string }[],
    /** Handwritten numbers. */
    stats: [
        { value: "288", label: "LeetCode problems archived, about 300-day streak" },
        { value: "10+", label: "courses taught as a lab assistant" },
        { value: "2×", label: "Best Teaching Index award" },
        { value: "38", label: "unit tests behind Chemzy's chemistry engine" },
    ],
    experience: [
        {
            org: "Apple Developer Academy",
            when: "Learner, Mar to Dec 2026",
            points: [
                "Shipped Taggo and Chemzy to App Store Connect",
                "Tech lead of Ataraxia, a Unity roguelite on TestFlight",
                "Built the face detection pipeline of Pro-Potion",
            ],
        },
        {
            org: "BINUS Software Laboratory",
            when: "Lab assistant, Jan 2024 to Jan 2026",
            points: [
                "Taught 10+ courses incl. Software Engineering and iOS",
                "Two Best Teaching Index awards",
                "Built reference apps: web, Android, Rust desktop, RabbitMQ",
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

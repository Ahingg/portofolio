import { Link } from "react-router-dom";
import { PROFILE } from "../data/profile";
import { PROJECTS } from "../data/projects";
import { NameInk } from "../components/NameInk";
import { WorkMenu } from "../components/WorkMenu";
import { PageTrack } from "../components/PageTrack";
import { GardenScene, SeaScene } from "../components/InkScenes";
import { Contact, Record } from "../components/Sections";

const ORDERED = [...PROJECTS.filter((p) => p.featured), ...PROJECTS.filter((p) => !p.featured)];
const TRACKED = ["top", "work", "experience", "contact"];

export default function Home() {
    return (
        <>
            <header className="band hero above-ink" id="top">
                <SeaScene />
                <div className="wrap">
                    <NameInk name={PROFILE.name} />
                    <div className="under">
                        <div>
                            <p className="role">{PROFILE.headline}</p>
                            <p className="bio">{PROFILE.intro}</p>
                        </div>
                        <div className="cta">
                            <Link className="btn red" to="/#work">
                                See the work
                            </Link>
                            {PROFILE.cv.map((cv) => (
                                <a key={cv.href} className="btn" href={cv.href} target="_blank" rel="noreferrer noopener">
                                    {cv.label}
                                </a>
                            ))}
                            <Link className="btn" to="/#contact">
                                Get in touch
                            </Link>
                        </div>
                    </div>
                </div>
            </header>

            <section className="band work above-ink" id="work">
                <GardenScene />
                <div className="wrap">
                    <h2 className="work-head">Things I built</h2>
                    <WorkMenu projects={ORDERED} />
                </div>
            </section>

            <Record />
            <Contact />
            <PageTrack sections={TRACKED} />
        </>
    );
}

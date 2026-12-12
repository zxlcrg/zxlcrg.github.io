import Stage from "./Stage";
import Projects from "./Projects";
import Mark from "./Mark";
import AiDetail from "./AiDetail";

const EMAIL = "leon.razib@gmail.com";

// One entry per scene, in scroll order. The id names the shape the lights
// take in Stage.js; everything a visitor reads is here.
const scenes = [
  { id: "hello", name: "Leon" },
  { id: "me", name: "That’s me" },
  { id: "engineer", name: "Engineer" },
  { id: "senior", name: "Senior" },
  { id: "lead", name: "Team Lead" },
  { id: "seven", name: "Seven platforms" },
  { id: "ai", name: "AI and ML" },
  { id: "rebuilt", name: "Rebuilt" },
  { id: "team", name: "The team" },
  { id: "tools", name: "Tools" },
  { id: "talk", name: "Talk" },
];

export default function HomePage() {
  return (
    <>
      <Stage />

      <header className="bar">
        <a className="bar__name" href="#hello"><Mark />Leon Chandra Razib</a>
        <a className="btn btn--quiet" href={`mailto:${EMAIL}`}>Email me</a>
      </header>

      <nav className="rail" aria-label="Scenes">
        {scenes.map((s) => (
          <a key={s.id} href={`#${s.id}`} data-rail={s.id}>
            <span>{s.name}</span>
          </a>
        ))}
      </nav>

      <main>
        <section className="scene" id="hello" data-scene="hello" aria-labelledby="hello-h">
          <div className="scene__text">
            <h1 id="hello-h">I build software, and I lead the people who build it.</h1>
            <p>Leon Chandra Razib. Nine years in, based in Dhaka.</p>
            <div className="actions">
              <a className="btn btn--primary" href={`mailto:${EMAIL}`}>Email me</a>
              <a className="btn btn--quiet" href="#me">Scroll</a>
            </div>
          </div>
        </section>

        <section className="scene" id="me" data-scene="me" aria-labelledby="me-h">
          <div className="scene__text">
            <h2 id="me-h">Nice to meet you.</h2>
            <p>That’s me, drawn in the same lights.</p>
          </div>
        </section>

        <section className="scene" id="engineer" data-scene="engineer" aria-labelledby="engineer-h">
          <div className="scene__text">
            <p className="scene__when">Dhaka Tribune, 2017 to 2018</p>
            <h2 id="engineer-h">I started as a software engineer.</h2>
            <p>I built pages and templates in React for two national news sites, on newsroom deadlines.</p>
          </div>
        </section>

        <section className="scene" id="senior" data-scene="senior" aria-labelledby="senior-h">
          <div className="scene__text">
            <p className="scene__when">Meena Bazar, 2018 to 2021</p>
            <h2 id="senior-h">Then senior engineer.</h2>
            <p>I built an online grocery store end to end: the screens, the APIs and the servers. I was promoted here.</p>
          </div>
        </section>

        <section className="scene" id="lead" data-scene="lead" aria-labelledby="lead-h">
          <div className="scene__text">
            <p className="scene__when">PulseTech, 2021 to now</p>
            <h2 id="lead-h">Now I lead the team.</h2>
            <p>Five to eight engineers and four platforms that 14,000+ pharmacies run on.</p>
          </div>
        </section>

        <section className="scene" id="seven" data-scene="seven" aria-labelledby="seven-h">
          <Projects />
        </section>

        <section className="scene" id="ai" data-scene="ai" aria-labelledby="ai-h">
          <AiDetail />
        </section>

        <section className="scene" id="rebuilt" data-scene="rebuilt" aria-labelledby="rebuilt-h">
          <div className="scene__text">
            <h2 id="rebuilt-h">I rebuild what is already running.</h2>
            <p>
              I led a major Angular migration and the architecture upgrades behind four live
              platforms, so they stay secure, easy to change and ready to grow.
            </p>
          </div>
        </section>

        <section className="scene" id="team" data-scene="team" aria-labelledby="team-h">
          <div className="scene__text">
            <h2 id="team-h">I lead from the front.</h2>
            <p>
              A team of 5 to 8 engineers. I set the direction, review the work and mentor, and I
              still write code: 4,400+ commits of my own.
            </p>
          </div>
        </section>

        <section className="scene" id="tools" data-scene="tools" aria-labelledby="tools-h">
          <div className="scene__text">
            <h2 id="tools-h">My languages and frameworks.</h2>
            <dl className="kit">
              <div><dt>More languages</dt><dd>Python, Kotlin</dd></div>
              <div><dt>More frameworks</dt><dd>React, Next.js, .NET, Flutter</dd></div>
              <div><dt>Data and cloud</dt><dd>MySQL, PostgreSQL, Redis, Docker, AWS</dd></div>
            </dl>
          </div>
        </section>

        <section className="scene scene--talk" id="talk" data-scene="talk" aria-labelledby="talk-h">
          <div className="scene__text">
            <h2 id="talk-h">Let’s build something.</h2>
            <a className="talk__mail" href={`mailto:${EMAIL}`}>{EMAIL}</a>
            <p>Open to team lead and senior engineering roles, in Dhaka or remote.</p>
            <ul className="talk__links">
              <li><a href="https://linkedin.com/in/leon-chandra-razib-a65391248">LinkedIn</a></li>
              <li><a href="https://github.com/zxlcrg">GitHub</a></li>
            </ul>
            <p className="talk__note">B.Sc. in Computer Science and Engineering, Northern University Bangladesh.</p>
          </div>
        </section>
      </main>
    </>
  );
}

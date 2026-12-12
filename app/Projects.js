"use client";

import { useEffect, useState } from "react";

// The "7" scene's picker. Choosing a project asks the stage to spell its
// name in lights (a "stage:word" event, see Stage.js) and shows, in two
// lines, what it is and what Leon did on it. Scrolling away lets go.
// Everything said here comes from the CV.

const AT_PULSETECH = "Team lead at PulseTech, 2021 to now";

const projects = [
  {
    name: "MedBox", role: AT_PULSETECH,
    text: "Where pharmacies order their medicine from distributors. I lead its team and still write its front end and APIs.",
    href: "https://medboxbd.com",
  },
  {
    name: "Medipos", role: AT_PULSETECH,
    text: "The till and the stock room of a pharmacy, sold as a subscription. I lead its team and write its code alongside them.",
    href: "https://medipos.app",
  },
  {
    name: "Medicart", role: AT_PULSETECH,
    text: "An online shop for medicine and healthcare, built by the team I lead.",
    href: "https://medicart.health",
  },
  {
    name: "MedBox AI", role: AT_PULSETECH,
    text: "The company’s operations brain. I rebuilt its reporting so people ask in plain words, and I built its demand forecasts.",
    href: "https://ai.medboxbd.com",
  },
  {
    name: "PulseTech ERP", role: AT_PULSETECH,
    text: "The company’s own accounting and operations system, which I maintain.",
  },
  {
    name: "MeenaBazar", role: "Senior engineer at Meena Bazar, 2018 to 2021",
    text: "An online grocery store. I built it in Angular and Laravel, designed its APIs and ran its servers on AWS.",
    href: "https://meenabazaronline.com",
  },
  {
    name: "Dhaka Tribune", role: "Engineer at Dhaka Tribune, 2017 to 2018",
    text: "Two national news sites, in English and in Bangla. I built their pages and templates in React.",
    href: "https://dhakatribune.com",
  },
  {
    name: "Somiti", role: "My own project", own: true,
    text: "A savings and loan platform for many groups at once, with proper double-entry books. Next.js and PostgreSQL.",
  },
  {
    name: "Fleet GPS Tracker", role: "My own project", own: true,
    text: "An Android app that shows a fleet’s drivers live on a map. Kotlin and Supabase.",
  },
];

export default function Projects() {
  const [open, setOpen] = useState(null);
  const chosen = projects.find((p) => p.name === open) || null;

  // Tell the stage which name to spell, or to go back to the "7".
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("stage:word", { detail: open }));
  }, [open]);

  // The stage lets go when the page scrolls to another scene.
  useEffect(() => {
    const release = () => setOpen(null);
    window.addEventListener("stage:release", release);
    return () => window.removeEventListener("stage:release", release);
  }, []);

  return (
    <div className={`scene__text projects${chosen ? " is-open" : ""}`}>
      <h2 id="seven-h">Seven platforms, all live.</h2>
      <ul className="chips" aria-label="Projects">
        {projects.map((p) => (
          <li key={p.name}>
            <button
              type="button"
              className={p.own ? "is-own" : undefined}
              aria-pressed={open === p.name}
              onClick={() => setOpen(open === p.name ? null : p.name)}
            >
              {p.name}
            </button>
          </li>
        ))}
      </ul>
      <div className="project" aria-live="polite">
        {chosen ? (
          <>
            <p className="scene__when">{chosen.role}</p>
            <p>
              {chosen.text}
              {chosen.href && (
                <>
                  {" "}
                  <a href={chosen.href}>Visit {chosen.href.replace("https://", "")}</a>
                </>
              )}
            </p>
          </>
        ) : (
          <p className="project__hint">Seven at work, two of my own. Pick one.</p>
        )}
      </div>
    </div>
  );
}

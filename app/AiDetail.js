"use client";

import { useEffect, useState } from "react";

// The AI scene's words. Closed, it is one sentence. Opened, the lights
// spell "Forecast" (a "stage:word" event, see Stage.js) and four lines say
// what the system actually does, in Leon's own description of it.
export default function AiDetail() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent("stage:word", { detail: open ? "Forecast" : null }));
  }, [open]);

  // The stage lets go when the page scrolls to another scene.
  useEffect(() => {
    const release = () => setOpen(false);
    window.addEventListener("stage:release", release);
    return () => window.removeEventListener("stage:release", release);
  }, []);

  return (
    <div className={`scene__text detail${open ? " is-open" : ""}`}>
      <h2 id="ai-h">I put AI to work.</h2>
      <div className="detail__body" aria-live="polite">
        {open ? (
          <>
            <p className="scene__when">MedBox AI, at PulseTech</p>
            <ul className="detail__list">
              <li>It learns from past sales and predicts next month’s demand, medicine by medicine.</li>
              <li>It says what to buy, how much of it, and what that will cost.</li>
              <li>It forecasts sales and points to the strategies most likely to grow them.</li>
              <li>Under it: EMA, SARIMA and a machine-learning blend.</li>
            </ul>
          </>
        ) : (
          <p>
            I built a system that predicts which medicines a distributor will need next month, and
            rebuilt reporting so 50+ colleagues ask in plain words instead of writing SQL.
          </p>
        )}
      </div>
      <button type="button" className="btn btn--quiet" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? "Close" : "What it does"}
      </button>
    </div>
  );
}

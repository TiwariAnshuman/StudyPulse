import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

import { scrollToId } from "../scroll";
import Reveal from "./Reveal";

export default function HeroSection() {
  return (
    <section aria-labelledby="hero-heading" className="relative overflow-x-clip">
      {/* Quiet background: faint lines and one soft green accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[620px] overflow-hidden"
      >
        <div className="lp-lines lp-lines-bg absolute inset-y-0 -left-12 -right-12 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
        <div className="absolute -right-32 -top-32 h-[420px] w-[420px] rounded-full bg-primary-subtle opacity-80 blur-3xl" />
      </div>

      <div className="relative mx-auto grid w-full max-w-[1200px] min-w-0 items-center gap-10 px-4 pb-16 pt-10 sm:px-6 sm:pt-16 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-6 lg:gap-12 lg:px-8 lg:pb-24 lg:pt-20">
        <div className="min-w-0">
          <h1
            id="hero-heading"
            className="max-w-3xl text-[40px] font-semibold leading-[1.06] tracking-tight text-ink sm:text-[56px] lg:text-[64px]"
          >
            <span className="lp-rise block" style={{ "--d": "60ms" }}>
              Your preparation deserves
            </span>
            <span className="lp-rise block text-primary" style={{ "--d": "160ms" }}>
              more than a checklist.
            </span>
          </h1>

          <p
            className="lp-rise mt-6 max-w-2xl text-base leading-7 text-muted sm:text-xl sm:leading-8"
            style={{ "--d": "280ms" }}
          >
            Plan your study, track your actual effort and understand your exam
            performance — all in one place.
          </p>

          <div
            className="lp-rise mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center"
            style={{ "--d": "380ms" }}
          >
            <Link to="/register" className="btn btn-primary min-h-12 px-6 text-base">
              Get Started
              <ArrowRight size={18} />
            </Link>

            <a
              href="#features"
              onClick={(event) => {
                event.preventDefault();
                scrollToId("features");
              }}
              className="btn btn-secondary min-h-12 px-6 text-base"
            >
              Explore Features
            </a>
          </div>

          <p
            className="lp-rise mt-4 text-sm text-muted"
            style={{ "--d": "460ms" }}
          >
            Built for focused preparation. Designed around your progress.
          </p>
        </div>

        <Reveal
          delay={250}
          className="relative flex min-w-0 w-full justify-center md:justify-self-center"
        >
          <img
            src="/studypulse-hero.png"
            alt="StudyPulse dashboard preview showing study consistency, focus time, subject progress and mock test analytics"
            className="h-auto w-full max-w-[560px] object-contain"
          />
        </Reveal>
      </div>
    </section>
  );
}

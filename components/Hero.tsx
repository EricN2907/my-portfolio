"use client";
import { CvActions } from "./CvActions";

import { useContent } from "./ContentProvider";
import WeatherWidget from "./WeatherWidget";

export default function Hero() {
  const { profile } = useContent();

  return (
    <section className="mega-typo">
      {/* Top Status & Weather Badges */}
      <div className="hero-top-badges">
        <p className="hero-status-pill hero-current-role">
          <span className="status-dot" aria-hidden="true" />
          {profile.role}
        </p>
        <WeatherWidget variant="pill" />
      </div>

      <div className="mega-top">
        <span className="mega-name">{profile.name.toUpperCase()}</span>
        <span className="mega-year">
          <svg className="deco-sparkle" viewBox="0 0 40 40">
            <path
              d="M20,15 L20,0 M10,15 L0,5 M30,15 L40,5"
              stroke="#E63946"
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
          2026
        </span>
      </div>

      <h1 className="mega-center">
        PORTFOLIO
        <svg className="deco-arrow" viewBox="0 0 80 50">
          <path
            d="M10,40 Q40,10 70,40"
            stroke="#E63946"
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
          />
          <polygon points="65,35 75,45 70,40" fill="#E63946" />
        </svg>
      </h1>

      <div className="mega-bottom">
        <p className="mega-tagline">
          {profile.tagline}
        </p>
      </div>

      {/* Quick Navigation Action Pills */}
      <div className="hero-quick-actions">
        <a href="#projects" className="hero-action-btn primary">
          <i className="fa-solid fa-code"></i> Explore Projects
        </a>
        <CvActions className="hero-action-btn secondary" />
        <a href="#contact" className="hero-action-btn ghost">
          <i className="fa-solid fa-paper-plane"></i> Contact Me
        </a>
      </div>
    </section>
  );
}

"use client";
import { useContent } from "./ContentProvider";




export default function SocialHub() {
  const { socials: socialLinks, profile: { cv: useContentCv } } = useContent();
  return (
    <section className="social-hub-section reveal-on-scroll">
      <div className="social-hub-container">
        <div className="social-hub-header text-center">
          <span className="social-hub-tag">
            <i className="fa-solid fa-link"></i> CONNECTIVITY
          </span>
          <h3 className="social-hub-title">Channels &amp; Social Connect</h3>
        </div>

        <div className="social-hub-grid">
          {socialLinks.map((item, index) => (
            <a
              key={index}
              href={item.badgeClass === "resume-pill" ? useContentCv : item.url}
              target={item.isExternal ? "_blank" : undefined}
              rel={item.isExternal ? "noopener noreferrer" : undefined}
              className={`social-pill ${item.badgeClass}`}
              title={`${item.name}: ${item.handle}`}
            >
              <div className="social-pill-icon">
                <i className={item.icon}></i>
              </div>
              <div className="social-pill-text">
                <span className="social-pill-name">{item.name}</span>
                <span className="social-pill-handle">{item.handle}</span>
              </div>
              <i className="fa-solid fa-arrow-up-right-from-square social-pill-arrow"></i>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

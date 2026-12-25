"use client";
import { zaloUrl } from "@/lib/zalo";
import TechIcon from "./TechIcon";
import { useContent } from "./ContentProvider";




export default function SocialHub() {
  const { socials, profile } = useContent();
  const socialLinks = socials.map(item => {
    if (item.badgeClass === "phone-pill") {
      return { ...item, name: "Zalo", handle: profile.phone, url: zaloUrl(profile.phone), isExternal: true };
    }
    if (item.badgeClass === "resume-pill") {
      return { ...item, handle: "Xem CV", url: "/cv", isExternal: false };
    }
    return item;
  });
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
              href={item.url}
              target={item.isExternal ? "_blank" : undefined}
              rel={item.isExternal ? "noopener noreferrer" : undefined}
              className={`social-pill ${item.badgeClass}`}
              title={`${item.name}: ${item.handle}`}
            >
              <div className="social-pill-icon">
                {item.badgeClass === "phone-pill" ? <TechIcon name="zalo" /> : <i className={item.icon}></i>}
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

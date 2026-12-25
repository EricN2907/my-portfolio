"use client";
import { zaloUrl } from "@/lib/zalo";
import TechIcon from "./TechIcon";

import { useContent } from "./ContentProvider";
import Signature from "./Signature";

export default function Footer() {
  const {profile,socials}=useContent();
  return (
    <footer className="footer-new">
      <div className="footer-container">
        <div className="footer-left">
          <div className="footer-brand">
            <span className="brand-logo footer-logo">
              <span className="brand-first">Eric</span>
              <span className="brand-nem-wrapper" title="Nem">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/signature_nem_blue.png"
                  alt="Nem"
                  className="brand-sig-img sig-light"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/signature_nem_white.png"
                  alt="Nem"
                  className="brand-sig-img sig-dark"
                />
              </span>
            </span>
            <p className="footer-tagline">
              Xây dựng kiến trúc hệ thống vững chắc, hiệu suất tối đa và mở rộng linh hoạt cho tương lai.
            </p>
            <div className="footer-signature-container">
              <Signature name="EricNem" allowCustomDraw={false} defaultMode="trimmed" />
            </div>
          </div>

          <div className="footer-contact-items">
            <div className="footer-item">
              <i className="fa-solid fa-location-dot"></i>
              <span>{profile.location}</span>
            </div>
            <div className="footer-item">
              <TechIcon name="zalo" />
              <a href={zaloUrl(profile.phone)} target="_blank" rel="noopener noreferrer">Zalo · {profile.phone}</a>
            </div>
            <div className="footer-item">
              <i className="fa-solid fa-envelope"></i>
              <a href={`mailto:${profile.email}`}>{profile.email}</a>
            </div>
          </div>
        </div>

        <div className="footer-right">
          <h3>Navigation &amp; Connect</h3>
          <div className="footer-quick-links">
            <a href="#about">About</a>
            <a href="#services">Services</a>
            <a href="#tech-stack">Tech Stack</a>
            <a href="#experience">Milestones</a>
            <a href="#projects">Projects</a>
            <a href="#contact">Contact</a>
          </div>

          <div className="footer-socials">
            <a
              href={socials.find(s=>s.badgeClass==="github-pill")?.url||"https://github.com/EricN2907"}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub"
              title="GitHub Profile"
            >
              <i className="fa-brands fa-github"></i>
            </a>
            <a
              href={socials.find(s=>s.badgeClass==="facebook-pill")?.url||"https://www.facebook.com/Nemsadboiz2907"}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              title="Facebook Profile"
            >
              <i className="fa-brands fa-facebook"></i>
            </a>
            <a
              href={`mailto:${profile.email}`}
              aria-label="Email"
              title="Send an Email"
            >
              <i className="fa-solid fa-envelope"></i>
            </a>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <p>&copy; {new Date().getFullYear()} Nguyen Hoang Nam (EricNem). All rights reserved.</p>
        <p className="footer-tech-credit">
          Powered by <strong>Next.js App Router</strong> &bull; TypeScript &bull; Custom Animations
        </p>
      </div>
    </footer>
  );
}

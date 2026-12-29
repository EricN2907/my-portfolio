"use client";

import { useContent } from "./ContentProvider";

export default function SocialHub() {
  const { socials } = useContent();
  const links = socials.filter(item => !["phone-pill", "email-pill", "resume-pill"].includes(item.badgeClass));
  if (!links.length) return null;

  return (
    <nav className="contact-socials" aria-label="Mạng xã hội">
      {links.map((item, index) => (
        <a key={index} href={item.url} target={item.isExternal ? "_blank" : undefined}
          rel={item.isExternal ? "noopener noreferrer" : undefined} title={item.handle}>
          <i className={item.icon} aria-hidden="true" /> {item.name}
          <i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" />
        </a>
      ))}
    </nav>
  );
}

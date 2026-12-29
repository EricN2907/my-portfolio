"use client";

export default function Footer() {
  return (
    <footer className="footer-new">
      <nav className="footer-quick-links" aria-label="Footer">
        <a href="#about">About</a>
        <a href="#services">Learning</a>
        <a href="#tech-stack">Tech Stack</a>
        <a href="#experience">Milestones</a>
        <a href="#projects">Projects</a>
        <a href="#contact">Contact</a>
      </nav>
      <div className="footer-bottom">
        <p>&copy; {new Date().getFullYear()} Nguyen Hoang Nam (EricNem). All rights reserved.</p>
      </div>
    </footer>
  );
}

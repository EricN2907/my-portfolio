"use client";

import Signature from "./Signature";

export default function About() {
  return (
    <>
      <section className="hero-profile reveal-on-scroll">
        <div className="profile-avatar-container">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://avatars.githubusercontent.com/u/136496226?v=4"
            alt="Hoang Nam Profile"
            className="profile-pic"
          />
          <div className="avatar-badge" title="Verified Developer">
            <i className="fa-solid fa-circle-check"></i>
          </div>
        </div>

        <div className="profile-info-intro">
          <h3 className="profile-name-heading">Nguyễn Hoàng Nam</h3>
          <p className="profile-role-sub">Backend Developer &amp; Cloud Enthusiast</p>
        </div>

        <div className="action-buttons">
          <a href="/Nguyen-Hoang-Nam-CV.pdf" target="_blank" className="btn btn-outline cv-btn">
            <i className="fa-solid fa-file-arrow-down"></i> Download CV
          </a>
          <a href="#contact" className="btn btn-outline contact-quick-btn">
            <i className="fa-solid fa-envelope"></i> Contact Me
          </a>
        </div>

        <div className="social-icons" style={{ marginTop: "25px" }}>
          <a
            href="https://github.com/EricN2907"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub Profile"
          >
            <i className="fa-brands fa-github"></i>
          </a>
          <a
            href="https://www.facebook.com/Nemsadboiz2907"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Facebook Profile"
          >
            <i className="fa-brands fa-facebook"></i>
          </a>
          <a href="mailto:nemnguyenhoang2907@gmail.com" aria-label="Send Email">
            <i className="fa-solid fa-envelope"></i>
          </a>
        </div>
      </section>

      <section id="about" className="quotes-section reveal-on-scroll">
        <div className="section-header text-center">
          <span className="section-badge">
            <i className="fa-solid fa-heart"></i> Mindset
          </span>
          <h2 className="section-title">My Philosophy</h2>
          <p className="section-subtitle">
            Những nguyên tắc kim chỉ nam định hình phong cách làm việc và tư duy lập trình của mình.
          </p>
        </div>

        <div className="philosophy-panel">
          <div className="philosophy-manifesto">
            <span className="philosophy-eyebrow">A NOTE TO MYSELF</span>
            <span className="philosophy-quote-mark" aria-hidden="true">“</span>
            <blockquote className="philosophy-quote">
              Cuộc sống không phải lúc nào cũng màu hồng,<br className="philosophy-linebreak" />
              muốn thấy <em>cầu vồng</em> phải chấp nhận những cơn mưa.
            </blockquote>
            <div className="philosophy-signoff">
              <span className="philosophy-note">Keep learning. Keep building.</span>
              <Signature name="Eric Nem" allowCustomDraw={false} defaultMode="font" className="philosophy-signature" />
            </div>
          </div>
          <div className="philosophy-principles">
            <article className="philosophy-principle">
              <span className="philosophy-number" aria-hidden="true">01 /</span>
              <div>
                <h3>Làm chủ công nghệ</h3>
                <p>“Hãy chơi code và đừng để code chơi.”</p>
              </div>
              <i className="fa-solid fa-bolt" aria-hidden="true" />
            </article>
            <article className="philosophy-principle">
              <span className="philosophy-number" aria-hidden="true">02 /</span>
              <div>
                <h3>Kiến tạo tương lai</h3>
                <p>“If life hasn’t given you a miracle, create one.”</p>
              </div>
              <i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true" />
            </article>
          </div>
        </div>
      </section>
    </>
  );
}

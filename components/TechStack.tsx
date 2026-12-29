"use client";
import { useContent } from "./ContentProvider";

import TiltCard from "./TiltCard";
import TechIcon from "./TechIcon";

export default function TechStack() {
  const { skills: skillBadges, profile } = useContent();
  return (
    <section id="tech-stack" className="tech-section reveal-on-scroll">
      <div className="section-header text-center">
        <span className="section-badge">
          <i className="fa-solid fa-microchip"></i> Technology Ecosystem
        </span>
        <h2 className="section-title">Tech Stack &amp; Tools</h2>
        <p className="section-subtitle">
          Những công nghệ mình dùng để xây dựng giao diện, API và triển khai ứng dụng web.
        </p>
      </div>

      <div className="tech-container">
        <div className="tech-grid">
          <TiltCard className="tech-card-tilt" maxTilt={6}>
            <div className="tech-card">
              <TechIcon name="dotnet" />
              <h3>C# / .NET</h3>
              <h4>Backend Core</h4>
              <p>Viết API bằng C# và .NET, tổ chức mã theo Clean Architecture và truy cập dữ liệu với EF Core.</p>
            </div>
          </TiltCard>

          <TiltCard className="tech-card-tilt" maxTilt={6}>
            <div className="tech-card">
              <TechIcon name="architecture" />
              <h3>System Design</h3>
              <h4>Architecture</h4>
              <p>Phân chia trách nhiệm giữa các thành phần và áp dụng nguyên lý SOLID khi thiết kế phần mềm.</p>
            </div>
          </TiltCard>

          <TiltCard className="tech-card-tilt" maxTilt={6}>
            <div className="tech-card">
              <TechIcon name="amazonaws" />
              <h3>AWS Cloud</h3>
              <h4>Infrastructure</h4>
              <p>Triển khai API serverless với AWS Lambda, API Gateway và DynamoDB.</p>
            </div>
          </TiltCard>

          <TiltCard className="tech-card-tilt" maxTilt={6}>
            <div className="tech-card">
              <TechIcon name="database" />
              <h3>Databases</h3>
              <h4>SQL &amp; NoSQL</h4>
              <p>Thiết kế bảng, viết truy vấn PostgreSQL và dùng Redis để lưu đệm dữ liệu.</p>
            </div>
          </TiltCard>
        </div>

        <div className="tech-image">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            loading="lazy"
            decoding="async"
            src={profile.avatar}
            alt={profile.name}
            ref={img => { if (img?.complete && !img.naturalWidth) img.hidden = true; }}
            onLoad={event => { event.currentTarget.hidden = false; }}
            onError={event => { event.currentTarget.hidden = true; }}
          />
        </div>
      </div>

      <div className="skill-pills-container">
        {skillBadges.map((badge, idx) => (
          <div key={idx} className="skill-pill">
            <TechIcon name={badge.icon} />
            <span>{badge.name}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

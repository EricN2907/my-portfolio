"use client";
import { useContent } from "./ContentProvider";

import TiltCard from "./TiltCard";




export default function Experience() {
  const { experience: timelineData } = useContent();
  return (
    <section id="experience" className="experience-section reveal-on-scroll">
      <div className="section-header text-center">
        <span className="section-badge">
          <i className="fa-solid fa-timeline"></i> Milestones
        </span>
        <h2 className="section-title">Career Milestones</h2>
        <p className="section-subtitle">
          Quá trình trau dồi học thuật, thực chiến qua các dự án thực tế và những bước tiến kỹ thuật.
        </p>
      </div>

      <div className="timeline-container">
        <div className="timeline-line"></div>

        {timelineData.map((item, index) => (
          <div key={index} className={`timeline-item ${index % 2 === 0 ? "left" : "right"}`}>
            <div className="timeline-marker">
              <span className="timeline-dot"></span>
            </div>

            <TiltCard className="timeline-card-wrapper" maxTilt={5}>
              <div className="timeline-content">
                <div className="timeline-meta">
                  <span className="timeline-period">{item.period}</span>
                  <span className="timeline-type">{item.type}</span>
                </div>
                <h3 className="timeline-role">{item.role}</h3>
                <h4 className="timeline-org">
                  <i className="fa-solid fa-building-columns"></i> {item.organization}
                </h4>
                <p className="timeline-desc">{item.description}</p>
                <div className="timeline-skills">
                  {item.skills.map((skill, sIdx) => (
                    <span key={sIdx} className="timeline-skill-pill">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </TiltCard>
          </div>
        ))}
      </div>
    </section>
  );
}

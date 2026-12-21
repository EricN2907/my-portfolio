"use client";
import { useContent } from "./ContentProvider";

import { useState } from "react";
import TiltCard from "./TiltCard";




type CategoryFilter = "all" | "backend" | "cloud" | "ai";

export default function Projects() {
  const { projects: projectsData } = useContent();
  const [activeFilter, setActiveFilter] = useState<CategoryFilter>("all");

  const filteredProjects =
    activeFilter === "all"
      ? projectsData
      : projectsData.filter((p) => p.category === activeFilter);

  return (
    <section id="projects" className="projects-section reveal-on-scroll">
      <div className="section-header text-center">
        <span className="section-badge">
          <i className="fa-solid fa-laptop-code"></i> Portfolio Showcase
        </span>
        <h2 className="section-title">Featured Projects</h2>
        <p className="section-subtitle">
          Các dự án Backend thực chiến, hệ thống Serverless và ứng dụng trí tuệ nhân tạo được xây dựng với kiến trúc tối ưu.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="project-filter-tabs">
        <button
          className={`filter-tab ${activeFilter === "all" ? "active" : ""}`}
          onClick={() => setActiveFilter("all")}
        >
          <i className="fa-solid fa-border-all"></i> All ({projectsData.length})
        </button>
        <button
          className={`filter-tab ${activeFilter === "backend" ? "active" : ""}`}
          onClick={() => setActiveFilter("backend")}
        >
          <i className="fa-solid fa-server"></i> Backend & API (
          {projectsData.filter((p) => p.category === "backend").length})
        </button>
        <button
          className={`filter-tab ${activeFilter === "cloud" ? "active" : ""}`}
          onClick={() => setActiveFilter("cloud")}
        >
          <i className="fa-brands fa-aws"></i> Cloud & Serverless (
          {projectsData.filter((p) => p.category === "cloud").length})
        </button>
        <button
          className={`filter-tab ${activeFilter === "ai" ? "active" : ""}`}
          onClick={() => setActiveFilter("ai")}
        >
          <i className="fa-solid fa-brain"></i> AI & Data (
          {projectsData.filter((p) => p.category === "ai").length})
        </button>
      </div>

      {/* Projects Grid with 3D Tilt */}
      <div className="projects-grid">
        {filteredProjects.map((project) => (
          <TiltCard key={project.id} className="project-card-tilt" maxTilt={6}>
            <div className="project-card-new">
              <div className="project-img-wrapper">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={project.image} alt={project.title} loading="lazy" />
                <span className="project-category-tag">{project.categoryLabel}</span>
              </div>

              <div className="project-card-body">
                <h3>{project.title}</h3>
                <p>{project.description}</p>

                <div className="project-tech-tags">
                  {project.tags.map((tag, idx) => (
                    <span key={idx} className="tech-tag">
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="project-links">
                  <a
                    href={project.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-outline-small github-link-btn"
                  >
                    <i className="fa-brands fa-github"></i> Repository
                  </a>
                </div>
              </div>
            </div>
          </TiltCard>
        ))}
      </div>
    </section>
  );
}

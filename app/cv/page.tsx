import Link from "next/link";
import { CvDownload } from "@/components/CvActions";
import { publishedContent } from "@/lib/server/content";
import { zaloUrl } from "@/lib/zalo";
import styles from "./cv.module.css";

export const metadata = { title: "CV · EricN2907" };

export default async function CvPage() {
  const { profile, skills, experience, projects, socials } = await publishedContent();
  const github = socials.find(item => item.badgeClass === "github-pill");
  const groups = [
    { title: "Kinh nghiệm", entries: experience.filter(item => !/^education/i.test(item.type)) },
    { title: "Học vấn", entries: experience.filter(item => /^education/i.test(item.type)) },
  ];

  return (
    <main className={styles.page} lang="vi">
      <nav aria-label="Điều hướng CV" className={styles.toolbar}>
        <Link href="/">← Về portfolio</Link>
        <CvDownload className={styles.download} />
      </nav>
      <div className={styles.sheet}>
        <header>
          <h1>{profile.name}</h1>
          <p className={styles.role}>{profile.role}</p>
          <p>{profile.tagline}</p>
          <address>
            <a href={"mailto:" + profile.email}>{profile.email}</a>
            <a href={zaloUrl(profile.phone)}>Zalo · {profile.phone}</a>
            {github && <a href={github.url}>GitHub · {github.handle}</a>}
            <span>{profile.location}</span>
          </address>
        </header>
        {skills.length > 0 && (
          <section>
            <h2>Kỹ năng</h2>
            <p>{skills.map(skill => skill.name).join(" · ")}</p>
          </section>
        )}
        {groups.map(({ title, entries }) => entries.length > 0 && (
          <section key={title}>
            <h2>{title}</h2>
            {entries.map((entry, index) => (
              <article key={index}>
                <div className={styles.row}>
                  <h3>{entry.role}</h3>
                  <span>{entry.period}</span>
                </div>
                <strong>{entry.organization}</strong>
                <p>{entry.description}</p>
                <p className={styles.meta}>{entry.skills.join(" · ")}</p>
              </article>
            ))}
          </section>
        ))}
        {projects.length > 0 && (
          <section className={styles.projects}>
            <h2>Dự án</h2>
            {projects.map(project => (
              <article key={project.id}>
                <h3><a href={project.github}>{project.title}</a></h3>
                <p>{project.description}</p>
                <p className={styles.meta}>{project.tags.join(" · ")}</p>
              </article>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}

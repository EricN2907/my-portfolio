const aliases: Record<string, string> = {
  "fa-brands fa-microsoft": "dotnet",
  "fa-brands fa-aws": "amazonaws",
  "fa-solid fa-database": "postgresql",
  "fa-brands fa-docker": "docker",
  "fa-solid fa-bolt": "redis",
  "fa-solid fa-leaf": "mongodb",
  "fa-solid fa-cubes": "architecture",
  "fa-brands fa-git-alt": "githubactions",
  "fa-brands fa-react": "react",
  "fa-brands fa-python": "python",
};

const brands = new Set([...Object.values(aliases), "zalo"]);

export default function TechIcon({ name }: { name: string }) {
  const icon = aliases[name] ?? name;
  if (icon !== "architecture" && brands.has(icon)) {
    return (
      <span aria-hidden="true" className="tech-icon"
        style={{ maskImage: `url(/tech/${icon}.svg)` }} />
    );
  }
  return (
    <svg className="tech-icon" viewBox="0 0 24 24" aria-hidden="true"
      fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
      {icon === "architecture" ? (
        <path d="M8 3h8v5H8zM2 16h7v5H2zm13 0h7v5h-7zM12 8v4m-6.5 4v-4h13v4" />
      ) : icon === "database" ? (
        <>
          <ellipse cx="12" cy="5" rx="9" ry="3" />
          <path d="M3 5v14c0 4 18 4 18 0V5M3 12c0 4 18 4 18 0" />
        </>
      ) : (
        <path d="m7 6-5 6 5 6m10-12 5 6-5 6M14 4l-4 16" />
      )}
    </svg>
  );
}

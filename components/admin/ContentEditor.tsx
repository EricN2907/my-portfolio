"use client";
import { useState, useEffect } from "react";
import { defaultContent } from "@/lib/default-content";
import { contentSchema, type PortfolioContent } from "@/lib/models";
const labels: Record<string, string> = {
  profile: "Giới thiệu",
  projects: "Dự án",
  skills: "Kỹ năng",
  experience: "Kinh nghiệm",
  socials: "Liên kết",
  settings: "Giao diện",
  name: "Tên",
  role: "Vai trò",
  tagline: "Mô tả ngắn",
  avatar: "Ảnh đại diện",
  cv: "Tệp CV để tải xuống (PDF)",
  email: "Email công khai",
  phone: "Số Zalo / điện thoại",
  location: "Địa điểm",
  philosophy: "Phương châm",
  title: "Tiêu đề",
  category: "Nhóm",
  categoryLabel: "Tên nhóm",
  description: "Mô tả",
  image: "Ảnh",
  github: "Repository",
  tags: "Công nghệ",
  featured: "Nổi bật",
  icon: "Biểu tượng",
  period: "Thời gian",
  organization: "Tổ chức",
  type: "Loại",
  handle: "Tên hiển thị",
  url: "Đường dẫn",
  badgeClass: "Lớp giao diện",
  isExternal: "Mở tab mới",
  season: "Chủ đề mặc định",
  effects: "Bật hiệu ứng mặc định",
  id: "Mã",
};
const templates: Record<string, unknown> = {
  projects: {
    id: "new-project",
    title: "Dự án mới",
    category: "backend",
    categoryLabel: "Backend & API",
    description: "Mô tả d? ?n",
    image: defaultContent.profile.avatar,
    github: "https://github.com/EricN2907",
    tags: [],
    featured: false,
  },
  skills: { name: "Kỹ năng mới", icon: "code" },
  experience: {
    period: "2026",
    role: "Vai trò",
    organization: "Tổ chức",
    type: "Experience",
    description: "Mô tả",
    skills: [],
  },
  socials: {
    name: "Liên kết",
    handle: "Tên hiển thị",
    url: "https://github.com/EricN2907",
    icon: "fa-solid fa-link",
    badgeClass: "social-pill",
    isExternal: true,
  },
};
function Field({
  name,
  value,
  onChange,
  root = false,
}: {
  name: string;
  value: unknown;
  onChange: (value: unknown) => void;
  root?: boolean;
}) {
  const label = labels[name] || name;
  if (Array.isArray(value))
    return (
      <fieldset className="editor-array">
        <legend>{label}</legend>
        {value.map((item, index) => (
          <div className="editor-item" key={index}>
            <div className="editor-item-tools">
              <span>{index + 1}</span>
              <button
                type="button"
                disabled={!index}
                onClick={() => {
                  const copy = [...value];
                  [copy[index - 1], copy[index]] = [
                    copy[index],
                    copy[index - 1],
                  ];
                  onChange(copy);
                }}
              >
                ↑
              </button>
              <button
                type="button"
                disabled={index === value.length - 1}
                onClick={() => {
                  const copy = [...value];
                  [copy[index], copy[index + 1]] = [
                    copy[index + 1],
                    copy[index],
                  ];
                  onChange(copy);
                }}
              >
                ↓
              </button>
              <button
                type="button"
                onClick={() => onChange(value.filter((_, i) => i !== index))}
              >
                Xóa
              </button>
            </div>
            <Field
              name=""
              value={item}
              onChange={(next) =>
                onChange(value.map((old, i) => (i === index ? next : old)))
              }
            />
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            onChange([
              ...value,
              root && name === "projects"
                ? {
                    ...structuredClone(templates[name] as object),
                    id: crypto.randomUUID(),
                  }
                : structuredClone(root ? (templates[name] ?? "") : ""),
            ])
          }
        >
          + Thêm {label.toLowerCase()}
        </button>
      </fieldset>
    );
  if (value && typeof value === "object")
    return (
      <div className="editor-fields">
        {Object.entries(value).map(([key, child]) => (
          <Field
            key={key}
            name={key}
            value={child}
            onChange={(next) => onChange({ ...value, [key]: next })}
          />
        ))}
      </div>
    );
  if (typeof value === "boolean")
    return (
      <label className="editor-check">
        <input
          type="checkbox"
          checked={value}
          onChange={(e) => onChange(e.target.checked)}
        />
        {label}
      </label>
    );
  if (name === "category" || name === "season")
    return (
      <label>
        {label}
        <select
          value={String(value)}
          onChange={(e) => onChange(e.target.value)}
        >
          {(name === "category"
            ? ["backend", "cloud", "ai"]
            : ["normal", "christmas", "tet"]
          ).map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
    );
  return (
    <label>
      {label}
      {["description", "tagline", "philosophy"].includes(name) ? (
        <textarea
          rows={3}
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </label>
  );
}
export default function ContentEditor({
  initial,
  onSave,
  onDirty,
}: {
  initial: PortfolioContent;
  onSave: (value: PortfolioContent) => Promise<string>;
  onDirty: (dirty: boolean) => void;
}) {
  const [content, setContent] = useState(initial),
    [section, setSection] = useState<keyof PortfolioContent>("profile"),
    [saving, setSaving] = useState(false),
    [notice, setNotice] = useState(""),
    [savedId, setSavedId] = useState("");
  const dirty = () => {
    setSavedId("");
    setNotice("");
    onDirty(true);
  };
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (!savedId && content !== initial) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [content, initial, savedId]);
  async function save() {
    const result = contentSchema.safeParse(content);
    if (!result.success) {
      setNotice(
        result.error.issues
          .map((i) => `${i.path.join(".")}: ${i.message}`)
          .slice(0, 5)
          .join("; "),
      );
      return;
    }
    setSaving(true);
    try {
      const id = await onSave(result.data);
      setSavedId(id);
      onDirty(false);
      setNotice("Đã lưu bản nháp. Website công khai chưa thay đổi.");
    } catch {
      setNotice("Không lưu được. Nội dung vẫn còn trong trình soạn.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <div>
      <div className="studio-section-tabs">
        {Object.keys(labels)
          .filter((key) => Object.keys(defaultContent).includes(key))
          .map((key) => (
            <button
              key={key}
              aria-pressed={key === section}
              onClick={() => setSection(key as keyof PortfolioContent)}
            >
              {labels[key]}
            </button>
          ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <fieldset disabled={saving} className="editor-form">
          <Field
            root
            name={section}
            value={content[section]}
            onChange={(next) => {
              dirty();
              setContent({ ...content, [section]: next });
            }}
          />
          <div className="studio-actions">
            <button className="studio-primary" type="submit">
              {saving ? "Đang lưu…" : "Lưu bản nháp"}
            </button>
            {savedId && (
              <a
                href={`/admin/preview/${savedId}`}
                target="_blank"
                rel="noreferrer"
              >
                Xem trước bản vừa lưu ↗
              </a>
            )}
          </div>
        </fieldset>
        <p role="status">{notice}</p>
      </form>
      {section === "skills" && (
        <p className="studio-muted">
          Biểu tượng có sẵn gồm dotnet, amazonaws, postgresql, docker, redis, mongodb,
          architecture, githubactions, react, python, database và code.
        </p>
      )}
      {section === "profile" && (
        <p className="studio-muted">
          Trang /cv dùng nội dung đã xuất bản. Để đổi ảnh hoặc bản PDF tải xuống,
          hãy tải tệp lên mục Tài nguyên rồi dán đường dẫn /api/media/… vào ô tương ứng.
          Lưu nháp trước khi đổi màn hình.
        </p>
      )}
    </div>
  );
}

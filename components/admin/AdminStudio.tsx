"use client";
import { useCallback, useEffect, useState, useRef } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { defaultContent } from "@/lib/default-content";
import type { PortfolioContent } from "@/lib/models";
import ContentEditor from "./ContentEditor";
type Contact = {
  id: string;
  name: string;
  email: string;
  message: string;
  status: string;
  spam: boolean;
  archived: boolean;
  created_at: string;
};
type Mail = {
  id: string;
  contact_id: string;
  kind: string;
  recipient: string;
  subject: string;
  body?: string;
  state: string;
  error_code: string | null;
  retry_of: string | null;
  created_at: string;
};
type Version = {
  id: string;
  content: PortfolioContent;
  created_at: string;
  restored_from: string | null;
};
type Asset = {
  id: string;
  mime: string;
  ready: boolean;
  size: number;
  created_at: string;
};
type Audit = {
  id: number;
  actor_id: string | null;
  action: string;
  target_id: string;
  created_at: string;
};
type Dashboard = {
  newContacts: number;
  failedMail: number;
  needsReview: number;
  recent: Audit[];
};
const tabs = [
  ["dashboard", "Tổng quan"],
  ["content", "Nội dung"],
  ["assets", "Tài nguyên"],
  ["contacts", "Hộp thư"],
  ["mail", "Email"],
  ["audit", "Nhật ký"],
] as const;
type Tab = (typeof tabs)[number][0];
const states: Record<string, string> = {
  queued: "Chờ gửi",
  sending: "Đang gửi",
  accepted: "Mailgun tiếp nhận",
  delivered: "Đã giao",
  failed: "Thất bại",
  unknown: "Cần kiểm tra",
  new: "Mới nhận",
  processing: "Đang xử lý",
  resolved: "Đã xử lý",
};
const date = (value: string) => new Date(value).toLocaleString("vi-VN");
async function api<T>(path: string, body?: unknown): Promise<T> {
  const r = await fetch("/api/admin/" + path, {
    method: body === undefined ? "GET" : "POST",
    headers:
      body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const result = await r.json();
  if (!r.ok) throw new Error(result.error || "operation_unavailable");
  return result as T;
}
export default function AdminStudio() {
  const editorLoaded = useRef(false);
  const [editorDirty, setEditorDirty] = useState(false);
  const [tab, setTab] = useState<Tab>("dashboard"),
    [page, setPage] = useState(0),
    [filter, setFilter] = useState("inbox"),
    [loading, setLoading] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [dashboard, setDashboard] = useState<Dashboard | null>(null),
    [versions, setVersions] = useState<Version[]>([]),
    [published, setPublished] = useState<string | null>(null),
    [contacts, setContacts] = useState<Contact[]>([]),
    [mail, setMail] = useState<Mail[]>([]),
    [audit, setAudit] = useState<Audit[]>([]),
    [assets, setAssets] = useState<Asset[]>([]);
  const [selected, setSelected] = useState<{
      contact: Contact;
      mail: Mail[];
    } | null>(null),
    [reply, setReply] = useState(""),
    [replyKey, setReplyKey] = useState(""),
    [retryOf, setRetryOf] = useState<string | undefined>(),
    [editorKey, setEditorKey] = useState("initial"),
    [editorInitial, setEditorInitial] = useState(defaultContent),
    [toast, setToast] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (tab === "dashboard") setDashboard(await api<Dashboard>("dashboard"));
      if (tab === "content") {
        const data = await api<{
          versions: Version[];
          state: { published_version: string | null };
        }>(`content?page=${page}`);
        setVersions(data.versions);
        setPublished(data.state.published_version);
        if (!editorLoaded.current && data.versions[0]) {
          setEditorInitial(data.versions[0].content);
          setEditorKey(data.versions[0].id);
          editorLoaded.current = true;
        }
      }
      if (tab === "contacts")
        setContacts(
          await api<Contact[]>(`contacts?page=${page}&filter=${filter}`),
        );
      if (tab === "mail") setMail(await api<Mail[]>(`mail?page=${page}`));
      if (tab === "audit") setAudit(await api<Audit[]>(`audit?page=${page}`));
      if (tab === "assets")
        setAssets(await api<Asset[]>(`assets?page=${page}`));
    } catch (e) {
      setError(e instanceof Error ? e.message : "operation_unavailable");
    } finally {
      setLoading(false);
    }
  }, [tab, page, filter]);
  useEffect(() => {
    void load();
  }, [load]);
  async function action(work: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    setToast("");
    try {
      await work();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "operation_unavailable");
    } finally {
      setBusy(false);
    }
  }
  async function openContact(id: string, preserveReply = false) {
    const data = await api<{ contact: Contact; mail: Mail[] }>(
      `contacts/${id}`,
    );
    setSelected(data);
    if(!preserveReply){setReply("");setReplyKey(crypto.randomUUID());setRetryOf(undefined);}
  }
  async function updateContact(patch: Partial<Contact>) {
    if (!selected) return;
    const c = { ...selected.contact, ...patch };
    await api(`contacts/${c.id}`, {
      status: c.status,
      spam: c.spam,
      archived: c.archived,
    });
    await openContact(c.id, true);
  }
  async function upload(file: File) {
    const prepared = await api<{ id: string; path: string; token: string }>(
      "assets/prepare",
      { mime: file.type, size: file.size },
    );
    const client = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    );
    const { error } = await client.storage
      .from("portfolio-private")
      .uploadToSignedUrl(prepared.path, prepared.token, file, {
        contentType: file.type,
        upsert: false,
      });
    if (error) throw Error("upload_failed");
    await api(`assets/${prepared.id}/complete`, {});
    setToast(
      "Đã upload và kiểm tra tệp. Dùng đường dẫn /api/media/" + prepared.id,
    );
  }
  function history(rows: Audit[]) {
    return (
      <div className="studio-list">
        {rows.map((row) => (
          <div className="studio-row" key={row.id}>
            <strong>{row.action}</strong>
            <span className="studio-muted">
              {row.actor_id ? "Chủ sở hữu" : "Hệ thống"} ·{" "}
              {date(row.created_at)}
            </span>
            <code>{row.target_id}</code>
          </div>
        ))}
        {!rows.length && <Empty />}
      </div>
    );
  }
  function mailList(rows: Mail[]) {
    return (
      <div className="studio-list">
        {rows.map((row) => (
          <article className="studio-row" key={row.id}>
            <div className="studio-row-title">
              <strong>{row.subject}</strong>
              <span className={`studio-badge status-${row.state}`}>
                {states[row.state] || row.state}
              </span>
            </div>
            <span>
              {row.recipient} · {date(row.created_at)}
            </span>
            {row.body && <p className="studio-message">{row.body}</p>}
            {row.error_code && <code>{row.error_code}</code>}
            <div className="studio-actions">
              <button
                onClick={() =>
                  void action(async () => {
                    await openContact(row.contact_id);
                    setTab("contacts");
                    setPage(0);
                  })
                }
              >
                Mở liên hệ
              </button>
              {row.state === "queued" && (
                <button
                  disabled={busy}
                  onClick={() =>
                    void action(async () => {
                      await api(`mail/${row.id}/send`, {});
                      if (selected) await openContact(row.contact_id);
                    })
                  }
                >
                  Gửi thư đang chờ
                </button>
              )}
              {row.state === "failed" && row.kind === "notification" && (
                <button
                  disabled={busy}
                  onClick={() =>
                    void action(async () => {
                      await api(`mail/${row.id}/retry`, {
                        requestId: crypto.randomUUID(),
                      });
                    })
                  }
                >
                  Thử lại thông báo
                </button>
              )}
              {row.state === "failed" &&
                row.kind === "reply" &&
                row.body &&
                selected && (
                  <button
                    onClick={() => {
                      setReply(row.body!);
                      setRetryOf(row.id);
                      setReplyKey(crypto.randomUUID());
                    }}
                  >
                    Soạn lại thư lỗi
                  </button>
                )}
            </div>
          </article>
        ))}
        {!rows.length && <Empty />}
      </div>
    );
  }
  return (
    <div className="studio-shell">
      <aside className="studio-sidebar">
        <a href="/admin" className="studio-wordmark">
          EricNem<span>PORTFOLIO STUDIO</span>
        </a>
        <nav aria-label="Quản trị">
          {tabs.map(([key, label], index) => (
            <button
              key={key}
              aria-current={tab === key ? "page" : undefined}
              onClick={() => {
                if (
                  (editorDirty || !!reply.trim()) &&
                  !confirm("Rời trang và bỏ nội dung chưa lưu?")
                )
                  return;
                setEditorDirty(false);
                setTab(key);
                setPage(0);
                setSelected(null);
                setReply("");
                setToast("");
              }}
            >
              <span aria-hidden="true">0{index + 1}</span>
              {label}
            </button>
          ))}
        </nav>
        <div className="studio-sidebar-bottom">
          <a href="/" target="_blank" rel="noreferrer">
            Xem website ↗
          </a>
          <form action="/auth/logout" method="post">
            <button>Đăng xuất</button>
          </form>
        </div>
      </aside>
      <main className="studio-main">
        <header className="studio-header">
          <div>
            <span className="studio-eyebrow">WORKSPACE / ERICN2907</span>
            <h1>{tabs.find(([key]) => key === tab)?.[1]}</h1>
          </div>
          <button disabled={loading} onClick={() => void load()}>
            Làm mới ↻
          </button>
        </header>
        {error && (
          <div role="alert" className="studio-error">
            Không hoàn tất thao tác: {error}. Nội dung chưa lưu vẫn được giữ tại
            màn hình hiện tại.
          </div>
        )}
        {toast && (
          <p role="status" className="studio-notice">
            {toast}
          </p>
        )}
        {loading && <p role="status">Đang tải…</p>}
        {tab === "dashboard" && dashboard && (
          <>
            <div className="studio-stats">
              {[
                [dashboard.newContacts, "Liên hệ mới"],
                [dashboard.failedMail, "Email thất bại"],
                [dashboard.needsReview, "Thư cần kiểm tra"],
              ].map(([value, label]) => (
                <article key={label} className="studio-stat">
                  <span>{label}</span>
                  <strong>{value}</strong>
                </article>
              ))}
            </div>
            <section className="studio-panel">
              <h2>Hoạt động gần đây</h2>
              {history(dashboard.recent)}
            </section>
          </>
        )}
        {tab === "content" && (
          <>
            <section className="studio-panel">
              <h2>Soạn nội dung</h2>
              <ContentEditor
                onDirty={setEditorDirty}
                key={editorKey}
                initial={editorInitial}
                onSave={async (value) => {
                  const data = await api<{ id: string }>("content", value);
                  editorLoaded.current = true;
                  setEditorInitial(value);
                  await load();
                  return data.id;
                }}
              />
            </section>
            <section className="studio-panel">
              <h2>Phiên bản nội dung</h2>
              <p>
                Chọn bản để chỉnh sửa. Khôi phục tạo bản nháp mới; chỉ nút Xuất
                bản thay đổi website.
              </p>
              {!versions.length && (
                <p>
                  Chưa có phiên bản trong database. Lưu bản nháp đầu tiên từ nội
                  dung hiện tại phía trên.
                </p>
              )}
              {versions.map((v) => (
                <div className="studio-row" key={v.id}>
                  <div className="studio-row-title">
                    <strong>{date(v.created_at)}</strong>
                    {published === v.id && (
                      <span className="studio-badge">Đang xuất bản</span>
                    )}
                  </div>
                  <code>{v.id}</code>
                  <div className="studio-actions">
                    <button
                      onClick={() => {
                        if (
                          confirm(
                            "Nạp phiên bản này vào trình soạn? Các chỉnh sửa chưa lưu sẽ bị thay thế.",
                          )
                        ) {
                          setEditorInitial(v.content);
                          setEditorKey(v.id + Date.now());
                          setEditorDirty(false);
                        }
                      }}
                    >
                      Chỉnh sửa
                    </button>
                    <a
                      href={`/admin/preview/${v.id}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Xem trước ↗
                    </a>
                    <button
                      disabled={busy || published === v.id}
                      onClick={() => {
                        if (confirm("Xuất bản phiên bản này lên portfolio?"))
                          void action(async () => {
                            await api("content/publish", { id: v.id });
                            setToast("Đã xuất bản nội dung.");
                          });
                      }}
                    >
                      Xuất bản
                    </button>
                    <button
                      disabled={busy}
                      onClick={() =>
                        void action(async () => {
                          await api("content/restore", { id: v.id });
                          setToast("Đã tạo bản nháp khôi phục.");
                        })
                      }
                    >
                      Khôi phục thành nháp
                    </button>
                  </div>
                </div>
              ))}
            </section>
          </>
        )}
        {tab === "assets" && (
          <section className="studio-panel">
            <h2>Ảnh và CV</h2>
            <p>
              JPEG/PNG/WebP tối đa 5 MB; CV PDF tối đa 10 MB. Tệp chưa xuất bản
              chỉ chủ sở hữu xem được.
            </p>
            <label className="studio-upload">
              {busy ? "Đang upload và kiểm tra…" : "+ Chọn tệp"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                disabled={busy}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void action(() => upload(f));
                  e.target.value = "";
                }}
              />
            </label>
            {assets.map((asset) => (
              <div className="studio-row" key={asset.id}>
                <strong>
                  {asset.mime} · {(asset.size / 1024).toFixed(0)} KB
                </strong>
                <span>
                  {asset.ready ? "Đã kiểm tra" : "Chờ upload/kiểm tra"}
                </span>
                <code>/api/media/{asset.id}</code>
                <div className="studio-actions">
                  {asset.ready && (
                    <a
                      href={`/api/media/${asset.id}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Xem tệp
                    </a>
                  )}
                  <button
                    disabled={busy}
                    onClick={() =>
                      void action(async () => {
                        await navigator.clipboard.writeText(
                          `/api/media/${asset.id}`,
                        );
                        setToast("Đã copy đường dẫn.");
                      })
                    }
                  >
                    Copy đường dẫn
                  </button>
                  {!asset.ready && (
                    <button
                      disabled={busy}
                      onClick={() =>
                        void action(async () => {
                          await api(`assets/${asset.id}/complete`, {});
                        })
                      }
                    >
                      Kiểm tra lại
                    </button>
                  )}
                  <button
                    disabled={busy}
                    onClick={() => {
                      if (confirm("Xóa tệp chưa được phiên bản nào sử dụng?"))
                        void action(async () => {
                          await api(`assets/${asset.id}/delete`, {});
                        });
                    }}
                  >
                    Xóa
                  </button>
                </div>
              </div>
            ))}
          </section>
        )}
        {tab === "contacts" && (
          <div className="studio-inbox">
            <section className="studio-panel">
              <div className="studio-section-tabs">
                {[
                  ["inbox", "Hộp thư"],
                  ["archived", "Lưu trữ"],
                  ["spam", "Spam"],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    aria-pressed={filter === value}
                    onClick={() => {
                      setFilter(value);
                      setPage(0);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {contacts.map((c) => (
                <button
                  className="studio-contact"
                  key={c.id}
                  onClick={() => void action(() => openContact(c.id))}
                >
                  <strong>{c.name}</strong>
                  <span>{c.email}</span>
                  <span className="studio-muted">
                    {states[c.status]} · {date(c.created_at)}
                  </span>
                </button>
              ))}
              {!contacts.length && <Empty />}
            </section>
            {selected && (
              <section className="studio-panel">
                <h2>{selected.contact.name}</h2>
                <p>{selected.contact.email}</p>
                <p className="studio-message">{selected.contact.message}</p>
                <div className="studio-actions">
                  <select
                    aria-label="Trạng thái liên hệ"
                    disabled={busy}
                    value={selected.contact.status}
                    onChange={(e) =>
                      void action(() =>
                        updateContact({ status: e.target.value }),
                      )
                    }
                  >
                    {["new", "processing", "resolved"].map((s) => (
                      <option key={s} value={s}>
                        {states[s]}
                      </option>
                    ))}
                  </select>
                  <button
                    disabled={busy}
                    onClick={() =>
                      void action(() =>
                        updateContact({ spam: !selected.contact.spam }),
                      )
                    }
                  >
                    {selected.contact.spam
                      ? "Bỏ đánh dấu spam"
                      : "Đánh dấu spam"}
                  </button>
                  <button
                    disabled={busy}
                    onClick={() =>
                      void action(() =>
                        updateContact({ archived: !selected.contact.archived }),
                      )
                    }
                  >
                    {selected.contact.archived ? "Bỏ lưu trữ" : "Lưu trữ"}
                  </button>
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (
                      !confirm(
                        "Gửi trả lời đến " + selected.contact.email + "?",
                      )
                    )
                      return;
                    void action(async () => {
                      await api(`contacts/${selected.contact.id}/reply`, {
                        body: reply,
                        requestId: replyKey,
                        retryOf,
                      });
                      await openContact(selected.contact.id);
                      setToast(
                        "Đã xử lý yêu cầu gửi. Kiểm tra trạng thái thư bên dưới.",
                      );
                    });
                  }}
                >
                  <label>
                    Trả lời {retryOf ? "(thử lại thư lỗi)" : ""}
                    <textarea
                      value={reply}
                      onChange={(e) => {
                        setReply(e.target.value);
                        setReplyKey(crypto.randomUUID());
                      }}
                      rows={7}
                      minLength={1}
                      maxLength={10000}
                      required
                    />
                  </label>
                  <button
                    className="studio-primary"
                    disabled={busy || selected.contact.spam || !reply.trim()}
                  >
                    Gửi trả lời
                  </button>
                </form>
                <p className="studio-muted">
                  Khách trả lời tiếp về Gmail của bạn. Trạng thái Mailgun tiếp
                  nhận chưa có nghĩa là thư đã đến hộp thư.
                </p>
                <h3>Lịch sử email</h3>
                {mailList(selected.mail)}
              </section>
            )}
          </div>
        )}
        {tab === "mail" && (
          <section className="studio-panel">
            <p>
              Thư “Cần kiểm tra” không tự gửi lại để tránh trùng. Kiểm tra
              Mailgun Logs trước khi xử lý tiếp.
            </p>
            {mailList(mail)}
          </section>
        )}
        {tab === "audit" && (
          <section className="studio-panel">{history(audit)}</section>
        )}
        {tab !== "dashboard" && (
          <div className="studio-pagination">
            <button
              disabled={!page || loading}
              onClick={() => setPage((p) => p - 1)}
            >
              ← Trước
            </button>
            <span>Trang {page + 1}</span>
            <button disabled={loading} onClick={() => setPage((p) => p + 1)}>
              Sau →
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
function Empty() {
  return <p className="studio-empty">Chưa có dữ liệu ở đây.</p>;
}

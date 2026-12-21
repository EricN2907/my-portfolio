import Link from "next/link";
import AdminStudio from "@/components/admin/AdminStudio";
import { requireOwner, HttpError } from "@/lib/server/http";
export default async function AdminPage() {
  let allowed = false;
  let setup = false;
  try {
    await requireOwner();
    allowed = true;
  } catch (e) {
    if (e instanceof HttpError) setup = e.status === 503;
    else throw e;
  }
  if (!allowed)
    return (
      <main className="studio-login">
        <span className="studio-eyebrow">ERICNEM / PRIVATE WORKSPACE</span>
        <h1>Portfolio Studio</h1>
        <p>Một nơi cho nội dung, liên hệ và những ý tưởng tiếp theo.</p>
        {setup ? (
          <div className="studio-notice">
            Chưa kết nối dịch vụ. Làm theo tài liệu docs/admin-setup.md để cấu
            hình Supabase trước khi đăng nhập.
          </div>
        ) : (
          <form action="/auth/login" method="post">
            <button>Đăng nhập bằng GitHub</button>
            <p>Chỉ tài khoản chủ sở hữu được truy cập.</p>
          </form>
        )}
        <Link href="/">← Về portfolio</Link>
      </main>
    );
  return <AdminStudio />;
}

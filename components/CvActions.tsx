"use client";

import Link from "next/link";
import { useState, type MouseEvent } from "react";

export function CvDownload({ className }: { className: string }) {
  const [status, setStatus] = useState<"idle" | "busy" | "error">("idle");

  async function download(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    if (status === "busy") return;
    setStatus("busy");
    try {
      const response = await fetch(event.currentTarget.href);
      if (!response.ok || response.headers.get("content-type") !== "application/pdf") {
        throw new Error("unavailable");
      }
      const link = document.createElement("a");
      // Read the full PDF before handing it to the browser download manager.
      const pdf = new Blob([await response.arrayBuffer()], { type: "application/pdf" });
      link.href = URL.createObjectURL(pdf);
      link.download = "Nguyen-Hoang-Nam-CV.pdf";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  }

  return (
    <>
      <a className={className} href="/api/cv/download" download onClick={download}
        aria-busy={status === "busy"}>
        <i aria-hidden="true" className="fa-solid fa-file-arrow-down" />
        {status === "busy" ? "Đang tải…" : "Tải CV PDF"}
      </a>
      {status === "error" && <span role="alert">Chưa tải được PDF. Vui lòng thử lại sau.</span>}
    </>
  );
}

export function CvActions({ className }: { className: string }) {
  return (
    <>
      <Link className={className} href="/cv">
        <i aria-hidden="true" className="fa-solid fa-file-lines" /> Xem CV
      </Link>
      <CvDownload className={className} />
    </>
  );
}

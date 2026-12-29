import type { Metadata } from "next";
import localFont from "next/font/local";
import "@fontsource-variable/outfit";
import "@fontsource/anton/latin-400.css";
import "@fortawesome/fontawesome-free/css/fontawesome.min.css";
import "@fortawesome/fontawesome-free/css/solid.min.css";
import "@fortawesome/fontawesome-free/css/brands.min.css";
import "./globals.css";

const theSignature = localFont({
  src: "../public/fonts/Thesignature.woff",
  variable: "--font-thesignature",
  display: "swap",
});

export const metadata: Metadata = {
  title: "EricN2907",
  description:
    "Portfolio of Nguyen Hoang Nam (EricN2907) - Currently Full Stack Developer at LazTar",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={theSignature.variable}>
      <body>{children}</body>
    </html>
  );
}

import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "./festive.css";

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
      <head>
        {/* Fonts: Outfit & Anton */}
        <link
          href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;700;800&family=Anton&display=swap"
          rel="stylesheet"
        />
        {/* FontAwesome */}
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css"
        />
      </head>
      <body data-season="christmas">{children}</body>
    </html>
  );
}

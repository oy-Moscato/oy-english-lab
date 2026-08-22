import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Oy English Lab",
  description: "A bilingual English learning workspace for Chinese-native learners: understand, produce, speak, reflect.",
  other: {
    "codex-preview": "development",
  },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}

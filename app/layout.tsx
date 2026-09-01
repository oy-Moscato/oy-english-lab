import type { Metadata } from "next";
import "./globals.css";
import "./p11-overrides.css";
import "./p2-overrides.css";
import P11ShellController from "./p11-shell-controller";

export const metadata: Metadata = {
  title: "Oy English Lab",
  description: "A Chinese-first English learning workspace: understand, produce, speak, reflect.",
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
      <body>
        <P11ShellController />
        {children}
      </body>
    </html>
  );
}

/** Application shell for the foundation slice. The reviewed content UI is implemented in F04. */
import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "黄凌波 · 开发预览",
  description: "个人网站开发预览，内容功能尚未开放。",
  robots: { index: false, follow: false },
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}

import type { Metadata } from "next";
import "./globals.css";
import { ReduxProvider } from "../src/store/Provider";

export const metadata: Metadata = {
  title: "RSI Data Platform",
  description: "RSI 数据编排与 CoSQL 多轮查询实验",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-CN"
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col">
        <ReduxProvider>{children}</ReduxProvider>
      </body>
    </html>
  );
}

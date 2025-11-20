import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Keyword Research Dashboard",
  description: "Real-time keyword research and difficulty analysis"
};

export default function RootLayout({
  children
}: {
  children: ReactNode;
}): ReactNode {
  return (
    <html lang="en">
      <body className="app-body">
        <div className="app-sheen" aria-hidden="true" />
        <main className="app-shell">
          {children}
        </main>
      </body>
    </html>
  );
}

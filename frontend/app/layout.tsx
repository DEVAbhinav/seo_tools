import type { Metadata } from "next";
import type { ReactNode } from "react";
import Navigation from "./components/Navigation";
import "./globals.css";

export const metadata: Metadata = {
  title: "SEO Dashboard",
  description: "Custom SEO analytics dashboard for kashitaxi.in"
};

export default function RootLayout({
  children
}: {
  children: ReactNode;
}): ReactNode {
  return (
    <html lang="en">
      <body className="bg-slate-950 text-slate-50 antialiased">
        <div className="flex min-h-screen">
          <Navigation />
          <main className="flex-1 p-8 overflow-auto">
            <div className="max-w-7xl mx-auto">
              {children}
            </div>
          </main>
        </div>
      </body>
    </html>
  );
}

"use client";

import { useState } from "react";
import CommandCenter from "../components/CommandCenter";
import SmartGrid from "../components/SmartGrid";

export default function HomePage() {
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <div className="min-h-screen bg-[var(--color-bg)] px-8 py-12">
      {/* Header */}
      <header className="text-center mb-16">
        <h1 className="text-4xl font-bold text-slate-900 mb-3">
          SEO Tools Dashboard
        </h1>
        <p className="text-lg text-slate-600 max-w-2xl mx-auto">
          Your unified platform for SEO research, content distribution, and analytics
        </p>
      </header>

      {/* Command Center - Search First Navigation */}
      <CommandCenter onSearch={setSearchQuery} />

      {/* Smart Grid - All Tools */}
      <SmartGrid searchQuery={searchQuery} />
    </div>
  );
}

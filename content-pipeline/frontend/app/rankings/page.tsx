"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

interface Domain {
  _id: string;
  domain: string;
  displayName: string;
  isActive: boolean;
}

export default function RankingsOverviewPage() {
  const [domains, setDomains] = useState<Domain[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

  useEffect(() => {
    loadDomains();
  }, []);

  const loadDomains = async () => {
    try {
      const response = await fetch(`${apiUrl}/api/domains`);
      if (!response.ok) throw new Error("Failed to load domains");
      const data = await response.json();
      setDomains(data.domains || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load domains");
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-slate-400">Loading...</div>
      </div>
    );
  }

  const activeDomains = domains.filter((d) => d.isActive);

  return (
    <div className="flex flex-col gap-8">
      <section>
        <h1 className="text-3xl font-semibold text-white">Rank Tracking</h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-300">
          Select a domain to view ranking data and historical trends.
        </p>
      </section>

      {error && (
        <div className="rounded-md border border-red-500 bg-red-950/30 p-4 text-sm text-red-200">
          {error}
        </div>
      )}

      {activeDomains.length === 0 ? (
        <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-8 text-center">
          <p className="text-slate-400">No active domains found.</p>
          <p className="mt-2 text-sm text-slate-500">
            <Link href="/domains" className="text-blue-400 hover:text-blue-300">
              Add a domain
            </Link>{" "}
            to start tracking rankings.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeDomains.map((domain) => (
            <Link
              key={domain._id}
              href={`/rankings/${domain.domain}`}
              className="block rounded-lg border border-slate-700 bg-slate-800/50 p-6 hover:bg-slate-700/50 hover:border-blue-600 transition-all"
            >
              <h3 className="text-lg font-semibold text-white mb-2">
                {domain.displayName}
              </h3>
              <p className="text-sm text-slate-400 font-mono">{domain.domain}</p>
              <div className="mt-4 text-sm text-blue-400 flex items-center gap-2">
                View Rankings
                <span>→</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

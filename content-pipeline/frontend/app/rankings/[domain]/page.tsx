"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

interface RankingStats {
  totalTracked: number;
  ranked: number;
  notRanked: number;
  top3: number;
  top10: number;
  top20: number;
  averagePosition: number;
  improved: number;
  declined: number;
  withCannibalization?: number; // New: count of keywords with cannibalization
}

interface Ranking {
  keyword: string;
  position: number | null;
  positionChange: number;
  previousPosition: number | null;
  date: string;
  url: string | null;
  lastRanking?: {
    position: number | null;
    checkedAt: string;
  };
  nextCheckDue?: string;
  lastChecked?: string;
  // Cannibalization data
  hasCannibalization?: boolean;
  cannibalizationScore?: number;
  targetPages?: Array<{
    url: string;
    position: number;
    title?: string;
  }>;
}

export default function RankingsPage() {
  const params = useParams();
  const domain = params?.domain as string;

  const [stats, setStats] = useState<RankingStats | null>(null);
  const [rankings, setRankings] = useState<Ranking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

  useEffect(() => {
    if (domain) {
      loadRankings();
    }
  }, [domain]);

  const loadRankings = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`${apiUrl}/api/rankings/${domain}`);
      if (!response.ok) throw new Error("Failed to load rankings");
      const data = await response.json();
      setStats(data.stats);
      setRankings(data.rankings || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load rankings");
    } finally {
      setIsLoading(false);
    }
  };

  const triggerRankCheck = async () => {
    setIsChecking(true);
    setError(null);
    try {
      const response = await fetch(`${apiUrl}/api/rankings/${domain}/check`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({})
      });
      if (!response.ok) throw new Error("Rank check failed");
      const data = await response.json();
      alert(`✅ Tracked ${data.keywordsTracked} keywords`);
      loadRankings();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Rank check failed");
    } finally {
      setIsChecking(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-slate-400">Loading rankings...</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <section>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-semibold text-white">Rank Tracking</h1>
            <p className="mt-2 text-slate-300 flex items-center gap-2">
              <Link href="/domains" className="text-blue-400 hover:text-blue-300">
                Domains
              </Link>
              <span className="text-slate-500">/</span>
              <span>{domain}</span>
            </p>
          </div>
          <button
            onClick={triggerRankCheck}
            disabled={isChecking}
            className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-green-800 disabled:cursor-not-allowed text-white rounded-md text-sm font-medium"
          >
            {isChecking ? "Checking..." : "🔄 Check Rankings Now"}
          </button>
        </div>
      </section>

      {error && (
        <div className="rounded-md border border-red-500 bg-red-950/30 p-4 text-sm text-red-200">
          {error}
        </div>
      )}

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
          <StatCard
            label="Total Tracked"
            value={stats.totalTracked}
            color="blue"
          />
          <StatCard
            label="Ranked"
            value={stats.ranked}
            color="green"
            subtitle={`${stats.notRanked} not ranked`}
          />
          <StatCard
            label="Top 3"
            value={stats.top3}
            color="purple"
            subtitle={`${stats.top10} in top 10`}
          />
          <StatCard
            label="Avg Position"
            value={stats.averagePosition.toFixed(1)}
            color="yellow"
            subtitle={`${stats.top20} in top 20`}
          />
          <StatCard
            label="Position Changes"
            value={`+${stats.improved} / -${stats.declined}`}
            color="slate"
            subtitle="improved / declined"
          />
          {stats.withCannibalization !== undefined && stats.withCannibalization > 0 && (
            <StatCard
              label="Cannibalization Issues"
              value={stats.withCannibalization.toString()}
              color="yellow"
              subtitle="keywords with multiple pages"
            />
          )}
        </div>
      )}

      {rankings.length === 0 ? (
        <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-8 text-center">
          <p className="text-slate-400">No ranking data yet.</p>
          <p className="mt-2 text-sm text-slate-500">
            Rankings are checked automatically at 3 AM daily, or click "Check Rankings Now" to run manually.
          </p>
        </div>
      ) : (
        <div className="rounded-lg border border-slate-700 bg-slate-800/50 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-900/50 border-b border-slate-700">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                    Keyword
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase tracking-wider">
                    Position
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase tracking-wider">
                    Change
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase tracking-wider">
                    Pages
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase tracking-wider">
                    Check Frequency
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase tracking-wider">
                    Next Check
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-slate-400 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {rankings.map((ranking, index) => {
                  const position = ranking.lastRanking?.position || ranking.position;
                  const checkFrequency = getCheckFrequency(position);
                  const nextCheck = ranking.nextCheckDue 
                    ? formatDistanceToNow(new Date(ranking.nextCheckDue))
                    : 'Not scheduled';
                  
                  return (
                    <tr key={index} className="hover:bg-slate-700/30">
                      <td className="px-4 py-3 text-sm text-white">
                        {ranking.keyword}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {position !== null ? (
                          <span
                            className={`inline-flex items-center justify-center w-12 h-12 rounded-full font-semibold text-lg ${
                              position <= 3
                                ? "bg-green-900/30 text-green-400"
                                : position <= 10
                                ? "bg-blue-900/30 text-blue-400"
                                : position <= 20
                                ? "bg-yellow-900/30 text-yellow-400"
                                : "bg-slate-700 text-slate-300"
                            }`}
                          >
                            #{position}
                          </span>
                        ) : (
                          <span className="text-slate-500 text-sm">Not ranked</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {ranking.positionChange !== 0 ? (
                          <span
                            className={`inline-flex items-center px-2 py-1 rounded text-sm font-medium ${
                              ranking.positionChange > 0
                                ? "bg-green-900/30 text-green-400"
                                : "bg-red-900/30 text-red-400"
                            }`}
                          >
                            {ranking.positionChange > 0 ? "↑" : "↓"}{" "}
                            {Math.abs(ranking.positionChange)}
                          </span>
                        ) : (
                          <span className="text-slate-500 text-sm">–</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {ranking.hasCannibalization && ranking.targetPages && ranking.targetPages.length > 1 ? (
                          <div className="flex flex-col items-center gap-1">
                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-yellow-900/30 text-yellow-400" title={`${ranking.targetPages.length} pages competing`}>
                              ⚠️ {ranking.targetPages.length} pages
                            </span>
                            {ranking.cannibalizationScore !== undefined && ranking.cannibalizationScore > 0 && (
                              <span className="text-xs text-slate-500">
                                Score: {ranking.cannibalizationScore}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-500 text-sm">1 page</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-sm font-medium ${checkFrequency.className}`}>
                          <span>{checkFrequency.icon}</span>
                          {checkFrequency.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center text-sm text-slate-400">
                        {nextCheck}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/rankings/${domain}/history/${encodeURIComponent(ranking.keyword)}`}
                          className="text-blue-400 hover:text-blue-300 text-sm"
                        >
                          View History →
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function getCheckFrequency(position: number | null): {
  label: string;
  icon: string;
  className: string;
} {
  if (!position || position > 30) {
    return {
      label: 'Bi-weekly',
      icon: '📆',
      className: 'bg-slate-700 text-slate-300'
    };
  } else if (position > 10 && position <= 30) {
    return {
      label: 'Weekly',
      icon: '📅',
      className: 'bg-blue-900/30 text-blue-400'
    };
  } else {
    return {
      label: 'Daily',
      icon: '🔄',
      className: 'bg-green-900/30 text-green-400'
    };
  }
}

function formatDistanceToNow(date: Date): string {
  const now = new Date();
  const diffMs = date.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  
  if (diffDays < 0) {
    return 'Overdue';
  } else if (diffDays === 0) {
    return 'Today';
  } else if (diffDays === 1) {
    return 'Tomorrow';
  } else if (diffDays < 7) {
    return `in ${diffDays} days`;
  } else if (diffDays < 14) {
    return 'in 1 week';
  } else {
    return `in ${Math.floor(diffDays / 7)} weeks`;
  }
}

function StatCard({
  label,
  value,
  color,
  subtitle
}: {
  label: string;
  value: string | number;
  color: "blue" | "green" | "purple" | "yellow" | "slate";
  subtitle?: string;
}) {
  const colorClasses = {
    blue: "border-blue-700 bg-blue-900/20",
    green: "border-green-700 bg-green-900/20",
    purple: "border-purple-700 bg-purple-900/20",
    yellow: "border-yellow-700 bg-yellow-900/20",
    slate: "border-slate-700 bg-slate-800/50"
  };

  return (
    <div className={`rounded-lg border ${colorClasses[color]} p-4`}>
      <div className="text-xs text-slate-400 mb-1">{label}</div>
      <div className="text-2xl font-bold text-white">{value}</div>
      {subtitle && <div className="text-xs text-slate-500 mt-1">{subtitle}</div>}
    </div>
  );
}

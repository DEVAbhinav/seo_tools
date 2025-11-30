"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

interface RankingHistory {
  keyword: string;
  date: string;
  position: number | null;
  positionChange: number;
  previousPosition: number | null;
}

export default function RankingHistoryPage() {
  const params = useParams();
  const domain = params?.domain as string;
  const keyword = decodeURIComponent(params?.keyword as string);

  const [history, setHistory] = useState<RankingHistory[]>([]);
  const [days, setDays] = useState(30);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

  useEffect(() => {
    if (domain && keyword) {
      loadHistory();
    }
  }, [domain, keyword, days]);

  const loadHistory = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(
        `${apiUrl}/api/rankings/${domain}/history/${encodeURIComponent(keyword)}?days=${days}`
      );
      if (!response.ok) throw new Error("Failed to load history");
      const data = await response.json();
      setHistory(data.history || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load history");
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-slate-400">Loading history...</div>
      </div>
    );
  }

  const latestPosition = history[history.length - 1]?.position;
  const oldestPosition = history[0]?.position;
  const overallChange =
    latestPosition && oldestPosition ? oldestPosition - latestPosition : 0;

  return (
    <div className="flex flex-col gap-8">
      <section>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-semibold text-white">Ranking History</h1>
            <p className="mt-2 text-slate-300 flex items-center gap-2 flex-wrap">
              <Link href="/domains" className="text-blue-400 hover:text-blue-300">
                Domains
              </Link>
              <span className="text-slate-500">/</span>
              <Link
                href={`/rankings/${domain}`}
                className="text-blue-400 hover:text-blue-300"
              >
                {domain}
              </Link>
              <span className="text-slate-500">/</span>
              <span className="text-yellow-400">"{keyword}"</span>
            </p>
          </div>

          <div className="flex gap-2">
            {[7, 30, 90].map((d) => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className={`px-3 py-1.5 rounded text-sm font-medium ${
                  days === d
                    ? "bg-blue-600 text-white"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                {d} days
              </button>
            ))}
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-md border border-red-500 bg-red-950/30 p-4 text-sm text-red-200">
          {error}
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-4">
          <div className="text-xs text-slate-400 mb-1">Current Position</div>
          <div className="text-3xl font-bold text-white">
            {latestPosition !== null && latestPosition !== undefined ? (
              `#${latestPosition}`
            ) : (
              <span className="text-slate-500">Not ranked</span>
            )}
          </div>
        </div>
        <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-4">
          <div className="text-xs text-slate-400 mb-1">
            Position {days} days ago
          </div>
          <div className="text-3xl font-bold text-white">
            {oldestPosition !== null && oldestPosition !== undefined ? (
              `#${oldestPosition}`
            ) : (
              <span className="text-slate-500">No data</span>
            )}
          </div>
        </div>
        <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-4">
          <div className="text-xs text-slate-400 mb-1">Overall Change</div>
          <div
            className={`text-3xl font-bold ${
              overallChange > 0
                ? "text-green-400"
                : overallChange < 0
                ? "text-red-400"
                : "text-slate-400"
            }`}
          >
            {overallChange > 0 ? "↑" : overallChange < 0 ? "↓" : "–"}{" "}
            {Math.abs(overallChange) || "–"}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {overallChange > 0
              ? "Improved"
              : overallChange < 0
              ? "Declined"
              : "No change"}
          </div>
        </div>
      </div>

      {/* Simple Chart Visualization */}
      {history.length > 0 ? (
        <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Position Trend</h2>
          <SimpleLineChart data={history} />
        </div>
      ) : null}

      {/* Data Table */}
      {history.length > 0 ? (
        <div className="rounded-lg border border-slate-700 bg-slate-800/50 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-900/50 border-b border-slate-700">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">
                    Date
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase">
                    Position
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase">
                    Change
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase">
                    Previous
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {history
                  .slice()
                  .reverse()
                  .map((record, index) => (
                    <tr key={index} className="hover:bg-slate-700/30">
                      <td className="px-4 py-3 text-sm text-white">
                        {new Date(record.date).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {record.position !== null ? (
                          <span
                            className={`inline-flex items-center justify-center w-10 h-10 rounded-full font-semibold ${
                              record.position <= 3
                                ? "bg-green-900/30 text-green-400"
                                : record.position <= 10
                                ? "bg-blue-900/30 text-blue-400"
                                : record.position <= 20
                                ? "bg-yellow-900/30 text-yellow-400"
                                : "bg-slate-700 text-slate-300"
                            }`}
                          >
                            #{record.position}
                          </span>
                        ) : (
                          <span className="text-slate-500 text-sm">–</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {record.positionChange !== 0 ? (
                          <span
                            className={`inline-flex items-center px-2 py-1 rounded text-sm font-medium ${
                              record.positionChange > 0
                                ? "bg-green-900/30 text-green-400"
                                : "bg-red-900/30 text-red-400"
                            }`}
                          >
                            {record.positionChange > 0 ? "↑" : "↓"}{" "}
                            {Math.abs(record.positionChange)}
                          </span>
                        ) : (
                          <span className="text-slate-500 text-sm">–</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center text-sm text-slate-400">
                        {record.previousPosition !== null
                          ? `#${record.previousPosition}`
                          : "–"}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-8 text-center">
          <p className="text-slate-400">No ranking history available for this keyword.</p>
        </div>
      )}
    </div>
  );
}

// Simple ASCII-style chart (SVG-based chart would require a library like recharts)
function SimpleLineChart({ data }: { data: RankingHistory[] }) {
  const positions = data.map((d) => d.position).filter((p) => p !== null) as number[];

  if (positions.length === 0) {
    return <div className="text-slate-500 text-sm">No position data to display</div>;
  }

  const maxPosition = Math.max(...positions);
  const minPosition = Math.min(...positions);
  const range = maxPosition - minPosition || 1;

  return (
    <div className="space-y-2">
      {data.map((record, index) => {
        const position = record.position;
        if (position === null) return null;

        const barWidth = ((maxPosition - position) / range) * 100;

        return (
          <div key={index} className="flex items-center gap-3">
            <div className="text-xs text-slate-500 w-20">
              {new Date(record.date).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric"
              })}
            </div>
            <div className="flex-1 relative h-8 bg-slate-900/50 rounded">
              <div
                className={`absolute left-0 top-0 h-full rounded transition-all ${
                  position <= 3
                    ? "bg-green-600"
                    : position <= 10
                    ? "bg-blue-600"
                    : position <= 20
                    ? "bg-yellow-600"
                    : "bg-slate-600"
                }`}
                style={{ width: `${Math.max(barWidth, 5)}%` }}
              ></div>
              <div className="absolute left-2 top-1/2 -translate-y-1/2 text-xs font-medium text-white z-10">
                #{position}
              </div>
            </div>
            {record.positionChange !== 0 && (
              <div
                className={`text-xs font-medium w-12 text-right ${
                  record.positionChange > 0 ? "text-green-400" : "text-red-400"
                }`}
              >
                {record.positionChange > 0 ? "↑" : "↓"}
                {Math.abs(record.positionChange)}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

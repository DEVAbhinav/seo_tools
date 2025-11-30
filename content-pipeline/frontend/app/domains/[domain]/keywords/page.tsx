"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

interface Keyword {
  _id: string;
  keyword: string;
  googleMetrics: {
    avgMonthlySearches: number | null;
    competition: string;
    competitionIndex: number | null;
  };
  difficulty: {
    score: number | null;
  };
  isTracked: boolean;
  priority: "low" | "medium" | "high";
  source: "manual" | "gsc" | "competitor" | "suggestion" | "api";
  sourceMetadata?: {
    avgPosition?: number;
    clicks?: number;
    impressions?: number;
    ctr?: number;
  };
  createdAt: string;
}

export default function KeywordsListPage() {
  const params = useParams();
  const domain = params?.domain as string;

  const [keywords, setKeywords] = useState<Keyword[]>([]);
  const [filteredKeywords, setFilteredKeywords] = useState<Keyword[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterPriority, setFilterPriority] = useState<string>("all");
  const [filterSource, setFilterSource] = useState<string>("all");

  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

  useEffect(() => {
    if (domain) {
      loadKeywords();
    }
  }, [domain]);

  useEffect(() => {
    filterKeywordsList();
  }, [keywords, searchTerm, filterPriority, filterSource]);

  const loadKeywords = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`${apiUrl}/api/domains/${domain}/keywords`);
      if (!response.ok) throw new Error("Failed to load keywords");
      const data = await response.json();
      setKeywords(data.keywords || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load keywords");
    } finally {
      setIsLoading(false);
    }
  };

  const filterKeywordsList = () => {
    let filtered = [...keywords];

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter((k) =>
        k.keyword.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Priority filter
    if (filterPriority !== "all") {
      filtered = filtered.filter((k) => k.priority === filterPriority);
    }

    // Source filter
    if (filterSource !== "all") {
      filtered = filtered.filter((k) => k.source === filterSource);
    }

    setFilteredKeywords(filtered);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-slate-400">Loading keywords...</div>
      </div>
    );
  }

  const trackedCount = keywords.filter((k) => k.isTracked).length;
  const highPriorityCount = keywords.filter((k) => k.priority === "high").length;
  const gscSourceCount = keywords.filter((k) => k.source === "gsc").length;

  return (
    <div className="flex flex-col gap-8">
      <section>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-semibold text-white">Keywords</h1>
            <p className="mt-2 text-slate-300 flex items-center gap-2">
              <Link href="/domains" className="text-blue-400 hover:text-blue-300">
                Domains
              </Link>
              <span className="text-slate-500">/</span>
              <span>{domain}</span>
            </p>
          </div>

          <Link
            href={`/rankings/${domain}`}
            className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md text-sm font-medium"
          >
            View Rankings →
          </Link>
        </div>
      </section>

      {error && (
        <div className="rounded-md border border-red-500 bg-red-950/30 p-4 text-sm text-red-200">
          {error}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-4">
          <div className="text-xs text-slate-400 mb-1">Total Keywords</div>
          <div className="text-2xl font-bold text-white">{keywords.length}</div>
        </div>
        <div className="rounded-lg border border-green-700 bg-green-900/20 p-4">
          <div className="text-xs text-slate-400 mb-1">Being Tracked</div>
          <div className="text-2xl font-bold text-white">{trackedCount}</div>
        </div>
        <div className="rounded-lg border border-purple-700 bg-purple-900/20 p-4">
          <div className="text-xs text-slate-400 mb-1">High Priority</div>
          <div className="text-2xl font-bold text-white">{highPriorityCount}</div>
        </div>
        <div className="rounded-lg border border-blue-700 bg-blue-900/20 p-4">
          <div className="text-xs text-slate-400 mb-1">From GSC</div>
          <div className="text-2xl font-bold text-white">{gscSourceCount}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4">
        <input
          type="text"
          placeholder="Search keywords..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="flex-1 min-w-[200px] px-4 py-2 bg-slate-900 border border-slate-700 rounded text-white placeholder-slate-500"
        />

        <select
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value)}
          className="px-4 py-2 bg-slate-900 border border-slate-700 rounded text-white"
        >
          <option value="all">All Priorities</option>
          <option value="high">High Priority</option>
          <option value="medium">Medium Priority</option>
          <option value="low">Low Priority</option>
        </select>

        <select
          value={filterSource}
          onChange={(e) => setFilterSource(e.target.value)}
          className="px-4 py-2 bg-slate-900 border border-slate-700 rounded text-white"
        >
          <option value="all">All Sources</option>
          <option value="gsc">GSC Discovered</option>
          <option value="manual">Manual</option>
          <option value="api">API Research</option>
          <option value="competitor">Competitor</option>
        </select>

        <div className="text-sm text-slate-400 flex items-center px-4">
          Showing {filteredKeywords.length} of {keywords.length}
        </div>
      </div>

      {/* Keywords Table */}
      {filteredKeywords.length > 0 ? (
        <div className="rounded-lg border border-slate-700 bg-slate-800/50 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-900/50 border-b border-slate-700">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">
                    Keyword
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase">
                    Priority
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase">
                    Source
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase">
                    Search Volume
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase">
                    Difficulty
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase">
                    GSC Metrics
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase">
                    Tracked
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {filteredKeywords.map((keyword) => (
                  <tr key={keyword._id} className="hover:bg-slate-700/30">
                    <td className="px-4 py-3">
                      <div className="text-sm font-medium text-white">
                        {keyword.keyword}
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        Added {new Date(keyword.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-medium rounded ${
                          keyword.priority === "high"
                            ? "bg-purple-900/30 text-purple-400"
                            : keyword.priority === "medium"
                            ? "bg-blue-900/30 text-blue-400"
                            : "bg-slate-700 text-slate-300"
                        }`}
                      >
                        {keyword.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-medium rounded ${
                          keyword.source === "gsc"
                            ? "bg-green-900/30 text-green-400"
                            : keyword.source === "manual"
                            ? "bg-yellow-900/30 text-yellow-400"
                            : "bg-slate-700 text-slate-300"
                        }`}
                      >
                        {keyword.source}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-sm text-slate-300">
                      {keyword.googleMetrics.avgMonthlySearches !== null
                        ? keyword.googleMetrics.avgMonthlySearches.toLocaleString()
                        : "–"}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {keyword.difficulty.score !== null ? (
                        <span
                          className={`inline-flex items-center justify-center w-10 h-10 rounded-full font-semibold text-sm ${
                            keyword.difficulty.score <= 30
                              ? "bg-green-900/30 text-green-400"
                              : keyword.difficulty.score <= 60
                              ? "bg-yellow-900/30 text-yellow-400"
                              : "bg-red-900/30 text-red-400"
                          }`}
                        >
                          {keyword.difficulty.score}
                        </span>
                      ) : (
                        <span className="text-slate-500 text-sm">–</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {keyword.sourceMetadata?.impressions ? (
                        <div className="text-xs space-y-1">
                          <div className="text-slate-400">
                            Imp: {keyword.sourceMetadata.impressions.toLocaleString()}
                          </div>
                          <div className="text-slate-400">
                            Pos: {keyword.sourceMetadata.avgPosition?.toFixed(1)}
                          </div>
                          <div className="text-slate-400">
                            Clicks: {keyword.sourceMetadata.clicks || 0}
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-500 text-sm">–</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {keyword.isTracked ? (
                        <span className="text-green-400">✓</span>
                      ) : (
                        <span className="text-slate-600">✗</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-8 text-center">
          <p className="text-slate-400">No keywords found matching your filters.</p>
        </div>
      )}
    </div>
  );
}

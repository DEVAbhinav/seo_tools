"use client";

import { useMemo, useState } from "react";
import type { KeywordIdeaResult } from "../types/keyword";

interface KeywordResultsTableProps {
  seedKeyword: string;
  generatedAt: string;
  results: KeywordIdeaResult[];
}

type SortKey = "searchVolume" | "keyword" | "competition" | "difficultyScore";

export default function KeywordResultsTable({
  seedKeyword,
  generatedAt,
  results
}: KeywordResultsTableProps): JSX.Element {
  const [sortKey, setSortKey] = useState<SortKey>("difficultyScore");
  const [isAscending, setIsAscending] = useState(false);

  const sortedResults = useMemo(() => {
    return [...results].sort((a, b) => {
      const direction = isAscending ? 1 : -1;

      if (sortKey === "keyword") {
        return a.keyword.localeCompare(b.keyword) * direction;
      }

      if (sortKey === "competition") {
        return a.googleMetrics.competition.localeCompare(
          b.googleMetrics.competition
        ) * direction;
      }

      const valueA = sortKey === "searchVolume" ? a.googleMetrics.avgMonthlySearches ?? 0 : a.difficulty.score ?? 0;
      const valueB = sortKey === "searchVolume" ? b.googleMetrics.avgMonthlySearches ?? 0 : b.difficulty.score ?? 0;
      return (valueA - valueB) * direction;
    });
  }, [results, sortKey, isAscending]);

  const handleSort = (key: SortKey): void => {
    setIsAscending((prev: boolean) => (sortKey === key ? !prev : false));
    setSortKey(key);
  };

  return (
    <section className="glass-panel flex flex-col gap-6 p-6 animate-fade-in-up">
      <header className="flex flex-col gap-2 text-sm text-slate-300 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="uppercase tracking-wide text-slate-400 text-[11px]">Keyword ideas</p>
          <h2 className="text-2xl font-semibold text-white flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-indigo-500/20 text-indigo-300 text-xs font-medium ring-1 ring-inset ring-indigo-500/30">{results.length}</span>
            Seed keyword: {seedKeyword}
          </h2>
        </div>
        <p className="text-xs text-slate-500">
          Generated at {new Date(generatedAt).toLocaleString()}
        </p>
      </header>

      <div className="overflow-x-auto">
        <table className="keyword-table min-w-full border-collapse text-left text-sm">
          <thead className="text-xs uppercase tracking-wide text-slate-400">
            <tr>
              <TableHeader label="Keyword" sortKey="keyword" onClick={handleSort} activeKey={sortKey} isAscending={isAscending} />
              <TableHeader
                label="Avg. monthly searches"
                sortKey="searchVolume"
                onClick={handleSort}
                activeKey={sortKey}
                isAscending={isAscending}
              />
              <th className="px-4 py-3">Competition</th>
              <th className="px-4 py-3">Top of page bid (low / high)</th>
              <TableHeader
                label="KD score"
                sortKey="difficultyScore"
                onClick={handleSort}
                activeKey={sortKey}
                isAscending={isAscending}
              />
            </tr>
          </thead>
          <tbody>
            {sortedResults.map((row) => (
              <tr key={row.keyword} className="border-b border-slate-800/60 last:border-none transition">
                <td className="px-4 py-3 font-medium text-slate-200">
                  <div className="flex flex-col gap-1">
                    <span>{row.keyword}</span>
                    <span className="text-xs text-slate-400">
                      SERP features: {row.difficulty.serpFeatures.join(", ") || "None"}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-100">
                  {row.googleMetrics.avgMonthlySearches?.toLocaleString() ?? "—"}
                </td>
                <td className="px-4 py-3 text-slate-300">{row.googleMetrics.competition}</td>
                <td className="px-4 py-3 text-slate-300">
                  {formatBid(row.googleMetrics.lowTopOfPageBidMicros)}
                  <span className="text-slate-500"> / </span>
                  {formatBid(row.googleMetrics.highTopOfPageBidMicros)}
                </td>
                <td className="px-4 py-3 text-slate-100">
                  <div className="flex flex-col gap-1">
                    <span className="inline-flex items-center gap-1 text-base font-semibold">
                      {row.difficulty.score?.toFixed(1) ?? "—"}
                      {row.difficulty.score ? (
                        <span className="rounded-sm bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-300 ring-1 ring-slate-700/70">
                          {row.difficulty.score >= 70 ? 'Hard' : row.difficulty.score >= 40 ? 'Moderate' : 'Easy'}
                        </span>
                      ) : null}
                    </span>
                    <DifficultyBreakdown breakdown={row.difficulty.breakdown} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

interface TableHeaderProps {
  label: string;
  sortKey: SortKey;
  activeKey: SortKey;
  isAscending: boolean;
  onClick: (key: SortKey) => void;
}

function TableHeader({
  label,
  sortKey,
  activeKey,
  isAscending,
  onClick
}: TableHeaderProps): JSX.Element {
  const isActive = sortKey === activeKey;

  return (
    <th className="px-4 py-3">
      <button
        type="button"
        onClick={() => onClick(sortKey)}
        className="inline-flex items-center gap-1 text-slate-300 hover:text-white"
      >
        <span>{label}</span>
        <span className="text-xs text-slate-500">
          {isActive ? (isAscending ? "▲" : "▼") : ""}
        </span>
      </button>
    </th>
  );
}

interface DifficultyBreakdownProps {
  breakdown: KeywordIdeaResult["difficulty"]["breakdown"];
}

function DifficultyBreakdown({ breakdown }: DifficultyBreakdownProps): JSX.Element {
  if (!breakdown) {
    return <span className="text-xs text-slate-500">SERP analysis disabled</span>;
  }

  return (
    <dl className="grid grid-cols-2 gap-2 text-xs text-slate-400">
      {Object.entries(breakdown).map(([key, value]) => (
        <div key={key} className="flex items-center justify-between gap-4">
          <span className="capitalize">{key}</span>
          <span className="text-slate-200">{value.toFixed(1)}</span>
        </div>
      ))}
    </dl>
  );
}

function formatBid(micros?: number | null): string {
  if (!micros) {
    return "—";
  }
  const amount = micros / 1_000_000;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(amount);
}

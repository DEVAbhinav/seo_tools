"use client";

import { useMemo, useState } from "react";
import type { KeywordIdeaResult } from "@/app/types/keyword";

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
    <section className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <header className="flex flex-col gap-2 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="uppercase tracking-wide text-slate-500">Keyword ideas</p>
          <h2 className="text-xl font-semibold text-slate-900">
            Seed keyword: {seedKeyword}
          </h2>
        </div>
        <p className="text-xs text-slate-500">
          Generated at {new Date(generatedAt).toLocaleString()}
        </p>
      </header>

      <div className="overflow-x-auto">
        <table className="min-w-full border-collapse text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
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
              <tr key={row.keyword} className="border-b border-slate-100 last:border-none hover:bg-slate-50/50">
                <td className="px-4 py-3 font-medium text-slate-900">
                  <div className="flex flex-col gap-1">
                    <span>{row.keyword}</span>
                    <span className="text-xs text-slate-500">
                      SERP features: {row.difficulty.serpFeatures.join(", ") || "None"}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-700">
                  {row.googleMetrics.avgMonthlySearches?.toLocaleString() ?? "—"}
                </td>
                <td className="px-4 py-3 text-slate-600">{row.googleMetrics.competition}</td>
                <td className="px-4 py-3 text-slate-600">
                  {formatBid(row.googleMetrics.lowTopOfPageBidMicros)}
                  <span className="text-slate-500"> / </span>
                  {formatBid(row.googleMetrics.highTopOfPageBidMicros)}
                </td>
                <td className="px-4 py-3 text-slate-700">
                  <div className="flex flex-col gap-1">
                    <span className="text-base font-semibold">
                      {row.difficulty.score?.toFixed(1) ?? "—"}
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
        className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900"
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
    <dl className="grid grid-cols-2 gap-2 text-xs text-slate-500">
      {Object.entries(breakdown).map(([key, value]) => (
        <div key={key} className="flex items-center justify-between gap-4">
          <span className="capitalize">{key}</span>
          <span className="text-slate-700">{value.toFixed(1)}</span>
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

"use client";

import { useMemo, useState } from "react";
import KeywordResultsTable from "../components/KeywordResultsTable";
import KeywordSearchForm, {
  type KeywordSearchParams
} from "../components/KeywordSearchForm";
import type { KeywordResearchResponse } from "../types/keyword";

export default function HomePage(): JSX.Element {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<KeywordResearchResponse | null>(null);

  const hasResults = useMemo(() => (data?.results?.length ?? 0) > 0, [data]);

  const handleSearch = async (params: KeywordSearchParams): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/keyword-research", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(params)
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body?.message ?? "Failed to fetch keyword ideas");
      }

      const payload = (await response.json()) as KeywordResearchResponse;
      setData(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <section className="animate-fade-in-up flex flex-col gap-4">
        <h1 className="page-title">Real-time Keyword Planner</h1>
        <p className="max-w-3xl text-base leading-relaxed text-slate-300">
          Discover fresh keyword opportunities with live volume metrics from Google Keyword Planner and
          instant SERP difficulty scoring powered by a custom heuristic — all in one streamlined dashboard.
        </p>
      </section>

  <KeywordSearchForm isLoading={isLoading} onSubmit={handleSearch} />

      {error ? (
        <div className="glass-panel border-red-500/40 bg-red-950/40 p-4 text-sm text-red-200 shadow-md">
          {error}
        </div>
      ) : null}

      {hasResults ? (
        <KeywordResultsTable
          generatedAt={data?.generatedAt ?? new Date().toISOString()}
          seedKeyword={data?.seedKeyword ?? ""}
          results={data?.results ?? []}
        />
      ) : null}
    </div>
  );
}

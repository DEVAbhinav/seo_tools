"use client";

import { useMemo, useState } from "react";
import KeywordResultsTable from "./components/KeywordResultsTable";
import KeywordSearchForm, {
  type KeywordSearchParams
} from "./components/KeywordSearchForm";
import type { KeywordResearchResponse } from "@/app/types/keyword";

export default function HomePage(): JSX.Element {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<KeywordResearchResponse | null>(null);

  const hasResults = useMemo(() => (data?.results?.length ?? 0) > 0, [data]);

  const handleSearch = async (params: KeywordSearchParams): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4001";
      const response = await fetch(`${apiUrl}/api/keyword-research`, {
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
      <section className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-slate-900">
            Keyword Research Tool
          </h1>
          <p className="mt-2 max-w-3xl text-sm text-slate-600">
            Search for new keyword opportunities, pull live volume metrics from Google
            Keyword Planner, and score the SERP difficulty using a custom heuristic.
          </p>
        </div>
        <a
          href="http://localhost:3001"
          target="_blank"
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
        >
          Content Manager Pipeline →
        </a>
      </section>

      <KeywordSearchForm isLoading={isLoading} onSubmit={handleSearch} />

      {error ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-600">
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

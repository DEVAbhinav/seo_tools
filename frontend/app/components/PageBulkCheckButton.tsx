"use client";

import { useState } from "react";

interface BulkCheckButtonProps {
  pageUrl: string;
  onComplete?: () => void;
}

export default function PageBulkCheckButton({ pageUrl, onComplete }: BulkCheckButtonProps) {
  const [isChecking, setIsChecking] = useState(false);
  const [results, setResults] = useState<any[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

  const handleBulkCheck = async () => {
    setIsChecking(true);
    setError(null);
    setResults(null);

    try {
      const response = await fetch(`${apiUrl}/api/rankings/check-page`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pageUrl })
      });

      if (!response.ok) {
        throw new Error("Failed to check page rankings");
      }

      const data = await response.json();
      setResults(data.results);

      if (onComplete) {
        onComplete();
      }

      // Show success message
      alert(`✅ Checked ${data.keywordsChecked} keywords for this page!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to check rankings");
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div>
      <button
        onClick={handleBulkCheck}
        disabled={isChecking}
        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 disabled:cursor-not-allowed text-white rounded-md text-sm font-medium inline-flex items-center gap-2"
      >
        {isChecking ? (
          <>
            <span className="inline-block animate-spin">⟳</span>
            Checking...
          </>
        ) : (
          <>
            <span>🚀</span>
            Check All Keywords
          </>
        )}
      </button>

      {error && (
        <div className="mt-4 rounded-md border border-red-500 bg-red-950/30 p-4 text-sm text-red-200">
          {error}
        </div>
      )}

      {results && (
        <div className="mt-4 rounded-md border border-green-500 bg-green-950/30 p-4">
          <div className="text-sm text-green-200 font-medium mb-2">
            ✅ Checked {results.length} keywords
          </div>
          <div className="space-y-1">
            {results.slice(0, 5).map((result, index) => (
              <div key={index} className="text-xs text-green-300">
                {result.keyword}: {result.position ? `#${result.position}` : "Not ranked"}
                {result.change !== 0 && (
                  <span className={result.change > 0 ? "text-green-400" : "text-red-400"}>
                    {" "}({result.change > 0 ? "↑" : "↓"}{Math.abs(result.change)})
                  </span>
                )}
              </div>
            ))}
            {results.length > 5 && (
              <div className="text-xs text-green-400">
                ...and {results.length - 5} more
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";
import { CreateBlogParams } from "@/lib/api/content-pipeline";

interface BlogScraperFormProps {
    onScrape: (data: CreateBlogParams) => Promise<void>;
    isLoading: boolean;
}

export default function BlogScraperForm({ onScrape, isLoading }: BlogScraperFormProps) {
    const [url, setUrl] = useState("");
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!url) {
            setError("Please enter a URL");
            return;
        }

        try {
            await onScrape({ url });
            setUrl("");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to start scraping");
        }
    };

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-lg border border-slate-800 bg-slate-900/40 p-6">
            <div className="flex flex-col gap-2">
                <label htmlFor="url" className="text-sm font-medium text-slate-300">
                    Scrape New Blog
                </label>
                <div className="flex gap-2">
                    <input
                        type="url"
                        id="url"
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        placeholder="https://medium.com/..."
                        className="flex-1 rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        disabled={isLoading}
                    />
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="inline-flex items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-slate-900 disabled:opacity-50 disabled:cursor-not-allowed min-w-[100px]"
                    >
                        {isLoading ? (
                            <>
                                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                Scraping
                            </>
                        ) : "Scrape"}
                    </button>
                </div>
                {error && <p className="text-xs text-red-400">{error}</p>}
            </div>
        </form>
    );
}

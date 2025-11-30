"use client";

import { Search } from "lucide-react";

interface CommandCenterProps {
    onSearch: (query: string) => void;
}

export default function CommandCenter({ onSearch }: CommandCenterProps) {
    return (
        <div className="w-full max-w-3xl mx-auto mb-12">
            <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Search className="h-6 w-6 text-slate-400 group-focus-within:text-[var(--color-action)] transition-colors" />
                </div>
                <input
                    type="text"
                    className="block w-full pl-12 pr-4 py-4 bg-white border border-[var(--color-border)] rounded-xl text-lg placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--color-action)] focus:border-transparent transition-all shadow-sm group-hover:shadow-md"
                    placeholder="What do you want to do? (e.g., 'Keyword Research')"
                    onChange={(e) => onSearch(e.target.value)}
                    autoFocus
                />
                <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                    <span className="text-xs text-slate-400 border border-slate-200 rounded px-1.5 py-0.5">⌘K</span>
                </div>
            </div>
        </div>
    );
}

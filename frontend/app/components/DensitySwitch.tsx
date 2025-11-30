"use client";

import { LayoutGrid, List } from "lucide-react";

interface DensitySwitchProps {
    compact: boolean;
    onChange: (compact: boolean) => void;
}

export default function DensitySwitch({ compact, onChange }: DensitySwitchProps) {
    return (
        <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200">
            <button
                onClick={() => onChange(false)}
                className={`p-1.5 rounded-md transition-all ${!compact ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
                title="Comfort View"
            >
                <LayoutGrid className="w-4 h-4" />
            </button>
            <button
                onClick={() => onChange(true)}
                className={`p-1.5 rounded-md transition-all ${compact ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
                title="Compact View"
            >
                <List className="w-4 h-4" />
            </button>
        </div>
    );
}

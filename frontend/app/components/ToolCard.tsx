"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

interface ToolCardProps {
    name: string;
    description: string;
    icon: string;
    href: string;
    compact?: boolean;
    onClick?: () => void;
}

export default function ToolCard({ name, description, icon, href, compact = false, onClick }: ToolCardProps) {
    if (compact) {
        return (
            <Link href={href} onClick={onClick} className="group flex items-center justify-between p-4 bg-white border border-[var(--color-border)] rounded-lg hover:border-[var(--color-action)] transition-all">
                <div className="flex items-center gap-4">
                    <span className="text-2xl">{icon}</span>
                    <div>
                        <h3 className="font-medium text-slate-900 group-hover:text-[var(--color-action)] transition-colors">{name}</h3>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded-full">Ready</span>
                    <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-[var(--color-action)] transition-colors" />
                </div>
            </Link>
        );
    }

    return (
        <Link href={href} onClick={onClick} className="group relative flex flex-col p-6 bg-white border border-[var(--color-border)] rounded-2xl card-hover h-full">
            <div className="flex items-start justify-between mb-4">
                <span className="text-3xl p-2 bg-slate-50 rounded-xl group-hover:bg-indigo-50 transition-colors">{icon}</span>
                <ArrowUpRight className="w-5 h-5 text-slate-300 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 group-hover:-translate-y-1 transition-all text-[var(--color-action)]" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2 group-hover:text-[var(--color-action)] transition-colors">{name}</h3>
            <p className="text-sm text-slate-500 leading-relaxed">{description}</p>
        </Link>
    );
}

"use client";

import { useEffect, useState } from "react";
import { ContentPipelineClient } from "@/lib/api/content-pipeline";
import Link from "next/link";

interface Distribution {
    _id: string;
    status: string;
    channels: { name: string; enabled: boolean }[];
    schedule: { type: string; scheduledAt?: string };
    metrics: { totalReach: number; totalEngagement: number };
    createdAt: string;
    blog: string; // ID
}

export default function PipelinesPage() {
    const [distributions, setDistributions] = useState<Distribution[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchDistributions = async () => {
            try {
                const { distributions } = await ContentPipelineClient.getDistributions({ limit: 50 });
                setDistributions(distributions);
            } catch (error) {
                console.error("Failed to fetch distributions:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchDistributions();
    }, []);

    if (isLoading) return <div className="p-8 text-slate-400 animate-pulse">Loading pipelines...</div>;

    return (
        <div className="flex flex-col gap-8 p-8">
            <section>
                <h1 className="text-3xl font-semibold text-white">Pipelines</h1>
                <p className="mt-2 text-sm text-slate-300">
                    Track your content distribution jobs across all channels.
                </p>
            </section>

            <div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-900/50">
                <table className="w-full text-left text-sm text-slate-400">
                    <thead className="bg-slate-950 text-slate-200 uppercase text-xs font-medium">
                        <tr>
                            <th className="px-6 py-3">ID / Date</th>
                            <th className="px-6 py-3">Status</th>
                            <th className="px-6 py-3">Channels</th>
                            <th className="px-6 py-3">Schedule</th>
                            <th className="px-6 py-3 text-right">Metrics</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                        {distributions.map((dist) => (
                            <tr key={dist._id} className="hover:bg-slate-800/50 transition-colors">
                                <td className="px-6 py-4">
                                    <div className="flex flex-col">
                                        <span className="text-white font-mono text-xs">{dist._id.slice(-6)}</span>
                                        <span className="text-xs text-slate-500">
                                            {new Date(dist.createdAt).toLocaleDateString()}
                                        </span>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize border
                    ${dist.status === 'completed' ? 'bg-green-950/50 text-green-400 border-green-900' : ''}
                    ${dist.status === 'in_progress' ? 'bg-blue-950/50 text-blue-400 border-blue-900 animate-pulse' : ''}
                    ${dist.status === 'failed' ? 'bg-red-950/50 text-red-400 border-red-900' : ''}
                    ${dist.status === 'pending' ? 'bg-slate-800 text-slate-400 border-slate-700' : ''}
                  `}>
                                        {dist.status}
                                    </span>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex gap-1">
                                        {dist.channels.filter(c => c.enabled).map(c => (
                                            <span key={c.name} className="px-1.5 py-0.5 bg-slate-800 text-slate-300 text-xs rounded border border-slate-700">
                                                {c.name}
                                            </span>
                                        ))}
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <span className="capitalize text-slate-300">{dist.schedule.type}</span>
                                    {dist.schedule.scheduledAt && (
                                        <div className="text-xs text-slate-500">
                                            {new Date(dist.schedule.scheduledAt).toLocaleString()}
                                        </div>
                                    )}
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <div className="flex flex-col items-end gap-1">
                                        <span className="text-xs text-slate-300">Reach: {dist.metrics?.totalReach || 0}</span>
                                        <span className="text-xs text-slate-500">Eng: {dist.metrics?.totalEngagement || 0}</span>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {distributions.length === 0 && (
                            <tr>
                                <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                                    No pipelines found. Distribute a blog to see it here.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

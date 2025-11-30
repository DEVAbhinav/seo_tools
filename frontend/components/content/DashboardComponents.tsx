import React from 'react';
import { FileText, CheckCircle2, AlertCircle, Clock, Send, Eye, TrendingUp } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import Link from 'next/link';

export function StatCard({
    title,
    value,
    icon: Icon,
    trend,
    className = ''
}: {
    title: string;
    value: string | number;
    icon: React.ElementType;
    trend?: { value: number; positive: boolean };
    className?: string;
}) {
    return (
        <div className={`bg-white p-6 rounded-xl border border-slate-200 shadow-sm ${className}`}>
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-sm font-medium text-slate-500">{title}</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
                    {trend && (
                        <p className={`text-sm mt-1 ${trend.positive ? 'text-green-600' : 'text-red-600'}`}>
                            {trend.positive ? '↑' : '↓'} {Math.abs(trend.value)}% from last week
                        </p>
                    )}
                </div>
                <div className="p-3 bg-blue-50 rounded-xl">
                    <Icon className="w-6 h-6 text-blue-600" />
                </div>
            </div>
        </div>
    );
}

export function RecentDistributionCard({ distribution }: { distribution: any }) {
    const statusStyles: Record<string, string> = {
        completed: 'bg-green-100 text-green-700',
        partial: 'bg-yellow-100 text-yellow-700',
        failed: 'bg-red-100 text-red-700',
        pending: 'bg-blue-100 text-blue-700',
        processing: 'bg-blue-100 text-blue-700',
    };

    const statusIcons: Record<string, any> = {
        completed: CheckCircle2,
        partial: AlertCircle,
        failed: AlertCircle,
        pending: Clock,
        processing: Clock,
    };

    const StatusIcon = statusIcons[distribution.status] || Clock;

    return (
        <div className="flex items-center justify-between py-3 border-b border-slate-100 last:border-0">
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center">
                    <FileText className="w-5 h-5 text-slate-500" />
                </div>
                <div>
                    <p className="font-medium text-slate-900 text-sm">
                        {distribution.blog?.title || 'Untitled'}
                    </p>
                    <p className="text-xs text-slate-500">
                        {distribution.channels?.length || 0} channels • {formatDistanceToNow(new Date(distribution.createdAt), { addSuffix: true })}
                    </p>
                </div>
            </div>
            <div className="flex items-center gap-2">
                <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${statusStyles[distribution.status] || 'bg-slate-100 text-slate-700'}`}>
                    <StatusIcon className="w-3 h-3 mr-1" />
                    {distribution.status}
                </span>
            </div>
        </div>
    );
}

export function ChannelStatusCard({ name, stats }: { name: string; stats: any }) {
    const channelIcons: Record<string, string> = {
        gmb: '📍',
        facebook: '📘',
        medium: '📝',
        youtube: '📺',
    };

    const channelNames: Record<string, string> = {
        gmb: 'Google My Business',
        facebook: 'Facebook',
        medium: 'Medium',
        youtube: 'YouTube',
    };

    return (
        <div className="flex items-center justify-between py-3">
            <div className="flex items-center gap-3">
                <span className="text-xl">{channelIcons[name] || '📢'}</span>
                <div>
                    <p className="font-medium text-slate-900 text-sm">{channelNames[name] || name}</p>
                    <p className="text-xs text-slate-500">{stats.totalPosts} posts</p>
                </div>
            </div>
            <div className={`w-2 h-2 rounded-full ${stats.status === 'connected' ? 'bg-green-500' : 'bg-slate-300'}`}></div>
        </div>
    );
}

'use client';

import { useQuery } from '@tanstack/react-query';
import { analyticsApi } from '@/lib/api';
import { 
  Eye, 
  ThumbsUp, 
  MessageSquare, 
  Share2, 
  MousePointerClick,
  TrendingUp,
  TrendingDown,
  BarChart3,
  ArrowRight
} from 'lucide-react';
import Link from 'next/link';

function MetricCard({
  title,
  value,
  icon: Icon,
  trend,
  color = 'primary',
}: {
  title: string;
  value: string | number;
  icon: React.ElementType;
  trend?: { value: number; positive: boolean };
  color?: 'primary' | 'success' | 'warning' | 'danger';
}) {
  const colorClasses = {
    primary: 'bg-primary-50 text-primary-600',
    success: 'bg-success-light text-success',
    warning: 'bg-warning-light text-warning',
    danger: 'bg-danger-light text-danger',
  };

  return (
    <div className="stat-card">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
          {trend && (
            <div className={`flex items-center gap-1 text-sm mt-1 ${trend.positive ? 'text-success' : 'text-danger'}`}>
              {trend.positive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
              {Math.abs(trend.value)}%
            </div>
          )}
        </div>
        <div className={`p-3 rounded-xl ${colorClasses[color]}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
}

function ChannelAnalyticsCard({ name, stats }: { name: string; stats: any }) {
  const channelInfo: Record<string, { icon: string; displayName: string; color: string }> = {
    gmb: { icon: '📍', displayName: 'Google My Business', color: 'bg-blue-500' },
    facebook: { icon: '📘', displayName: 'Facebook', color: 'bg-blue-600' },
    medium: { icon: '📝', displayName: 'Medium', color: 'bg-green-600' },
    youtube: { icon: '📺', displayName: 'YouTube', color: 'bg-red-500' },
  };

  const info = channelInfo[name] || { icon: '📢', displayName: name, color: 'bg-slate-500' };

  return (
    <div className="card">
      <div className="flex items-center gap-3 mb-4">
        <span className="text-2xl">{info.icon}</span>
        <div>
          <h3 className="font-semibold text-slate-900">{info.displayName}</h3>
          <p className="text-sm text-slate-500">{stats.totalPosts} posts</p>
        </div>
        <div className={`ml-auto w-2 h-2 rounded-full ${stats.status === 'connected' ? 'bg-success' : 'bg-slate-300'}`}></div>
      </div>
      
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-slate-50 rounded-lg p-3">
          <p className="text-xs text-slate-500">Success Rate</p>
          <p className="text-lg font-semibold text-slate-900">{stats.successRate}%</p>
        </div>
        <div className="bg-slate-50 rounded-lg p-3">
          <p className="text-xs text-slate-500">Last Post</p>
          <p className="text-lg font-semibold text-slate-900">
            {stats.lastPostAt ? new Date(stats.lastPostAt).toLocaleDateString() : '-'}
          </p>
        </div>
      </div>
      
      <Link 
        href={`/analytics/channel/${name}`} 
        className="flex items-center justify-center gap-2 mt-4 text-sm text-primary-600 hover:text-primary-700 font-medium"
      >
        View Details
        <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  );
}

function TopContentCard({ content }: { content: any }) {
  return (
    <div className="flex items-center gap-4 py-3 border-b border-slate-100 last:border-0">
      <div className="flex-1 min-w-0">
        <p className="font-medium text-slate-900 truncate">{content.title}</p>
        <p className="text-sm text-slate-500 truncate">{content.url}</p>
      </div>
      <div className="flex items-center gap-4 text-sm text-slate-600">
        <div className="flex items-center gap-1">
          <Eye className="w-4 h-4 text-slate-400" />
          {content.totalViews?.toLocaleString() || 0}
        </div>
        <div className="flex items-center gap-1">
          <ThumbsUp className="w-4 h-4 text-slate-400" />
          {content.totalEngagement?.toLocaleString() || 0}
        </div>
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  const { data: dashboard, isLoading, error } = useQuery({
    queryKey: ['dashboard'],
    queryFn: analyticsApi.getDashboard,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-danger-light text-danger-dark p-4 rounded-lg">
        Failed to load analytics data
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Analytics</h1>
        <p className="text-slate-500 mt-1">Track performance across all channels</p>
      </div>

      {/* Overview Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Total Reach"
          value={dashboard?.metrics.totalReach?.toLocaleString() || 0}
          icon={Eye}
          color="primary"
        />
        <MetricCard
          title="Engagement"
          value={dashboard?.metrics.totalEngagement?.toLocaleString() || 0}
          icon={ThumbsUp}
          color="success"
        />
        <MetricCard
          title="Clicks"
          value={dashboard?.metrics.totalClicks?.toLocaleString() || 0}
          icon={MousePointerClick}
          color="warning"
        />
        <MetricCard
          title="Success Rate"
          value={`${dashboard?.overview.successRate || 100}%`}
          icon={BarChart3}
          color="primary"
        />
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Channel Analytics */}
        <div className="lg:col-span-2">
          <h2 className="font-semibold text-slate-900 mb-4">Channel Performance</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {dashboard?.channelStats && Object.entries(dashboard.channelStats).length > 0 ? (
              Object.entries(dashboard.channelStats).map(([name, stats]) => (
                <ChannelAnalyticsCard key={name} name={name} stats={stats} />
              ))
            ) : (
              <div className="col-span-2 card text-center py-8 text-slate-500">
                No channel data available. Connect channels and distribute content to see analytics.
              </div>
            )}
          </div>
        </div>

        {/* Top Performing Content */}
        <div className="card">
          <h2 className="font-semibold text-slate-900 mb-4">Top Content</h2>
          {dashboard?.topContent && dashboard.topContent.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {dashboard.topContent.map((content, i) => (
                <TopContentCard key={i} content={content} />
              ))}
            </div>
          ) : (
            <p className="text-slate-500 text-sm text-center py-8">
              No content data available yet.
            </p>
          )}
        </div>
      </div>

      {/* Distribution Stats */}
      <div className="card">
        <h2 className="font-semibold text-slate-900 mb-4">Distribution Overview</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="text-center">
            <p className="text-3xl font-bold text-slate-900">
              {dashboard?.overview.totalBlogs || 0}
            </p>
            <p className="text-sm text-slate-500 mt-1">Total Blogs</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-slate-900">
              {dashboard?.overview.totalDistributions || 0}
            </p>
            <p className="text-sm text-slate-500 mt-1">Distributions</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-slate-900">
              {dashboard?.overview.totalPosts || 0}
            </p>
            <p className="text-sm text-slate-500 mt-1">Published Posts</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-success">
              {dashboard?.overview.successRate || 100}%
            </p>
            <p className="text-sm text-slate-500 mt-1">Success Rate</p>
          </div>
        </div>
      </div>
    </div>
  );
}

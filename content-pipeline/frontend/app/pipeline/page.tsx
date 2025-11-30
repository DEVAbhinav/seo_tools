'use client';

import { useState, useEffect, Suspense } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { distributionApi, blogApi, channelApi, Blog, Channel, Distribution } from '@/lib/api';
import { useSocket } from '@/app/providers';
import { 
  Send, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw,
  XCircle,
  ChevronDown,
  Calendar
} from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';

type DistributionStatus = 'pending' | 'processing' | 'completed' | 'partial' | 'failed';

const statusConfig: Record<DistributionStatus, { color: string; icon: React.ElementType; label: string }> = {
  pending: { color: 'badge-info', icon: Clock, label: 'Pending' },
  processing: { color: 'badge-info', icon: RefreshCw, label: 'Processing' },
  completed: { color: 'badge-success', icon: CheckCircle2, label: 'Completed' },
  partial: { color: 'badge-warning', icon: AlertCircle, label: 'Partial' },
  failed: { color: 'badge-danger', icon: XCircle, label: 'Failed' },
};

function KanbanColumn({ 
  title, 
  status, 
  distributions,
  onRetry,
  onCancel,
}: { 
  title: string; 
  status: DistributionStatus;
  distributions: Distribution[];
  onRetry: (id: string) => void;
  onCancel: (id: string) => void;
}) {
  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <div className="flex-1 min-w-[300px] bg-slate-50 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-4">
        <Icon className={`w-4 h-4 ${
          status === 'completed' ? 'text-success' : 
          status === 'failed' ? 'text-danger' : 
          status === 'partial' ? 'text-warning' : 
          'text-primary-600'
        }`} />
        <h3 className="font-semibold text-slate-900">{title}</h3>
        <span className="ml-auto bg-slate-200 text-slate-600 text-xs font-medium px-2 py-0.5 rounded-full">
          {distributions.length}
        </span>
      </div>
      
      <div className="space-y-3">
        {distributions.map((dist) => (
          <DistributionCard 
            key={dist._id} 
            distribution={dist}
            onRetry={onRetry}
            onCancel={onCancel}
          />
        ))}
        
        {distributions.length === 0 && (
          <div className="text-center py-8 text-slate-400 text-sm">
            No distributions
          </div>
        )}
      </div>
    </div>
  );
}

function DistributionCard({ 
  distribution,
  onRetry,
  onCancel,
}: { 
  distribution: Distribution;
  onRetry: (id: string) => void;
  onCancel: (id: string) => void;
}) {
  const blog = distribution.blog as Blog;
  const status = distribution.status as DistributionStatus;
  const config = statusConfig[status];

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
    <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100">
      <div className="flex items-start justify-between mb-3">
        <h4 className="font-medium text-slate-900 text-sm line-clamp-2">
          {blog?.title || 'Untitled'}
        </h4>
        <span className={config.color}>
          {config.label}
        </span>
      </div>
      
      {/* Job Status with Links */}
      {distribution.jobs && distribution.jobs.length > 0 && (
        <div className="space-y-2 mb-3">
          {distribution.jobs.map((job, i) => (
            <div 
              key={i}
              className={`text-xs p-2 rounded-lg ${
                job.status === 'success' ? 'bg-success-light' :
                job.status === 'failed' ? 'bg-danger-light' :
                job.status === 'processing' ? 'bg-primary-50' :
                'bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <span>{channelIcons[job.channel]}</span>
                  <span className="font-medium">{channelNames[job.channel] || job.channel}</span>
                </span>
                <span className={`${
                  job.status === 'success' ? 'text-success-dark' :
                  job.status === 'failed' ? 'text-danger-dark' :
                  'text-slate-600'
                }`}>
                  {job.status === 'success' ? '✓ Published' : 
                   job.status === 'failed' ? '✗ Failed' : 
                   job.status === 'processing' ? '⏳ Processing' : 'Pending'}
                </span>
              </div>
              
              {/* Show result link if available */}
              {job.status === 'success' && job.result?.url && (
                <a 
                  href={job.result.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 flex items-center gap-1 text-primary-600 hover:text-primary-700"
                >
                  <span>View on {channelNames[job.channel]}</span>
                  <span>→</span>
                </a>
              )}
              
              {/* Show error if failed */}
              {job.status === 'failed' && job.result?.error && (
                <p className="mt-1.5 text-danger-dark">
                  Error: {job.result.error}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Channels without jobs (fallback) */}
      {(!distribution.jobs || distribution.jobs.length === 0) && (
        <div className="flex items-center gap-1 mb-3">
          {distribution.channels.map((channel) => {
            const channelName = typeof channel === 'string' ? channel : (channel as any).name;
            return (
              <span 
                key={channelName} 
                className="text-lg" 
                title={channelName}
              >
                {channelIcons[channelName] || '📢'}
              </span>
            );
          })}
        </div>
      )}
      
      {/* Timestamp */}
      <div className="text-xs text-slate-400">
        {formatDistanceToNow(new Date(distribution.createdAt), { addSuffix: true })}
      </div>
      
      {/* Actions */}
      {(status === 'failed' || status === 'partial') && (
        <div className="flex gap-2 mt-3 pt-3 border-t border-slate-100">
          <button 
            onClick={() => onRetry(distribution._id)}
            className="flex-1 text-xs text-primary-600 hover:text-primary-700 font-medium"
          >
            Retry Failed
          </button>
        </div>
      )}
      
      {(status === 'pending' || status === 'processing') && (
        <div className="flex gap-2 mt-3 pt-3 border-t border-slate-100">
          <button 
            onClick={() => onCancel(distribution._id)}
            className="flex-1 text-xs text-danger hover:text-danger-dark font-medium"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}

function NewDistributionModal({
  isOpen,
  onClose,
  blogs,
  channels,
  onSubmit,
  preselectedBlogId,
}: {
  isOpen: boolean;
  onClose: () => void;
  blogs: Blog[];
  channels: Channel[];
  onSubmit: (blogId: string, channelIds: string[], schedule?: any) => void;
  preselectedBlogId?: string;
}) {
  const [selectedBlog, setSelectedBlog] = useState(preselectedBlogId || '');
  const [selectedChannels, setSelectedChannels] = useState<string[]>([]);
  const [scheduleType, setScheduleType] = useState<'immediate' | 'scheduled'>('immediate');
  const [scheduledDate, setScheduledDate] = useState('');

  useEffect(() => {
    if (preselectedBlogId) {
      setSelectedBlog(preselectedBlogId);
    }
  }, [preselectedBlogId]);

  if (!isOpen) return null;

  const connectedChannels = channels.filter(c => c.status === 'connected');
  // Allow any blog that has been scraped (has a title)
  const readyBlogs = blogs.filter(b => ['ready', 'scraped', 'draft'].includes(b.status) && b.title);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedBlog && selectedChannels.length > 0) {
      const schedule = scheduleType === 'scheduled' && scheduledDate
        ? { type: 'scheduled', scheduledFor: new Date(scheduledDate) }
        : { type: 'immediate' };
      onSubmit(selectedBlog, selectedChannels, schedule);
      onClose();
    }
  };

  const toggleChannel = (channelName: string) => {
    setSelectedChannels(prev => 
      prev.includes(channelName)
        ? prev.filter(c => c !== channelName)
        : [...prev, channelName]
    );
  };

  const channelIcons: Record<string, string> = {
    gmb: '📍',
    facebook: '📘',
    medium: '📝',
    youtube: '📺',
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl w-full max-w-lg p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">New Distribution</h2>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Blog Selection */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Select Content
            </label>
            <select 
              value={selectedBlog}
              onChange={(e) => setSelectedBlog(e.target.value)}
              className="input"
            >
              <option value="">Choose a blog...</option>
              {readyBlogs.map(blog => (
                <option key={blog._id} value={blog._id}>
                  {blog.title || blog.url}
                </option>
              ))}
            </select>
            {readyBlogs.length === 0 && (
              <p className="text-sm text-warning mt-1">
                No ready blogs. Scrape some content first.
              </p>
            )}
          </div>

          {/* Channel Selection */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Target Channels
            </label>
            {connectedChannels.length > 0 ? (
              <div className="grid grid-cols-2 gap-3">
                {connectedChannels.map(channel => (
                  <button
                    key={channel.name}
                    type="button"
                    onClick={() => toggleChannel(channel.name)}
                    className={`p-3 rounded-xl border-2 text-left transition-colors ${
                      selectedChannels.includes(channel.name)
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <span className="text-xl">{channelIcons[channel.name]}</span>
                    <p className="font-medium text-slate-900 mt-1">{channel.displayName || channel.name}</p>
                  </button>
                ))}
              </div>
            ) : (
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-xl">
                <p className="text-sm text-yellow-800 mb-2">
                  ⚠️ No channels connected yet.
                </p>
                <a href="/channels" className="text-sm text-primary-600 hover:text-primary-700 font-medium">
                  → Go to Channels to connect GMB, Facebook, or YouTube
                </a>
              </div>
            )}
          </div>

          {/* Schedule */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Schedule
            </label>
            <div className="flex gap-3 mb-3">
              <button
                type="button"
                onClick={() => setScheduleType('immediate')}
                className={`flex-1 p-3 rounded-xl border-2 text-center transition-colors ${
                  scheduleType === 'immediate'
                    ? 'border-primary-500 bg-primary-50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <Send className="w-5 h-5 mx-auto mb-1 text-primary-600" />
                <p className="text-sm font-medium text-slate-900">Immediate</p>
              </button>
              <button
                type="button"
                onClick={() => setScheduleType('scheduled')}
                className={`flex-1 p-3 rounded-xl border-2 text-center transition-colors ${
                  scheduleType === 'scheduled'
                    ? 'border-primary-500 bg-primary-50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <Calendar className="w-5 h-5 mx-auto mb-1 text-primary-600" />
                <p className="text-sm font-medium text-slate-900">Schedule</p>
              </button>
            </div>
            
            {scheduleType === 'scheduled' && (
              <input
                type="datetime-local"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="input"
                min={format(new Date(), "yyyy-MM-dd'T'HH:mm")}
              />
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn-primary"
              disabled={!selectedBlog || selectedChannels.length === 0}
            >
              <Send className="w-4 h-4 mr-2 inline" />
              {scheduleType === 'immediate' ? 'Distribute Now' : 'Schedule'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function PipelinePageContent() {
  const searchParams = useSearchParams();
  const preselectedBlogId = searchParams.get('blog') || undefined;
  const [isModalOpen, setIsModalOpen] = useState(!!preselectedBlogId);
  const queryClient = useQueryClient();
  const socket = useSocket();

  const { data: distributions, isLoading: distLoading } = useQuery({
    queryKey: ['distributions'],
    queryFn: () => distributionApi.getAll(),
  });

  const { data: blogs } = useQuery({
    queryKey: ['blogs'],
    queryFn: blogApi.getAll,
  });

  const { data: channels } = useQuery({
    queryKey: ['channels'],
    queryFn: channelApi.getAll,
  });

  // Real-time updates via Socket.io
  useEffect(() => {
    if (socket) {
      socket.on('distribution:update', () => {
        queryClient.invalidateQueries({ queryKey: ['distributions'] });
      });
      socket.on('job:update', () => {
        queryClient.invalidateQueries({ queryKey: ['distributions'] });
      });
    }
    return () => {
      if (socket) {
        socket.off('distribution:update');
        socket.off('job:update');
      }
    };
  }, [socket, queryClient]);

  const createMutation = useMutation({
    mutationFn: ({ blogId, channels, schedule }: { blogId: string; channels: string[]; schedule?: any }) =>
      distributionApi.create(blogId, channels, schedule),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['distributions'] });
    },
  });

  const retryMutation = useMutation({
    mutationFn: distributionApi.retry,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['distributions'] });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: distributionApi.cancel,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['distributions'] });
    },
  });

  // Group distributions by status
  const groupedDistributions = {
    pending: distributions?.filter(d => d.status === 'pending') || [],
    processing: distributions?.filter(d => d.status === 'processing') || [],
    completed: distributions?.filter(d => d.status === 'completed') || [],
    partial: distributions?.filter(d => d.status === 'partial') || [],
    failed: distributions?.filter(d => d.status === 'failed') || [],
  };

  if (distLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Distribution Pipeline</h1>
          <p className="text-slate-500 mt-1">Track and manage content distribution</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)} 
          className="btn-primary flex items-center gap-2"
        >
          <Send className="w-4 h-4" />
          New Distribution
        </button>
      </div>

      {/* Kanban Board */}
      <div className="flex gap-4 overflow-x-auto pb-4">
        <KanbanColumn
          title="Pending"
          status="pending"
          distributions={groupedDistributions.pending}
          onRetry={(id) => retryMutation.mutate(id)}
          onCancel={(id) => cancelMutation.mutate(id)}
        />
        <KanbanColumn
          title="Processing"
          status="processing"
          distributions={groupedDistributions.processing}
          onRetry={(id) => retryMutation.mutate(id)}
          onCancel={(id) => cancelMutation.mutate(id)}
        />
        <KanbanColumn
          title="Completed"
          status="completed"
          distributions={groupedDistributions.completed}
          onRetry={(id) => retryMutation.mutate(id)}
          onCancel={(id) => cancelMutation.mutate(id)}
        />
        <KanbanColumn
          title="Partial"
          status="partial"
          distributions={groupedDistributions.partial}
          onRetry={(id) => retryMutation.mutate(id)}
          onCancel={(id) => cancelMutation.mutate(id)}
        />
        <KanbanColumn
          title="Failed"
          status="failed"
          distributions={groupedDistributions.failed}
          onRetry={(id) => retryMutation.mutate(id)}
          onCancel={(id) => cancelMutation.mutate(id)}
        />
      </div>

      {/* New Distribution Modal */}
      <NewDistributionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        blogs={blogs || []}
        channels={channels || []}
        onSubmit={(blogId, channelIds, schedule) => 
          createMutation.mutate({ blogId, channels: channelIds, schedule })
        }
        preselectedBlogId={preselectedBlogId}
      />
    </div>
  );
}

export default function PipelinePage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    }>
      <PipelinePageContent />
    </Suspense>
  );
}

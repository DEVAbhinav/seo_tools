'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { channelApi, Channel } from '@/lib/api';
import { 
  Link as LinkIcon,
  Unlink,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Settings,
  MapPin,
  ChevronDown
} from 'lucide-react';

interface GMBLocation {
  id: string;
  name: string;
  address?: string;
  accountId: string;
}

interface ChannelConfig {
  name: string;
  displayName: string;
  icon: string;
  description: string;
  authType: 'oauth' | 'token';
  docsUrl: string;
}

const channelConfigs: ChannelConfig[] = [
  {
    name: 'gmb',
    displayName: 'Google My Business',
    icon: '📍',
    description: 'Post updates to your Google Business Profile',
    authType: 'oauth',
    docsUrl: 'https://developers.google.com/my-business',
  },
  {
    name: 'facebook',
    displayName: 'Facebook',
    icon: '📘',
    description: 'Share content to your Facebook Page',
    authType: 'oauth',
    docsUrl: 'https://developers.facebook.com/docs/pages',
  },
  {
    name: 'medium',
    displayName: 'Medium',
    icon: '📝',
    description: 'Publish articles to your Medium profile',
    authType: 'token',
    docsUrl: 'https://github.com/Medium/medium-api-docs',
  },
  {
    name: 'youtube',
    displayName: 'YouTube',
    icon: '📺',
    description: 'Create community posts on YouTube',
    authType: 'oauth',
    docsUrl: 'https://developers.google.com/youtube/v3',
  },
];

function MediumTokenModal({
  isOpen,
  onClose,
  onSubmit,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (token: string) => void;
}) {
  const [token, setToken] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (token.trim()) {
      onSubmit(token.trim());
      setToken('');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl w-full max-w-md p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-2">Connect Medium</h2>
        <p className="text-sm text-slate-500 mb-4">
          Enter your Medium Integration Token. You can get one from{' '}
          <a 
            href="https://medium.com/me/settings/security" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-primary-600 hover:text-primary-700"
          >
            Medium Settings → Security
          </a>
        </p>
        
        <form onSubmit={handleSubmit}>
          <input
            type="password"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Enter Integration Token"
            className="input mb-4"
            autoFocus
          />
          <div className="flex justify-end gap-3">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Connect
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// GMB Location Picker Component - DISABLED to avoid API rate limits
// Location will be auto-selected when posting
function GMBLocationPicker({ channel }: { channel: Channel }) {
  // Completely skip for now - location picker causes too many API calls
  // Posts will use the first available location automatically
  if (channel.status === 'connected') {
    return (
      <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
        <p className="text-sm text-blue-800">
          ✓ GMB connected. Posts will go to your first business location automatically.
        </p>
      </div>
    );
  }
  return null;
}

function ChannelCard({
  config,
  channel,
  onConnect,
  onDisconnect,
}: {
  config: ChannelConfig;
  channel?: Channel;
  onConnect: () => void;
  onDisconnect: () => void;
}) {
  const isConnected = channel?.status === 'connected';
  const hasError = channel?.status === 'error';

  return (
    <div className="card">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <span className="text-3xl">{config.icon}</span>
          <div>
            <h3 className="font-semibold text-slate-900">{config.displayName}</h3>
            <p className="text-sm text-slate-500">{config.description}</p>
          </div>
        </div>
        
        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
          isConnected ? 'bg-success-light text-success-dark' :
          hasError ? 'bg-danger-light text-danger-dark' :
          'bg-slate-100 text-slate-600'
        }`}>
          {isConnected ? (
            <>
              <CheckCircle2 className="w-3 h-3" />
              Connected
            </>
          ) : hasError ? (
            <>
              <AlertCircle className="w-3 h-3" />
              Error
            </>
          ) : (
            'Not connected'
          )}
        </div>
      </div>

      {/* GMB Location Picker */}
      {config.name === 'gmb' && channel && <GMBLocationPicker channel={channel} />}

      {/* Stats */}
      {isConnected && channel?.stats && (
        <div className="grid grid-cols-3 gap-3 mb-4 p-3 bg-slate-50 rounded-xl">
          <div className="text-center">
            <p className="text-lg font-semibold text-slate-900">
              {channel.stats.totalPosts}
            </p>
            <p className="text-xs text-slate-500">Posts</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-semibold text-slate-900">
              {channel.stats.successRate}%
            </p>
            <p className="text-xs text-slate-500">Success</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-semibold text-slate-900">
              {channel.stats.lastPostAt 
                ? new Date(channel.stats.lastPostAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                : '-'
              }
            </p>
            <p className="text-xs text-slate-500">Last Post</p>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2">
        {isConnected ? (
          <>
            <button 
              onClick={onDisconnect}
              className="flex-1 btn-secondary flex items-center justify-center gap-2"
            >
              <Unlink className="w-4 h-4" />
              Disconnect
            </button>
            <a
              href={config.docsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary p-2"
              title="View documentation"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          </>
        ) : (
          <button 
            onClick={onConnect}
            className="flex-1 btn-primary flex items-center justify-center gap-2"
          >
            <LinkIcon className="w-4 h-4" />
            Connect
          </button>
        )}
      </div>
    </div>
  );
}

export default function ChannelsPage() {
  const [mediumModalOpen, setMediumModalOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: channels, isLoading } = useQuery({
    queryKey: ['channels'],
    queryFn: channelApi.getAll,
  });

  const connectMutation = useMutation({
    mutationFn: async ({ name, token }: { name: string; token?: string }) => {
      if (name === 'medium' && token) {
        // For Medium, we need to send the token to a different endpoint
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}/api/v1/channels/medium/connect`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        });
        return response.json();
      }
      // For OAuth channels, get the redirect URL
      return channelApi.connect(name);
    },
    onSuccess: (data, variables) => {
      if (variables.name !== 'medium' && data?.url) {
        // Redirect to OAuth URL
        window.location.href = data.url;
      } else {
        // Refresh channels list
        queryClient.invalidateQueries({ queryKey: ['channels'] });
      }
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: channelApi.disconnect,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['channels'] });
    },
  });

  const handleConnect = (channelName: string) => {
    if (channelName === 'medium') {
      setMediumModalOpen(true);
    } else {
      connectMutation.mutate({ name: channelName });
    }
  };

  const getChannelByName = (name: string) => {
    return channels?.find(c => c.name === name);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Channels</h1>
        <p className="text-slate-500 mt-1">Connect and manage your distribution channels</p>
      </div>

      {/* Info Card */}
      <div className="bg-primary-50 border border-primary-200 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-primary-100 rounded-lg">
            <Settings className="w-5 h-5 text-primary-600" />
          </div>
          <div>
            <h3 className="font-medium text-primary-900">OAuth Configuration Required</h3>
            <p className="text-sm text-primary-700 mt-1">
              To connect OAuth channels (GMB, Facebook, YouTube), you need to configure the OAuth 
              credentials in your <code className="bg-primary-100 px-1 rounded">.env</code> file. 
              See the setup guide for details.
            </p>
          </div>
        </div>
      </div>

      {/* Channel Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {channelConfigs.map((config) => (
          <ChannelCard
            key={config.name}
            config={config}
            channel={getChannelByName(config.name)}
            onConnect={() => handleConnect(config.name)}
            onDisconnect={() => disconnectMutation.mutate(config.name)}
          />
        ))}
      </div>

      {/* Medium Token Modal */}
      <MediumTokenModal
        isOpen={mediumModalOpen}
        onClose={() => setMediumModalOpen(false)}
        onSubmit={(token) => {
          connectMutation.mutate({ name: 'medium', token });
          setMediumModalOpen(false);
        }}
      />
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { systemApi } from '@/lib/api';
import { 
  Save,
  RefreshCw,
  Database,
  Server,
  Clock,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [formData, setFormData] = useState({
    defaultScheduleDelay: 0,
    retryAttempts: 3,
    analyticsRefreshInterval: 3600000,
  });

  const { data: config, isLoading } = useQuery({
    queryKey: ['config'],
    queryFn: systemApi.getConfig,
  });

  const { data: health } = useQuery({
    queryKey: ['health'],
    queryFn: systemApi.getHealth,
    refetchInterval: 30000,
  });

  // Update form when config loads
  useEffect(() => {
    if (config) {
      setFormData({
        defaultScheduleDelay: config.defaultScheduleDelay || 0,
        retryAttempts: config.retryAttempts || 3,
        analyticsRefreshInterval: config.analyticsRefreshInterval || 3600000,
      });
    }
  }, [config]);

  const updateMutation = useMutation({
    mutationFn: systemApi.updateConfig,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['config'] });
      setMessage({ type: 'success', text: 'Settings saved successfully' });
      setTimeout(() => setMessage(null), 3000);
    },
    onError: () => {
      setMessage({ type: 'error', text: 'Failed to save settings' });
      setTimeout(() => setMessage(null), 3000);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate(formData);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        <p className="text-slate-500 mt-1">Configure your Content Pipeline</p>
      </div>

      {/* Status Message */}
      {message && (
        <div className={`flex items-center gap-2 p-4 rounded-lg ${
          message.type === 'success' ? 'bg-success-light text-success-dark' : 'bg-danger-light text-danger-dark'
        }`}>
          {message.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
          {message.text}
        </div>
      )}

      {/* System Status */}
      <div className="card">
        <h2 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
          <Server className="w-5 h-5 text-primary-600" />
          System Status
        </h2>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-slate-50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className={`w-2 h-2 rounded-full ${health?.status === 'ok' ? 'bg-success' : 'bg-danger'} animate-pulse`}></div>
              <span className="text-sm font-medium text-slate-700">API</span>
            </div>
            <p className="text-lg font-semibold text-slate-900">
              {health?.status === 'ok' ? 'Online' : 'Offline'}
            </p>
          </div>
          
          <div className="bg-slate-50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Database className="w-4 h-4 text-slate-500" />
              <span className="text-sm font-medium text-slate-700">Database</span>
            </div>
            <p className="text-lg font-semibold text-slate-900">Connected</p>
          </div>
          
          <div className="bg-slate-50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <RefreshCw className="w-4 h-4 text-slate-500" />
              <span className="text-sm font-medium text-slate-700">Queue</span>
            </div>
            <p className="text-lg font-semibold text-slate-900">Running</p>
          </div>
          
          <div className="bg-slate-50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4 text-slate-500" />
              <span className="text-sm font-medium text-slate-700">Uptime</span>
            </div>
            <p className="text-lg font-semibold text-slate-900">
              {health?.timestamp ? new Date(health.timestamp).toLocaleTimeString() : '-'}
            </p>
          </div>
        </div>
      </div>

      {/* Distribution Settings */}
      <form onSubmit={handleSubmit} className="card">
        <h2 className="font-semibold text-slate-900 mb-4">Distribution Settings</h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Default Schedule Delay (minutes)
            </label>
            <input
              type="number"
              value={formData.defaultScheduleDelay}
              onChange={(e) => setFormData(prev => ({ ...prev, defaultScheduleDelay: parseInt(e.target.value) || 0 }))}
              className="input max-w-xs"
              min="0"
            />
            <p className="text-sm text-slate-500 mt-1">
              Delay between posting to different channels (0 for no delay)
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Retry Attempts
            </label>
            <input
              type="number"
              value={formData.retryAttempts}
              onChange={(e) => setFormData(prev => ({ ...prev, retryAttempts: parseInt(e.target.value) || 3 }))}
              className="input max-w-xs"
              min="1"
              max="10"
            />
            <p className="text-sm text-slate-500 mt-1">
              Number of retry attempts for failed distributions
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Analytics Refresh Interval
            </label>
            <select
              value={formData.analyticsRefreshInterval}
              onChange={(e) => setFormData(prev => ({ ...prev, analyticsRefreshInterval: parseInt(e.target.value) }))}
              className="input max-w-xs"
            >
              <option value={1800000}>30 minutes</option>
              <option value={3600000}>1 hour</option>
              <option value={7200000}>2 hours</option>
              <option value={21600000}>6 hours</option>
              <option value={86400000}>24 hours</option>
            </select>
            <p className="text-sm text-slate-500 mt-1">
              How often to fetch analytics from channels
            </p>
          </div>
        </div>

        <div className="flex justify-end mt-6 pt-6 border-t border-slate-100">
          <button type="submit" className="btn-primary flex items-center gap-2">
            <Save className="w-4 h-4" />
            Save Settings
          </button>
        </div>
      </form>

      {/* Environment Info */}
      <div className="card">
        <h2 className="font-semibold text-slate-900 mb-4">Environment</h2>
        <div className="bg-slate-50 rounded-lg p-4 font-mono text-sm text-slate-600">
          <div className="flex justify-between py-1 border-b border-slate-200">
            <span>API URL</span>
            <span className="text-slate-900">{process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}</span>
          </div>
          <div className="flex justify-between py-1 border-b border-slate-200">
            <span>Environment</span>
            <span className="text-slate-900">{process.env.NODE_ENV || 'development'}</span>
          </div>
          <div className="flex justify-between py-1">
            <span>Version</span>
            <span className="text-slate-900">1.0.0</span>
          </div>
        </div>
      </div>
    </div>
  );
}

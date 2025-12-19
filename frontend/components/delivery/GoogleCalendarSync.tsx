'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { googleCalendarIntegrationsApi } from '@/lib/api/delivery';
import { Button } from '@/components/ui/button';
import { Calendar, CheckCircle, XCircle, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

export function GoogleCalendarSync() {
  const queryClient = useQueryClient();
  const [isConnecting, setIsConnecting] = useState(false);

  const { data: integration } = useQuery({
    queryKey: ['delivery', 'google-calendar'],
    queryFn: async () => {
      const response = await googleCalendarIntegrationsApi.get();
      return response.data;
    },
  });

  const syncMutation = useMutation({
    mutationFn: () => googleCalendarIntegrationsApi.sync(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery', 'google-calendar'] });
      toast.success('Calendar sync initiated');
    },
  });

  const handleConnect = () => {
    // In production, this would redirect to Google OAuth
    setIsConnecting(true);
    // Simulate OAuth flow
    setTimeout(() => {
      setIsConnecting(false);
      toast.info('Google Calendar OAuth flow would start here');
    }, 1000);
  };

  if (!integration) {
    return (
      <div className="p-6 bg-white rounded-lg border border-gray-200">
        <div className="flex items-center gap-4 mb-4">
          <Calendar className="w-8 h-8 text-blue-600" />
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Google Calendar</h3>
            <p className="text-sm text-gray-600">Sync your tasks with Google Calendar</p>
          </div>
        </div>
        <button
          onClick={handleConnect}
          disabled={isConnecting}
          className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {isConnecting ? 'Connecting...' : 'Connect Google Calendar'}
        </button>
      </div>
    );
  }

  return (
    <div className="p-6 bg-white rounded-lg border border-gray-200">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <Calendar className="w-8 h-8 text-green-600" />
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Google Calendar</h3>
            <p className="text-sm text-gray-600">
              {integration.is_enabled ? 'Connected' : 'Not connected'}
            </p>
          </div>
        </div>
        {integration.is_enabled && (
          <div className="flex items-center gap-2">
            {integration.last_sync_status === 'success' ? (
              <CheckCircle className="w-5 h-5 text-green-600" />
            ) : (
              <XCircle className="w-5 h-5 text-red-600" />
            )}
          </div>
        )}
      </div>

      {integration.is_enabled && (
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={integration.sync_owned_tasks_only}
                readOnly
                className="w-4 h-4 text-blue-600 rounded"
              />
              <span className="text-sm text-gray-700">Sync owned tasks only</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={integration.include_completed_tasks}
                readOnly
                className="w-4 h-4 text-blue-600 rounded"
              />
              <span className="text-sm text-gray-700">Include completed tasks</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={integration.sync_tasks_without_due_date}
                readOnly
                className="w-4 h-4 text-blue-600 rounded"
              />
              <span className="text-sm text-gray-700">Sync tasks without due dates</span>
            </label>
          </div>

          {integration.last_sync_at && (
            <div className="text-sm text-gray-600">
              Last synced: {new Date(integration.last_sync_at).toLocaleString()}
            </div>
          )}

          <button
            onClick={() => syncMutation.mutate()}
            disabled={syncMutation.isPending}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
            {syncMutation.isPending ? 'Syncing...' : 'Sync Now'}
          </button>
        </div>
      )}
    </div>
  );
}

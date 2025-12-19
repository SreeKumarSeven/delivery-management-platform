'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { filesApi } from '@/lib/api/delivery';
import { Download, Trash2, File as FileIcon } from 'lucide-react';

interface DeliveryFile {
  id: string;
  file: string;
  filename: string;
  file_size_mb?: number;
  created_at?: string;
  uploaded_by?: {
    username: string;
  };
}
import { formatDate } from '@/lib/utils';
import { toast } from 'sonner';

interface FileManagerProps {
  spaceId: string;
  projectId?: string;
  taskId?: string;
}

export function FileManager({ spaceId, projectId, taskId }: FileManagerProps) {
  const queryClient = useQueryClient();

  const { data: files, isLoading } = useQuery<DeliveryFile[]>({
    queryKey: ['delivery', 'files', spaceId, projectId, taskId],
    queryFn: async () => {
      const params: Record<string, string> = { space: spaceId };
      if (projectId) params.project = projectId;
      if (taskId) params.task = taskId;
      
      const response = await filesApi.list(params);
      return response.data as unknown as DeliveryFile[];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (fileId: string) => filesApi.delete(fileId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery', 'files'] });
      toast.success('File deleted');
    },
  });

  const handleDownload = (file: DeliveryFile) => {
    window.open(file.file, '_blank');
  };

  if (isLoading) {
    return <div className="text-center py-8 text-gray-500">Loading files...</div>;
  }

  if (!files || files.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <FileIcon className="w-12 h-12 mx-auto mb-2 text-gray-400" />
        <p>No files uploaded yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {files.map((file) => (
        <div
          key={file.id}
          className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg hover:shadow-sm transition-shadow"
        >
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <FileIcon className="w-5 h-5 text-gray-400 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="font-medium text-gray-900 truncate">{file.filename}</p>
              <div className="flex items-center gap-4 text-xs text-gray-500 mt-1">
                {file.file_size_mb && <span>{file.file_size_mb} MB</span>}
                {file.created_at && <span>{formatDate(file.created_at)}</span>}
                {file.uploaded_by && (
                  <span>by {file.uploaded_by.username}</span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleDownload(file)}
              className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded"
              title="Download"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                if (confirm('Are you sure you want to delete this file?')) {
                  deleteMutation.mutate(file.id);
                }
              }}
              className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded"
              title="Delete"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

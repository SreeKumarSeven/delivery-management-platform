'use client';

import { useTasks, useProjectTaskStatuses, useUpdateTask } from '@/hooks/useDelivery';
import { Task, ProjectTaskStatus } from '@/lib/api/delivery';
import { useState } from 'react';

interface KanbanViewProps {
  projectId: string;
}

export function KanbanView({ projectId }: KanbanViewProps) {
  const { data: tasks, isLoading } = useTasks({ project: projectId });
  const { data: statuses } = useProjectTaskStatuses(projectId);
  const updateTask = useUpdateTask();
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [draggedTask, setDraggedTask] = useState<Task | null>(null);

  const handleDragStart = (task: Task) => {
    setDraggedTask(task);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (status: ProjectTaskStatus | null) => {
    if (draggedTask) {
      await updateTask.mutateAsync({
        id: draggedTask.id,
        data: { status: status?.id } as Partial<Task>,
      });
      setDraggedTask(null);
    }
  };

  const getTasksForStatus = (statusId: string | null) => {
    if (!tasks) return [];
    return tasks.filter(task => {
      if (statusId === null) return !task.status;
      return task.status?.id === statusId;
    });
  };

  if (isLoading) {
    return <div className="p-8">Loading...</div>;
  }

  return (
    <div className="flex gap-4 overflow-x-auto p-6 min-h-[600px]">
      {/* No Status Column */}
      <div
        className="flex-shrink-0 w-80 bg-gray-50 rounded-lg p-4"
        onDragOver={handleDragOver}
        onDrop={() => handleDrop(null)}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-900">No Status</h3>
          <span className="text-sm text-gray-500">{getTasksForStatus(null).length}</span>
        </div>
        <div className="space-y-2">
          {getTasksForStatus(null).map((task) => (
            <div
              key={task.id}
              draggable
              onDragStart={() => handleDragStart(task)}
              onClick={() => setSelectedTaskId(task.id)}
              className="p-3 bg-white rounded-lg shadow-sm border border-gray-200 cursor-move hover:shadow-md transition-shadow"
            >
              <h4 className="font-medium text-gray-900 mb-1">{task.title}</h4>
              {task.due_date && (
                <p className="text-xs text-gray-500">
                  Due: {new Date(task.due_date).toLocaleDateString()}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Status Columns */}
      {statuses?.map((status) => (
        <div
          key={status.id}
          className="flex-shrink-0 w-80 bg-gray-50 rounded-lg p-4"
          onDragOver={handleDragOver}
          onDrop={() => handleDrop(status)}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: status.color }}
              />
              <h3 className="font-semibold text-gray-900">{status.label}</h3>
            </div>
            <span className="text-sm text-gray-500">{getTasksForStatus(status.id).length}</span>
          </div>
          <div className="space-y-2">
            {getTasksForStatus(status.id).map((task) => (
              <div
                key={task.id}
                draggable
                onDragStart={() => handleDragStart(task)}
                onClick={() => setSelectedTaskId(task.id)}
                className="p-3 bg-white rounded-lg shadow-sm border border-gray-200 cursor-move hover:shadow-md transition-shadow"
              >
                <h4 className="font-medium text-gray-900 mb-1">{task.title}</h4>
                {task.priority && (
                  <span
                    className="inline-block px-2 py-0.5 text-xs rounded mb-2"
                    style={{
                      backgroundColor: task.priority.color + '20',
                      color: task.priority.color,
                    }}
                  >
                    {task.priority.label}
                  </span>
                )}
                {task.due_date && (
                  <p className="text-xs text-gray-500">
                    Due: {new Date(task.due_date).toLocaleDateString()}
                  </p>
                )}
                {task.owners.length > 0 && (
                  <div className="flex items-center gap-1 mt-2">
                    {task.owners.slice(0, 3).map((owner) => (
                      <div
                        key={owner.id}
                        className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-medium"
                      >
                        {owner.username[0].toUpperCase()}
                      </div>
                    ))}
                    {task.owners.length > 3 && (
                      <span className="text-xs text-gray-500">+{task.owners.length - 3}</span>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

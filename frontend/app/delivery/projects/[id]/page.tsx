'use client';

import { useProject, useTasks, useProjectDashboard, useProjectTaskStatuses } from '@/hooks/useDelivery';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Plus, Filter, Search, List, LayoutGrid } from 'lucide-react';
import { useState } from 'react';
import { CreateTaskModal } from '@/components/delivery/CreateTaskModal';
import { KanbanView } from '@/components/delivery/KanbanView';

export default function ProjectDetailPage() {
  const params = useParams();
  const projectId = params.id as string;
  
  const { data: project, isLoading: projectLoading } = useProject(projectId);
  const { data: tasks, isLoading: tasksLoading } = useTasks({ project: projectId });
  const { data: dashboard } = useProjectDashboard(projectId);
  const { data: statuses } = useProjectTaskStatuses(projectId);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list');

  if (projectLoading) {
    return <div className="p-8">Loading...</div>;
  }

  if (!project) {
    return <div className="p-8">Project not found</div>;
  }

  const filteredTasks = tasks?.filter(task => {
    const matchesSearch = !searchQuery || 
      task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || 
      (statusFilter === 'no-status' && !task.status) ||
      task.status?.key === statusFilter;
    return matchesSearch && matchesStatus;
  }) || [];

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <Link href={`/delivery/spaces/${project.space}`} className="text-sm text-gray-500 hover:text-gray-700 mb-2 inline-block">
              ← Back to Space
            </Link>
            <h1 className="text-3xl font-bold text-gray-900">{project.name}</h1>
            <p className="text-gray-600 mt-2">{project.description}</p>
          </div>
          <button
            onClick={() => setCreateTaskOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            New Task
          </button>
        </div>
      </div>

      {/* Dashboard Stats */}
      {dashboard && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="text-2xl font-bold text-gray-900">{dashboard.total_tasks || 0}</div>
            <div className="text-sm text-gray-600 mt-1">Total Tasks</div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="text-2xl font-bold text-green-600">{dashboard.completed_tasks || 0}</div>
            <div className="text-sm text-gray-600 mt-1">Completed</div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="text-2xl font-bold text-red-600">{dashboard.overdue_tasks || 0}</div>
            <div className="text-sm text-gray-600 mt-1">Overdue</div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="text-2xl font-bold text-blue-600">{dashboard.billable_hours || 0}h</div>
            <div className="text-sm text-gray-600 mt-1">Billable Hours</div>
          </div>
        </div>
      )}

      {/* Filters & View Toggle */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 mb-6">
        <div className="flex items-center gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search tasks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">All Statuses</option>
            <option value="no-status">No Status</option>
            {statuses?.map((status) => (
              <option key={status.id} value={status.key}>
                {status.label}
              </option>
            ))}
          </select>
          <div className="flex border border-gray-300 rounded-lg p-1">
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded ${viewMode === 'list' ? 'bg-blue-600 text-white' : 'text-gray-700 hover:bg-gray-100'}`}
            >
              <List className="w-5 h-5" />
            </button>
            <button
              onClick={() => setViewMode('kanban')}
              className={`p-2 rounded ${viewMode === 'kanban' ? 'bg-blue-600 text-white' : 'text-gray-700 hover:bg-gray-100'}`}
            >
              <LayoutGrid className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Tasks List or Kanban */}
      <div>
        {viewMode === 'kanban' ? (
          <KanbanView projectId={projectId} />
        ) : (
          <>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Tasks</h2>
            {tasksLoading ? (
          <div className="text-center py-8">
            <p className="text-gray-500">Loading tasks...</p>
          </div>
        ) : filteredTasks.length > 0 ? (
          <div className="space-y-2">
            {filteredTasks.map((task) => (
              <Link
                key={task.id}
                href={`/delivery/tasks/${task.id}`}
                className="block p-4 bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-medium text-gray-900">{task.title}</h3>
                      {task.status && (
                        <span
                          className="px-2 py-1 text-xs rounded text-white"
                          style={{ backgroundColor: task.status.color }}
                        >
                          {task.status.label}
                        </span>
                      )}
                      {task.priority && (
                        <span
                          className="px-2 py-1 text-xs rounded"
                          style={{ backgroundColor: task.priority.color + '20', color: task.priority.color }}
                        >
                          {task.priority.label}
                        </span>
                      )}
                    </div>
                    {task.description && (
                      <p className="text-gray-600 text-sm mb-2 line-clamp-2">{task.description}</p>
                    )}
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      {task.due_date && (
                        <span className={task.is_overdue ? 'text-red-600 font-medium' : ''}>
                          Due: {new Date(task.due_date).toLocaleDateString()}
                        </span>
                      )}
                      {task.owners.length > 0 && (
                        <span>{task.owners.length} owner{task.owners.length > 1 ? 's' : ''}</span>
                      )}
                      {task.tags.length > 0 && (
                        <div className="flex items-center gap-1">
                          {task.tags.slice(0, 3).map((tag) => (
                            <span key={tag.id} className="px-2 py-1 bg-gray-100 rounded text-xs">
                              {tag.name}
                            </span>
                          ))}
                          {task.tags.length > 3 && <span className="text-xs">+{task.tags.length - 3}</span>}
                        </div>
                      )}
                    </div>
                  </div>
                  {task.checklist_completion_percentage !== undefined && task.checklist_completion_percentage < 100 && (
                    <div className="ml-4 text-sm text-gray-500">
                      {task.checklist_completion_percentage}%
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
            <p className="text-gray-500 mb-4">No tasks found</p>
            <button
              onClick={() => setCreateTaskOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Create your first task
            </button>
          </div>
        )}
          </>
        )}
      </div>

      <CreateTaskModal 
        open={createTaskOpen} 
        onOpenChange={setCreateTaskOpen} 
        projectId={projectId}
        spaceId={project?.space}
      />
    </div>
  );
}

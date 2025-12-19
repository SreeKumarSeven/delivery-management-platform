'use client';

import { useState, useMemo } from 'react';
import {
  Plus,
  List,
  LayoutGrid,
  Calendar,
  Search,
  MoreHorizontal,
  Clock,
  CheckCircle2,
  Circle,
  Pause,
  ChevronDown,
  ChevronRight,
  Repeat
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePersonalTasks, useCreateTask } from '@/hooks/useDelivery';
import { format } from 'date-fns';
import { CreateTaskModal } from '@/components/delivery/CreateTaskModal';
import Link from 'next/link';

type ViewMode = 'list' | 'kanban';
type GroupBy = 'status' | 'due_date' | 'priority' | 'none';

// Using Task type from API
import type { Task } from '@/lib/api/delivery';

const STATUS_CONFIG = {
  open: {
    label: 'OPEN',
    color: 'var(--color-status-open)',
    bgColor: 'var(--color-status-open-bg)',
    icon: Circle
  },
  in_progress: {
    label: 'IN-PROGRESS',
    color: 'var(--color-status-progress)',
    bgColor: 'var(--color-status-progress-bg)',
    icon: Clock
  },
  completed: {
    label: 'COMPLETED',
    color: 'var(--color-status-completed)',
    bgColor: 'var(--color-status-completed-bg)',
    icon: CheckCircle2
  },
  on_hold: {
    label: 'ON-HOLD',
    color: 'var(--color-status-hold)',
    bgColor: 'var(--color-status-hold-bg)',
    icon: Pause
  },
};

const PRIORITY_CONFIG = {
  urgent: { label: 'Urgent', color: 'var(--color-priority-urgent)' },
  high: { label: 'High', color: 'var(--color-priority-high)' },
  medium: { label: 'Medium', color: 'var(--color-priority-medium)' },
  low: { label: 'Low', color: 'var(--color-priority-low)' },
};

export default function MyTasksPage() {
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [groupBy, setGroupBy] = useState<GroupBy>('status');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set(['open', 'in_progress', 'completed', 'on_hold']));
  const [createTaskOpen, setCreateTaskOpen] = useState(false);

  // Fetch real data from API
  const { data: tasks = [], isLoading } = usePersonalTasks();

  // Helper to get status key from task
  const getStatusKey = (task: Task): string => {
    const statusId = task.status?.id || '';
    if (statusId.includes('open') || statusId === 'open') return 'open';
    if (statusId.includes('progress') || statusId === 'in_progress') return 'in_progress';
    if (statusId.includes('completed') || statusId === 'completed') return 'completed';
    if (statusId.includes('hold') || statusId === 'on_hold') return 'on_hold';
    return 'open';
  };

  // Helper to get priority key from task
  const getPriorityKey = (task: Task): string | undefined => {
    return task.priority?.id as 'low' | 'medium' | 'high' | 'urgent' | undefined;
  };

  // Filter tasks based on search
  const filteredTasks = useMemo(() => {
    let result = tasks;

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(t =>
        t.title.toLowerCase().includes(query) ||
        t.description?.toLowerCase().includes(query)
      );
    }

    if (selectedStatus) {
      result = result.filter(t => getStatusKey(t) === selectedStatus);
    }

    return result;
  }, [tasks, searchQuery, selectedStatus]);

  // Group tasks
  const groupedTasks = useMemo(() => {
    if (groupBy === 'none') {
      return { 'All Tasks': filteredTasks };
    }

    const groups: Record<string, Task[]> = {};

    if (groupBy === 'status') {
      Object.keys(STATUS_CONFIG).forEach(status => {
        groups[status] = filteredTasks.filter(t => getStatusKey(t) === status);
      });
    } else if (groupBy === 'priority') {
      Object.keys(PRIORITY_CONFIG).forEach(priority => {
        groups[priority] = filteredTasks.filter(t => getPriorityKey(t) === priority);
      });
      groups['none'] = filteredTasks.filter(t => !getPriorityKey(t));
    }

    return groups;
  }, [filteredTasks, groupBy]);

  const toggleGroup = (groupKey: string) => {
    const newExpanded = new Set(expandedGroups);
    if (newExpanded.has(groupKey)) {
      newExpanded.delete(groupKey);
    } else {
      newExpanded.add(groupKey);
    }
    setExpandedGroups(newExpanded);
  };

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    Object.keys(STATUS_CONFIG).forEach(status => {
      counts[status] = tasks.filter(t => getStatusKey(t) === status).length;
    });
    return counts;
  }, [tasks]);

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div
        className="px-4 sm:px-6 py-4 bg-white flex-shrink-0"
        style={{ borderBottom: '1px solid var(--color-border)' }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
          <div>
            <h1
              className="text-xl font-bold"
              style={{ color: 'var(--color-text-primary)' }}
            >
              Personal Tasks
            </h1>
            <p
              className="text-sm mt-0.5"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              Manage your personal tasks across all projects
            </p>
          </div>
          <button
            onClick={() => setCreateTaskOpen(true)}
            className="btn btn-primary whitespace-nowrap w-full sm:w-auto"
          >
            <Plus className="w-4 h-4 flex-shrink-0" />
            <span className="hidden sm:inline">Add Task</span>
            <span className="sm:hidden">Add</span>
          </button>
        </div>

        {/* Controls Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          {/* Left: Search & Filters */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 min-w-0">
            {/* Search */}
            <div className="relative flex-1 sm:flex-initial sm:w-64 min-w-0">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4"
                style={{ color: 'var(--color-text-muted)' }}
              />
              <input
                type="text"
                placeholder="Search tasks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input pl-9 text-sm h-9 w-full"
              />
            </div>

            {/* Status Filter Pills */}
            <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
              <button
                onClick={() => setSelectedStatus(null)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap flex-shrink-0',
                  !selectedStatus && 'bg-white shadow-sm'
                )}
                style={{
                  color: !selectedStatus ? 'var(--color-text-primary)' : 'var(--color-text-secondary)'
                }}
              >
                All
              </button>
              {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                <button
                  key={key}
                  onClick={() => setSelectedStatus(selectedStatus === key ? null : key)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 whitespace-nowrap flex-shrink-0',
                    selectedStatus === key && 'shadow-sm'
                  )}
                  style={{
                    background: selectedStatus === key ? config.bgColor : 'transparent',
                    color: selectedStatus === key ? config.color : 'var(--color-text-secondary)'
                  }}
                >
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ background: config.color }}
                  />
                  {statusCounts[key]}
                </button>
              ))}
            </div>
          </div>

          {/* Right: View Options */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Group By - Updated to match Astravue */}
            <div className="hidden md:flex items-center gap-2">
              <span
                className="text-sm whitespace-nowrap"
                style={{ color: 'var(--color-text-muted)' }}
              >
                Group:
              </span>
              <select
                value={groupBy}
                onChange={(e) => setGroupBy(e.target.value as GroupBy)}
                className="input h-9 text-sm pr-7"
                style={{ width: '120px', maxWidth: '120px' }}
              >
                <option value="none">None</option>
                <option value="status">Status</option>
                <option value="priority">Priority</option>
              </select>
            </div>

            {/* View Toggle */}
            <div
              className="flex items-center p-1 rounded-lg"
              style={{ background: 'var(--color-bg-muted)' }}
            >
              <button
                onClick={() => setViewMode('list')}
                className={cn(
                  'p-1.5 rounded transition-all',
                  viewMode === 'list' && 'bg-white shadow-sm'
                )}
                style={{ color: viewMode === 'list' ? 'var(--color-text-primary)' : 'var(--color-text-muted)' }}
                title="List view"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('kanban')}
                className={cn(
                  'p-1.5 rounded transition-all',
                  viewMode === 'kanban' && 'bg-white shadow-sm'
                )}
                style={{ color: viewMode === 'kanban' ? 'var(--color-text-primary)' : 'var(--color-text-muted)' }}
                title="Kanban view"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-4 sm:p-6">
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
              Loading tasks...
            </div>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64">
            <p className="text-sm mb-2" style={{ color: 'var(--color-text-secondary)' }}>
              {searchQuery || selectedStatus ? 'No tasks match your filters' : 'No personal tasks yet'}
            </p>
            <button
              onClick={() => setCreateTaskOpen(true)}
              className="btn btn-primary mt-4 whitespace-nowrap"
            >
              <Plus className="w-4 h-4 flex-shrink-0" />
              Create Your First Task
            </button>
          </div>
        ) : viewMode === 'kanban' ? (
          <KanbanView tasks={filteredTasks} onCreateTask={() => setCreateTaskOpen(true)} />
        ) : (
          <ListView
            groupedTasks={groupedTasks}
            groupBy={groupBy}
            expandedGroups={expandedGroups}
            onToggleGroup={toggleGroup}
          />
        )}
      </div>

      {/* Create Task Modal */}
      <CreateTaskModal
        open={createTaskOpen}
        onOpenChange={setCreateTaskOpen}
      />
    </div>
  );
}

// Kanban View Component
function KanbanView({ tasks, onCreateTask }: { tasks: Task[]; onCreateTask: () => void }) {
  const getStatusKey = (task: Task): string => {
    const statusId = task.status?.id || '';
    if (statusId.includes('open') || statusId === 'open') return 'open';
    if (statusId.includes('progress') || statusId === 'in_progress') return 'in_progress';
    if (statusId.includes('completed') || statusId === 'completed') return 'completed';
    if (statusId.includes('hold') || statusId === 'on_hold') return 'on_hold';
    return 'open';
  };

  return (
    <div className="flex gap-4 h-full overflow-x-auto pb-4">
      {Object.entries(STATUS_CONFIG).map(([statusKey, config]) => {
        const statusTasks = tasks.filter(t => getStatusKey(t) === statusKey);
        const Icon = config.icon;

        return (
          <div
            key={statusKey}
            className="kanban-column h-fit max-h-full flex flex-col"
          >
            {/* Column Header */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Icon
                  className="w-4 h-4"
                  style={{ color: config.color }}
                />
                <span
                  className="font-semibold text-sm"
                  style={{ color: 'var(--color-text-primary)' }}
                >
                  {config.label}
                </span>
                <span
                  className="text-xs px-1.5 py-0.5 rounded-full font-medium"
                  style={{ background: config.bgColor, color: config.color }}
                >
                  {statusTasks.length}
                </span>
              </div>
              <button
                className="p-1 rounded hover:bg-white transition-colors"
                style={{ color: 'var(--color-text-muted)' }}
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Cards */}
            <div className="space-y-2 overflow-y-auto flex-1">
              {statusTasks.map((task) => (
                <KanbanCard key={task.id} task={task} />
              ))}
            </div>

            {/* Add Task Button */}
            <button
              onClick={onCreateTask}
              className="w-full mt-3 py-2 text-sm font-medium rounded-lg transition-all hover:bg-white whitespace-nowrap"
              style={{
                color: 'var(--color-text-muted)',
                border: '1px dashed var(--color-border)'
              }}
            >
              + Add task
            </button>
          </div>
        );
      })}
    </div>
  );
}

// Kanban Card Component
function KanbanCard({ task }: { task: Task }) {
  const priorityKey = task.priority?.id as 'low' | 'medium' | 'high' | 'urgent' | undefined;
  const priorityConfig = priorityKey ? PRIORITY_CONFIG[priorityKey] : null;

  return (
    <div className="kanban-card group">
      <div className="flex items-start justify-between gap-2 mb-2">
        <p
          className="font-medium text-sm leading-snug"
          style={{ color: 'var(--color-text-primary)' }}
        >
          {task.title}
        </p>
        <button
          className="p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity"
          style={{ color: 'var(--color-text-muted)' }}
        >
          <MoreHorizontal className="w-4 h-4" />
        </button>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {priorityConfig && (
          <span
            className="text-xs px-2 py-0.5 rounded-full font-medium"
            style={{
              background: `${priorityConfig.color}15`,
              color: priorityConfig.color
            }}
          >
            {priorityConfig.label}
          </span>
        )}
        {task.is_recurring && (
          <Repeat
            className="w-3.5 h-3.5"
            style={{ color: 'var(--color-text-muted)' }}
          />
        )}
        {task.due_date && (
          <Link
            href={`/delivery/tasks/${task.id}`}
            className="text-xs flex items-center gap-1 hover:underline"
            style={{ color: 'var(--color-text-muted)' }}
          >
            <Calendar className="w-3 h-3 flex-shrink-0" />
            {format(new Date(task.due_date), 'MMM d')}
          </Link>
        )}
      </div>
    </div>
  );
}

// List View Component
function ListView({
  groupedTasks,
  groupBy,
  expandedGroups,
  onToggleGroup
}: {
  groupedTasks: Record<string, Task[]>;
  groupBy: GroupBy;
  expandedGroups: Set<string>;
  onToggleGroup: (key: string) => void;
}) {
  const getGroupConfig = (groupKey: string) => {
    if (groupBy === 'status' && groupKey in STATUS_CONFIG) {
      return STATUS_CONFIG[groupKey as keyof typeof STATUS_CONFIG];
    }
    if (groupBy === 'priority' && groupKey in PRIORITY_CONFIG) {
      const config = PRIORITY_CONFIG[groupKey as keyof typeof PRIORITY_CONFIG];
      return { ...config, bgColor: `${config.color}15`, icon: Circle };
    }
    return { label: groupKey, color: 'var(--color-text-secondary)', bgColor: 'var(--color-bg-muted)', icon: Circle };
  };

  return (
    <div className="card overflow-hidden">
      {Object.entries(groupedTasks).map(([groupKey, tasks], idx) => {
        const config = getGroupConfig(groupKey);
        const Icon = 'icon' in config ? config.icon : Circle;
        const isExpanded = expandedGroups.has(groupKey);

        return (
          <div key={groupKey}>
            {/* Group Header */}
            {groupBy !== 'none' && (
              <button
                onClick={() => onToggleGroup(groupKey)}
                className="w-full px-4 py-3 flex items-center gap-2 transition-colors hover:bg-gray-50"
                style={{
                  background: idx === 0 ? 'var(--color-bg-muted)' : 'var(--color-bg-card)',
                  borderBottom: '1px solid var(--color-border-light)'
                }}
              >
                {isExpanded ? (
                  <ChevronDown className="w-4 h-4" style={{ color: 'var(--color-text-muted)' }} />
                ) : (
                  <ChevronRight className="w-4 h-4" style={{ color: 'var(--color-text-muted)' }} />
                )}
                <Icon
                  className="w-4 h-4"
                  style={{ color: config.color }}
                />
                <span
                  className="font-semibold text-xs uppercase tracking-wider"
                  style={{ color: config.color }}
                >
                  {config.label}
                </span>
                <span
                  className="text-xs px-1.5 py-0.5 rounded-full"
                  style={{ background: config.bgColor, color: config.color }}
                >
                  {tasks.length}
                </span>
              </button>
            )}

            {/* Tasks */}
            {(groupBy === 'none' || isExpanded) && (
              <div>
                {tasks.length > 0 ? (
                  tasks.map((task) => (
                    <ListTaskRow key={task.id} task={task} />
                  ))
                ) : (
                  <div
                    className="px-4 py-6 text-center text-sm"
                    style={{ color: 'var(--color-text-muted)' }}
                  >
                    No tasks
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// List Task Row Component
function ListTaskRow({ task }: { task: Task }) {
  const getStatusKey = (task: Task): string => {
    const statusId = task.status?.id || '';
    if (statusId.includes('open') || statusId === 'open') return 'open';
    if (statusId.includes('progress') || statusId === 'in_progress') return 'in_progress';
    if (statusId.includes('completed') || statusId === 'completed') return 'completed';
    if (statusId.includes('hold') || statusId === 'on_hold') return 'on_hold';
    return 'open';
  };

  const statusKey = getStatusKey(task);
  const priorityKey = task.priority?.id as 'low' | 'medium' | 'high' | 'urgent' | undefined;
  const priorityConfig = priorityKey ? PRIORITY_CONFIG[priorityKey] : null;
  const isCompleted = statusKey === 'completed';

  return (
    <Link
      href={`/delivery/tasks/${task.id}`}
      className="task-row group block"
    >
      {/* Checkbox */}
      <button
        className="w-5 h-5 rounded border-2 flex-shrink-0 flex items-center justify-center transition-all hover:border-green-500"
        style={{ borderColor: 'var(--color-border)' }}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          // TODO: Toggle task completion
        }}
      >
        {isCompleted && (
          <CheckCircle2
            className="w-4 h-4"
            style={{ color: 'var(--color-status-completed)' }}
          />
        )}
      </button>

      {/* Title */}
      <div className="flex-1 min-w-0 ml-3">
        <p
          className={cn(
            'font-medium truncate',
            isCompleted && 'line-through'
          )}
          style={{
            color: isCompleted
              ? 'var(--color-text-muted)'
              : 'var(--color-text-primary)'
          }}
        >
          {task.title}
        </p>
      </div>

      {/* Meta */}
      <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
        {/* Priority */}
        {priorityConfig && (
          <div
            className="priority-dot hidden sm:block"
            style={{ background: priorityConfig.color }}
            title={priorityConfig.label}
          />
        )}

        {/* Recurring */}
        {task.is_recurring && (
          <Repeat
            className="w-4 h-4 flex-shrink-0"
            style={{ color: 'var(--color-text-muted)' }}
          />
        )}

        {/* Due Date */}
        {task.due_date && (
          <span
            className="text-xs px-2 py-1 rounded-full whitespace-nowrap"
            style={{
              background: 'var(--color-bg-muted)',
              color: 'var(--color-text-secondary)'
            }}
          >
            {format(new Date(task.due_date), 'MMM d')}
          </span>
        )}

        {/* More Actions */}
        <button
          className="p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
          style={{ color: 'var(--color-text-muted)' }}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            // TODO: Show task menu
          }}
        >
          <MoreHorizontal className="w-4 h-4" />
        </button>
      </div>
    </Link>
  );
}

'use client';

import { useState } from 'react';
import { 
  X, 
  CheckSquare,
  Calendar,
  User,
  Flag,
  Clock,
  Play,
  Pause,
  Square,
  MessageSquare,
  Paperclip,
  ListTodo,
  ChevronDown,
  ChevronRight,
  Plus,
  MoreHorizontal,
  Check,
  Link2,
  Copy,
  Trash2,
  Edit3,
  FolderKanban,
  Tag,
  ArrowRight,
  History
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDistanceToNow, format } from 'date-fns';

interface Subtask {
  id: string;
  title: string;
  is_completed: boolean;
}

interface ChecklistItem {
  id: string;
  title: string;
  is_completed: boolean;
}

interface TimeEntry {
  id: string;
  description?: string;
  started_at: string;
  ended_at?: string;
  duration_seconds: number;
  is_billable: boolean;
  user: { name: string; avatar?: string };
}

interface Comment {
  id: string;
  body: string;
  created_at: string;
  user: { name: string; avatar?: string };
}

interface ActivityItem {
  id: string;
  action: string;
  created_at: string;
  user: { name: string };
}

interface Task {
  id: string;
  title: string;
  description?: string;
  status: 'open' | 'in_progress' | 'completed' | 'on_hold';
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  due_date?: string;
  start_date?: string;
  estimated_hours?: number;
  is_billable: boolean;
  assignees: { id: string; name: string; avatar?: string }[];
  project?: { id: string; name: string };
  space?: { id: string; name: string };
  tags: string[];
  subtasks: Subtask[];
  checklists: { id: string; title: string; items: ChecklistItem[] }[];
  time_entries: TimeEntry[];
  comments: Comment[];
  activity: ActivityItem[];
  created_at: string;
  updated_at: string;
}

interface TaskDrawerProps {
  task?: Task | null;
  taskId?: string;
  open: boolean;
  onClose?: () => void;
  onOpenChange?: (open: boolean) => void;
}

const STATUS_CONFIG = {
  open: { label: 'Open', color: 'var(--color-status-open)', bgColor: 'var(--color-status-open-bg)' },
  in_progress: { label: 'In Progress', color: 'var(--color-status-progress)', bgColor: 'var(--color-status-progress-bg)' },
  completed: { label: 'Completed', color: 'var(--color-status-completed)', bgColor: 'var(--color-status-completed-bg)' },
  on_hold: { label: 'On Hold', color: 'var(--color-status-hold)', bgColor: 'var(--color-status-hold-bg)' },
};

const PRIORITY_CONFIG = {
  low: { label: 'Low', color: 'var(--color-priority-low)' },
  medium: { label: 'Medium', color: 'var(--color-priority-medium)' },
  high: { label: 'High', color: 'var(--color-priority-high)' },
  urgent: { label: 'Urgent', color: 'var(--color-priority-urgent)' },
};

type TabType = 'details' | 'subtasks' | 'time' | 'comments' | 'activity';

export function TaskDrawer({ task, taskId: _taskId, open, onClose, onOpenChange }: TaskDrawerProps) {
  const [activeTab, setActiveTab] = useState<TabType>('details');
  const [_isEditing, _setIsEditing] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [newSubtask, setNewSubtask] = useState('');
  const [expandedChecklists, setExpandedChecklists] = useState<Set<string>>(new Set());
  const [timerActive, setTimerActive] = useState(false);
  const [timerSeconds] = useState(0);

  const handleClose = () => {
    if (onClose) onClose();
    if (onOpenChange) onOpenChange(false);
  };

  if (!open || !task) return null;

  const statusConfig = STATUS_CONFIG[task.status];
  const priorityConfig = task.priority ? PRIORITY_CONFIG[task.priority] : null;

  const totalTimeLogged = task.time_entries.reduce((sum, t) => sum + t.duration_seconds, 0);
  const formatDuration = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    return `${hrs}h ${mins}m`;
  };

  const completedSubtasks = task.subtasks.filter(s => s.is_completed).length;

  const tabs: { key: TabType; label: string; count?: number }[] = [
    { key: 'details', label: 'Details' },
    { key: 'subtasks', label: 'Subtasks', count: task.subtasks.length },
    { key: 'time', label: 'Time', count: task.time_entries.length },
    { key: 'comments', label: 'Comments', count: task.comments.length },
    { key: 'activity', label: 'Activity' },
  ];

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm"
        onClick={handleClose}
        style={{ animation: 'fadeIn 150ms ease' }}
      />
      
      {/* Drawer */}
      <div 
        className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-2xl bg-white shadow-2xl flex flex-col"
        style={{ animation: 'slideInRight 200ms ease' }}
      >
        {/* Header */}
        <div 
          className="flex-shrink-0 px-6 py-4"
          style={{ borderBottom: '1px solid var(--color-border)' }}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              {/* Breadcrumb */}
              {(task.space || task.project) && (
                <div 
                  className="flex items-center gap-1.5 text-xs mb-2"
                  style={{ color: 'var(--color-text-muted)' }}
                >
                  {task.space && (
                    <>
                      <span>{task.space.name}</span>
                      <ChevronRight className="w-3 h-3" />
                    </>
                  )}
                  {task.project && (
                    <span style={{ color: 'var(--color-primary)' }}>{task.project.name}</span>
                  )}
                </div>
              )}
              
              {/* Title */}
              <h2 
                className="text-lg font-semibold leading-tight"
                style={{ color: 'var(--color-text-primary)' }}
              >
                {task.title}
              </h2>
            </div>
            
            {/* Header Actions */}
            <div className="flex items-center gap-1 flex-shrink-0">
              <button 
                className="p-2 rounded-lg transition-colors hover:bg-gray-100"
                style={{ color: 'var(--color-text-muted)' }}
                title="Copy link"
              >
                <Link2 className="w-4 h-4" />
              </button>
              <button 
                className="p-2 rounded-lg transition-colors hover:bg-gray-100"
                style={{ color: 'var(--color-text-muted)' }}
                title="More options"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
              <button 
                onClick={handleClose}
                className="p-2 rounded-lg transition-colors hover:bg-gray-100"
                style={{ color: 'var(--color-text-muted)' }}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Quick Actions Bar */}
          <div className="flex items-center gap-3 mt-4">
            {/* Status */}
            <button 
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
              style={{ 
                background: statusConfig.bgColor, 
                color: statusConfig.color 
              }}
            >
              <div 
                className="w-2 h-2 rounded-full"
                style={{ background: statusConfig.color }}
              />
              {statusConfig.label}
              <ChevronDown className="w-3.5 h-3.5 ml-1" />
            </button>

            {/* Priority */}
            {priorityConfig && (
              <button 
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium"
                style={{ 
                  background: `${priorityConfig.color}15`, 
                  color: priorityConfig.color 
                }}
              >
                <Flag className="w-3.5 h-3.5" />
                {priorityConfig.label}
              </button>
            )}

            {/* Timer */}
            <button 
              className={cn(
                'inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
                timerActive && 'timer-active'
              )}
              style={{ 
                background: timerActive ? 'var(--color-status-progress-bg)' : 'var(--color-bg-muted)',
                color: timerActive ? 'var(--color-status-progress)' : 'var(--color-text-secondary)'
              }}
              onClick={() => setTimerActive(!timerActive)}
            >
              {timerActive ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span className="font-mono">{formatDuration(timerSeconds)}</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  Start Timer
                </>
              )}
            </button>

            {/* Mark Complete */}
            {task.status !== 'completed' && (
              <button 
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium ml-auto"
                style={{ 
                  background: 'var(--color-status-completed-bg)', 
                  color: 'var(--color-status-completed)' 
                }}
              >
                <Check className="w-3.5 h-3.5" />
                Complete
              </button>
            )}
          </div>

          {/* Tabs */}
          <div 
            className="flex items-center gap-1 mt-4 -mb-4 overflow-x-auto"
          >
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'px-3 py-2 text-sm font-medium rounded-t-lg transition-colors whitespace-nowrap',
                  activeTab === tab.key 
                    ? 'bg-white border-t border-l border-r' 
                    : 'hover:bg-gray-50'
                )}
                style={{ 
                  color: activeTab === tab.key 
                    ? 'var(--color-text-primary)' 
                    : 'var(--color-text-secondary)',
                  ...(activeTab === tab.key && { 
                    borderColor: 'var(--color-border)',
                    marginBottom: '-1px'
                  })
                }}
              >
                {tab.label}
                {tab.count !== undefined && tab.count > 0 && (
                  <span 
                    className="ml-1.5 px-1.5 py-0.5 text-xs rounded-full"
                    style={{ 
                      background: 'var(--color-bg-muted)',
                      color: 'var(--color-text-muted)'
                    }}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {/* Details Tab */}
          {activeTab === 'details' && (
            <div className="p-6 space-y-6">
              {/* Description */}
              <div>
                <label 
                  className="block text-sm font-medium mb-2"
                  style={{ color: 'var(--color-text-primary)' }}
                >
                  Description
                </label>
                {task.description ? (
                  <p 
                    className="text-sm leading-relaxed"
                    style={{ color: 'var(--color-text-secondary)' }}
                  >
                    {task.description}
                  </p>
                ) : (
                  <button 
                    className="text-sm flex items-center gap-1.5"
                    style={{ color: 'var(--color-text-muted)' }}
                  >
                    <Plus className="w-4 h-4" />
                    Add description
                  </button>
                )}
              </div>

              {/* Properties Grid */}
              <div 
                className="grid grid-cols-2 gap-4 p-4 rounded-lg"
                style={{ background: 'var(--color-bg-muted)' }}
              >
                {/* Assignees */}
                <div>
                  <label 
                    className="block text-xs font-medium mb-1.5 uppercase"
                    style={{ color: 'var(--color-text-muted)' }}
                  >
                    <User className="w-3 h-3 inline mr-1" />
                    Assignees
                  </label>
                  {task.assignees.length > 0 ? (
                    <div className="flex items-center gap-2">
                      <div className="flex -space-x-2">
                        {task.assignees.map((a) => (
                          <div 
                            key={a.id}
                            className="w-7 h-7 rounded-full border-2 border-white flex items-center justify-center text-xs font-semibold"
                            style={{ background: 'var(--color-primary)', color: 'white' }}
                            title={a.name}
                          >
                            {a.name[0]}
                          </div>
                        ))}
                      </div>
                      <button 
                        className="w-7 h-7 rounded-full border-2 border-dashed flex items-center justify-center"
                        style={{ borderColor: 'var(--color-border)' }}
                      >
                        <Plus className="w-3.5 h-3.5" style={{ color: 'var(--color-text-muted)' }} />
                      </button>
                    </div>
                  ) : (
                    <button 
                      className="text-sm"
                      style={{ color: 'var(--color-text-muted)' }}
                    >
                      Unassigned
                    </button>
                  )}
                </div>

                {/* Due Date */}
                <div>
                  <label 
                    className="block text-xs font-medium mb-1.5 uppercase"
                    style={{ color: 'var(--color-text-muted)' }}
                  >
                    <Calendar className="w-3 h-3 inline mr-1" />
                    Due Date
                  </label>
                  <p 
                    className="text-sm font-medium"
                    style={{ color: 'var(--color-text-primary)' }}
                  >
                    {task.due_date 
                      ? format(new Date(task.due_date), 'MMM d, yyyy')
                      : 'No due date'
                    }
                  </p>
                </div>

                {/* Estimated Hours */}
                <div>
                  <label 
                    className="block text-xs font-medium mb-1.5 uppercase"
                    style={{ color: 'var(--color-text-muted)' }}
                  >
                    <Clock className="w-3 h-3 inline mr-1" />
                    Estimated
                  </label>
                  <p 
                    className="text-sm font-medium"
                    style={{ color: 'var(--color-text-primary)' }}
                  >
                    {task.estimated_hours ? `${task.estimated_hours}h` : 'Not set'}
                  </p>
                </div>

                {/* Time Logged */}
                <div>
                  <label 
                    className="block text-xs font-medium mb-1.5 uppercase"
                    style={{ color: 'var(--color-text-muted)' }}
                  >
                    <Clock className="w-3 h-3 inline mr-1" />
                    Time Logged
                  </label>
                  <p 
                    className="text-sm font-medium"
                    style={{ color: 'var(--color-status-completed)' }}
                  >
                    {formatDuration(totalTimeLogged)}
                  </p>
                </div>

                {/* Tags */}
                <div className="col-span-2">
                  <label 
                    className="block text-xs font-medium mb-1.5 uppercase"
                    style={{ color: 'var(--color-text-muted)' }}
                  >
                    <Tag className="w-3 h-3 inline mr-1" />
                    Tags
                  </label>
                  <div className="flex items-center gap-2 flex-wrap">
                    {task.tags.map((tag) => (
                      <span 
                        key={tag}
                        className="px-2 py-0.5 text-xs font-medium rounded-full"
                        style={{ 
                          background: 'var(--color-primary-light)',
                          color: 'var(--color-primary)'
                        }}
                      >
                        {tag}
                      </span>
                    ))}
                    <button 
                      className="px-2 py-0.5 text-xs font-medium rounded-full border border-dashed"
                      style={{ 
                        borderColor: 'var(--color-border)',
                        color: 'var(--color-text-muted)'
                      }}
                    >
                      + Add
                    </button>
                  </div>
                </div>
              </div>

              {/* Checklists Preview */}
              {task.checklists.length > 0 && (
                <div>
                  <label 
                    className="block text-sm font-medium mb-2"
                    style={{ color: 'var(--color-text-primary)' }}
                  >
                    <ListTodo className="w-4 h-4 inline mr-1.5" />
                    Checklists
                  </label>
                  <div className="space-y-2">
                    {task.checklists.map((checklist) => {
                      const completedCount = checklist.items.filter(i => i.is_completed).length;
                      const totalCount = checklist.items.length;
                      const isExpanded = expandedChecklists.has(checklist.id);

                      return (
                        <div 
                          key={checklist.id}
                          className="rounded-lg overflow-hidden"
                          style={{ border: '1px solid var(--color-border)' }}
                        >
                          <button
                            onClick={() => {
                              const newExpanded = new Set(expandedChecklists);
                              if (isExpanded) {
                                newExpanded.delete(checklist.id);
                              } else {
                                newExpanded.add(checklist.id);
                              }
                              setExpandedChecklists(newExpanded);
                            }}
                            className="w-full px-3 py-2 flex items-center justify-between hover:bg-gray-50"
                          >
                            <span 
                              className="text-sm font-medium"
                              style={{ color: 'var(--color-text-primary)' }}
                            >
                              {checklist.title}
                            </span>
                            <div className="flex items-center gap-2">
                              <span 
                                className="text-xs"
                                style={{ color: 'var(--color-text-muted)' }}
                              >
                                {completedCount}/{totalCount}
                              </span>
                              {isExpanded ? (
                                <ChevronDown className="w-4 h-4" />
                              ) : (
                                <ChevronRight className="w-4 h-4" />
                              )}
                            </div>
                          </button>
                          {isExpanded && (
                            <div 
                              className="px-3 pb-2 space-y-1"
                              style={{ borderTop: '1px solid var(--color-border-light)' }}
                            >
                              {checklist.items.map((item) => (
                                <label 
                                  key={item.id}
                                  className="flex items-center gap-2 py-1 cursor-pointer"
                                >
                                  <input
                                    type="checkbox"
                                    checked={item.is_completed}
                                    onChange={() => {}}
                                    className="w-4 h-4 rounded"
                                    style={{ accentColor: 'var(--color-primary)' }}
                                  />
                                  <span 
                                    className={cn(
                                      'text-sm',
                                      item.is_completed && 'line-through'
                                    )}
                                    style={{ 
                                      color: item.is_completed 
                                        ? 'var(--color-text-muted)' 
                                        : 'var(--color-text-primary)'
                                    }}
                                  >
                                    {item.title}
                                  </span>
                                </label>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Subtasks Tab */}
          {activeTab === 'subtasks' && (
            <div className="p-6">
              {/* Progress */}
              {task.subtasks.length > 0 && (
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-1">
                    <span 
                      className="text-sm font-medium"
                      style={{ color: 'var(--color-text-secondary)' }}
                    >
                      Progress
                    </span>
                    <span 
                      className="text-sm"
                      style={{ color: 'var(--color-text-muted)' }}
                    >
                      {completedSubtasks}/{task.subtasks.length} completed
                    </span>
                  </div>
                  <div 
                    className="h-2 rounded-full overflow-hidden"
                    style={{ background: 'var(--color-bg-muted)' }}
                  >
                    <div 
                      className="h-full rounded-full transition-all"
                      style={{ 
                        width: `${(completedSubtasks / task.subtasks.length) * 100}%`,
                        background: 'var(--color-status-completed)'
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Add Subtask */}
              <div className="flex gap-2 mb-4">
                <input
                  type="text"
                  value={newSubtask}
                  onChange={(e) => setNewSubtask(e.target.value)}
                  placeholder="Add a subtask..."
                  className="input flex-1"
                />
                <button className="btn btn-primary">
                  <Plus className="w-4 h-4" />
                  Add
                </button>
              </div>

              {/* Subtasks List */}
              <div className="space-y-1">
                {task.subtasks.map((subtask) => (
                  <div 
                    key={subtask.id}
                    className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-50 group"
                  >
                    <button
                      className={cn(
                        'w-5 h-5 rounded border-2 flex items-center justify-center transition-colors',
                        subtask.is_completed && 'border-green-500 bg-green-500'
                      )}
                      style={{ 
                        borderColor: subtask.is_completed ? undefined : 'var(--color-border)'
                      }}
                    >
                      {subtask.is_completed && (
                        <Check className="w-3.5 h-3.5 text-white" />
                      )}
                    </button>
                    <span 
                      className={cn(
                        'flex-1 text-sm',
                        subtask.is_completed && 'line-through'
                      )}
                      style={{ 
                        color: subtask.is_completed 
                          ? 'var(--color-text-muted)' 
                          : 'var(--color-text-primary)'
                      }}
                    >
                      {subtask.title}
                    </span>
                    <button 
                      className="p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                      style={{ color: 'var(--color-text-muted)' }}
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Time Tab */}
          {activeTab === 'time' && (
            <div className="p-6">
              {/* Summary */}
              <div 
                className="grid grid-cols-3 gap-4 p-4 rounded-lg mb-6"
                style={{ background: 'var(--color-bg-muted)' }}
              >
                <div className="text-center">
                  <p 
                    className="text-2xl font-bold"
                    style={{ color: 'var(--color-text-primary)' }}
                  >
                    {formatDuration(totalTimeLogged)}
                  </p>
                  <p 
                    className="text-xs"
                    style={{ color: 'var(--color-text-muted)' }}
                  >
                    Total Logged
                  </p>
                </div>
                <div className="text-center">
                  <p 
                    className="text-2xl font-bold"
                    style={{ color: 'var(--color-status-completed)' }}
                  >
                    {formatDuration(task.time_entries.filter(t => t.is_billable).reduce((s, t) => s + t.duration_seconds, 0))}
                  </p>
                  <p 
                    className="text-xs"
                    style={{ color: 'var(--color-text-muted)' }}
                  >
                    Billable
                  </p>
                </div>
                <div className="text-center">
                  <p 
                    className="text-2xl font-bold"
                    style={{ color: 'var(--color-text-muted)' }}
                  >
                    {task.estimated_hours ? `${task.estimated_hours}h` : '-'}
                  </p>
                  <p 
                    className="text-xs"
                    style={{ color: 'var(--color-text-muted)' }}
                  >
                    Estimated
                  </p>
                </div>
              </div>

              {/* Time Entries */}
              <div className="space-y-2">
                {task.time_entries.map((entry) => (
                  <div 
                    key={entry.id}
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50"
                    style={{ border: '1px solid var(--color-border-light)' }}
                  >
                    <div 
                      className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold"
                      style={{ background: 'var(--color-primary)', color: 'white' }}
                    >
                      {entry.user.name[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p 
                        className="text-sm font-medium truncate"
                        style={{ color: 'var(--color-text-primary)' }}
                      >
                        {entry.description || entry.user.name}
                      </p>
                      <p 
                        className="text-xs"
                        style={{ color: 'var(--color-text-muted)' }}
                      >
                        {format(new Date(entry.started_at), 'MMM d, h:mm a')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p 
                        className="text-sm font-mono font-medium"
                        style={{ color: 'var(--color-text-primary)' }}
                      >
                        {formatDuration(entry.duration_seconds)}
                      </p>
                      {entry.is_billable && (
                        <span 
                          className="text-[10px] uppercase font-semibold"
                          style={{ color: 'var(--color-status-completed)' }}
                        >
                          Billable
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Comments Tab */}
          {activeTab === 'comments' && (
            <div className="p-6">
              {/* Comment Input */}
              <div className="mb-6">
                <textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Write a comment..."
                  rows={3}
                  className="input resize-none mb-2"
                />
                <div className="flex justify-end">
                  <button 
                    className="btn btn-primary"
                    disabled={!newComment.trim()}
                  >
                    Post Comment
                  </button>
                </div>
              </div>

              {/* Comments List */}
              <div className="space-y-4">
                {task.comments.map((comment) => (
                  <div key={comment.id} className="flex gap-3">
                    <div 
                      className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0"
                      style={{ background: 'var(--color-primary)', color: 'white' }}
                    >
                      {comment.user.name[0]}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span 
                          className="text-sm font-medium"
                          style={{ color: 'var(--color-text-primary)' }}
                        >
                          {comment.user.name}
                        </span>
                        <span 
                          className="text-xs"
                          style={{ color: 'var(--color-text-muted)' }}
                        >
                          {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}
                        </span>
                      </div>
                      <p 
                        className="text-sm"
                        style={{ color: 'var(--color-text-secondary)' }}
                      >
                        {comment.body}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Activity Tab */}
          {activeTab === 'activity' && (
            <div className="p-6">
              <div className="space-y-3">
                {task.activity.map((item) => (
                  <div 
                    key={item.id}
                    className="flex items-start gap-3"
                  >
                    <div 
                      className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                      style={{ background: 'var(--color-bg-muted)' }}
                    >
                      <History className="w-3.5 h-3.5" style={{ color: 'var(--color-text-muted)' }} />
                    </div>
                    <div>
                      <p 
                        className="text-sm"
                        style={{ color: 'var(--color-text-primary)' }}
                      >
                        <span className="font-medium">{item.user.name}</span>{' '}
                        <span style={{ color: 'var(--color-text-secondary)' }}>{item.action}</span>
                      </p>
                      <p 
                        className="text-xs"
                        style={{ color: 'var(--color-text-muted)' }}
                      >
                        {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

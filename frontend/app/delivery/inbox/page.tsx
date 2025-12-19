'use client';

import { useState, useMemo } from 'react';
import { 
  AtSign, 
  Bell, 
  Clock,
  CheckCircle2,
  MoreHorizontal,
  Check,
  Trash2,
  Archive,
  ChevronRight,
  User,
  MessageSquare,
  AlertCircle,
  Calendar,
  CheckSquare
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';

type InboxTab = 'mentions' | 'notifications' | 'reminders';
type FilterType = 'all' | 'unread' | 'read';

interface InboxItem {
  id: string;
  type: 'mention' | 'task_assigned' | 'task_completed' | 'task_comment' | 'task_due_soon' | 'task_overdue' | 'reminder' | 'general';
  title: string;
  body: string;
  is_read: boolean;
  created_at: string;
  from_user?: {
    name: string;
    avatar?: string;
  };
  task?: {
    id: string;
    title: string;
  };
  project?: {
    id: string;
    name: string;
  };
  remind_at?: string;
}

const TAB_CONFIG = {
  mentions: { label: 'Mentions', icon: AtSign, color: 'var(--color-primary)' },
  notifications: { label: 'Notifications', icon: Bell, color: 'var(--color-status-progress)' },
  reminders: { label: 'Reminders', icon: Clock, color: 'var(--color-status-completed)' },
};

export default function InboxPage() {
  const [activeTab, setActiveTab] = useState<InboxTab>('mentions');
  const [filter, setFilter] = useState<FilterType>('all');
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());

  // Mock data - replace with API call
  const allItems: InboxItem[] = useMemo(() => [
    {
      id: '1',
      type: 'mention',
      title: 'John mentioned you in a comment',
      body: '@you Can you review this by EOD?',
      is_read: false,
      created_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(), // 30 mins ago
      from_user: { name: 'John Doe' },
      task: { id: 't1', title: 'Review API documentation' },
      project: { id: 'p1', name: 'API v2' }
    },
    {
      id: '2',
      type: 'mention',
      title: 'Sarah mentioned you',
      body: '@you Please check the design updates',
      is_read: true,
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), // 2 hours ago
      from_user: { name: 'Sarah Smith' },
      task: { id: 't2', title: 'Homepage redesign' },
    },
    {
      id: '3',
      type: 'task_assigned',
      title: 'New task assigned to you',
      body: 'You have been assigned to "Complete user testing"',
      is_read: false,
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(),
      from_user: { name: 'Mike Johnson' },
      task: { id: 't3', title: 'Complete user testing' },
      project: { id: 'p2', name: 'Mobile App' }
    },
    {
      id: '4',
      type: 'task_completed',
      title: 'Task completed',
      body: '"Setup CI/CD pipeline" was marked as completed',
      is_read: true,
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString(),
      task: { id: 't4', title: 'Setup CI/CD pipeline' },
    },
    {
      id: '5',
      type: 'task_due_soon',
      title: 'Task due soon',
      body: '"Submit quarterly report" is due tomorrow',
      is_read: false,
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
      task: { id: 't5', title: 'Submit quarterly report' },
    },
    {
      id: '6',
      type: 'task_overdue',
      title: 'Task overdue',
      body: '"Client feedback review" is 2 days overdue',
      is_read: false,
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
      task: { id: 't6', title: 'Client feedback review' },
    },
    {
      id: '7',
      type: 'reminder',
      title: 'Reminder: Team standup',
      body: 'Daily standup meeting in 15 minutes',
      is_read: false,
      created_at: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
      remind_at: new Date(Date.now() + 1000 * 60 * 15).toISOString(),
    },
    {
      id: '8',
      type: 'reminder',
      title: 'Reminder: Submit timesheet',
      body: 'Weekly timesheet submission due today',
      is_read: true,
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
      remind_at: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
    },
  ], []);

  // Filter items by tab and filter type
  const items = useMemo(() => {
    let filtered = allItems;
    
    // Filter by tab
    if (activeTab === 'mentions') {
      filtered = filtered.filter(item => item.type === 'mention');
    } else if (activeTab === 'reminders') {
      filtered = filtered.filter(item => item.type === 'reminder');
    } else {
      filtered = filtered.filter(item => 
        ['task_assigned', 'task_completed', 'task_comment', 'task_due_soon', 'task_overdue', 'general'].includes(item.type)
      );
    }
    
    // Filter by read status
    if (filter === 'unread') {
      filtered = filtered.filter(item => !item.is_read);
    } else if (filter === 'read') {
      filtered = filtered.filter(item => item.is_read);
    }
    
    return filtered;
  }, [allItems, activeTab, filter]);

  // Count unread for each tab
  const tabCounts = useMemo(() => ({
    mentions: allItems.filter(i => i.type === 'mention' && !i.is_read).length,
    notifications: allItems.filter(i => 
      ['task_assigned', 'task_completed', 'task_comment', 'task_due_soon', 'task_overdue', 'general'].includes(i.type) && !i.is_read
    ).length,
    reminders: allItems.filter(i => i.type === 'reminder' && !i.is_read).length,
  }), [allItems]);

  const toggleSelectItem = (id: string) => {
    const newSelected = new Set(selectedItems);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedItems(newSelected);
  };

  const selectAll = () => {
    if (selectedItems.size === items.length) {
      setSelectedItems(new Set());
    } else {
      setSelectedItems(new Set(items.map(i => i.id)));
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div 
        className="px-6 py-4 bg-white flex-shrink-0"
        style={{ borderBottom: '1px solid var(--color-border)' }}
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 
              className="text-xl font-bold"
              style={{ color: 'var(--color-text-primary)' }}
            >
              Inbox
            </h1>
            <p 
              className="text-sm mt-0.5"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              Stay on top of mentions, notifications, and reminders
            </p>
          </div>
          <button
            className="text-sm font-medium"
            style={{ color: 'var(--color-primary)' }}
          >
            Mark all as read
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center justify-between">
          <div className="tab-list inline-flex">
            {(Object.entries(TAB_CONFIG) as [InboxTab, typeof TAB_CONFIG.mentions][]).map(([key, config]) => {
              const Icon = config.icon;
              const count = tabCounts[key];
              return (
                <button
                  key={key}
                  onClick={() => setActiveTab(key)}
                  className={cn('tab-trigger flex items-center gap-2', activeTab === key && 'active')}
                >
                  <Icon className="w-4 h-4" />
                  <span>{config.label}</span>
                  {count > 0 && (
                    <span 
                      className="min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-semibold flex items-center justify-center"
                      style={{ 
                        background: activeTab === key ? config.color : 'var(--color-bg-muted)',
                        color: activeTab === key ? 'white' : 'var(--color-text-secondary)'
                      }}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Filter */}
          <div className="flex items-center gap-2">
            <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Show:</span>
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as FilterType)}
              className="input h-8 text-sm pr-7"
              style={{ width: '120px', maxWidth: '120px' }}
            >
              <option value="all">All</option>
              <option value="unread">Unread</option>
              <option value="read">Read</option>
            </select>
          </div>
        </div>
      </div>

      {/* Bulk Actions Bar */}
      {selectedItems.size > 0 && (
        <div 
          className="px-6 py-2 bg-blue-50 flex items-center justify-between"
          style={{ borderBottom: '1px solid var(--color-border)' }}
        >
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium" style={{ color: 'var(--color-primary)' }}>
              {selectedItems.size} selected
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button className="btn btn-ghost text-sm">
              <Check className="w-4 h-4" />
              Mark read
            </button>
            <button className="btn btn-ghost text-sm">
              <Archive className="w-4 h-4" />
              Archive
            </button>
            <button 
              className="btn btn-ghost text-sm"
              style={{ color: 'var(--color-status-hold)' }}
            >
              <Trash2 className="w-4 h-4" />
              Delete
            </button>
          </div>
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {items.length > 0 ? (
          <div className="divide-y" style={{ borderColor: 'var(--color-border-light)' }}>
            {/* Select All Row */}
            <div 
              className="px-6 py-2 flex items-center gap-3"
              style={{ background: 'var(--color-bg-muted)' }}
            >
              <button
                onClick={selectAll}
                className={cn(
                  'w-4 h-4 rounded border flex items-center justify-center transition-colors',
                  selectedItems.size === items.length ? 'bg-primary border-primary' : 'border-gray-300'
                )}
                style={{ 
                  background: selectedItems.size === items.length ? 'var(--color-primary)' : undefined,
                  borderColor: selectedItems.size === items.length ? 'var(--color-primary)' : undefined
                }}
              >
                {selectedItems.size === items.length && (
                  <Check className="w-3 h-3 text-white" />
                )}
              </button>
              <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                {items.length} item{items.length !== 1 ? 's' : ''}
              </span>
            </div>

            {/* Items */}
            {items.map((item) => (
              <InboxItemRow 
                key={item.id}
                item={item}
                isSelected={selectedItems.has(item.id)}
                onToggleSelect={() => toggleSelectItem(item.id)}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full py-12">
            <div 
              className="w-16 h-16 rounded-full flex items-center justify-center mb-4"
              style={{ background: 'var(--color-bg-muted)' }}
            >
              {activeTab === 'mentions' && <AtSign className="w-8 h-8" style={{ color: 'var(--color-text-muted)' }} />}
              {activeTab === 'notifications' && <Bell className="w-8 h-8" style={{ color: 'var(--color-text-muted)' }} />}
              {activeTab === 'reminders' && <Clock className="w-8 h-8" style={{ color: 'var(--color-text-muted)' }} />}
            </div>
            <p 
              className="text-lg font-semibold mb-1"
              style={{ color: 'var(--color-text-primary)' }}
            >
              No {activeTab}
            </p>
            <p 
              className="text-sm"
              style={{ color: 'var(--color-text-muted)' }}
            >
              {filter === 'unread' ? 'All caught up!' : `You have no ${activeTab} yet.`}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// Inbox Item Row Component
function InboxItemRow({
  item,
  isSelected,
  onToggleSelect
}: {
  item: InboxItem;
  isSelected: boolean;
  onToggleSelect: () => void;
}) {
  const getTypeIcon = () => {
    switch (item.type) {
      case 'mention':
        return <AtSign className="w-4 h-4" style={{ color: 'var(--color-primary)' }} />;
      case 'task_assigned':
        return <User className="w-4 h-4" style={{ color: 'var(--color-status-open)' }} />;
      case 'task_completed':
        return <CheckCircle2 className="w-4 h-4" style={{ color: 'var(--color-status-completed)' }} />;
      case 'task_comment':
        return <MessageSquare className="w-4 h-4" style={{ color: 'var(--color-text-secondary)' }} />;
      case 'task_due_soon':
        return <Calendar className="w-4 h-4" style={{ color: 'var(--color-status-progress)' }} />;
      case 'task_overdue':
        return <AlertCircle className="w-4 h-4" style={{ color: 'var(--color-status-hold)' }} />;
      case 'reminder':
        return <Clock className="w-4 h-4" style={{ color: 'var(--color-status-completed)' }} />;
      default:
        return <Bell className="w-4 h-4" style={{ color: 'var(--color-text-muted)' }} />;
    }
  };

  return (
    <div 
      className={cn(
        'px-6 py-4 flex items-start gap-4 cursor-pointer transition-colors hover:bg-gray-50',
        !item.is_read && 'bg-blue-50/50'
      )}
    >
      {/* Checkbox */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onToggleSelect();
        }}
        className={cn(
          'w-4 h-4 mt-1 rounded border flex items-center justify-center transition-colors flex-shrink-0',
          isSelected ? 'bg-primary border-primary' : 'border-gray-300 hover:border-gray-400'
        )}
        style={{ 
          background: isSelected ? 'var(--color-primary)' : undefined,
          borderColor: isSelected ? 'var(--color-primary)' : undefined
        }}
      >
        {isSelected && <Check className="w-3 h-3 text-white" />}
      </button>

      {/* Unread indicator */}
      <div className="w-2 mt-2 flex-shrink-0">
        {!item.is_read && (
          <div 
            className="w-2 h-2 rounded-full"
            style={{ background: 'var(--color-primary)' }}
          />
        )}
      </div>

      {/* Icon */}
      <div 
        className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
        style={{ background: 'var(--color-bg-muted)' }}
      >
        {getTypeIcon()}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p 
              className={cn(
                'text-sm',
                !item.is_read && 'font-semibold'
              )}
              style={{ color: 'var(--color-text-primary)' }}
            >
              {item.title}
            </p>
            <p 
              className="text-sm mt-0.5 line-clamp-1"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              {item.body}
            </p>
            {(item.task || item.project) && (
              <div className="flex items-center gap-2 mt-1">
                {item.task && (
                  <span 
                    className="text-xs flex items-center gap-1"
                    style={{ color: 'var(--color-primary)' }}
                  >
                    <CheckSquare className="w-3 h-3" />
                    {item.task.title}
                  </span>
                )}
                {item.project && (
                  <span 
                    className="text-xs"
                    style={{ color: 'var(--color-text-muted)' }}
                  >
                    in {item.project.name}
                  </span>
                )}
              </div>
            )}
          </div>
          <span 
            className="text-xs whitespace-nowrap flex-shrink-0"
            style={{ color: 'var(--color-text-muted)' }}
          >
            {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 flex-shrink-0">
        <button 
          className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
          style={{ color: 'var(--color-text-muted)' }}
        >
          <MoreHorizontal className="w-4 h-4" />
        </button>
        <ChevronRight 
          className="w-4 h-4"
          style={{ color: 'var(--color-text-muted)' }}
        />
      </div>
    </div>
  );
}

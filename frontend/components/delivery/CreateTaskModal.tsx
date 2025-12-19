'use client';

import { useState } from 'react';
import { 
  X, 
  Calendar, 
  User, 
  Flag, 
  Tag,
  Clock,
  FolderKanban,
  ChevronDown,
  CheckSquare,
  Repeat,
  Paperclip,
  List,
  Search,
  ChevronRight,
  Target,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Undo2,
  Redo2,
  List as ListIcon,
  ListOrdered,
  CheckSquare as CheckSquareIcon,
  Link as LinkIcon,
  Image,
  Smile
} from 'lucide-react';
import { cn } from '@/lib/utils';
import * as Dialog from '@radix-ui/react-dialog';
import { useSpaces, useProjects } from '@/hooks/useDelivery';

interface CreateTaskModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultProject?: string;
  defaultSpace?: string;
  projectId?: string;
  spaceId?: string;
}

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low', color: 'var(--color-priority-low)' },
  { value: 'medium', label: 'Medium', color: 'var(--color-priority-medium)' },
  { value: 'high', label: 'High', color: 'var(--color-priority-high)' },
  { value: 'urgent', label: 'Urgent', color: 'var(--color-priority-urgent)' },
];

const STATUS_OPTIONS = [
  { value: 'open', label: 'Open', color: 'var(--color-status-open)' },
  { value: 'in_progress', label: 'In Progress', color: 'var(--color-status-progress)' },
  { value: 'on_hold', label: 'On Hold', color: 'var(--color-status-hold)' },
];

export function CreateTaskModal({ 
  open, 
  onOpenChange,
  defaultProject,
  projectId,
  spaceId: _spaceId
}: CreateTaskModalProps) {
  const [taskType, setTaskType] = useState('personal');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<string | null>(null);
  const [status, setStatus] = useState('open');
  const [startDate, setStartDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [assignee, setAssignee] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState(projectId || defaultProject || '');
  const [selectedSpace, setSelectedSpace] = useState<string | null>(null);
  const [projectFilter, setProjectFilter] = useState<'all' | 'active'>('active');
  const [spaceExpanded, setSpaceExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch spaces and projects
  const { data: spaces = [] } = useSpaces();
  const { data: projects = [] } = useProjects(selectedSpace || undefined);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setPriority(null);
    setStatus('open');
    setStartDate('');
    setDueDate('');
    setAssignee(null);
    setSelectedProject(defaultProject || '');
    setSelectedSpace(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setIsSubmitting(true);
    
    // TODO: API call to create task
    console.log('Creating task:', {
      title,
      description,
      priority,
      status,
      startDate,
      dueDate,
      assignee,
      project: selectedProject,
      space: selectedSpace,
      taskType
    });

    await new Promise(resolve => setTimeout(resolve, 500)); // Simulated delay
    
    setIsSubmitting(false);
    resetForm();
    onOpenChange(false);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay 
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
          style={{ animation: 'fadeIn 150ms ease' }}
        />
        <Dialog.Content 
          className="fixed left-1/2 top-1/2 z-50 w-[90vw] max-w-6xl h-[85vh] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-white shadow-2xl flex flex-col"
          style={{ animation: 'scaleIn 150ms ease' }}
        >
          {/* Header */}
          <div 
            className="flex items-center justify-between px-6 py-4 flex-shrink-0"
            style={{ borderBottom: '1px solid var(--color-border)' }}
          >
            <div className="flex items-center gap-3">
              <Dialog.Title className="sr-only">Create Task</Dialog.Title>
              <select
                value={taskType}
                onChange={(e) => setTaskType(e.target.value)}
                className="input h-9 text-sm pr-8 whitespace-nowrap flex items-center gap-2"
                style={{ width: '160px', maxWidth: '160px' }}
              >
                <option value="personal">Personal task</option>
                <option value="project">Project task</option>
              </select>
            </div>
            <Dialog.Close 
              className="p-2 rounded-lg transition-colors hover:bg-gray-100"
              style={{ color: 'var(--color-text-muted)' }}
            >
              <X className="w-5 h-5" />
            </Dialog.Close>
          </div>

          {/* Split Layout */}
          <form onSubmit={handleSubmit} className="flex flex-1 overflow-hidden">
            {/* Left Sidebar */}
            <div 
              className="w-64 flex-shrink-0 flex flex-col"
              style={{ borderRight: '1px solid var(--color-border)', background: 'var(--color-bg-muted)' }}
            >
              {/* Search */}
              <div className="p-4 border-b" style={{ borderColor: 'var(--color-border-light)' }}>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--color-text-muted)' }} />
                  <input
                    type="text"
                    placeholder="Search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="input pl-9 h-9 text-sm"
                  />
                </div>
              </div>

              {/* Personal Section */}
              <div className="p-4 border-b" style={{ borderColor: 'var(--color-border-light)' }}>
                <div className="flex items-center gap-2 mb-3">
                  <List className="w-4 h-4" style={{ color: 'var(--color-text-muted)' }} />
                  <span className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                    Personal
                  </span>
                </div>
              </div>

              {/* Project Filters */}
              <div className="p-4 border-b" style={{ borderColor: 'var(--color-border-light)' }}>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setProjectFilter('all')}
                    className={cn(
                      'flex-1 px-3 py-2 text-sm font-medium rounded-lg transition-colors',
                      projectFilter === 'all' && 'bg-white shadow-sm'
                    )}
                    style={{
                      color: projectFilter === 'all' ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
                      background: projectFilter === 'all' ? 'white' : 'transparent'
                    }}
                  >
                    All projects
                  </button>
                  <button
                    type="button"
                    onClick={() => setProjectFilter('active')}
                    className={cn(
                      'flex-1 px-3 py-2 text-sm font-medium rounded-lg transition-colors',
                      projectFilter === 'active' && 'bg-white shadow-sm'
                    )}
                    style={{
                      color: projectFilter === 'active' ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
                      background: projectFilter === 'active' ? 'white' : 'transparent'
                    }}
                  >
                    Active projects
                  </button>
                </div>
              </div>

              {/* Spaces */}
              <div className="flex-1 overflow-y-auto p-4">
                {spaces && spaces.length > 0 ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setSpaceExpanded(!spaceExpanded)}
                      className="w-full flex items-center gap-2 py-2 text-sm font-medium transition-colors"
                      style={{ color: 'var(--color-text-primary)' }}
                    >
                      {spaceExpanded ? (
                        <ChevronDown className="w-4 h-4 flex-shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 flex-shrink-0" />
                      )}
                      <div 
                        className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold text-white flex-shrink-0" 
                        style={{ background: 'var(--color-primary)' }}
                      >
                        {spaces[0]?.name?.charAt(0).toUpperCase() || 'T'}
                      </div>
                      <span className="truncate">{spaces[0]?.name || 'Thor Signia'} space</span>
                    </button>
                    {spaceExpanded && (
                      <div className="ml-6 mt-1 space-y-1">
                        {spaces.slice(0, 5).map((space) => (
                          <button
                            key={space.id}
                            type="button"
                            onClick={() => {
                              setSelectedSpace(space.id);
                              setSelectedProject('');
                            }}
                            className={cn(
                              'w-full flex items-center gap-2 px-2 py-1.5 text-sm rounded-lg transition-colors text-left',
                              selectedSpace === space.id && 'bg-white'
                            )}
                            style={{
                              color: selectedSpace === space.id ? 'var(--color-text-primary)' : 'var(--color-text-secondary)'
                            }}
                          >
                            <div 
                              className="w-2 h-2 rounded-full flex-shrink-0" 
                              style={{ background: space.is_public ? 'var(--color-status-completed)' : 'var(--color-status-progress)' }} 
                            />
                            <span className="truncate">{space.name}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                    No spaces available
                  </div>
                )}
              </div>

              {/* Attach Button */}
              <div className="p-4 border-t" style={{ borderColor: 'var(--color-border-light)' }}>
                <button
                  type="button"
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-colors"
                  style={{ color: 'var(--color-text-secondary)' }}
                >
                  <Paperclip className="w-4 h-4" />
                  <span>Attach</span>
                </button>
              </div>
            </div>

            {/* Right Content Area */}
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto px-6 py-4">
                {/* Task Name */}
                <div className="mb-4">
                  <label 
                    className="block text-sm font-medium mb-2"
                    style={{ color: 'var(--color-text-primary)' }}
                  >
                    Task name
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Enter task name..."
                    className="input text-base"
                    autoFocus
                    required
                  />
                </div>

                {/* Description with Rich Text Toolbar */}
                <div className="mb-4">
                  <div className="border rounded-lg overflow-hidden" style={{ borderColor: 'var(--color-border)' }}>
                    {/* Rich Text Toolbar - Above textarea */}
                    <div 
                      className="flex items-center gap-1 px-3 py-2 border-b flex-wrap"
                      style={{ borderColor: 'var(--color-border-light)', background: 'var(--color-bg-muted)' }}
                    >
                      <button type="button" className="p-1.5 rounded hover:bg-white transition-colors" title="Bold">
                        <Bold className="w-4 h-4" style={{ color: 'var(--color-text-secondary)' }} />
                      </button>
                      <button type="button" className="p-1.5 rounded hover:bg-white transition-colors" title="Italic">
                        <Italic className="w-4 h-4" style={{ color: 'var(--color-text-secondary)' }} />
                      </button>
                      <button type="button" className="p-1.5 rounded hover:bg-white transition-colors" title="Underline">
                        <Underline className="w-4 h-4" style={{ color: 'var(--color-text-secondary)' }} />
                      </button>
                      <button type="button" className="p-1.5 rounded hover:bg-white transition-colors" title="Strikethrough">
                        <Strikethrough className="w-4 h-4" style={{ color: 'var(--color-text-secondary)' }} />
                      </button>
                      <div className="w-px h-4 mx-1" style={{ background: 'var(--color-border)' }} />
                      <button type="button" className="p-1.5 rounded hover:bg-white transition-colors" title="Undo">
                        <Undo2 className="w-4 h-4" style={{ color: 'var(--color-text-secondary)' }} />
                      </button>
                      <button type="button" className="p-1.5 rounded hover:bg-white transition-colors" title="Redo">
                        <Redo2 className="w-4 h-4" style={{ color: 'var(--color-text-secondary)' }} />
                      </button>
                      <div className="w-px h-4 mx-1" style={{ background: 'var(--color-border)' }} />
                      <button type="button" className="p-1.5 rounded hover:bg-white transition-colors" title="Bullet List">
                        <ListIcon className="w-4 h-4" style={{ color: 'var(--color-text-secondary)' }} />
                      </button>
                      <button type="button" className="p-1.5 rounded hover:bg-white transition-colors" title="Numbered List">
                        <ListOrdered className="w-4 h-4" style={{ color: 'var(--color-text-secondary)' }} />
                      </button>
                      <button type="button" className="p-1.5 rounded hover:bg-white transition-colors" title="Checklist">
                        <CheckSquareIcon className="w-4 h-4" style={{ color: 'var(--color-text-secondary)' }} />
                      </button>
                      <div className="w-px h-4 mx-1" style={{ background: 'var(--color-border)' }} />
                      <button type="button" className="p-1.5 rounded hover:bg-white transition-colors" title="Link">
                        <LinkIcon className="w-4 h-4" style={{ color: 'var(--color-text-secondary)' }} />
                      </button>
                      <button type="button" className="p-1.5 rounded hover:bg-white transition-colors" title="Image">
                        <Image className="w-4 h-4" style={{ color: 'var(--color-text-secondary)' }} />
                      </button>
                      <button type="button" className="p-1.5 rounded hover:bg-white transition-colors" title="Emoji">
                        <Smile className="w-4 h-4" style={{ color: 'var(--color-text-secondary)' }} />
                      </button>
                    </div>
                    {/* Textarea */}
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Add description"
                      rows={6}
                      className="w-full px-4 py-3 resize-none focus:outline-none text-sm"
                      style={{ color: 'var(--color-text-primary)' }}
                    />
                  </div>
                </div>

                {/* Inline Attribute Buttons */}
                <div className="flex items-center gap-2 flex-wrap">
                  {/* Owner(s) */}
                  <button
                    type="button"
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border"
                    style={{ 
                      background: assignee ? 'var(--color-bg-muted)' : 'transparent',
                      color: assignee ? 'var(--color-text-primary)' : 'var(--color-text-muted)',
                      borderColor: 'var(--color-border)'
                    }}
                    onClick={() => {
                      // TODO: Open assignee picker modal
                      const newAssignee = assignee ? null : 'me';
                      setAssignee(newAssignee);
                    }}
                  >
                    <User className="w-4 h-4" />
                    <span>{assignee ? 'Assigned' : 'Owner(s)'}</span>
                  </button>

                  {/* Start Date */}
                  <button
                    type="button"
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border"
                    style={{ 
                      background: startDate ? 'var(--color-bg-muted)' : 'transparent',
                      color: startDate ? 'var(--color-text-primary)' : 'var(--color-text-muted)',
                      borderColor: 'var(--color-border)'
                    }}
                    onClick={() => {
                      // TODO: Open date picker
                      const today = new Date().toISOString().split('T')[0];
                      setStartDate(startDate ? '' : today);
                    }}
                  >
                    <Calendar className="w-4 h-4" />
                    <span>{startDate ? new Date(startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Start date'}</span>
                  </button>

                  {/* Due Date */}
                  <button
                    type="button"
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border"
                    style={{ 
                      background: dueDate ? 'var(--color-bg-muted)' : 'transparent',
                      color: dueDate ? 'var(--color-text-primary)' : 'var(--color-text-muted)',
                      borderColor: 'var(--color-border)'
                    }}
                    onClick={() => {
                      // TODO: Open date picker
                      const today = new Date().toISOString().split('T')[0];
                      setDueDate(dueDate ? '' : today);
                    }}
                  >
                    <Calendar className="w-4 h-4" />
                    <span>{dueDate ? new Date(dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Due date'}</span>
                  </button>

                  {/* Status */}
                  <button
                    type="button"
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border"
                    style={{ 
                      background: 'var(--color-bg-muted)',
                      color: 'var(--color-text-primary)',
                      borderColor: 'var(--color-border)'
                    }}
                    onClick={() => {
                      // TODO: Open status picker dropdown
                      const statuses = STATUS_OPTIONS.map(s => s.value);
                      const currentIndex = statuses.indexOf(status);
                      const nextIndex = (currentIndex + 1) % statuses.length;
                      setStatus(statuses[nextIndex]);
                    }}
                  >
                    <Target className="w-4 h-4" />
                    <span>{STATUS_OPTIONS.find(s => s.value === status)?.label || 'Status'}</span>
                  </button>

                  {/* Priority */}
                  <button
                    type="button"
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border"
                    style={{ 
                      background: priority ? 'var(--color-bg-muted)' : 'transparent',
                      color: priority ? 'var(--color-text-primary)' : 'var(--color-text-muted)',
                      borderColor: 'var(--color-border)'
                    }}
                    onClick={() => {
                      // TODO: Open priority picker dropdown
                      const priorities = PRIORITY_OPTIONS.map(p => p.value);
                      const currentIndex = priority ? priorities.indexOf(priority) : -1;
                      const nextIndex = (currentIndex + 1) % priorities.length;
                      setPriority(priorities[nextIndex]);
                    }}
                  >
                    <Flag className="w-4 h-4" />
                    <span>{priority ? PRIORITY_OPTIONS.find(p => p.value === priority)?.label : 'Priority'}</span>
                  </button>

                  {/* Add Tag */}
                  <button
                    type="button"
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border"
                    style={{ 
                      background: 'transparent',
                      color: 'var(--color-text-muted)',
                      borderColor: 'var(--color-border)'
                    }}
                    onClick={() => {
                      // TODO: Open tag picker
                    }}
                  >
                    <Tag className="w-4 h-4" />
                    <span>Add tag</span>
                  </button>
                </div>

              </div>

              {/* Footer */}
              <div 
                className="flex items-center justify-between px-6 py-4 flex-shrink-0 border-t"
                style={{ borderColor: 'var(--color-border)' }}
              >
                <button
                  type="button"
                  className="flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-colors"
                  style={{ color: 'var(--color-text-secondary)' }}
                >
                  <Paperclip className="w-4 h-4" />
                  <span>Attach</span>
                </button>

                <button
                  type="submit"
                  disabled={!title.trim() || isSubmitting}
                  className="btn whitespace-nowrap"
                  style={{ 
                    background: 'var(--color-status-hold)', 
                    color: 'white',
                    border: 'none'
                  }}
                >
                  {isSubmitting ? 'Creating...' : 'Add Task'}
                </button>
              </div>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

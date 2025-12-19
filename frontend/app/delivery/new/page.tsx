'use client';

import { useState } from 'react';
import { 
  Layers, 
  FolderKanban, 
  CheckSquare,
  ArrowRight,
  Sparkles,
  FileText
} from 'lucide-react';
import { CreateSpaceModal } from '@/components/delivery/CreateSpaceModal';
import { CreateProjectModal } from '@/components/delivery/CreateProjectModal';
import { CreateTaskModal } from '@/components/delivery/CreateTaskModal';

interface CreateOption {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  bgColor: string;
}

const CREATE_OPTIONS: CreateOption[] = [
  {
    id: 'space',
    title: 'Create Space',
    description: 'Organize your projects and team members in dedicated spaces',
    icon: Layers,
    color: 'var(--color-status-completed)',
    bgColor: 'var(--color-status-completed-bg)',
  },
  {
    id: 'project',
    title: 'Create Project',
    description: 'Start a new project to track tasks, milestones, and deliverables',
    icon: FolderKanban,
    color: 'var(--color-primary)',
    bgColor: 'var(--color-primary-light)',
  },
  {
    id: 'task',
    title: 'Create Task',
    description: 'Add a new task to your personal list or assign it to a project',
    icon: CheckSquare,
    color: 'var(--color-status-progress)',
    bgColor: 'var(--color-status-progress-bg)',
  },
];

const TEMPLATES = [
  { id: 't1', name: 'Marketing Campaign', category: 'Marketing' },
  { id: 't2', name: 'Software Sprint', category: 'Engineering' },
  { id: 't3', name: 'Client Onboarding', category: 'Operations' },
  { id: 't4', name: 'Product Launch', category: 'Product' },
];

export default function NewPage() {
  const [spaceModalOpen, setSpaceModalOpen] = useState(false);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  const handleOptionClick = (optionId: string) => {
    switch (optionId) {
      case 'space':
        setSpaceModalOpen(true);
        break;
      case 'project':
        setProjectModalOpen(true);
        break;
      case 'task':
        setTaskModalOpen(true);
        break;
    }
  };

  return (
    <div className="min-h-full p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-10">
          <h1 
            className="text-3xl font-bold mb-2"
            style={{ color: 'var(--color-text-primary)' }}
          >
            What would you like to create?
          </h1>
          <p 
            className="text-base"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            Choose an option below to get started
          </p>
        </div>

        {/* Create Options */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12">
          {CREATE_OPTIONS.map((option) => {
            const Icon = option.icon;
            return (
              <button
                key={option.id}
                onClick={() => handleOptionClick(option.id)}
                className="card card-hover p-6 text-left transition-all group"
              >
                <div 
                  className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110"
                  style={{ background: option.bgColor, color: option.color }}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <h3 
                  className="font-semibold text-base mb-1"
                  style={{ color: 'var(--color-text-primary)' }}
                >
                  {option.title}
                </h3>
                <p 
                  className="text-sm leading-relaxed"
                  style={{ color: 'var(--color-text-secondary)' }}
                >
                  {option.description}
                </p>
                <div 
                  className="flex items-center gap-1 mt-4 text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity"
                  style={{ color: option.color }}
                >
                  Get started
                  <ArrowRight className="w-4 h-4" />
                </div>
              </button>
            );
          })}
        </div>

        {/* Templates Section */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-5 h-5" style={{ color: 'var(--color-status-progress)' }} />
            <h2 
              className="font-semibold"
              style={{ color: 'var(--color-text-primary)' }}
            >
              Start from a template
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {TEMPLATES.map((template) => (
              <button
                key={template.id}
                className="p-4 rounded-lg text-left transition-all hover:shadow-md"
                style={{ 
                  background: 'var(--color-bg-card)',
                  border: '1px solid var(--color-border)'
                }}
              >
                <div 
                  className="w-8 h-8 rounded-lg flex items-center justify-center mb-3"
                  style={{ background: 'var(--color-bg-muted)' }}
                >
                  <FileText className="w-4 h-4" style={{ color: 'var(--color-text-muted)' }} />
                </div>
                <p 
                  className="font-medium text-sm mb-0.5"
                  style={{ color: 'var(--color-text-primary)' }}
                >
                  {template.name}
                </p>
                <p 
                  className="text-xs"
                  style={{ color: 'var(--color-text-muted)' }}
                >
                  {template.category}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Recent Section */}
        <div className="mt-12">
          <h2 
            className="font-semibold mb-4"
            style={{ color: 'var(--color-text-primary)' }}
          >
            Recent items
          </h2>
          <div 
            className="text-center py-8 rounded-lg"
            style={{ 
              background: 'var(--color-bg-muted)',
              border: '1px dashed var(--color-border)'
            }}
          >
            <p 
              className="text-sm"
              style={{ color: 'var(--color-text-muted)' }}
            >
              Your recently created items will appear here
            </p>
          </div>
        </div>
      </div>

      {/* Modals */}
      <CreateSpaceModal open={spaceModalOpen} onOpenChange={setSpaceModalOpen} />
      <CreateProjectModal open={projectModalOpen} onOpenChange={setProjectModalOpen} />
      <CreateTaskModal open={taskModalOpen} onOpenChange={setTaskModalOpen} />
    </div>
  );
}

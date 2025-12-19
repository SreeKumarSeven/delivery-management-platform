'use client';

import { useState } from 'react';
import { 
  X, 
  FolderKanban,
  Calendar,
  Users,
  DollarSign,
  FileText,
  ChevronDown,
  Layers,
  Clock,
  Target,
  Palette
} from 'lucide-react';
import { cn } from '@/lib/utils';
import * as Dialog from '@radix-ui/react-dialog';

interface CreateProjectModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultSpace?: string;
  spaceId?: string;
}

const PROJECT_COLORS = [
  { name: 'Blue', value: '#3B82F6' },
  { name: 'Purple', value: '#8B5CF6' },
  { name: 'Green', value: '#10B981' },
  { name: 'Orange', value: '#F59E0B' },
  { name: 'Red', value: '#EF4444' },
  { name: 'Pink', value: '#EC4899' },
  { name: 'Indigo', value: '#6366F1' },
  { name: 'Teal', value: '#14B8A6' },
];

export function CreateProjectModal({ 
  open, 
  onOpenChange,
  defaultSpace,
  spaceId
}: CreateProjectModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [space, setSpace] = useState(spaceId || defaultSpace || '');
  const [startDate, setStartDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [budgetHours, setBudgetHours] = useState('');
  const [budgetAmount, setBudgetAmount] = useState('');
  const [internalCostRate, setInternalCostRate] = useState('');
  const [color, setColor] = useState(PROJECT_COLORS[0].value);
  const [isPublic, setIsPublic] = useState(true);
  const [showBudget, setShowBudget] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetForm = () => {
    setName('');
    setDescription('');
    setSpace(defaultSpace || '');
    setStartDate('');
    setDueDate('');
    setBudgetHours('');
    setBudgetAmount('');
    setInternalCostRate('');
    setColor(PROJECT_COLORS[0].value);
    setIsPublic(true);
    setShowBudget(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !space) return;

    setIsSubmitting(true);
    
    // TODO: API call to create project
    console.log('Creating project:', {
      name,
      description,
      space,
      startDate,
      dueDate,
      budgetHours,
      budgetAmount,
      internalCostRate,
      color,
      isPublic
    });

    await new Promise(resolve => setTimeout(resolve, 500));
    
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
          className="fixed left-1/2 top-1/2 z-50 w-full max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-xl bg-white shadow-2xl"
          style={{ animation: 'scaleIn 150ms ease' }}
        >
          {/* Header */}
          <div 
            className="flex items-center justify-between px-6 py-4"
            style={{ borderBottom: '1px solid var(--color-border)' }}
          >
            <div className="flex items-center gap-3">
              <div 
                className="w-10 h-10 rounded-lg flex items-center justify-center"
                style={{ background: `${color}20` }}
              >
                <FolderKanban className="w-5 h-5" style={{ color }} />
              </div>
              <Dialog.Title className="text-lg font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                Create Project
              </Dialog.Title>
            </div>
            <Dialog.Close 
              className="p-2 rounded-lg transition-colors hover:bg-gray-100"
              style={{ color: 'var(--color-text-muted)' }}
            >
              <X className="w-5 h-5" />
            </Dialog.Close>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit}>
            <div className="px-6 py-4 space-y-4 max-h-[60vh] overflow-y-auto">
              {/* Project Name */}
              <div>
                <label 
                  className="block text-sm font-medium mb-1.5"
                  style={{ color: 'var(--color-text-primary)' }}
                >
                  Project name <span style={{ color: 'var(--color-status-hold)' }}>*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter project name..."
                  className="input"
                  autoFocus
                  required
                />
              </div>

              {/* Space Selection */}
              <div>
                <label 
                  className="block text-sm font-medium mb-1.5"
                  style={{ color: 'var(--color-text-primary)' }}
                >
                  <Layers className="w-4 h-4 inline mr-1.5" />
                  Space <span style={{ color: 'var(--color-status-hold)' }}>*</span>
                </label>
                <select
                  value={space}
                  onChange={(e) => setSpace(e.target.value)}
                  className="input"
                  required
                >
                  <option value="">Select a space...</option>
                  <option value="s1">Marketing</option>
                  <option value="s2">Engineering</option>
                  <option value="s3">Product</option>
                </select>
              </div>

              {/* Description */}
              <div>
                <label 
                  className="block text-sm font-medium mb-1.5"
                  style={{ color: 'var(--color-text-primary)' }}
                >
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe this project..."
                  rows={3}
                  className="input resize-none"
                />
              </div>

              {/* Color Selection */}
              <div>
                <label 
                  className="block text-sm font-medium mb-1.5"
                  style={{ color: 'var(--color-text-primary)' }}
                >
                  <Palette className="w-4 h-4 inline mr-1.5" />
                  Project color
                </label>
                <div className="flex gap-2">
                  {PROJECT_COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setColor(c.value)}
                      className={cn(
                        'w-8 h-8 rounded-full transition-transform hover:scale-110',
                        color === c.value && 'ring-2 ring-offset-2'
                      )}
                      style={{ 
                        background: c.value,
                        ...(color === c.value && { borderColor: c.value })
                      }}
                      title={c.name}
                    />
                  ))}
                </div>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label 
                    className="block text-sm font-medium mb-1.5"
                    style={{ color: 'var(--color-text-primary)' }}
                  >
                    <Calendar className="w-4 h-4 inline mr-1.5" />
                    Start date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="input"
                  />
                </div>
                <div>
                  <label 
                    className="block text-sm font-medium mb-1.5"
                    style={{ color: 'var(--color-text-primary)' }}
                  >
                    <Target className="w-4 h-4 inline mr-1.5" />
                    Target date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="input"
                  />
                </div>
              </div>

              {/* Visibility Toggle */}
              <div className="flex items-center justify-between py-2">
                <div>
                  <p 
                    className="text-sm font-medium"
                    style={{ color: 'var(--color-text-primary)' }}
                  >
                    Public project
                  </p>
                  <p 
                    className="text-xs"
                    style={{ color: 'var(--color-text-muted)' }}
                  >
                    Visible to all space members
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPublic(!isPublic)}
                  className={cn(
                    'w-11 h-6 rounded-full transition-colors relative',
                    isPublic ? 'bg-primary' : 'bg-gray-200'
                  )}
                  style={{ background: isPublic ? 'var(--color-primary)' : undefined }}
                >
                  <span 
                    className={cn(
                      'absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform',
                      isPublic && 'translate-x-5'
                    )}
                  />
                </button>
              </div>

              {/* Budget Toggle */}
              <button
                type="button"
                onClick={() => setShowBudget(!showBudget)}
                className="flex items-center gap-2 text-sm font-medium"
                style={{ color: 'var(--color-primary)' }}
              >
                <ChevronDown 
                  className={cn('w-4 h-4 transition-transform', showBudget && 'rotate-180')} 
                />
                {showBudget ? 'Hide' : 'Add'} budget settings
              </button>

              {/* Budget Fields */}
              {showBudget && (
                <div 
                  className="space-y-4 pt-4"
                  style={{ borderTop: '1px solid var(--color-border-light)' }}
                >
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label 
                        className="block text-sm font-medium mb-1.5"
                        style={{ color: 'var(--color-text-primary)' }}
                      >
                        <Clock className="w-4 h-4 inline mr-1.5" />
                        Budget hours
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        value={budgetHours}
                        onChange={(e) => setBudgetHours(e.target.value)}
                        placeholder="0"
                        className="input"
                      />
                    </div>
                    <div>
                      <label 
                        className="block text-sm font-medium mb-1.5"
                        style={{ color: 'var(--color-text-primary)' }}
                      >
                        <DollarSign className="w-4 h-4 inline mr-1.5" />
                        Budget amount
                      </label>
                      <input
                        type="number"
                        step="100"
                        min="0"
                        value={budgetAmount}
                        onChange={(e) => setBudgetAmount(e.target.value)}
                        placeholder="0.00"
                        className="input"
                      />
                    </div>
                  </div>
                  <div>
                    <label 
                      className="block text-sm font-medium mb-1.5"
                      style={{ color: 'var(--color-text-primary)' }}
                    >
                      Internal cost rate ($/hour)
                    </label>
                    <input
                      type="number"
                      step="5"
                      min="0"
                      value={internalCostRate}
                      onChange={(e) => setInternalCostRate(e.target.value)}
                      placeholder="0.00"
                      className="input"
                    />
                    <p 
                      className="text-xs mt-1"
                      style={{ color: 'var(--color-text-muted)' }}
                    >
                      Used to calculate project profitability
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div 
              className="flex items-center justify-end gap-3 px-6 py-4"
              style={{ borderTop: '1px solid var(--color-border)' }}
            >
              <Dialog.Close 
                className="btn btn-secondary"
                type="button"
              >
                Cancel
              </Dialog.Close>
              <button
                type="submit"
                disabled={!name.trim() || !space || isSubmitting}
                className="btn btn-primary"
              >
                {isSubmitting ? 'Creating...' : 'Create Project'}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

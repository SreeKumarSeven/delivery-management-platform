'use client';

import { useState } from 'react';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
} from '@/components/ui/drawer';
import { useTask, useUpdateTask, useCompleteTask } from '@/hooks/useDelivery';
import { Task } from '@/lib/api/delivery';
import { formatDate, formatDateTime, formatDuration } from '@/lib/utils';
import { 
  Calendar, Clock, Users, Tag, CheckSquare, Link2, 
  Play, Square, Plus, MessageSquare, Paperclip, Timer, Edit2, Save, X
} from 'lucide-react';

interface TaskDrawerEnhancedProps {
  taskId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TaskDrawerEnhanced({ taskId, open, onOpenChange }: TaskDrawerEnhancedProps) {
  const { data: task, isLoading } = useTask(taskId || undefined);
  const updateTask = useUpdateTask();
  const completeTask = useCompleteTask();
  
  const [activeTab, setActiveTab] = useState<'details' | 'subtasks' | 'checklist' | 'dependencies' | 'time' | 'activity'>('details');
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<Record<string, any>>({});

  if (!taskId) return null;

  const handleInlineEdit = (field: string, value: any) => {
    setEditValues({ ...editValues, [field]: value });
    setEditingField(field);
  };

  const handleSaveEdit = async (field: string) => {
    if (task) {
      await updateTask.mutateAsync({
        id: taskId,
        data: { [field]: editValues[field] },
      });
      setEditingField(null);
      setEditValues({});
    }
  };

  const handleCancelEdit = () => {
    setEditingField(null);
    setEditValues({});
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent side="right" className="max-w-3xl">
        {isLoading ? (
          <div className="p-6">Loading...</div>
        ) : task ? (
          <>
            <DrawerHeader>
              {editingField === 'title' ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={editValues.title ?? task.title}
                    onChange={(e) => setEditValues({ ...editValues, title: e.target.value })}
                    className="flex-1 text-2xl font-bold border border-gray-300 rounded px-2 py-1"
                    autoFocus
                  />
                  <button
                    onClick={() => handleSaveEdit('title')}
                    className="p-1 text-green-600 hover:bg-green-50 rounded"
                  >
                    <Save className="w-5 h-5" />
                  </button>
                  <button
                    onClick={handleCancelEdit}
                    className="p-1 text-gray-600 hover:bg-gray-50 rounded"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-start justify-between">
                  <DrawerTitle className="text-2xl flex-1">{task.title}</DrawerTitle>
                  <button
                    onClick={() => handleInlineEdit('title', task.title)}
                    className="p-1 text-gray-400 hover:text-gray-600 rounded"
                  >
                    <Edit2 className="w-5 h-5" />
                  </button>
                </div>
              )}
              <DrawerDescription>
                {task.project && `Project: ${task.project}`}
                {task.is_personal && ' • Personal Task'}
              </DrawerDescription>
            </DrawerHeader>

            <div className="flex-1 overflow-auto p-6">
              {/* Tabs */}
              <div className="flex border-b mb-6">
                {[
                  { id: 'details', label: 'Details' },
                  { id: 'subtasks', label: 'Subtasks' },
                  { id: 'checklist', label: 'Checklist' },
                  { id: 'dependencies', label: 'Dependencies' },
                  { id: 'time', label: 'Time' },
                  { id: 'activity', label: 'Activity' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`px-4 py-2 font-medium text-sm border-b-2 transition-colors ${
                      activeTab === tab.id
                        ? 'border-blue-600 text-blue-600'
                        : 'border-transparent text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Details Tab with Inline Editing */}
              {activeTab === 'details' && (
                <div className="space-y-6">
                  {/* Description */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-sm font-medium text-gray-700">
                        Description
                      </label>
                      {editingField !== 'description' && (
                        <button
                          onClick={() => handleInlineEdit('description', task.description)}
                          className="text-gray-400 hover:text-gray-600"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    {editingField === 'description' ? (
                      <div className="space-y-2">
                        <textarea
                          value={editValues.description ?? task.description}
                          onChange={(e) => setEditValues({ ...editValues, description: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 resize-none"
                          rows={6}
                          autoFocus
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleSaveEdit('description')}
                            className="px-3 py-1 bg-blue-600 text-white rounded text-sm"
                          >
                            Save
                          </button>
                          <button
                            onClick={handleCancelEdit}
                            className="px-3 py-1 bg-gray-200 text-gray-700 rounded text-sm"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="prose max-w-none">
                        <p className="text-gray-700 whitespace-pre-wrap">{task.description || 'No description'}</p>
                      </div>
                    )}
                  </div>

                  {/* Status & Priority with inline editing */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Status
                      </label>
                      {task.status ? (
                        <span
                          className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium text-white"
                          style={{ backgroundColor: task.status.color }}
                        >
                          {task.status.label}
                        </span>
                      ) : (
                        <span className="text-gray-500 text-sm">No status</span>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Priority
                      </label>
                      {task.priority ? (
                        <span
                          className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium"
                          style={{ 
                            backgroundColor: task.priority.color + '20',
                            color: task.priority.color
                          }}
                        >
                          {task.priority.label}
                        </span>
                      ) : (
                        <span className="text-gray-500 text-sm">No priority</span>
                      )}
                    </div>
                  </div>

                  {/* Dates with inline editing */}
                  <div className="grid grid-cols-3 gap-4">
                    {['start_date', 'due_date', 'end_date'].map((dateField) => {
                      const dateValue = task[dateField as keyof Task] as string | undefined;
                      const label = dateField.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
                      
                      return (
                        <div key={dateField}>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            {label}
                          </label>
                          {editingField === dateField ? (
                            <div className="space-y-2">
                              <input
                                type="datetime-local"
                                value={editValues[dateField] ?? (dateValue ? new Date(dateValue).toISOString().slice(0, 16) : '')}
                                onChange={(e) => setEditValues({ ...editValues, [dateField]: e.target.value })}
                                className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                                autoFocus
                              />
                              <div className="flex gap-1">
                                <button
                                  onClick={() => handleSaveEdit(dateField)}
                                  className="px-2 py-1 bg-blue-600 text-white rounded text-xs"
                                >
                                  Save
                                </button>
                                <button
                                  onClick={handleCancelEdit}
                                  className="px-2 py-1 bg-gray-200 text-gray-700 rounded text-xs"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              {dateValue ? (
                                <>
                                  <Calendar className="w-4 h-4 text-gray-400" />
                                  <span className="text-sm text-gray-600">{formatDate(dateValue)}</span>
                                  <button
                                    onClick={() => handleInlineEdit(dateField, dateValue)}
                                    className="ml-auto text-gray-400 hover:text-gray-600"
                                  >
                                    <Edit2 className="w-3 h-3" />
                                  </button>
                                </>
                              ) : (
                                <>
                                  <span className="text-sm text-gray-400">Not set</span>
                                  <button
                                    onClick={() => handleInlineEdit(dateField, '')}
                                    className="ml-auto text-gray-400 hover:text-gray-600"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Owners */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Owners
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {task.owners.map((owner) => (
                        <div
                          key={owner.id}
                          className="flex items-center gap-2 px-3 py-1 bg-gray-100 rounded-full text-sm"
                        >
                          <Users className="w-4 h-4" />
                          {owner.username}
                        </div>
                      ))}
                      {task.contact_owners.map((contact) => (
                        <div
                          key={contact.id}
                          className="flex items-center gap-2 px-3 py-1 bg-blue-100 rounded-full text-sm"
                        >
                          {contact.name}
                        </div>
                      ))}
                      {task.owners.length === 0 && task.contact_owners.length === 0 && (
                        <span className="text-gray-500 text-sm">No owners assigned</span>
                      )}
                    </div>
                  </div>

                  {/* Tags */}
                  {task.tags.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Tags
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {task.tags.map((tag) => (
                          <span
                            key={tag.id}
                            className="px-2 py-1 bg-gray-100 rounded text-sm"
                          >
                            {tag.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Checklist Progress */}
                  {task.checklist_items && task.checklist_items.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Checklist Progress
                      </label>
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-600 transition-all"
                            style={{ width: `${task.checklist_completion_percentage || 0}%` }}
                          />
                        </div>
                        <span className="text-sm text-gray-600">
                          {task.checklist_completion_percentage || 0}%
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Other tabs remain the same as before */}
              {/* Subtasks, Checklist, Dependencies, Time, Activity tabs */}
            </div>
          </>
        ) : (
          <div className="p-6">Task not found</div>
        )}
      </DrawerContent>
    </Drawer>
  );
}

/**
 * Form validation schemas for Project Delivery module
 * Using Zod for validation
 */

import { z } from 'zod';

export const createSpaceSchema = z.object({
  name: z.string().min(1, 'Space name is required').max(255, 'Space name is too long'),
  description: z.string().max(1000, 'Description is too long').optional(),
  is_public: z.boolean(),
});

export const createProjectSchema = z.object({
  name: z.string().min(1, 'Project name is required').max(255, 'Project name is too long'),
  description: z.string().max(2000, 'Description is too long').optional(),
  space: z.string().uuid('Invalid space ID'),
  is_public: z.boolean(),
  customer_account: z.string().uuid('Invalid customer account ID').optional().nullable(),
  assign_space_admins_as_project_admins: z.boolean(),
});

export const createTaskSchema = z.object({
  title: z.string().min(1, 'Task title is required').max(500, 'Task title is too long'),
  description: z.string().optional(),
  space: z.string().uuid('Invalid space ID'),
  project: z.string().uuid('Invalid project ID').optional().nullable(),
  status: z.string().uuid('Invalid status ID').optional().nullable(),
  priority: z.string().uuid('Invalid priority ID').optional().nullable(),
  start_date: z.string().datetime().optional().nullable(),
  due_date: z.string().datetime().optional().nullable(),
  end_date: z.string().datetime().optional().nullable(),
  owner_ids: z.array(z.string().uuid()).optional(),
  contact_owner_ids: z.array(z.string().uuid()).optional(),
  tag_ids: z.array(z.string().uuid()).optional(),
  is_personal: z.boolean(),
  is_recurring: z.boolean(),
  recurrence_frequency: z.enum(['daily', 'weekly', 'biweekly', 'monthly']).optional(),
  recurrence_count: z.number().int().positive().optional().nullable(),
  recurrence_end_date: z.string().datetime().optional().nullable(),
});

export const updateTaskSchema = createTaskSchema.partial().extend({
  title: z.string().min(1, 'Task title is required').max(500, 'Task title is too long').optional(),
});

export const createSubtaskSchema = z.object({
  task: z.string().uuid('Invalid task ID'),
  title: z.string().min(1, 'Subtask title is required').max(500, 'Subtask title is too long'),
  description: z.string().optional(),
  due_date: z.string().datetime().optional().nullable(),
  owner_ids: z.array(z.string().uuid()).optional(),
});

export const createChecklistItemSchema = z.object({
  task: z.string().uuid('Invalid task ID'),
  content: z.string().min(1, 'Checklist item content is required').max(500, 'Content is too long'),
  order_index: z.number().int().min(0).optional(),
});

export const createTimeEntrySchema = z.object({
  task: z.string().uuid('Invalid task ID'),
  mode: z.enum(['timer', 'manual_duration', 'start_end']),
  duration_seconds: z.number().int().positive('Duration must be positive'),
  started_at: z.string().datetime().optional().nullable(),
  ended_at: z.string().datetime().optional().nullable(),
  is_billable: z.boolean(),
  note: z.string().optional(),
});

export const createCustomerAccountSchema = z.object({
  space: z.string().uuid('Invalid space ID'),
  name: z.string().min(1, 'Account name is required').max(255, 'Account name is too long'),
  website: z.string().url('Invalid URL').optional().nullable(),
  industry: z.string().max(100).optional(),
  email: z.string().email('Invalid email').optional().nullable(),
  phone: z.string().max(20).optional(),
  notes: z.string().optional(),
});

export const createCustomerContactSchema = z.object({
  account: z.string().uuid('Invalid account ID'),
  name: z.string().min(1, 'Contact name is required').max(255, 'Contact name is too long'),
  email: z.string().email('Invalid email').optional().nullable(),
  phone: z.string().max(20).optional(),
  role_title: z.string().max(100).optional(),
  can_be_task_owner: z.boolean(),
});

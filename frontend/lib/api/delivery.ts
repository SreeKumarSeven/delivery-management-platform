/**
 * API client for Project Delivery module
 * Base URL: /api/delivery/
 */

import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';
const DELIVERY_API_BASE = `${API_BASE_URL}/api/delivery`;

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: DELIVERY_API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Add auth token interceptor if needed
apiClient.interceptors.request.use((config) => {
  // Add auth token from cookies/localStorage if available
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ==================== Types ====================

export interface Space {
  id: string;
  organization_id?: string;
  name: string;
  description: string;
  is_public: boolean;
  dashboard_config: Record<string, any>;
  created_by?: {
    id: string;
    username: string;
    email: string;
  };
  created_at: string;
  updated_at: string;
  member_count?: number;
}

export interface Project {
  id: string;
  space: string;
  name: string;
  description: string;
  is_public: boolean;
  status: 'active' | 'completed' | 'archived';
  priority?: string;
  due_date?: string;
  customer_account?: CustomerAccount;
  assign_space_admins_as_project_admins: boolean;
  dashboard_config: Record<string, any>;
  created_by?: {
    id: string;
    username: string;
  };
  created_at: string;
  updated_at: string;
  task_statuses?: ProjectTaskStatus[];
  task_count?: number;
  completed_task_count?: number;
  progress_percentage?: number;
}

export interface ProjectTaskStatus {
  id: string;
  project: string;
  key: string;
  label: string;
  color: string;
  order_index: number;
  is_done: boolean;
  task_count?: number;
}

export interface Task {
  id: string;
  space: string;
  project?: string;
  title: string;
  description: string;
  status?: ProjectTaskStatus;
  priority?: TaskPriority;
  start_date?: string;
  due_date?: string;
  end_date?: string;
  completed_at?: string;
  owners: Array<{ id: string; username: string; email: string }>;
  contact_owners: Array<{ id: string; name: string; email: string }>;
  tags: TaskTag[];
  is_personal: boolean;
  is_recurring: boolean;
  recurrence_frequency?: 'daily' | 'weekly' | 'biweekly' | 'monthly';
  recurrence_count?: number;
  recurrence_end_date?: string;
  recurrence_settings: Record<string, any>;
  created_by: { id: string; username: string };
  created_at: string;
  updated_at: string;
  deleted_at?: string;
  subtasks?: Subtask[];
  checklist_items?: ChecklistItem[];
  dependencies?: TaskDependency[];
  comments?: TaskComment[];
  attachments?: TaskAttachment[];
  custom_field_values?: TaskCustomFieldValue[];
  is_overdue?: boolean;
  is_blocked?: boolean;
  checklist_completion_percentage?: number;
}

export interface Subtask {
  id: string;
  task: string;
  title: string;
  description: string;
  owners: Array<{ id: string; username: string }>;
  due_date?: string;
  status: 'open' | 'completed';
  completed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface ChecklistItem {
  id: string;
  task: string;
  content: string;
  is_completed: boolean;
  completed_at?: string;
  order_index: number;
  created_at: string;
  updated_at: string;
}

export interface TaskDependency {
  id: string;
  task: string;
  depends_on: string;
  depends_on_title?: string;
  depends_on_status?: string;
  type: 'blocked_by' | 'blocking';
  created_at: string;
}

export interface TaskPriority {
  id: string;
  space: string;
  key: string;
  label: string;
  color: string;
  order_index: number;
}

export interface TaskTag {
  id: string;
  space: string;
  name: string;
  color?: string;
  task_count?: number;
}


export interface TaskComment {
  id: string;
  task: string;
  author: { id: string; username: string; email: string };
  content: string;
  mentions?: string[];
  created_at: string;
  updated_at: string;
}

export interface TaskAttachment {
  id: string;
  task: string;
  file: string;
  filename: string;
  uploaded_by: { id: string; username: string };
  created_at: string;
}

export interface TaskCustomFieldValue {
  id: string;
  task: string;
  space_custom_field?: string;
  project_custom_field?: string;
  field_definition?: {
    id: string;
    name: string;
    key: string;
    field_type: string;
  };
  value: any;
  created_at: string;
  updated_at: string;
}

export interface CustomerAccount {
  id: string;
  space: string;
  name: string;
  website?: string;
  industry?: string;
  notes?: string;
  email?: string;
  phone?: string;
  contacts?: CustomerContact[];
  linked_projects_count?: number;
  created_at: string;
  updated_at: string;
}

export interface CustomerContact {
  id: string;
  account: string;
  name: string;
  email?: string;
  phone?: string;
  role_title?: string;
  can_be_task_owner: boolean;
  created_at: string;
  updated_at: string;
}

export interface TimeEntry {
  id: string;
  task: string;
  task_title?: string;
  user: { id: string; username: string };
  mode: 'timer' | 'manual_duration' | 'start_end';
  duration_seconds: number;
  duration_hours?: number;
  started_at?: string;
  ended_at?: string;
  is_billable: boolean;
  note?: string;
  space: string;
  project?: string;
  created_at: string;
  updated_at: string;
}

export interface InboxItem {
  id: string;
  user: string;
  type: 'mention' | 'notification' | 'reminder';
  task?: string;
  task_title?: string;
  title: string;
  body: string;
  is_read: boolean;
  read_at?: string;
  created_at: string;
}

export interface SavedListView {
  id: string;
  user: string;
  space?: string;
  name: string;
  filters: Record<string, unknown>;
  sort_config: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface GoogleCalendarIntegration {
  id: string;
  user: string;
  is_enabled: boolean;
  is_connected?: boolean;
  calendar_id?: string;
  sync_tasks?: boolean;
  sync_events?: boolean;
  sync_owned_tasks_only?: boolean;
  include_completed_tasks?: boolean;
  sync_tasks_without_due_date?: boolean;
  last_synced_at?: string;
  last_sync_at?: string;
  last_sync_status?: string;
}

// ==================== API Functions ====================

// Spaces
export const spacesApi = {
  list: () => apiClient.get<Space[]>('/spaces/'),
  get: (id: string) => apiClient.get<Space>(`/spaces/${id}/`),
  create: (data: Partial<Space>) => apiClient.post<Space>('/spaces/', data),
  update: (id: string, data: Partial<Space>) => apiClient.patch<Space>(`/spaces/${id}/`, data),
  delete: (id: string) => apiClient.delete(`/spaces/${id}/`),
  browseAll: () => apiClient.get<{ available: Space[]; joined: Space[] }>('/spaces/browse_all/'),
  dashboard: (id: string) => apiClient.get(`/spaces/${id}/dashboard/`),
};

// Projects
export const projectsApi = {
  list: (params?: Record<string, any>) => apiClient.get<Project[]>('/projects/', { params }),
  get: (id: string) => apiClient.get<Project>(`/projects/${id}/`),
  create: (data: Partial<Project>) => apiClient.post<Project>('/projects/', data),
  update: (id: string, data: Partial<Project>) => apiClient.patch<Project>(`/projects/${id}/`, data),
  delete: (id: string) => apiClient.delete(`/projects/${id}/`),
  duplicate: (id: string, options: Record<string, any>) => apiClient.post<Project>(`/projects/${id}/duplicate/`, { options }),
  dashboard: (id: string) => apiClient.get(`/projects/${id}/dashboard/`),
};

// Project Task Statuses
export const projectTaskStatusesApi = {
  list: (projectId: string) => apiClient.get<ProjectTaskStatus[]>(`/project-task-statuses/?project=${projectId}`),
  create: (data: Partial<ProjectTaskStatus>) => apiClient.post<ProjectTaskStatus>('/project-task-statuses/', data),
  update: (id: string, data: Partial<ProjectTaskStatus>) => apiClient.patch<ProjectTaskStatus>(`/project-task-statuses/${id}/`, data),
  delete: (id: string, reassignToStatusId?: string) => apiClient.delete(`/project-task-statuses/${id}/`, { data: { reassign_to_status_id: reassignToStatusId } }),
  reorder: (id: string, orderIndex: number) => apiClient.post(`/project-task-statuses/${id}/reorder/`, { order_index: orderIndex }),
};

// Tasks
export const tasksApi = {
  list: (params?: Record<string, any>) => apiClient.get<Task[]>('/tasks/', { params }),
  get: (id: string) => apiClient.get<Task>(`/tasks/${id}/`),
  create: (data: Partial<Task>) => apiClient.post<Task>('/tasks/', data),
  update: (id: string, data: Partial<Task>) => apiClient.patch<Task>(`/tasks/${id}/`, data),
  delete: (id: string) => apiClient.delete(`/tasks/${id}/`),
  duplicate: (id: string, options: Record<string, any>) => apiClient.post<Task>(`/tasks/${id}/duplicate/`, { options }),
  move: (id: string, newProjectId?: string, newSpaceId?: string, newStatusId?: string) =>
    apiClient.post<Task>(`/tasks/${id}/move/`, { new_project_id: newProjectId, new_space_id: newSpaceId, new_status_id: newStatusId }),
  complete: (id: string, statusId: string) => apiClient.post<Task>(`/tasks/${id}/complete/`, { status_id: statusId }),
  personal: () => apiClient.get<Task[]>('/tasks/personal/'),
};

// Subtasks
export const subtasksApi = {
  list: (taskId: string) => apiClient.get<Subtask[]>(`/subtasks/?task=${taskId}`),
  create: (data: Partial<Subtask>) => apiClient.post<Subtask>('/subtasks/', data),
  update: (id: string, data: Partial<Subtask>) => apiClient.patch<Subtask>(`/subtasks/${id}/`, data),
  delete: (id: string) => apiClient.delete(`/subtasks/${id}/`),
};

// Checklist Items
export const checklistItemsApi = {
  list: (taskId: string) => apiClient.get<ChecklistItem[]>(`/checklist-items/?task=${taskId}`),
  create: (data: Partial<ChecklistItem>) => apiClient.post<ChecklistItem>('/checklist-items/', data),
  update: (id: string, data: Partial<ChecklistItem>) => apiClient.patch<ChecklistItem>(`/checklist-items/${id}/`, data),
  delete: (id: string) => apiClient.delete(`/checklist-items/${id}/`),
};

// Time Entries
export const timeEntriesApi = {
  list: (params?: Record<string, any>) => apiClient.get<TimeEntry[]>('/time-entries/', { params }),
  create: (data: Partial<TimeEntry>) => apiClient.post<TimeEntry>('/time-entries/', data),
  startTimer: (taskId: string) => apiClient.post<TimeEntry>('/time-entries/start_timer/', { task_id: taskId }),
  stopTimer: () => apiClient.post<TimeEntry>('/time-entries/stop_timer/'),
  getActiveTimer: () => apiClient.get<TimeEntry | null>('/time-entries/active_timer/'),
  summary: (params?: Record<string, any>) => apiClient.get('/time-entries/summary/', { params }),
};

// Customers
export const customersApi = {
  accounts: {
    list: (spaceId: string) => apiClient.get<CustomerAccount[]>(`/customer-accounts/?space=${spaceId}`),
    get: (id: string) => apiClient.get<CustomerAccount>(`/customer-accounts/${id}/`),
    create: (data: Partial<CustomerAccount>) => apiClient.post<CustomerAccount>('/customer-accounts/', data),
    update: (id: string, data: Partial<CustomerAccount>) => apiClient.patch<CustomerAccount>(`/customer-accounts/${id}/`, data),
    delete: (id: string) => apiClient.delete(`/customer-accounts/${id}/`),
  },
  contacts: {
    list: (accountId: string) => apiClient.get<CustomerContact[]>(`/customer-contacts/?account=${accountId}`),
    create: (data: Partial<CustomerContact>) => apiClient.post<CustomerContact>('/customer-contacts/', data),
    update: (id: string, data: Partial<CustomerContact>) => apiClient.patch<CustomerContact>(`/customer-contacts/${id}/`, data),
    delete: (id: string) => apiClient.delete(`/customer-contacts/${id}/`),
  },
};

// Inbox
export const inboxApi = {
  list: (params?: Record<string, any>) => apiClient.get<InboxItem[]>('/inbox-items/', { params }),
  markRead: (id: string) => apiClient.post(`/inbox-items/${id}/mark_read/`),
  markAllRead: () => apiClient.post('/inbox-items/mark_all_read/'),
};

// Tags & Priorities
export const tagsApi = {
  list: (spaceId: string) => apiClient.get<TaskTag[]>(`/task-tags/?space=${spaceId}`),
  create: (data: Partial<TaskTag>) => apiClient.post<TaskTag>('/task-tags/', data),
  delete: (id: string) => apiClient.delete(`/task-tags/${id}/`),
};

export const prioritiesApi = {
  list: (spaceId: string) => apiClient.get<TaskPriority[]>(`/task-priorities/?space=${spaceId}`),
  create: (data: Partial<TaskPriority>) => apiClient.post<TaskPriority>('/task-priorities/', data),
  update: (id: string, data: Partial<TaskPriority>) => apiClient.patch<TaskPriority>(`/task-priorities/${id}/`, data),
};

// Files
export const filesApi = {
  list: (params?: Record<string, any>) => apiClient.get<File[]>('/files/', { params }),
  get: (id: string) => apiClient.get<File>(`/files/${id}/`),
  create: (data: FormData) => apiClient.post<File>('/files/', data, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  delete: (id: string) => apiClient.delete(`/files/${id}/`),
};

// Google Calendar
export const googleCalendarIntegrationsApi = {
  get: () => apiClient.get<GoogleCalendarIntegration>('/google-calendar-integrations/'),
  update: (data: Partial<GoogleCalendarIntegration>) => apiClient.patch<GoogleCalendarIntegration>('/google-calendar-integrations/', data),
  sync: () => apiClient.post('/google-calendar-integrations/sync/'),
};

export default apiClient;

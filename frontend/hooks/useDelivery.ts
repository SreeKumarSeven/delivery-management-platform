/**
 * React Query hooks for Project Delivery module
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  spacesApi, projectsApi, tasksApi, subtasksApi, checklistItemsApi,
  timeEntriesApi, customersApi, inboxApi, tagsApi, prioritiesApi,
  projectTaskStatusesApi,
  type Space, type Project, type Task, type TimeEntry, type InboxItem,
} from '@/lib/api/delivery';
import { toast } from 'sonner';

// ==================== Spaces ====================

export const useSpaces = () => {
  return useQuery({
    queryKey: ['delivery', 'spaces'],
    queryFn: async () => {
      const response = await spacesApi.list();
      return response.data;
    },
  });
};

export const useSpace = (id: string | undefined) => {
  return useQuery({
    queryKey: ['delivery', 'spaces', id],
    queryFn: async () => {
      if (!id) return null;
      const response = await spacesApi.get(id);
      return response.data;
    },
    enabled: !!id,
  });
};

export const useCreateSpace = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Space>) => spacesApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery', 'spaces'] });
      toast.success('Space created successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Failed to create space');
    },
  });
};

export const useSpaceDashboard = (id: string | undefined) => {
  return useQuery({
    queryKey: ['delivery', 'spaces', id, 'dashboard'],
    queryFn: async () => {
      if (!id) return null;
      const response = await spacesApi.dashboard(id);
      return response.data;
    },
    enabled: !!id,
  });
};

// ==================== Projects ====================

export const useProjects = (spaceId?: string) => {
  return useQuery({
    queryKey: ['delivery', 'projects', spaceId],
    queryFn: async () => {
      const params = spaceId ? { space: spaceId } : {};
      const response = await projectsApi.list(params);
      return response.data;
    },
  });
};

export const useProject = (id: string | undefined) => {
  return useQuery({
    queryKey: ['delivery', 'projects', id],
    queryFn: async () => {
      if (!id) return null;
      const response = await projectsApi.get(id);
      return response.data;
    },
    enabled: !!id,
  });
};

export const useCreateProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Project>) => projectsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery', 'projects'] });
      toast.success('Project created successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Failed to create project');
    },
  });
};

export const useProjectDashboard = (id: string | undefined) => {
  return useQuery({
    queryKey: ['delivery', 'projects', id, 'dashboard'],
    queryFn: async () => {
      if (!id) return null;
      const response = await projectsApi.dashboard(id);
      return response.data;
    },
    enabled: !!id,
  });
};

// ==================== Tasks ====================

export const useTasks = (filters?: Record<string, any>) => {
  return useQuery({
    queryKey: ['delivery', 'tasks', filters],
    queryFn: async () => {
      const response = await tasksApi.list(filters);
      return response.data;
    },
  });
};

export const useTask = (id: string | undefined) => {
  return useQuery({
    queryKey: ['delivery', 'tasks', id],
    queryFn: async () => {
      if (!id) return null;
      const response = await tasksApi.get(id);
      return response.data;
    },
    enabled: !!id,
  });
};

export const useCreateTask = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Task>) => tasksApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery', 'tasks'] });
      toast.success('Task created successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Failed to create task');
    },
  });
};

export const useUpdateTask = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Task> }) => tasksApi.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['delivery', 'tasks'] });
      queryClient.invalidateQueries({ queryKey: ['delivery', 'tasks', variables.id] });
    },
  });
};

export const useCompleteTask = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, statusId }: { id: string; statusId: string }) => tasksApi.complete(id, statusId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['delivery', 'tasks'] });
      queryClient.invalidateQueries({ queryKey: ['delivery', 'tasks', variables.id] });
      toast.success('Task completed');
    },
    onError: (error: any) => {
      const message = error.response?.data?.detail || error.response?.data?.non_field_errors?.[0];
      toast.error(message || 'Failed to complete task. All checklist items must be completed first.');
    },
  });
};

export const useDuplicateTask = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, options }: { id: string; options: Record<string, any> }) => tasksApi.duplicate(id, options),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery', 'tasks'] });
      toast.success('Task duplicated successfully');
    },
  });
};

export const useMoveTask = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, newProjectId, newSpaceId, newStatusId }: {
      id: string;
      newProjectId?: string;
      newSpaceId?: string;
      newStatusId?: string;
    }) => tasksApi.move(id, newProjectId, newSpaceId, newStatusId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery', 'tasks'] });
      toast.success('Task moved successfully');
    },
  });
};

export const usePersonalTasks = () => {
  return useQuery({
    queryKey: ['delivery', 'tasks', 'personal'],
    queryFn: async () => {
      const response = await tasksApi.personal();
      return response.data;
    },
  });
};

// ==================== Time Tracking ====================

export const useTimeEntries = (filters?: Record<string, any>) => {
  return useQuery({
    queryKey: ['delivery', 'time-entries', filters],
    queryFn: async () => {
      const response = await timeEntriesApi.list(filters);
      return response.data;
    },
  });
};

export const useActiveTimer = () => {
  return useQuery({
    queryKey: ['delivery', 'time-entries', 'active'],
    queryFn: async () => {
      const response = await timeEntriesApi.getActiveTimer();
      return response.data;
    },
    refetchInterval: 1000, // Poll every second for active timer
  });
};

export const useStartTimer = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (taskId: string) => timeEntriesApi.startTimer(taskId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery', 'time-entries'] });
      toast.success('Timer started');
    },
  });
};

export const useStopTimer = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => timeEntriesApi.stopTimer(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery', 'time-entries'] });
      toast.success('Timer stopped');
    },
  });
};

// ==================== Inbox ====================

export const useInboxItems = (filters?: Record<string, any>) => {
  return useQuery({
    queryKey: ['delivery', 'inbox', filters],
    queryFn: async () => {
      const response = await inboxApi.list(filters);
      return response.data;
    },
  });
};

export const useMarkInboxRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => inboxApi.markRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery', 'inbox'] });
    },
  });
};

export const useMarkAllInboxRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => inboxApi.markAllRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery', 'inbox'] });
      toast.success('All items marked as read');
    },
  });
};

// ==================== Customers ====================

export const useCustomerAccounts = (spaceId: string | undefined) => {
  return useQuery({
    queryKey: ['delivery', 'customers', 'accounts', spaceId],
    queryFn: async () => {
      if (!spaceId) return [];
      const response = await customersApi.accounts.list(spaceId);
      return response.data;
    },
    enabled: !!spaceId,
  });
};

// ==================== Tags & Priorities ====================

export const useTaskTags = (spaceId: string | undefined) => {
  return useQuery({
    queryKey: ['delivery', 'tags', spaceId],
    queryFn: async () => {
      if (!spaceId) return [];
      const response = await tagsApi.list(spaceId);
      return response.data;
    },
    enabled: !!spaceId,
  });
};

export const useTaskPriorities = (spaceId: string | undefined) => {
  return useQuery({
    queryKey: ['delivery', 'priorities', spaceId],
    queryFn: async () => {
      if (!spaceId) return [];
      const response = await prioritiesApi.list(spaceId);
      return response.data;
    },
    enabled: !!spaceId,
  });
};

// ==================== Project Task Statuses ====================

export const useProjectTaskStatuses = (projectId: string | undefined) => {
  return useQuery({
    queryKey: ['delivery', 'project-task-statuses', projectId],
    queryFn: async () => {
      if (!projectId) return [];
      const response = await projectTaskStatusesApi.list(projectId);
      return response.data;
    },
    enabled: !!projectId,
  });
};

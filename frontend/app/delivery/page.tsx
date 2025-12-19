'use client';

import { useState, useMemo } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  TrendingUp,
  Calendar,
  BarChart3,
  Plus,
  ChevronRight,
  ArrowUpRight,
  Repeat,
  Sun,
  ArrowUpDown,
  User,
  List,
  LayoutGrid
} from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { useTasks, useTimeEntries, usePersonalTasks } from '@/hooks/useDelivery';
import { Task } from '@/lib/api/delivery';
import { format, isPast, isToday, isTomorrow, addDays, startOfWeek, endOfWeek, startOfMonth, endOfMonth, subDays, subMonths } from 'date-fns';
import { CreateTaskModal } from '@/components/delivery/CreateTaskModal';

type TabType = 'my_activity' | 'personal_tasks';

interface StatCard {
  label: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  trend?: { value: number; positive: boolean };
  color: string;
  bgColor: string;
}

interface TaskItem {
  id: string;
  title: string;
  project?: string;
  status: 'open' | 'in_progress' | 'completed' | 'on_hold';
  due_date?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  is_overdue?: boolean;
}

export default function DeliveryHomePage() {
  const [activeTab, setActiveTab] = useState<TabType>('my_activity');
  const [period, setPeriod] = useState('this_month');
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [myTasksTab, setMyTasksTab] = useState<'upcoming' | 'overdue'>('upcoming');
  const [assignedTab, setAssignedTab] = useState<'pending' | 'overdue'>('pending');

  // Fetch real data from API
  const { data: allTasks = [] } = useTasks();
  const { data: assignedByMeTasks = [] } = useTasks({ assigned_by: 'me' }); // Tasks assigned by current user
  const { data: timeEntries = [] } = useTimeEntries();

  // Calculate date range based on period
  const dateRange = useMemo(() => {
    const now = new Date();
    switch (period) {
      case 'this_week':
        return { start: startOfWeek(now), end: endOfWeek(now) };
      case 'this_month':
        return { start: startOfMonth(now), end: endOfMonth(now) };
      case 'last_month':
        const lastMonth = subMonths(now, 1);
        return { start: startOfMonth(lastMonth), end: endOfMonth(lastMonth) };
      case 'last_30_days':
        return { start: subDays(now, 30), end: now };
      default:
        return { start: startOfMonth(now), end: endOfMonth(now) };
    }
  }, [period]);

  // Filter tasks by period
  const periodTasks = useMemo(() => {
    return allTasks.filter(task => {
      if (!task.due_date) return false;
      const taskDate = new Date(task.due_date);
      return taskDate >= dateRange.start && taskDate <= dateRange.end;
    });
  }, [allTasks, dateRange]);

  // Calculate stats dynamically - matching Astravue labels
  const stats: StatCard[] = useMemo(() => {
    const total = periodTasks.length;
    const completed = periodTasks.filter(t => t.status?.label?.toLowerCase() === 'completed' || t.status?.id === 'completed').length;
    const pending = periodTasks.filter(t => {
      const statusId = t.status?.id || '';
      const statusLabel = t.status?.label?.toLowerCase() || '';
      return (statusId !== 'completed' && statusLabel !== 'completed') || !t.status;
    }).length;

    const totalWithDueDate = periodTasks.filter(t => t.due_date).length;
    const onTime = periodTasks.filter(t => {
      if (!t.due_date) return false;
      const taskDate = new Date(t.due_date);
      return !isPast(taskDate) || t.status?.label?.toLowerCase() === 'completed';
    }).length;
    const onTimeRate = totalWithDueDate > 0 ? Math.round((onTime / totalWithDueDate) * 100) : 0;

    return [
      {
        label: 'Total Tasks',
        value: total,
        icon: Clock,
        color: 'var(--color-text-primary)',
        bgColor: 'var(--color-bg-muted)',
      },
      {
        label: 'Completed Tasks',
        value: completed,
        icon: CheckCircle2,
        color: 'var(--color-status-completed)',
        bgColor: 'var(--color-status-completed-bg)',
      },
      {
        label: 'Pending Tasks',
        value: pending,
        icon: Clock,
        color: 'var(--color-status-progress)',
        bgColor: 'var(--color-status-progress-bg)',
      },
      {
        label: 'On-Time Completion',
        value: `${onTimeRate}%`,
        icon: TrendingUp,
        color: onTimeRate >= 80 ? 'var(--color-status-completed)' : 'var(--color-status-hold)',
        bgColor: onTimeRate >= 80 ? 'var(--color-status-completed-bg)' : 'var(--color-status-hold-bg)',
      },
    ];
  }, [periodTasks]);

  // Get upcoming tasks (due in next 7 days)
  const upcomingTasks: TaskItem[] = useMemo(() => {
    const nextWeek = addDays(new Date(), 7);
    return allTasks
      .filter(task => {
        if (!task.due_date) return false;
        const taskDate = new Date(task.due_date);
        return taskDate >= new Date() && taskDate <= nextWeek && task.status?.label?.toLowerCase() !== 'completed';
      })
      .slice(0, 5)
      .map(task => ({
        id: task.id,
        title: task.title,
        project: undefined, // Project name not available without fetching projects
        status: (task.status?.id || 'open') as 'open' | 'in_progress' | 'completed' | 'on_hold',
        due_date: format(new Date(task.due_date!), isToday(new Date(task.due_date!)) ? "'Today'" : isTomorrow(new Date(task.due_date!)) ? "'Tomorrow'" : 'MMM d'),
        priority: (task.priority?.id || 'medium') as 'low' | 'medium' | 'high' | 'urgent',
      } as TaskItem));
  }, [allTasks]);

  // Get overdue tasks
  const overdueTasks: TaskItem[] = useMemo(() => {
    return allTasks
      .filter(task => {
        if (!task.due_date) return false;
        return isPast(new Date(task.due_date)) && task.status?.label?.toLowerCase() !== 'completed';
      })
      .slice(0, 5)
      .map(task => ({
        id: task.id,
        title: task.title,
        project: undefined, // Project name not available without fetching projects
        status: (task.status?.id || 'open') as 'open' | 'in_progress' | 'completed' | 'on_hold',
        due_date: format(new Date(task.due_date!), 'MMM d'),
        priority: (task.priority?.id || 'medium') as 'low' | 'medium' | 'high' | 'urgent',
        is_overdue: true,
      } as TaskItem));
  }, [allTasks]);

  // Get recurring tasks
  const recurringTasks: TaskItem[] = useMemo(() => {
    return allTasks
      .filter(task => task.is_recurring)
      .slice(0, 5)
      .map(task => ({
        id: task.id,
        title: task.title,
        project: undefined, // Project name not available without fetching projects
        status: (task.status?.id || 'open') as 'open' | 'in_progress' | 'completed' | 'on_hold',
        due_date: (task as any).recurrence_pattern || 'Recurring',
        priority: (task.priority?.id || 'medium') as 'low' | 'medium' | 'high' | 'urgent',
      } as TaskItem));
  }, [allTasks]);

  // Calculate time log summary - format as "00:00 h/m"
  const formatTime = (hours: number): string => {
    const totalMinutes = Math.floor(hours * 60);
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} h/m`;
  };

  const timeLogSummary = useMemo(() => {
    const totalHours = timeEntries.reduce((sum, entry) => sum + (entry.duration_seconds || 0) / 3600, 0);
    const billableHours = timeEntries
      .filter(entry => entry.is_billable)
      .reduce((sum, entry) => sum + (entry.duration_seconds || 0) / 3600, 0);
    const nonBillableHours = totalHours - billableHours;
    const billableRate = totalHours > 0 ? Math.round((billableHours / totalHours) * 100) : 0;

    return {
      total: formatTime(totalHours),
      billable: formatTime(billableHours),
      nonBillable: formatTime(nonBillableHours),
      billableRate,
    };
  }, [timeEntries]);

  // Get greeting based on time of day
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };


  return (
    <div className="p-4 sm:p-6 max-w-[1800px] mx-auto">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-2">
          <Sun className="w-5 h-5" style={{ color: 'var(--color-status-progress)' }} />
          <h1 className="text-2xl font-bold" style={{ color: 'var(--color-text-primary)' }}>
            {getGreeting()}
          </h1>
        </div>
        <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
          Welcome back! Here&apos;s your activity overview.
        </p>
      </div>

      {/* Tabs */}
      <div className="mb-6">
        <div className="tab-list inline-flex overflow-x-auto pb-1">
          <button
            onClick={() => setActiveTab('my_activity')}
            className={cn('tab-trigger whitespace-nowrap flex-shrink-0', activeTab === 'my_activity' && 'active')}
          >
            My Activity
          </button>
          <button
            onClick={() => setActiveTab('personal_tasks')}
            className={cn('tab-trigger whitespace-nowrap flex-shrink-0', activeTab === 'personal_tasks' && 'active')}
          >
            Personal Tasks
          </button>
        </div>
      </div>

      {activeTab === 'my_activity' ? (
        <>
          {/* My Activities Card */}
          <div className="card mb-6">
            <div className="px-5 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid var(--color-border)' }}>
              <h2 className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                My Activities
              </h2>
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="input h-8 text-sm pr-7 whitespace-nowrap"
                style={{ width: '130px', maxWidth: '130px' }}
              >
                <option value="this_week">This Week</option>
                <option value="this_month">This Month</option>
                <option value="last_month">Last Month</option>
                <option value="last_30_days">Last 30 Days</option>
              </select>
            </div>
            <div className="p-5">
              {/* Stats Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {stats.map((stat, index) => {
                  const Icon = stat.icon;
                  return (
                    <div
                      key={index}
                      className="card p-5"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center"
                          style={{ background: stat.bgColor, color: stat.color }}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        {stat.trend && (
                          <div
                            className="flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full"
                            style={{
                              background: stat.trend.positive ? 'var(--color-status-completed-bg)' : 'var(--color-status-hold-bg)',
                              color: stat.trend.positive ? 'var(--color-status-completed)' : 'var(--color-status-hold)'
                            }}
                          >
                            <ArrowUpRight
                              className={cn('w-3 h-3', !stat.trend.positive && 'rotate-180')}
                            />
                            {stat.trend.value}%
                          </div>
                        )}
                      </div>
                      <p
                        className="text-2xl font-bold mb-1"
                        style={{ color: 'var(--color-text-primary)' }}
                      >
                        {stat.value}
                      </p>
                      <p
                        className="text-sm"
                        style={{ color: 'var(--color-text-secondary)' }}
                      >
                        {stat.label}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Tasks Sections */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* My Tasks Card */}
            <div className="card">
              <div
                className="px-5 py-4 flex items-center justify-between"
                style={{ borderBottom: '1px solid var(--color-border)' }}
              >
                <h2 className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                  My Tasks
                </h2>
                <select
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  className="input h-8 text-sm pr-7 whitespace-nowrap"
                  style={{ width: '130px', maxWidth: '130px' }}
                >
                  <option value="this_week">This Week</option>
                  <option value="this_month">This Month</option>
                  <option value="last_month">Last Month</option>
                  <option value="last_30_days">Last 30 Days</option>
                </select>
              </div>

              {/* Tabs */}
              <div className="flex items-center gap-1 px-5 pt-3 border-b" style={{ borderColor: 'var(--color-border-light)' }}>
                <button
                  onClick={() => setMyTasksTab('upcoming')}
                  className={cn(
                    'px-4 py-2 text-sm font-medium relative whitespace-nowrap',
                    'border-b-2 transition-colors'
                  )}
                  style={{
                    color: myTasksTab === 'upcoming' ? 'var(--color-primary)' : 'var(--color-text-secondary)',
                    borderColor: myTasksTab === 'upcoming' ? 'var(--color-primary)' : 'transparent'
                  }}
                >
                  Upcoming
                </button>
                <button
                  onClick={() => setMyTasksTab('overdue')}
                  className={cn(
                    'px-4 py-2 text-sm font-medium relative whitespace-nowrap',
                    'border-b-2 transition-colors'
                  )}
                  style={{
                    color: myTasksTab === 'overdue' ? 'var(--color-primary)' : 'var(--color-text-secondary)',
                    borderColor: myTasksTab === 'overdue' ? 'var(--color-primary)' : 'transparent'
                  }}
                >
                  Overdue
                </button>
              </div>

              {/* Table Structure */}
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--color-text-muted)', borderBottom: '1px solid var(--color-border-light)' }}>
                      <th className="px-5 py-3 text-left">Task</th>
                      <th className="px-5 py-3 text-left">Status</th>
                      <th className="px-5 py-3 text-left">
                        <div className="flex items-center gap-1">
                          Due date
                          <ArrowUpDown className="w-3 h-3" />
                        </div>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      const tasksToShow = myTasksTab === 'upcoming' ? upcomingTasks : overdueTasks;
                      return tasksToShow.length > 0 ? (
                        tasksToShow.map((task) => (
                          <TaskTableRow key={task.id} task={task} />
                        ))
                      ) : (
                        <tr>
                          <td colSpan={3} className="px-5 py-8 text-center">
                            <div className="flex flex-col items-center gap-2">
                              <div className="w-16 h-12 flex items-center justify-center mb-2">
                                <div className="w-full h-0.5 bg-gray-200 rounded"></div>
                                <div className="w-3 h-3 rounded-full border-2 border-gray-300 mx-2"></div>
                                <div className="w-full h-0.5 bg-gray-200 rounded"></div>
                              </div>
                              <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                                The task list is empty here
                              </p>
                            </div>
                          </td>
                        </tr>
                      );
                    })()}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Assigned by me Card */}
            <div className="card">
              <div
                className="px-5 py-4 flex items-center justify-between"
                style={{ borderBottom: '1px solid var(--color-border)' }}
              >
                <h2 className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                  Assigned by me
                </h2>
                <select
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  className="input h-8 text-sm pr-7 whitespace-nowrap"
                  style={{ width: '130px', maxWidth: '130px' }}
                >
                  <option value="this_week">This Week</option>
                  <option value="this_month">This Month</option>
                  <option value="last_month">Last Month</option>
                  <option value="last_30_days">Last 30 Days</option>
                </select>
              </div>

              {/* Tabs */}
              <div className="flex items-center gap-1 px-5 pt-3 border-b" style={{ borderColor: 'var(--color-border-light)' }}>
                <button
                  onClick={() => setAssignedTab('pending')}
                  className={cn(
                    'px-4 py-2 text-sm font-medium relative whitespace-nowrap',
                    'border-b-2 transition-colors'
                  )}
                  style={{
                    color: assignedTab === 'pending' ? 'var(--color-primary)' : 'var(--color-text-secondary)',
                    borderColor: assignedTab === 'pending' ? 'var(--color-primary)' : 'transparent'
                  }}
                >
                  Pending
                </button>
                <button
                  onClick={() => setAssignedTab('overdue')}
                  className={cn(
                    'px-4 py-2 text-sm font-medium relative whitespace-nowrap',
                    'border-b-2 transition-colors'
                  )}
                  style={{
                    color: assignedTab === 'overdue' ? 'var(--color-primary)' : 'var(--color-text-secondary)',
                    borderColor: assignedTab === 'overdue' ? 'var(--color-primary)' : 'transparent'
                  }}
                >
                  Overdue
                </button>
              </div>

              {/* Table Structure */}
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--color-text-muted)', borderBottom: '1px solid var(--color-border-light)' }}>
                      <th className="px-5 py-3 text-left">Task</th>
                      <th className="px-5 py-3 text-left">Status</th>
                      <th className="px-5 py-3 text-left">
                        <div className="flex items-center gap-1">
                          Due date
                          <ArrowUpDown className="w-3 h-3" />
                        </div>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* Get tasks assigned by current user - filter by tab */}
                    {(() => {
                      const filteredAssigned = assignedByMeTasks.filter(task => {
                        if (assignedTab === 'overdue') {
                          if (!task.due_date) return false;
                          return isPast(new Date(task.due_date)) && task.status?.label?.toLowerCase() !== 'completed';
                        } else {
                          // Pending - not completed
                          return task.status?.label?.toLowerCase() !== 'completed';
                        }
                      });

                      return filteredAssigned.length > 0 ? (
                        filteredAssigned.slice(0, 5).map((task) => (
                          <TaskTableRow
                            key={task.id}
                            task={{
                              id: task.id,
                              title: task.title,
                              project: undefined, // Project name not available without fetching projects
                              status: (task.status?.id || 'open') as 'open' | 'in_progress' | 'completed' | 'on_hold',
                              due_date: task.due_date ? format(new Date(task.due_date), 'MMM d') : undefined,
                              priority: (task.priority?.id || 'medium') as 'low' | 'medium' | 'high' | 'urgent',
                            } as TaskItem}
                          />
                        ))
                      ) : (
                        <tr>
                          <td colSpan={3} className="px-5 py-8 text-center">
                            <div className="flex flex-col items-center gap-2">
                              <div className="w-16 h-12 flex items-center justify-center mb-2">
                                <div className="w-full h-0.5 bg-gray-200 rounded"></div>
                                <div className="w-3 h-3 rounded-full border-2 border-gray-300 mx-2"></div>
                                <div className="w-full h-0.5 bg-gray-200 rounded"></div>
                              </div>
                              <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                                The task list is empty here
                              </p>
                            </div>
                          </td>
                        </tr>
                      );
                    })()}
                  </tbody>
                </table>
              </div>
            </div>

            {/* My Recurring Tasks Card */}
            <div className="card">
              <div
                className="px-5 py-4 flex items-center justify-between"
                style={{ borderBottom: '1px solid var(--color-border)' }}
              >
                <h2 className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                  My Recurring Tasks
                </h2>
                <select
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  className="input h-8 text-sm pr-7 whitespace-nowrap"
                  style={{ width: '130px', maxWidth: '130px' }}
                >
                  <option value="this_week">This Week</option>
                  <option value="this_month">This Month</option>
                  <option value="last_month">Last Month</option>
                  <option value="last_30_days">Last 30 Days</option>
                </select>
              </div>

              {/* Table Structure */}
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--color-text-muted)', borderBottom: '1px solid var(--color-border-light)' }}>
                      <th className="px-5 py-3 text-left">Task</th>
                      <th className="px-5 py-3 text-left">Status</th>
                      <th className="px-5 py-3 text-left">
                        <div className="flex items-center gap-1">
                          Due date
                          <ArrowUpDown className="w-3 h-3" />
                        </div>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {recurringTasks.length > 0 ? (
                      recurringTasks.map((task) => (
                        <TaskTableRow key={task.id} task={task} />
                      ))
                    ) : (
                      <tr>
                        <td colSpan={3} className="px-5 py-8 text-center">
                          <div className="flex flex-col items-center gap-2">
                            <div className="w-16 h-12 flex items-center justify-center mb-2">
                              <div className="w-full h-0.5 bg-gray-200 rounded"></div>
                              <div className="w-3 h-3 rounded-full border-2 border-gray-300 mx-2"></div>
                              <div className="w-full h-0.5 bg-gray-200 rounded"></div>
                            </div>
                            <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                              The task list is empty here
                            </p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Time Log Summary */}
            <div className="card">
              <div
                className="px-5 py-4 flex items-center justify-between"
                style={{ borderBottom: '1px solid var(--color-border)' }}
              >
                <h2 className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                  Time Log
                </h2>
                <div className="flex items-center gap-2">
                  {/* Three view icons */}
                  <div className="flex items-center gap-1">
                    <button className="p-1 rounded" style={{ color: 'var(--color-text-muted)' }} title="List view">
                      <List className="w-3.5 h-3.5" />
                    </button>
                    <button className="p-1 rounded" style={{ color: 'var(--color-text-muted)' }} title="Grid view">
                      <LayoutGrid className="w-3.5 h-3.5" />
                    </button>
                    <button className="p-1 rounded" style={{ color: 'var(--color-text-muted)' }} title="Chart view">
                      <BarChart3 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <select className="input h-7 text-xs w-auto pr-6 whitespace-nowrap">
                    <option value="all">All</option>
                    <option value="this_week">This Week</option>
                    <option value="this_month">This Month</option>
                  </select>
                </div>
              </div>
              <div className="p-5">
                {timeEntries.length > 0 ? (
                  <>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="text-center">
                        <p
                          className="text-2xl font-bold"
                          style={{ color: 'var(--color-text-primary)' }}
                        >
                          {timeLogSummary.total}
                        </p>
                        <p
                          className="text-xs"
                          style={{ color: 'var(--color-text-secondary)' }}
                        >
                          Total Hours
                        </p>
                      </div>
                      <div className="text-center">
                        <p
                          className="text-2xl font-bold"
                          style={{ color: 'var(--color-status-completed)' }}
                        >
                          {timeLogSummary.billable}
                        </p>
                        <p
                          className="text-xs"
                          style={{ color: 'var(--color-text-secondary)' }}
                        >
                          Billable
                        </p>
                      </div>
                      <div className="text-center">
                        <p
                          className="text-2xl font-bold"
                          style={{ color: 'var(--color-text-muted)' }}
                        >
                          {timeLogSummary.nonBillable}
                        </p>
                        <p
                          className="text-xs"
                          style={{ color: 'var(--color-text-secondary)' }}
                        >
                          Non Billable
                        </p>
                      </div>
                    </div>
                    {/* Simple progress bar */}
                    {timeLogSummary.billableRate > 0 && (
                      <div className="mt-4">
                        <div
                          className="h-2 rounded-full overflow-hidden"
                          style={{ background: 'var(--color-bg-muted)' }}
                        >
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${timeLogSummary.billableRate}%`,
                              background: 'var(--color-status-completed)'
                            }}
                          />
                        </div>
                        <p
                          className="text-xs mt-2 text-center"
                          style={{ color: 'var(--color-text-muted)' }}
                        >
                          {timeLogSummary.billableRate}% billable this period
                        </p>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                      No data available
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      ) : (
        /* Personal Tasks Tab */
        <PersonalTasksView onCreateTask={() => setCreateTaskOpen(true)} />
      )}

      {/* Create Task Modal */}
      <CreateTaskModal
        open={createTaskOpen}
        onOpenChange={setCreateTaskOpen}
      />
    </div>
  );
}

// Task Table Row Component (for table structure)
function TaskTableRow({ task }: { task: TaskItem }) {
  const statusColors = {
    open: { bg: 'var(--color-status-open-bg)', text: 'var(--color-status-open)' },
    in_progress: { bg: 'var(--color-status-progress-bg)', text: 'var(--color-status-progress)' },
    completed: { bg: 'var(--color-status-completed-bg)', text: 'var(--color-status-completed)' },
    on_hold: { bg: 'var(--color-status-hold-bg)', text: 'var(--color-status-hold)' },
  };

  const priorityColors = {
    urgent: 'var(--color-priority-urgent)',
    high: 'var(--color-priority-high)',
    medium: 'var(--color-priority-medium)',
    low: 'var(--color-priority-low)',
  };

  const colors = statusColors[task.status] || statusColors.open;
  const priorityColor = task.priority ? priorityColors[task.priority] : undefined;

  return (
    <tr className="hover:bg-gray-50 transition-colors">
      <td className="px-5 py-3">
        <Link href={`/delivery/tasks/${task.id}`} className="flex items-center gap-2 group">
          <div className="w-4 h-4 rounded border-2 flex-shrink-0 transition-colors" style={{ borderColor: 'var(--color-border)' }} />
          <div className="min-w-0 flex-1">
            <p className="font-medium text-sm truncate group-hover:underline" style={{ color: 'var(--color-text-primary)' }}>
              {task.title}
            </p>
            {task.project && (
              <p className="text-xs truncate" style={{ color: 'var(--color-text-muted)' }}>
                {task.project}
              </p>
            )}
          </div>
        </Link>
      </td>
      <td className="px-5 py-3">
        <span
          className="inline-block px-2 py-0.5 text-xs rounded-full font-medium"
          style={{ background: colors.bg, color: colors.text }}
        >
          {task.status.replace('_', ' ').toUpperCase()}
        </span>
      </td>
      <td className="px-5 py-3">
        <div className="flex items-center gap-2">
          {priorityColor && (
            <div
              className="w-2 h-2 rounded-full flex-shrink-0"
              style={{ background: priorityColor }}
            />
          )}
          <span className="text-sm whitespace-nowrap" style={{ color: 'var(--color-text-secondary)' }}>
            {task.due_date || '-'}
          </span>
        </div>
      </td>
    </tr>
  );
}

// Task Row Component (for list view)
function TaskRow({ task, showRecurring = false }: { task: TaskItem; showRecurring?: boolean }) {
  const statusColors = {
    open: { bg: 'var(--color-status-open-bg)', text: 'var(--color-status-open)' },
    in_progress: { bg: 'var(--color-status-progress-bg)', text: 'var(--color-status-progress)' },
    completed: { bg: 'var(--color-status-completed-bg)', text: 'var(--color-status-completed)' },
    on_hold: { bg: 'var(--color-status-hold-bg)', text: 'var(--color-status-hold)' },
  };

  const priorityColors = {
    urgent: 'var(--color-priority-urgent)',
    high: 'var(--color-priority-high)',
    medium: 'var(--color-priority-medium)',
    low: 'var(--color-priority-low)',
  };

  // const colors = statusColors[task.status]; // Unused

  return (
    <div className="task-row group">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          className="w-5 h-5 rounded border-2 flex-shrink-0 transition-colors hover:border-green-500"
          style={{ borderColor: 'var(--color-border)' }}
        />
        <div className="min-w-0 flex-1">
          <p
            className="font-medium truncate"
            style={{ color: 'var(--color-text-primary)' }}
          >
            {task.title}
          </p>
          {task.project && (
            <p
              className="text-xs truncate"
              style={{ color: 'var(--color-text-muted)' }}
            >
              {task.project}
            </p>
          )}
        </div>
      </div>
      <div className="flex items-center gap-3">
        {task.priority && (
          <div
            className="priority-dot flex-shrink-0"
            style={{ background: priorityColors[task.priority] }}
            title={task.priority}
          />
        )}
        {showRecurring && (
          <Repeat className="w-3.5 h-3.5" style={{ color: 'var(--color-text-muted)' }} />
        )}
        <span
          className={cn(
            'text-xs px-2 py-0.5 rounded-full flex-shrink-0',
            task.is_overdue && 'font-medium'
          )}
          style={{
            background: task.is_overdue ? 'var(--color-status-hold-bg)' : 'var(--color-bg-muted)',
            color: task.is_overdue ? 'var(--color-status-hold)' : 'var(--color-text-secondary)'
          }}
        >
          {task.due_date}
        </span>
      </div>
    </div>
  );
}

// Personal Tasks View Component - Astravue Style
function PersonalTasksView({ onCreateTask }: { onCreateTask: () => void }) {
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list');
  const [taskFilter, setTaskFilter] = useState('all');
  const [groupBy, setGroupBy] = useState('none');
  const { data: personalTasks = [] } = usePersonalTasks();

  // Filter tasks based on selected filter
  const filteredTasks = useMemo(() => {
    let tasks = personalTasks;

    switch (taskFilter) {
      case 'pending':
        tasks = tasks.filter(t => {
          const statusId = t.status?.id || '';
          return statusId !== 'completed';
        });
        break;
      case 'overdue':
        tasks = tasks.filter(t => {
          if (!t.due_date) return false;
          return isPast(new Date(t.due_date)) && t.status?.id !== 'completed';
        });
        break;
      case 'completed':
        tasks = tasks.filter(t => t.status?.id === 'completed');
        break;
      case 'my_tasks':
        // For now, show all personal tasks - could filter by assignee in future
        break;
      case 'all':
      default:
        // Show all tasks
        break;
    }

    return tasks;
  }, [personalTasks, taskFilter]);

  // Group tasks based on groupBy option
  const groupedTasks = useMemo(() => {
    if (groupBy === 'none') {
      return { 'All Tasks': filteredTasks };
    }

    const groups: Record<string, Task[]> = {};

    if (groupBy === 'status') {
      const statusGroups = ['open', 'in_progress', 'completed', 'on_hold'];
      statusGroups.forEach(status => {
        groups[status] = filteredTasks.filter(t => (t.status?.id || 'open') === status);
      });
    } else if (groupBy === 'priority') {
      const priorities = ['urgent', 'high', 'medium', 'low'];
      priorities.forEach(priority => {
        groups[priority] = filteredTasks.filter(t => (t.priority?.id || '') === priority);
      });
      groups['none'] = filteredTasks.filter(t => !t.priority?.id);
    } else if (groupBy === 'owners') {
      // Group by individual owner names
      const ownerMap = new Map<string, Task[]>();

      filteredTasks.forEach(task => {
        if (task.owners && task.owners.length > 0) {
          // Add task to each owner's group
          task.owners.forEach(owner => {
            const ownerKey = owner.username;
            if (!ownerMap.has(ownerKey)) {
              ownerMap.set(ownerKey, []);
            }
            ownerMap.get(ownerKey)!.push(task);
          });
        } else {
          // Tasks without owners
          if (!ownerMap.has('Unassigned')) {
            ownerMap.set('Unassigned', []);
          }
          ownerMap.get('Unassigned')!.push(task);
        }
      });

      // Convert map to groups object
      ownerMap.forEach((tasks, ownerName) => {
        groups[ownerName] = tasks;
      });
    }

    return groups;
  }, [filteredTasks, groupBy]);


  return (
    <div>
      {/* Controls Bar - Matching Astravue */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        {/* Left Side - Filters */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* All Tasks Dropdown - Screenshot 1 pattern */}
          <div className="relative">
            <select
              value={taskFilter}
              onChange={(e) => setTaskFilter(e.target.value)}
              className="input h-9 text-sm pr-8 whitespace-nowrap flex items-center gap-2"
              style={{ minWidth: '140px' }}
            >
              <option value="all">All Tasks</option>
              <option value="pending">Pending Tasks</option>
              <option value="overdue">Overdue Tasks</option>
              <option value="completed">Completed Tasks</option>
              <option value="my_tasks">My Tasks</option>
            </select>
          </div>

          {/* Filter Dropdown - Screenshot 2 pattern */}
          <div className="relative">
            <select
              value={groupBy}
              onChange={(e) => setGroupBy(e.target.value)}
              className="input h-9 text-sm pr-8 whitespace-nowrap"
              style={{ minWidth: '130px' }}
            >
              <option value="none">None</option>
              <option value="status">Status</option>
              <option value="priority">Priority</option>
              <option value="owners">Owner(s)</option>
            </select>
          </div>
        </div>

        {/* Right Side - Actions */}
        <div className="flex items-center gap-2">
          {/* Sort Button */}
          <button
            className="p-2 rounded-lg transition-colors"
            style={{ color: 'var(--color-text-secondary)' }}
            title="Sort"
          >
            <ArrowUpDown className="w-5 h-5" />
          </button>

          {/* View Toggle */}
          <div className="flex items-center gap-1 p-1 rounded-lg" style={{ background: 'var(--color-bg-muted)' }}>
            <button
              onClick={() => setViewMode('list')}
              className={cn(
                'p-1.5 rounded transition-colors',
                viewMode === 'list' && 'bg-white shadow-sm'
              )}
              style={{
                color: viewMode === 'list' ? 'var(--color-text-primary)' : 'var(--color-text-secondary)'
              }}
              title="List view"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('kanban')}
              className={cn(
                'p-1.5 rounded transition-colors',
                viewMode === 'kanban' && 'bg-white shadow-sm'
              )}
              style={{
                color: viewMode === 'kanban' ? 'var(--color-text-primary)' : 'var(--color-text-secondary)'
              }}
              title="Kanban view"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>

          {/* New Task Button */}
          <button
            onClick={onCreateTask}
            className="btn whitespace-nowrap"
            style={{
              background: 'var(--color-status-hold)',
              color: 'white',
              border: 'none'
            }}
          >
            <Plus className="w-4 h-4 flex-shrink-0" />
            <span>New Task</span>
          </button>
        </div>
      </div>

      {/* Task Table - Astravue Style */}
      {viewMode === 'list' ? (
        groupBy === 'none' ? (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-muted)', borderBottom: '1px solid var(--color-border-light)' }}>
                    <th className="px-4 py-3 text-left">Task Name</th>
                    <th className="px-4 py-3 text-left">Owner(s)</th>
                    <th className="px-4 py-3 text-left">Status</th>
                    <th className="px-4 py-3 text-left">Due On</th>
                    <th className="px-4 py-3 text-left">Priority</th>
                    <th className="px-4 py-3 text-left">Tags</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTasks.length > 0 ? (
                    filteredTasks.map((task: Task) => (
                      <tr
                        key={task.id}
                        className="hover:bg-gray-50 transition-colors cursor-pointer"
                        onClick={() => window.location.href = `/delivery/tasks/${task.id}`}
                      >
                        <td className="px-4 py-3">
                          <span className="font-medium text-sm" style={{ color: 'var(--color-text-primary)' }}>
                            {task.title}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            {task.owners && task.owners.length > 0 ? (
                              task.owners.slice(0, 2).map((owner, idx) => (
                                <div
                                  key={owner.id}
                                  className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold text-white"
                                  style={{ background: 'var(--color-primary)' }}
                                  title={owner.username}
                                >
                                  {owner.username.charAt(0).toUpperCase()}
                                </div>
                              ))
                            ) : (
                              <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>-</span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {task.status ? (
                            <span
                              className="inline-block px-2 py-0.5 text-xs rounded-full font-medium"
                              style={{
                                background: `var(--color-status-${task.status.id || 'open'}-bg)`,
                                color: `var(--color-status-${task.status.id || 'open'})`
                              }}
                            >
                              {task.status.label || task.status.id?.toUpperCase()}
                            </span>
                          ) : (
                            <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>-</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                            {task.due_date ? format(new Date(task.due_date), 'MMM d, yyyy') : '-'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {task.priority ? (
                            <div className="flex items-center gap-1">
                              <div
                                className="w-2 h-2 rounded-full"
                                style={{ background: `var(--color-priority-${task.priority.id})` }}
                              />
                              <span className="text-xs capitalize" style={{ color: 'var(--color-text-secondary)' }}>
                                {task.priority.label || task.priority.id}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>-</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1 flex-wrap">
                            {task.tags && task.tags.length > 0 ? (
                              task.tags.slice(0, 2).map((tag) => (
                                <span
                                  key={tag.id}
                                  className="px-2 py-0.5 text-xs rounded-full"
                                  style={{
                                    background: `${tag.color}20`,
                                    color: tag.color
                                  }}
                                >
                                  {tag.name}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>-</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="px-4 py-12 text-center">
                        <button
                          onClick={onCreateTask}
                          className="flex flex-col items-center gap-2 text-sm font-medium transition-colors group mx-auto"
                          style={{ color: 'var(--color-text-secondary)' }}
                        >
                          <div className="w-10 h-10 rounded-lg flex items-center justify-center border-2 border-dashed transition-colors group-hover:border-primary"
                            style={{ borderColor: 'var(--color-border)' }}
                          >
                            <Plus className="w-5 h-5" />
                          </div>
                          <span>+ Add New Task</span>
                        </button>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* Grouped List View */
          <GroupedListView groupedTasks={groupedTasks} groupBy={groupBy} />
        )
      ) : (
        /* Kanban View - Keep existing for now */
        <div className="flex gap-4 overflow-x-auto pb-4">
          {['open', 'in_progress', 'completed', 'on_hold'].map((statusKey) => {
            const statusTasks = filteredTasks.filter((t: Task) => (t.status?.id || 'open') === statusKey);
            const statusConfig = {
              open: { label: 'OPEN', color: 'var(--color-status-open)', bgColor: 'var(--color-status-open-bg)' },
              in_progress: { label: 'IN-PROGRESS', color: 'var(--color-status-progress)', bgColor: 'var(--color-status-progress-bg)' },
              completed: { label: 'COMPLETED', color: 'var(--color-status-completed)', bgColor: 'var(--color-status-completed-bg)' },
              on_hold: { label: 'ON-HOLD', color: 'var(--color-status-hold)', bgColor: 'var(--color-status-hold-bg)' },
            }[statusKey] || { label: 'OPEN', color: 'var(--color-status-open)', bgColor: 'var(--color-status-open-bg)' };

            return (
              <div key={statusKey} className="kanban-column">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ background: statusConfig.color }} />
                    <span className="font-semibold text-sm" style={{ color: 'var(--color-text-primary)' }}>
                      {statusConfig.label}
                    </span>
                    <span className="text-xs px-1.5 py-0.5 rounded-full" style={{ background: statusConfig.bgColor, color: statusConfig.color }}>
                      {statusTasks.length}
                    </span>
                  </div>
                </div>
                {statusTasks.map((task: Task) => (
                  <div key={task.id} className="kanban-card">
                    <p className="font-medium text-sm mb-2" style={{ color: 'var(--color-text-primary)' }}>
                      {task.title}
                    </p>
                    <div className="flex items-center justify-between">
                      <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                        {task.due_date ? format(new Date(task.due_date), 'MMM d') : 'No due date'}
                      </span>
                    </div>
                  </div>
                ))}
                <button
                  onClick={onCreateTask}
                  className="w-full py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap mt-2"
                  style={{ color: 'var(--color-text-muted)', border: '1px dashed var(--color-border)' }}
                >
                  + Add task
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// Grouped List View Component
function GroupedListView({ groupedTasks, groupBy }: { groupedTasks: Record<string, Task[]>; groupBy: string }) {
  const getGroupLabel = (key: string) => {
    if (groupBy === 'status') {
      const labels: Record<string, string> = {
        open: 'OPEN',
        in_progress: 'IN-PROGRESS',
        completed: 'COMPLETED',
        on_hold: 'ON-HOLD',
      };
      return labels[key] || key.toUpperCase();
    } else if (groupBy === 'priority') {
      const labels: Record<string, string> = {
        urgent: 'Urgent',
        high: 'High',
        medium: 'Medium',
        low: 'Low',
        none: 'No Priority',
      };
      return labels[key] || key;
    } else if (groupBy === 'owners') {
      // Return the owner name directly (or "Unassigned" for tasks without owners)
      return key;
    }
    return key;
  };


  return (
    <div className="space-y-4">
      {Object.entries(groupedTasks).map(([groupKey, tasks]) => (
        <div key={groupKey} className="card overflow-hidden">
          {/* Group Header */}
          <div
            className="px-4 py-3 flex items-center gap-2"
            style={{ background: 'var(--color-bg-muted)', borderBottom: '1px solid var(--color-border-light)' }}
          >
            <span className="font-semibold text-sm uppercase tracking-wider" style={{ color: 'var(--color-text-primary)' }}>
              {getGroupLabel(groupKey)}
            </span>
            <span
              className="text-xs px-1.5 py-0.5 rounded-full"
              style={{ background: 'var(--color-bg-card)', color: 'var(--color-text-secondary)' }}
            >
              {tasks.length}
            </span>
          </div>

          {/* Tasks Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-muted)', borderBottom: '1px solid var(--color-border-light)' }}>
                  <th className="px-4 py-3 text-left">Task Name</th>
                  <th className="px-4 py-3 text-left">Owner(s)</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Due On</th>
                  <th className="px-4 py-3 text-left">Priority</th>
                  <th className="px-4 py-3 text-left">Tags</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task: Task) => (
                  <tr
                    key={task.id}
                    className="hover:bg-gray-50 transition-colors cursor-pointer"
                    onClick={() => window.location.href = `/delivery/tasks/${task.id}`}
                  >
                    <td className="px-4 py-3">
                      <span className="font-medium text-sm" style={{ color: 'var(--color-text-primary)' }}>
                        {task.title}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        {task.owners && task.owners.length > 0 ? (
                          task.owners.slice(0, 2).map((owner) => (
                            <div
                              key={owner.id}
                              className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold text-white"
                              style={{ background: 'var(--color-primary)' }}
                              title={owner.username}
                            >
                              {owner.username.charAt(0).toUpperCase()}
                            </div>
                          ))
                        ) : (
                          <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>-</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {task.status ? (
                        <span
                          className="inline-block px-2 py-0.5 text-xs rounded-full font-medium"
                          style={{
                            background: `var(--color-status-${task.status.id || 'open'}-bg)`,
                            color: `var(--color-status-${task.status.id || 'open'})`
                          }}
                        >
                          {task.status.label || task.status.id?.toUpperCase()}
                        </span>
                      ) : (
                        <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>-</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                        {task.due_date ? format(new Date(task.due_date), 'MMM d, yyyy') : '-'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {task.priority ? (
                        <div className="flex items-center gap-1">
                          <div
                            className="w-2 h-2 rounded-full"
                            style={{ background: `var(--color-priority-${task.priority.id})` }}
                          />
                          <span className="text-xs capitalize" style={{ color: 'var(--color-text-secondary)' }}>
                            {task.priority.label || task.priority.id}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>-</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 flex-wrap">
                        {task.tags && task.tags.length > 0 ? (
                          task.tags.slice(0, 2).map((tag) => (
                            <span
                              key={tag.id}
                              className="px-2 py-0.5 text-xs rounded-full"
                              style={{
                                background: `${tag.color}20`,
                                color: tag.color
                              }}
                            >
                              {tag.name}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>-</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}


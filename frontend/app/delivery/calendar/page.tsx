'use client';

import { useState, useMemo } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  Plus,
  Calendar as CalendarIcon,
  Clock,
  MoreHorizontal,
  Filter,
  Settings
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval,
  format,
  isSameMonth,
  isSameDay,
  isToday,
  addMonths,
  subMonths,
  addWeeks,
  subWeeks,
  addDays,
  subDays,
  startOfDay,
  endOfDay
} from 'date-fns';

type CalendarView = 'month' | 'week' | 'day';

interface CalendarTask {
  id: string;
  title: string;
  start_date?: string;
  due_date?: string;
  status: 'open' | 'in_progress' | 'completed' | 'on_hold';
  is_personal?: boolean;
  project?: string;
}

const STATUS_COLORS = {
  open: { bg: 'var(--color-status-open)', bgLight: 'var(--color-status-open-bg)' },
  in_progress: { bg: 'var(--color-status-progress)', bgLight: 'var(--color-status-progress-bg)' },
  completed: { bg: 'var(--color-status-completed)', bgLight: 'var(--color-status-completed-bg)' },
  on_hold: { bg: 'var(--color-status-hold)', bgLight: 'var(--color-status-hold-bg)' },
};

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [view, setView] = useState<CalendarView>('month');
  const [showUnscheduled, setShowUnscheduled] = useState(true);

  // Mock tasks - replace with API call
  const tasks: CalendarTask[] = [
    { id: '1', title: 'Team standup', due_date: format(new Date(), 'yyyy-MM-dd'), status: 'open', is_personal: false, project: 'Daily Ops' },
    { id: '2', title: 'Review PR #123', due_date: format(addDays(new Date(), 1), 'yyyy-MM-dd'), status: 'in_progress', project: 'API v2' },
    { id: '3', title: 'Client call', due_date: format(addDays(new Date(), 2), 'yyyy-MM-dd'), status: 'open', project: 'Website Redesign' },
    { id: '4', title: 'Submit report', due_date: format(addDays(new Date(), 3), 'yyyy-MM-dd'), status: 'open', is_personal: true },
    { id: '5', title: 'Code review', due_date: format(addDays(new Date(), -1), 'yyyy-MM-dd'), status: 'completed', project: 'Mobile App' },
    { id: '6', title: 'Design feedback', due_date: format(addDays(new Date(), 5), 'yyyy-MM-dd'), status: 'open', project: 'Website Redesign' },
    { id: '7', title: 'Personal task', status: 'open', is_personal: true },
  ];

  const unscheduledTasks = tasks.filter(t => !t.due_date);

  // Navigation handlers
  const goToday = () => setCurrentDate(new Date());
  
  const goPrevious = () => {
    if (view === 'month') setCurrentDate(subMonths(currentDate, 1));
    else if (view === 'week') setCurrentDate(subWeeks(currentDate, 1));
    else setCurrentDate(subDays(currentDate, 1));
  };
  
  const goNext = () => {
    if (view === 'month') setCurrentDate(addMonths(currentDate, 1));
    else if (view === 'week') setCurrentDate(addWeeks(currentDate, 1));
    else setCurrentDate(addDays(currentDate, 1));
  };

  // Get date range title
  const getTitle = () => {
    if (view === 'month') {
      return format(currentDate, 'MMMM yyyy');
    } else if (view === 'week') {
      const start = startOfWeek(currentDate, { weekStartsOn: 1 });
      const end = endOfWeek(currentDate, { weekStartsOn: 1 });
      if (start.getMonth() === end.getMonth()) {
        return `${format(start, 'MMMM d')} - ${format(end, 'd, yyyy')}`;
      }
      return `${format(start, 'MMM d')} - ${format(end, 'MMM d, yyyy')}`;
    } else {
      return format(currentDate, 'EEEE, MMMM d, yyyy');
    }
  };

  // Get tasks for a specific date
  const getTasksForDate = (date: Date) => {
    return tasks.filter(task => {
      if (!task.due_date) return false;
      return isSameDay(new Date(task.due_date), date);
    });
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div 
        className="px-6 py-4 bg-white flex-shrink-0"
        style={{ borderBottom: '1px solid var(--color-border)' }}
      >
        <div className="flex items-center justify-between">
          {/* Left: Navigation */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              <button
                onClick={goPrevious}
                className="p-2 rounded-lg transition-colors hover:bg-gray-100"
                style={{ color: 'var(--color-text-secondary)' }}
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={goNext}
                className="p-2 rounded-lg transition-colors hover:bg-gray-100"
                style={{ color: 'var(--color-text-secondary)' }}
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
            
            <h1 
              className="text-xl font-bold"
              style={{ color: 'var(--color-text-primary)' }}
            >
              {getTitle()}
            </h1>

            <button
              onClick={goToday}
              className="px-3 py-1.5 text-sm font-medium rounded-lg transition-colors"
              style={{ 
                border: '1px solid var(--color-border)',
                color: 'var(--color-text-secondary)'
              }}
            >
              Today
            </button>
          </div>

          {/* Right: View Switcher & Actions */}
          <div className="flex items-center gap-3">
            {/* View Tabs */}
            <div className="tab-list inline-flex">
              {(['month', 'week', 'day'] as CalendarView[]).map((v) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  className={cn('tab-trigger capitalize', view === v && 'active')}
                >
                  {v}
                </button>
              ))}
            </div>

            <button className="btn btn-primary">
              <Plus className="w-4 h-4" />
              Add Event
            </button>
          </div>
        </div>
      </div>

      {/* Calendar Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Main Calendar */}
        <div className="flex-1 overflow-auto p-6">
          {view === 'month' && (
            <MonthView 
              currentDate={currentDate}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              getTasksForDate={getTasksForDate}
            />
          )}
          {view === 'week' && (
            <WeekView 
              currentDate={currentDate}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              getTasksForDate={getTasksForDate}
            />
          )}
          {view === 'day' && (
            <DayView 
              currentDate={currentDate}
              tasks={getTasksForDate(currentDate)}
            />
          )}
        </div>

        {/* Unscheduled Tasks Sidebar */}
        {showUnscheduled && (
          <div 
            className="w-72 flex-shrink-0 bg-white overflow-hidden flex flex-col"
            style={{ borderLeft: '1px solid var(--color-border)' }}
          >
            <div 
              className="px-4 py-3 flex items-center justify-between"
              style={{ borderBottom: '1px solid var(--color-border)' }}
            >
              <h3 
                className="font-semibold text-sm"
                style={{ color: 'var(--color-text-primary)' }}
              >
                Unscheduled
              </h3>
              <span 
                className="badge"
              >
                {unscheduledTasks.length}
              </span>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {unscheduledTasks.length > 0 ? (
                unscheduledTasks.map((task) => (
                  <UnscheduledTaskCard key={task.id} task={task} />
                ))
              ) : (
                <div 
                  className="text-center py-8 text-sm"
                  style={{ color: 'var(--color-text-muted)' }}
                >
                  No unscheduled tasks
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Month View Component
function MonthView({ 
  currentDate, 
  selectedDate, 
  onSelectDate,
  getTasksForDate
}: {
  currentDate: Date;
  selectedDate: Date | null;
  onSelectDate: (date: Date | null) => void;
  getTasksForDate: (date: Date) => CalendarTask[];
}) {
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  
  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });
  const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <div className="card h-full flex flex-col overflow-hidden">
      {/* Day Headers */}
      <div 
        className="grid grid-cols-7"
        style={{ borderBottom: '1px solid var(--color-border)' }}
      >
        {weekDays.map((day) => (
          <div 
            key={day}
            className="px-3 py-2 text-center text-xs font-semibold uppercase"
            style={{ color: 'var(--color-text-muted)' }}
          >
            {day}
          </div>
        ))}
      </div>

      {/* Days Grid */}
      <div className="flex-1 grid grid-cols-7 grid-rows-[repeat(6,1fr)]">
        {days.map((day, idx) => {
          const dayTasks = getTasksForDate(day);
          const isCurrentMonth = isSameMonth(day, currentDate);
          const isSelected = selectedDate && isSameDay(day, selectedDate);
          const isTodayDate = isToday(day);

          return (
            <div
              key={idx}
              onClick={() => onSelectDate(day)}
              className={cn(
                'min-h-[100px] p-2 cursor-pointer transition-colors border-b border-r',
                !isCurrentMonth && 'opacity-40',
                isSelected && 'bg-blue-50'
              )}
              style={{ 
                borderColor: 'var(--color-border-light)',
                background: isSelected ? 'var(--color-primary-light)' : undefined
              }}
            >
              <div className="flex items-center justify-between mb-1">
                <span 
                  className={cn(
                    'w-7 h-7 flex items-center justify-center rounded-full text-sm font-medium',
                    isTodayDate && 'bg-primary text-white'
                  )}
                  style={{ 
                    background: isTodayDate ? 'var(--color-primary)' : undefined,
                    color: isTodayDate ? 'white' : 'var(--color-text-primary)'
                  }}
                >
                  {format(day, 'd')}
                </span>
                {dayTasks.length > 0 && (
                  <span 
                    className="text-xs"
                    style={{ color: 'var(--color-text-muted)' }}
                  >
                    {dayTasks.length}
                  </span>
                )}
              </div>
              <div className="space-y-1">
                {dayTasks.slice(0, 3).map((task) => (
                  <CalendarTaskChip key={task.id} task={task} compact />
                ))}
                {dayTasks.length > 3 && (
                  <span 
                    className="text-xs font-medium"
                    style={{ color: 'var(--color-primary)' }}
                  >
                    +{dayTasks.length - 3} more
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Week View Component
function WeekView({
  currentDate,
  selectedDate,
  onSelectDate,
  getTasksForDate
}: {
  currentDate: Date;
  selectedDate: Date | null;
  onSelectDate: (date: Date | null) => void;
  getTasksForDate: (date: Date) => CalendarTask[];
}) {
  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
  const weekDays = eachDayOfInterval({
    start: weekStart,
    end: addDays(weekStart, 6)
  });

  const hours = Array.from({ length: 24 }, (_, i) => i);

  return (
    <div className="card h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div 
        className="grid grid-cols-8"
        style={{ borderBottom: '1px solid var(--color-border)' }}
      >
        <div className="w-16" /> {/* Time column spacer */}
        {weekDays.map((day, idx) => {
          const isTodayDate = isToday(day);
          return (
            <div 
              key={idx}
              className="px-2 py-3 text-center"
            >
              <p 
                className="text-xs font-medium uppercase mb-1"
                style={{ color: 'var(--color-text-muted)' }}
              >
                {format(day, 'EEE')}
              </p>
              <span 
                className={cn(
                  'w-8 h-8 inline-flex items-center justify-center rounded-full text-sm font-semibold',
                  isTodayDate && 'text-white'
                )}
                style={{ 
                  background: isTodayDate ? 'var(--color-primary)' : undefined,
                  color: isTodayDate ? 'white' : 'var(--color-text-primary)'
                }}
              >
                {format(day, 'd')}
              </span>
            </div>
          );
        })}
      </div>

      {/* Time Grid */}
      <div className="flex-1 overflow-y-auto">
        <div className="grid grid-cols-8 min-h-[1440px]">
          {/* Time Labels */}
          <div className="w-16">
            {hours.map((hour) => (
              <div 
                key={hour}
                className="h-[60px] pr-2 text-right text-xs"
                style={{ color: 'var(--color-text-muted)' }}
              >
                {format(new Date().setHours(hour, 0), 'h a')}
              </div>
            ))}
          </div>

          {/* Day Columns */}
          {weekDays.map((day, dayIdx) => {
            const dayTasks = getTasksForDate(day);
            return (
              <div 
                key={dayIdx}
                className="relative"
                style={{ borderLeft: '1px solid var(--color-border-light)' }}
              >
                {hours.map((hour) => (
                  <div 
                    key={hour}
                    className="h-[60px]"
                    style={{ borderBottom: '1px solid var(--color-border-light)' }}
                  />
                ))}
                {/* Tasks positioned absolutely */}
                <div className="absolute inset-0 p-1">
                  {dayTasks.map((task, idx) => (
                    <div
                      key={task.id}
                      className="mb-1"
                      style={{ marginTop: `${idx * 28}px` }}
                    >
                      <CalendarTaskChip task={task} />
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// Day View Component
function DayView({
  currentDate,
  tasks
}: {
  currentDate: Date;
  tasks: CalendarTask[];
}) {
  const hours = Array.from({ length: 24 }, (_, i) => i);

  return (
    <div className="card h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div 
        className="px-4 py-3"
        style={{ borderBottom: '1px solid var(--color-border)' }}
      >
        <p 
          className="text-lg font-semibold"
          style={{ color: 'var(--color-text-primary)' }}
        >
          {format(currentDate, 'EEEE, MMMM d')}
        </p>
        <p 
          className="text-sm"
          style={{ color: 'var(--color-text-muted)' }}
        >
          {tasks.length} task{tasks.length !== 1 ? 's' : ''} scheduled
        </p>
      </div>

      {/* Time Grid */}
      <div className="flex-1 overflow-y-auto">
        <div className="flex min-h-[1440px]">
          {/* Time Labels */}
          <div className="w-20 flex-shrink-0">
            {hours.map((hour) => (
              <div 
                key={hour}
                className="h-[60px] pr-3 text-right text-xs"
                style={{ color: 'var(--color-text-muted)' }}
              >
                {format(new Date().setHours(hour, 0), 'h:mm a')}
              </div>
            ))}
          </div>

          {/* Day Column */}
          <div 
            className="flex-1 relative"
            style={{ borderLeft: '1px solid var(--color-border)' }}
          >
            {hours.map((hour) => (
              <div 
                key={hour}
                className="h-[60px]"
                style={{ borderBottom: '1px solid var(--color-border-light)' }}
              />
            ))}
            
            {/* Tasks */}
            <div className="absolute top-0 left-2 right-2 space-y-2 pt-2">
              {tasks.map((task) => (
                <div 
                  key={task.id}
                  className="p-3 rounded-lg"
                  style={{ 
                    background: STATUS_COLORS[task.status].bgLight,
                    borderLeft: `3px solid ${STATUS_COLORS[task.status].bg}`
                  }}
                >
                  <p 
                    className="font-medium text-sm"
                    style={{ color: 'var(--color-text-primary)' }}
                  >
                    {task.title}
                  </p>
                  {task.project && (
                    <p 
                      className="text-xs mt-0.5"
                      style={{ color: 'var(--color-text-muted)' }}
                    >
                      {task.project}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Calendar Task Chip
function CalendarTaskChip({ task, compact = false }: { task: CalendarTask; compact?: boolean }) {
  const colors = STATUS_COLORS[task.status];
  
  return (
    <div 
      className={cn(
        'rounded text-xs font-medium truncate cursor-pointer transition-all hover:opacity-80',
        compact ? 'px-1.5 py-0.5' : 'px-2 py-1'
      )}
      style={{ 
        background: colors.bgLight,
        color: colors.bg,
        borderLeft: `2px solid ${colors.bg}`
      }}
    >
      {task.title}
    </div>
  );
}

// Unscheduled Task Card
function UnscheduledTaskCard({ task }: { task: CalendarTask }) {
  const colors = STATUS_COLORS[task.status];
  
  return (
    <div 
      className="p-3 rounded-lg cursor-grab hover:shadow-md transition-all"
      style={{ 
        background: 'var(--color-bg-card)',
        border: '1px solid var(--color-border)'
      }}
      draggable
    >
      <div className="flex items-start gap-2">
        <div 
          className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0"
          style={{ background: colors.bg }}
        />
        <div className="min-w-0 flex-1">
          <p 
            className="text-sm font-medium truncate"
            style={{ color: 'var(--color-text-primary)' }}
          >
            {task.title}
          </p>
          {task.project && (
            <p 
              className="text-xs truncate mt-0.5"
              style={{ color: 'var(--color-text-muted)' }}
            >
              {task.project}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

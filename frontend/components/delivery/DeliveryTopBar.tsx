'use client';

import { useState, useEffect } from 'react';
import { 
  Search, 
  Bell, 
  ChevronDown, 
  Play, 
  Pause, 
  Square,
  Plus,
  Settings,
  LogOut,
  User,
  HelpCircle,
  Layers
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

interface ActiveTimer {
  id: string;
  task_title: string;
  started_at: string;
  is_billable: boolean;
}

export function DeliveryTopBar() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [createMenuOpen, setCreateMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  
  // Timer state
  const [activeTimer, setActiveTimer] = useState<ActiveTimer | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Mock active timer - replace with actual API call
  useEffect(() => {
    // Simulating an active timer
    // In real app, fetch from /api/delivery/time-entries/active_timer/
    const mockTimer: ActiveTimer | null = null; // Set to null for no active timer
    setActiveTimer(mockTimer);
  }, []);

  // Timer tick
  useEffect(() => {
    if (activeTimer) {
      const startTime = new Date(activeTimer.started_at).getTime();
      const tick = () => {
        const now = Date.now();
        setElapsedSeconds(Math.floor((now - startTime) / 1000));
      };
      tick();
      const interval = setInterval(tick, 1000);
      return () => clearInterval(interval);
    }
  }, [activeTimer]);

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const unreadNotifications = 5; // Replace with actual count

  const currentDateTime = format(new Date(), 'EEEE MMM d, yyyy, hh:mm a');

  return (
    <header 
      className="h-[60px] flex items-center justify-between px-4 sm:px-6 bg-white"
      style={{ borderBottom: '1px solid var(--color-border)' }}
    >
      {/* Left Section - Logo/Search */}
      <div className="flex items-center gap-4 flex-1 min-w-0">
        {/* Logo - hidden on mobile */}
        <div className="hidden md:flex items-center gap-2 flex-shrink-0">
          <div 
            className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: 'var(--color-primary)' }}
          >
            <Layers className="w-5 h-5 text-white" />
          </div>
          <span className="font-semibold text-sm" style={{ color: 'var(--color-text-primary)' }}>ClientFlow</span>
        </div>

        {/* Search */}
        <div className="flex-1 max-w-xl min-w-0">
        <div 
          className={cn(
            'relative flex items-center transition-all',
            searchFocused && 'ring-2 ring-offset-0 rounded-lg'
          )}
          style={{ 
            ...(searchFocused && { 
              boxShadow: '0 0 0 3px var(--color-primary-light)',
              borderColor: 'var(--color-primary)'
            })
          }}
        >
          <Search 
            className="absolute left-3 w-4 h-4"
            style={{ color: 'var(--color-text-muted)' }}
          />
          <input
            type="text"
            placeholder="Search tasks, projects, spaces..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            className="w-full pl-10 pr-4 py-2 text-sm rounded-lg focus:outline-none"
            style={{ 
              border: '1px solid var(--color-border)',
              background: 'var(--color-bg-muted)'
            }}
          />
          <kbd 
            className="absolute right-3 px-1.5 py-0.5 text-[10px] font-medium rounded"
            style={{ 
              background: 'var(--color-border)',
              color: 'var(--color-text-muted)'
            }}
          >
            ⌘K
          </kbd>
        </div>
        </div>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-2 flex-shrink-0">
        {/* Date/Time Display - hidden on mobile */}
        <div className="hidden lg:flex flex-col items-end mr-2">
          <span className="text-xs font-medium" style={{ color: 'var(--color-text-primary)' }}>
            {currentDateTime}
          </span>
        </div>

        {/* Trial Badge */}
        <div 
          className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap"
          style={{ background: 'var(--color-status-hold)', color: 'white' }}
        >
          <span>Trial</span>
          <span>-</span>
          <span>12 days left</span>
        </div>

        {/* Active Timer Widget */}
        {activeTimer ? (
          <div 
            className="flex items-center gap-3 px-3 py-1.5 rounded-lg timer-active"
          >
            <div className="flex items-center gap-2">
              <div 
                className="w-2 h-2 rounded-full animate-pulse"
                style={{ background: 'var(--color-status-progress)' }}
              />
              <span 
                className="text-sm font-mono font-medium"
                style={{ color: 'var(--color-status-progress)' }}
              >
                {formatTime(elapsedSeconds)}
              </span>
            </div>
            <span 
              className="text-sm truncate max-w-[150px]"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              {activeTimer.task_title}
            </span>
            <div className="flex items-center gap-1">
              <button 
                className="p-1 rounded hover:bg-white/50 transition-colors"
                title="Pause"
              >
                <Pause className="w-3.5 h-3.5" style={{ color: 'var(--color-status-progress)' }} />
              </button>
              <button 
                className="p-1 rounded hover:bg-white/50 transition-colors"
                title="Stop"
              >
                <Square className="w-3.5 h-3.5" style={{ color: 'var(--color-status-hold)' }} />
              </button>
            </div>
          </div>
        ) : (
          <button 
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
            style={{ 
              background: 'var(--color-bg-muted)',
              color: 'var(--color-text-secondary)'
            }}
          >
            <Play className="w-3.5 h-3.5" />
            <span>Start Timer</span>
          </button>
        )}

        {/* Create Button */}
        <div className="relative">
          <button
            onClick={() => setCreateMenuOpen(!createMenuOpen)}
            className="btn btn-primary"
          >
            <Plus className="w-4 h-4" />
            <span>Create</span>
            <ChevronDown className="w-3.5 h-3.5 ml-1" />
          </button>
          
          {createMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setCreateMenuOpen(false)}
              />
              <div 
                className="dropdown-menu absolute right-0 top-full mt-2 z-50"
              >
                <button className="dropdown-item">
                  <div 
                    className="w-6 h-6 rounded flex items-center justify-center"
                    style={{ background: 'var(--color-primary-light)' }}
                  >
                    <Plus className="w-3.5 h-3.5" style={{ color: 'var(--color-primary)' }} />
                  </div>
                  <span>New Task</span>
                </button>
                <button className="dropdown-item">
                  <div 
                    className="w-6 h-6 rounded flex items-center justify-center"
                    style={{ background: 'var(--color-status-completed-bg)' }}
                  >
                    <Plus className="w-3.5 h-3.5" style={{ color: 'var(--color-status-completed)' }} />
                  </div>
                  <span>New Project</span>
                </button>
                <button className="dropdown-item">
                  <div 
                    className="w-6 h-6 rounded flex items-center justify-center"
                    style={{ background: 'var(--color-status-progress-bg)' }}
                  >
                    <Plus className="w-3.5 h-3.5" style={{ color: 'var(--color-status-progress)' }} />
                  </div>
                  <span>New Space</span>
                </button>
              </div>
            </>
          )}
        </div>

        {/* Notifications */}
        <div className="relative">
          <button 
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            className="relative p-2 rounded-lg transition-colors"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            <Bell className="w-5 h-5" />
            {unreadNotifications > 0 && (
              <span 
                className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-semibold flex items-center justify-center"
                style={{ 
                  background: 'var(--color-status-hold)', 
                  color: 'white' 
                }}
              >
                {unreadNotifications > 9 ? '9+' : unreadNotifications}
              </span>
            )}
          </button>

          {notificationsOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setNotificationsOpen(false)}
              />
              <div 
                className="absolute right-0 top-full mt-2 w-80 bg-white rounded-xl shadow-xl border z-50"
                style={{ borderColor: 'var(--color-border)' }}
              >
                <div 
                  className="px-4 py-3 font-semibold text-sm flex items-center justify-between"
                  style={{ borderBottom: '1px solid var(--color-border)' }}
                >
                  <span>Notifications</span>
                  <button 
                    className="text-xs font-medium"
                    style={{ color: 'var(--color-primary)' }}
                  >
                    Mark all read
                  </button>
                </div>
                <div className="max-h-[320px] overflow-y-auto">
                  {/* Notification items */}
                  <div className="p-4 text-center text-sm" style={{ color: 'var(--color-text-muted)' }}>
                    No new notifications
                  </div>
                </div>
                <div 
                  className="px-4 py-2 text-center"
                  style={{ borderTop: '1px solid var(--color-border)' }}
                >
                  <button 
                    className="text-sm font-medium"
                    style={{ color: 'var(--color-primary)' }}
                  >
                    View all notifications
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Help */}
        <button 
          className="p-2 rounded-lg transition-colors"
          style={{ color: 'var(--color-text-secondary)' }}
        >
          <HelpCircle className="w-5 h-5" />
        </button>

        {/* User Avatar */}
        <div className="relative">
          <button 
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            className="flex items-center gap-2 pl-2 pr-1 py-1 rounded-lg transition-colors hover:bg-gray-50"
          >
            <div 
              className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold"
              style={{ background: 'var(--color-primary)', color: 'white' }}
            >
              B
            </div>
            <ChevronDown className="w-3.5 h-3.5" style={{ color: 'var(--color-text-muted)' }} />
          </button>

          {userMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setUserMenuOpen(false)}
              />
              <div 
                className="dropdown-menu absolute right-0 top-full mt-2 w-56 z-50"
              >
                {/* User info */}
                <div className="px-3 py-2 mb-1">
                  <p className="font-medium text-sm">User Account</p>
                  <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                    user@example.com
                  </p>
                </div>
                <div className="dropdown-separator" />
                <button className="dropdown-item">
                  <User className="w-4 h-4" />
                  <span>Profile</span>
                </button>
                <button className="dropdown-item">
                  <Settings className="w-4 h-4" />
                  <span>Settings</span>
                </button>
                <div className="dropdown-separator" />
                <button className="dropdown-item">
                  <Settings className="w-4 h-4" />
                  <span>Admin Console</span>
                </button>
                <div className="dropdown-separator" />
                <button 
                  className="dropdown-item"
                  style={{ color: 'var(--color-status-hold)' }}
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign out</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

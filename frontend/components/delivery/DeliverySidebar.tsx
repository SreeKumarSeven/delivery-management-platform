'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { 
  Home, 
  Inbox, 
  Calendar, 
  Plus, 
  ChevronDown, 
  ChevronRight,
  Settings,
  LayoutGrid,
  Star,
  Users,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSpaces } from '@/hooks/useDelivery';

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

interface SpaceItem {
  id: string;
  name: string;
  is_public: boolean;
}

export function DeliverySidebar() {
  const pathname = usePathname();
  const { data: spaces } = useSpaces();
  const [spacesExpanded, setSpacesExpanded] = useState(true);
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);

  const mainNavItems: NavItem[] = [
    { href: '/delivery', label: 'Home', icon: Home },
    { href: '/delivery/inbox', label: 'Inbox', icon: Inbox, badge: 3 },
    { href: '/delivery/calendar', label: 'Calendar', icon: Calendar },
  ];

  const isActiveRoute = (href: string) => {
    if (href === '/delivery') {
      return pathname === '/delivery';
    }
    return pathname?.startsWith(href);
  };

  return (
    <aside 
      className="w-[260px] flex flex-col h-full"
      style={{ background: 'var(--color-sidebar-bg)' }}
    >
      {/* Organization Badge */}
      <div 
        className="px-5 py-4 flex items-center gap-3"
        style={{ borderBottom: '1px solid var(--color-sidebar-border)' }}
      >
        <div 
          className="w-10 h-10 rounded-lg flex items-center justify-center font-bold text-lg"
          style={{ background: 'var(--color-primary)', color: 'white' }}
        >
          T
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-white opacity-70">
              ORG
            </span>
          </div>
          <p className="text-white font-semibold text-sm truncate">
            Thor Signia
          </p>
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto sidebar-scrollbar">
        {mainNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = isActiveRoute(item.href);
          
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'sidebar-nav-item relative',
                isActive && 'active'
              )}
            >
              <Icon className="w-[18px] h-[18px]" />
              <span className="flex-1">{item.label}</span>
              {item.badge && item.badge > 0 && (
                <span 
                  className="min-w-[20px] h-5 px-1.5 rounded-full text-xs font-medium flex items-center justify-center"
                  style={{ 
                    background: 'var(--color-status-hold)', 
                    color: 'white' 
                  }}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}

        {/* Spaces Section */}
        <div className="pt-5 mt-4" style={{ borderTop: '1px solid var(--color-sidebar-border)' }}>
          <button
            onClick={() => setSpacesExpanded(!spacesExpanded)}
            className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--color-sidebar-text)' }}
          >
            <span className="flex items-center gap-2">
              <Star className="w-3.5 h-3.5" />
              Spaces
            </span>
            <span className="flex items-center gap-1">
              {spacesExpanded ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </span>
          </button>

          {spacesExpanded && (
            <div className="mt-1 space-y-0.5">
              {spaces && spaces.length > 0 ? (
                spaces.slice(0, 5).map((space: SpaceItem) => (
                  <Link
                    key={space.id}
                    href={`/delivery/spaces/${space.id}`}
                    className={cn(
                      'sidebar-nav-item pl-8',
                      pathname?.includes(space.id) && 'active'
                    )}
                  >
                    <div 
                      className="w-2 h-2 rounded-full"
                      style={{ 
                        background: space.is_public 
                          ? 'var(--color-status-completed)' 
                          : 'var(--color-status-progress)' 
                      }}
                    />
                    <span className="truncate">{space.name}</span>
                  </Link>
                ))
              ) : (
                <div 
                  className="px-8 py-3 text-xs"
                  style={{ color: 'var(--color-sidebar-text)' }}
                >
                  No spaces yet
                </div>
              )}
              
              {spaces && spaces.length > 5 && (
                <Link
                  href="/delivery/spaces"
                  className="sidebar-nav-item pl-8 text-xs"
                  style={{ color: 'var(--color-sidebar-text)' }}
                >
                  View all ({spaces.length})
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Browse All Link */}
        <Link
          href="/delivery/browse"
          className="sidebar-nav-item mt-2"
        >
          <LayoutGrid className="w-[18px] h-[18px]" />
          <span>Browse All</span>
        </Link>

        {/* Customers Section */}
        <Link
          href="/delivery/customers"
          className="sidebar-nav-item mt-2"
        >
          <Users className="w-[18px] h-[18px]" />
          <span>Customers</span>
        </Link>
      </nav>

      {/* Bottom Section - New Button */}
      <div 
        className="p-3"
        style={{ borderTop: '1px solid var(--color-sidebar-border)' }}
      >
        <Link
          href="/delivery/new"
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg font-medium text-sm transition-all"
          style={{ 
            background: 'var(--color-primary)',
            color: 'white'
          }}
        >
          <Plus className="w-4 h-4" />
          <span>New</span>
        </Link>
      </div>

      {/* User Section */}
      <div 
        className="p-3 flex items-center gap-3"
        style={{ borderTop: '1px solid var(--color-sidebar-border)' }}
      >
        <div 
          className="w-8 h-8 rounded-full flex items-center justify-center font-semibold text-sm"
          style={{ background: 'var(--color-primary)', color: 'white' }}
        >
          B
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-white truncate">
            User Account
          </p>
          <p 
            className="text-xs truncate"
            style={{ color: 'var(--color-sidebar-text)' }}
          >
            user@example.com
          </p>
        </div>
        <button 
          className="p-1.5 rounded-lg transition-colors"
          style={{ color: 'var(--color-sidebar-text)' }}
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
}

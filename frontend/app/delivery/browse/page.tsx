'use client';

import { useState, useMemo } from 'react';
import { 
  Search, 
  LayoutGrid, 
  List,
  Layers,
  FolderKanban,
  Users,
  Calendar,
  Globe,
  Lock,
  Star,
} from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { useSpaces, useProjects } from '@/hooks/useDelivery';
import type { Space, Project } from '@/lib/api/delivery';

type ViewMode = 'grid' | 'list';
type FilterType = 'all' | 'spaces' | 'projects';

export default function BrowsePage() {
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [filter, setFilter] = useState<FilterType>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch real data from API
  const { data: spaces = [], isLoading: spacesLoading } = useSpaces();
  const { data: projects = [], isLoading: projectsLoading } = useProjects();

  const isLoading = spacesLoading || projectsLoading;

  // Filter and search
  const filteredSpaces = useMemo(() => {
    if (filter === 'projects') return [];
    if (!spaces) return [];
    return spaces.filter(s => 
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.description?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [spaces, searchQuery, filter]);

  const filteredProjects = useMemo(() => {
    if (filter === 'spaces') return [];
    if (!projects) return [];
    return projects.filter(p => {
      const projectNameMatch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
      if (projectNameMatch) return true;
      
      // Find space name if space ID exists
      if (p.space && spaces) {
        const space = spaces.find(s => s.id === p.space);
        if (space && space.name.toLowerCase().includes(searchQuery.toLowerCase())) {
          return true;
        }
      }
      return false;
    });
  }, [projects, spaces, searchQuery, filter]);

  // Get starred items (if API supports it)
  const starredItems = useMemo(() => {
    const starred: (Space | Project)[] = [];
    // Note: API may not have is_starred field, adjust based on actual API response
    if (spaces) {
      spaces.forEach(s => {
        if ((s as any).is_starred || (s as any).is_favorite) {
          starred.push(s);
        }
      });
    }
    if (projects) {
      projects.forEach(p => {
        if ((p as any).is_starred || (p as any).is_favorite) {
          starred.push(p);
        }
      });
    }
    return starred;
  }, [spaces, projects]);

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div 
        className="px-4 sm:px-6 py-4 bg-white flex-shrink-0"
        style={{ borderBottom: '1px solid var(--color-border)' }}
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 
              className="text-xl font-bold"
              style={{ color: 'var(--color-text-primary)' }}
            >
              Browse All
            </h1>
            <p 
              className="text-sm mt-0.5"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              Explore all spaces and projects
            </p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 min-w-0">
            {/* Search */}
            <div className="relative flex-1 sm:flex-initial sm:max-w-md min-w-0">
              <Search 
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4"
                style={{ color: 'var(--color-text-muted)' }}
              />
              <input
                type="text"
                placeholder="Search spaces and projects..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input pl-9 w-full"
              />
            </div>

            {/* Filter Tabs */}
            <div className="tab-list inline-flex overflow-x-auto pb-1 sm:pb-0">
              {(['all', 'spaces', 'projects'] as FilterType[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={cn('tab-trigger capitalize whitespace-nowrap flex-shrink-0', filter === f && 'active')}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* View Toggle */}
          <div 
            className="flex items-center p-1 rounded-lg flex-shrink-0"
            style={{ background: 'var(--color-bg-muted)' }}
          >
            <button
              onClick={() => setViewMode('grid')}
              className={cn(
                'p-1.5 rounded transition-all',
                viewMode === 'grid' && 'bg-white shadow-sm'
              )}
              style={{ color: viewMode === 'grid' ? 'var(--color-text-primary)' : 'var(--color-text-muted)' }}
              title="Grid view"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={cn(
                'p-1.5 rounded transition-all',
                viewMode === 'list' && 'bg-white shadow-sm'
              )}
              style={{ color: viewMode === 'list' ? 'var(--color-text-primary)' : 'var(--color-text-muted)' }}
              title="List view"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
              Loading...
            </div>
          </div>
        ) : filteredSpaces.length === 0 && filteredProjects.length === 0 && !searchQuery && filter === 'all' ? (
          /* Empty State - No data at all */
          <div className="flex flex-col items-center justify-center py-16">
            <div 
              className="w-16 h-16 rounded-full flex items-center justify-center mb-4"
              style={{ background: 'var(--color-bg-muted)' }}
            >
              <Layers className="w-8 h-8" style={{ color: 'var(--color-text-muted)' }} />
            </div>
            <p 
              className="text-lg font-semibold mb-1"
              style={{ color: 'var(--color-text-primary)' }}
            >
              No spaces or projects yet
            </p>
            <p 
              className="text-sm mb-4"
              style={{ color: 'var(--color-text-muted)' }}
            >
              Create your first space or project to get started
            </p>
            <Link 
              href="/delivery/new"
              className="btn btn-primary whitespace-nowrap"
            >
              Create Space or Project
            </Link>
          </div>
        ) : (
          <>
            {/* Starred Section */}
            {starredItems.length > 0 && filter === 'all' && (
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-4">
              <Star className="w-4 h-4" style={{ color: 'var(--color-status-progress)' }} />
              <h2 
                className="font-semibold text-sm"
                style={{ color: 'var(--color-text-primary)' }}
              >
                Starred
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {starredItems.map((item) => (
                'project_count' in item ? (
                  <SpaceCard key={item.id} space={item as Space} viewMode={viewMode} />
                ) : (
                  <ProjectCard key={item.id} project={item as Project} viewMode={viewMode} spaces={spaces} />
                )
              ))}
            </div>
          </div>
        )}

        {/* Spaces Section */}
        {filteredSpaces.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-4">
              <Layers className="w-4 h-4" style={{ color: 'var(--color-status-completed)' }} />
              <h2 
                className="font-semibold text-sm"
                style={{ color: 'var(--color-text-primary)' }}
              >
                Spaces ({filteredSpaces.length})
              </h2>
            </div>
            {viewMode === 'grid' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredSpaces.map((space) => (
                  <SpaceCard key={space.id} space={space} viewMode={viewMode} />
                ))}
              </div>
            ) : (
              <div className="card overflow-hidden">
                {filteredSpaces.map((space, idx) => (
                  <SpaceCard key={space.id} space={space} viewMode={viewMode} isLast={idx === filteredSpaces.length - 1} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Projects Section */}
        {filteredProjects.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-4">
              <FolderKanban className="w-4 h-4" style={{ color: 'var(--color-primary)' }} />
              <h2 
                className="font-semibold text-sm"
                style={{ color: 'var(--color-text-primary)' }}
              >
                Projects ({filteredProjects.length})
              </h2>
            </div>
            {viewMode === 'grid' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredProjects.map((project) => (
                  <ProjectCard key={project.id} project={project} viewMode={viewMode} spaces={spaces} />
                ))}
              </div>
            ) : (
              <div className="card overflow-hidden">
                {filteredProjects.map((project, idx) => (
                  <ProjectCard key={project.id} project={project} viewMode={viewMode} isLast={idx === filteredProjects.length - 1} spaces={spaces} />
                ))}
              </div>
            )}
          </div>
        )}

            {/* Empty State - Search/Filter returned no results */}
            {filteredSpaces.length === 0 && filteredProjects.length === 0 && (searchQuery || filter !== 'all') && (
              <div className="flex flex-col items-center justify-center py-16">
                <div 
                  className="w-16 h-16 rounded-full flex items-center justify-center mb-4"
                  style={{ background: 'var(--color-bg-muted)' }}
                >
                  <Search className="w-8 h-8" style={{ color: 'var(--color-text-muted)' }} />
                </div>
                <p 
                  className="text-lg font-semibold mb-1"
                  style={{ color: 'var(--color-text-primary)' }}
                >
                  No results found
                </p>
                <p 
                  className="text-sm"
                  style={{ color: 'var(--color-text-muted)' }}
                >
                  Try adjusting your search or filters
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// Space Card Component
function SpaceCard({ space, viewMode, isLast }: { space: Space; viewMode: ViewMode; isLast?: boolean }) {
  const memberCount = (space as any).member_count || 0;
  const projectCount = (space as any).project_count || (space as any).projects?.length || 0;
  const isStarred = (space as any).is_starred || (space as any).is_favorite || false;

  if (viewMode === 'list') {
    return (
      <Link 
        href={`/delivery/spaces/${space.id}`}
        className="flex items-center gap-3 sm:gap-4 px-4 py-3 hover:bg-gray-50 transition-colors"
        style={{ borderBottom: isLast ? 'none' : '1px solid var(--color-border-light)' }}
      >
        <div 
          className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ background: 'var(--color-status-completed-bg)' }}
        >
          <Layers className="w-5 h-5" style={{ color: 'var(--color-status-completed)' }} />
        </div>
        <div className="flex-1 min-w-0">
          <p 
            className="font-medium truncate"
            style={{ color: 'var(--color-text-primary)' }}
          >
            {space.name}
          </p>
          <p 
            className="text-sm truncate"
            style={{ color: 'var(--color-text-muted)' }}
          >
            {space.description || 'No description'}
          </p>
        </div>
        <div className="flex items-center gap-2 sm:gap-4 text-sm flex-shrink-0" style={{ color: 'var(--color-text-muted)' }}>
          <span className="flex items-center gap-1 whitespace-nowrap">
            <Users className="w-4 h-4 flex-shrink-0" />
            <span className="hidden sm:inline">{memberCount}</span>
            <span className="sm:hidden">{memberCount}</span>
          </span>
          <span className="flex items-center gap-1 whitespace-nowrap hidden sm:flex">
            <FolderKanban className="w-4 h-4 flex-shrink-0" />
            {projectCount}
          </span>
          {space.is_public ? (
            <Globe className="w-4 h-4 flex-shrink-0" />
          ) : (
            <Lock className="w-4 h-4 flex-shrink-0" />
          )}
        </div>
      </Link>
    );
  }

  return (
    <Link 
      href={`/delivery/spaces/${space.id}`}
      className="card card-hover p-5 block"
    >
      <div className="flex items-start justify-between mb-3">
        <div 
          className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ background: 'var(--color-status-completed-bg)' }}
        >
          <Layers className="w-5 h-5" style={{ color: 'var(--color-status-completed)' }} />
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          {isStarred && (
            <Star 
              className="w-4 h-4"
              style={{ color: 'var(--color-status-progress)', fill: 'var(--color-status-progress)' }}
            />
          )}
          {space.is_public ? (
            <Globe className="w-4 h-4" style={{ color: 'var(--color-text-muted)' }} />
          ) : (
            <Lock className="w-4 h-4" style={{ color: 'var(--color-text-muted)' }} />
          )}
        </div>
      </div>
      <h3 
        className="font-semibold mb-1 truncate"
        style={{ color: 'var(--color-text-primary)' }}
      >
        {space.name}
      </h3>
      <p 
        className="text-sm mb-3 line-clamp-2"
        style={{ color: 'var(--color-text-muted)' }}
      >
        {space.description || 'No description'}
      </p>
      <div className="flex items-center gap-3 text-xs flex-wrap" style={{ color: 'var(--color-text-muted)' }}>
        <span className="flex items-center gap-1 whitespace-nowrap">
          <Users className="w-3.5 h-3.5 flex-shrink-0" />
          {memberCount} {memberCount === 1 ? 'member' : 'members'}
        </span>
        <span className="flex items-center gap-1 whitespace-nowrap">
          <FolderKanban className="w-3.5 h-3.5 flex-shrink-0" />
          {projectCount} {projectCount === 1 ? 'project' : 'projects'}
        </span>
      </div>
    </Link>
  );
}

// Project Card Component
function ProjectCard({ project, viewMode, isLast, spaces }: { project: Project; viewMode: ViewMode; isLast?: boolean; spaces?: Space[] }) {
  const taskCount = (project as any).task_count || (project as any).tasks?.length || 0;
  const completedTaskCount = (project as any).completed_task_count || (project as any).completed_tasks?.length || 0;
  const progress = taskCount > 0 
    ? Math.round((completedTaskCount / taskCount) * 100) 
    : 0;
  const projectColor = '#3B82F6'; // Default color
  const isStarred = (project as any).is_starred || (project as any).is_favorite || false;

  if (viewMode === 'list') {
    return (
      <Link 
        href={`/delivery/projects/${project.id}`}
        className="flex items-center gap-3 sm:gap-4 px-4 py-3 hover:bg-gray-50 transition-colors"
        style={{ borderBottom: isLast ? 'none' : '1px solid var(--color-border-light)' }}
      >
        <div 
          className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ background: `${projectColor}20` }}
        >
          <FolderKanban className="w-5 h-5" style={{ color: projectColor }} />
        </div>
        <div className="flex-1 min-w-0">
          <p 
            className="font-medium truncate"
            style={{ color: 'var(--color-text-primary)' }}
          >
            {project.name}
          </p>
          <p 
            className="text-sm truncate"
            style={{ color: 'var(--color-text-muted)' }}
          >
            {(() => {
              if (project.space && spaces) {
                const space = spaces.find(s => s.id === project.space);
                return space?.name || 'No space';
              }
              return 'No space';
            })()}
          </p>
        </div>
        <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0">
          <div className="w-20 sm:w-24 hidden sm:block">
            <div 
              className="h-1.5 rounded-full overflow-hidden"
              style={{ background: 'var(--color-bg-muted)' }}
            >
              <div 
                className="h-full rounded-full"
                style={{ width: `${progress}%`, background: projectColor }}
              />
            </div>
            <p 
              className="text-xs mt-0.5 text-center"
              style={{ color: 'var(--color-text-muted)' }}
            >
              {progress}%
            </p>
          </div>
          {project.due_date && (
            <span 
              className="text-sm flex items-center gap-1 whitespace-nowrap"
              style={{ color: 'var(--color-text-muted)' }}
            >
              <Calendar className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="hidden sm:inline">{format(new Date(project.due_date), 'MMM d')}</span>
              <span className="sm:hidden">{format(new Date(project.due_date), 'M/d')}</span>
            </span>
          )}
        </div>
      </Link>
    );
  }

  return (
    <Link 
      href={`/delivery/projects/${project.id}`}
      className="card card-hover p-5 block"
    >
      <div className="flex items-start justify-between mb-3">
        <div 
          className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ background: `${projectColor}20` }}
        >
          <FolderKanban className="w-5 h-5" style={{ color: projectColor }} />
        </div>
        {isStarred && (
          <Star 
            className="w-4 h-4 flex-shrink-0"
            style={{ color: 'var(--color-status-progress)', fill: 'var(--color-status-progress)' }}
          />
        )}
      </div>
      <h3 
        className="font-semibold mb-1 truncate"
        style={{ color: 'var(--color-text-primary)' }}
      >
        {project.name}
      </h3>
      <p 
        className="text-xs mb-3 truncate"
        style={{ color: 'var(--color-text-muted)' }}
      >
        {(() => {
          if (project.space && spaces) {
            const space = spaces.find(s => s.id === project.space);
            return space?.name || 'No space';
          }
          return 'No space';
        })()}
      </p>
      
      {/* Progress */}
      {taskCount > 0 && (
        <div className="mb-3">
          <div className="flex items-center justify-between text-xs mb-1">
            <span style={{ color: 'var(--color-text-muted)' }}>Progress</span>
            <span style={{ color: 'var(--color-text-secondary)' }}>{progress}%</span>
          </div>
          <div 
            className="h-1.5 rounded-full overflow-hidden"
            style={{ background: 'var(--color-bg-muted)' }}
          >
            <div 
              className="h-full rounded-full transition-all"
              style={{ width: `${progress}%`, background: projectColor }}
            />
          </div>
        </div>
      )}

      <div className="flex items-center justify-between text-xs flex-wrap gap-2" style={{ color: 'var(--color-text-muted)' }}>
        <span className="whitespace-nowrap">{completedTaskCount}/{taskCount} tasks</span>
        {project.due_date && (
          <span className="flex items-center gap-1 whitespace-nowrap">
            <Calendar className="w-3 h-3 flex-shrink-0" />
            {format(new Date(project.due_date), 'MMM d')}
          </span>
        )}
      </div>
    </Link>
  );
}

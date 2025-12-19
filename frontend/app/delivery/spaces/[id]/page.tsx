'use client';

import { useSpace, useProjects, useSpaceDashboard } from '@/hooks/useDelivery';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Plus, Calendar, Users, CheckCircle } from 'lucide-react';
import { CreateProjectModal } from '@/components/delivery/CreateProjectModal';
import { useState } from 'react';

export default function SpaceDetailPage() {
  const params = useParams();
  const spaceId = params.id as string;
  
  const { data: space, isLoading: spaceLoading } = useSpace(spaceId);
  const { data: projects, isLoading: projectsLoading } = useProjects(spaceId);
  const { data: dashboard } = useSpaceDashboard(spaceId);
  const [createProjectOpen, setCreateProjectOpen] = useState(false);

  if (spaceLoading) {
    return <div className="p-8">Loading...</div>;
  }

  if (!space) {
    return <div className="p-8">Space not found</div>;
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{space.name}</h1>
            <p className="text-gray-600 mt-2">{space.description}</p>
          </div>
          <button
            onClick={() => setCreateProjectOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            New Project
          </button>
        </div>
      </div>

      {/* Dashboard Stats */}
      {dashboard && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="text-2xl font-bold text-gray-900">{dashboard.total_projects || 0}</div>
            <div className="text-sm text-gray-600 mt-1">Total Projects</div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="text-2xl font-bold text-gray-900">{dashboard.total_tasks || 0}</div>
            <div className="text-sm text-gray-600 mt-1">Total Tasks</div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="text-2xl font-bold text-green-600">{dashboard.completed_tasks || 0}</div>
            <div className="text-sm text-gray-600 mt-1">Completed</div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="text-2xl font-bold text-blue-600">{dashboard.billable_hours || 0}h</div>
            <div className="text-sm text-gray-600 mt-1">Billable Hours</div>
          </div>
        </div>
      )}

      {/* Projects List */}
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Projects</h2>
        {projectsLoading ? (
          <div className="text-center py-8">
            <p className="text-gray-500">Loading projects...</p>
          </div>
        ) : projects && projects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((project) => (
              <Link
                key={project.id}
                href={`/delivery/projects/${project.id}`}
                className="block p-6 bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-3">
                  <h3 className="text-lg font-semibold text-gray-900">{project.name}</h3>
                  <span className={`px-2 py-1 text-xs rounded ${
                    project.status === 'active' ? 'bg-green-100 text-green-700' :
                    project.status === 'completed' ? 'bg-blue-100 text-blue-700' :
                    'bg-gray-100 text-gray-700'
                  }`}>
                    {project.status}
                  </span>
                </div>
                <p className="text-gray-600 text-sm mb-4 line-clamp-2">{project.description}</p>
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-4 text-gray-500">
                    <span className="flex items-center gap-1">
                      <CheckCircle className="w-4 h-4" />
                      {project.completed_task_count || 0}/{project.task_count || 0}
                    </span>
                    {project.progress_percentage !== undefined && (
                      <span>{project.progress_percentage}%</span>
                    )}
                  </div>
                </div>
                {project.progress_percentage !== undefined && (
                  <div className="mt-3 h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 transition-all"
                      style={{ width: `${project.progress_percentage}%` }}
                    />
                  </div>
                )}
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
            <p className="text-gray-500 mb-4">No projects yet</p>
            <button
              onClick={() => setCreateProjectOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Create your first project
            </button>
          </div>
        )}
      </div>

      <CreateProjectModal open={createProjectOpen} onOpenChange={setCreateProjectOpen} spaceId={spaceId} />
    </div>
  );
}

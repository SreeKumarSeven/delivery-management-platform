# Project Delivery Module - Complete Implementation Guide

## Overview

A complete Astravue-like project management module implemented as a production-grade feature in the ClientFlow Platform. This module follows a **list-first canonical design** where all tasks are stored and manipulated in list form, with Kanban, Calendar, and Dashboards as derived projections.

## Architecture

### System Hierarchy

```
Organization
└── Spaces (hard isolation boundary)
    └── Projects
        ├── Tasks (canonical execution atom)
        │   ├── Subtasks
        │   ├── Checklists
        │   ├── Dependencies
        │   ├── Time Entries
        │   └── Activity Log
        ├── Customers
        │   ├── Accounts
        │   └── Contacts
        ├── Calendar (derived)
        ├── Dashboards (derived)
        └── Files
```

### Core Principles

1. **List View is Canonical**: All tasks stored in list form
2. **Derived Views**: Kanban, Calendar, Dashboards are projections
3. **Space Isolation**: Hard boundary - no data leaks across spaces
4. **Project-Scoped Statuses**: Each project defines its own workflow
5. **No Global Enums**: Statuses, priorities, custom fields are scoped

## Backend Implementation

### Models (24 Total)

Located in `backend/project_delivery/models.py`:

- **Spaces**: `Space`, `SpaceMembership`
- **Projects**: `Project`, `ProjectMembership`, `ProjectTaskStatus`
- **Tasks**: `Task`, `Subtask`, `ChecklistItem`, `TaskDependency`
- **Priorities & Tags**: `TaskPriority`, `TaskTag`
- **Customers**: `CustomerAccount`, `CustomerContact`
- **Time Tracking**: `TimeEntry`
- **Custom Fields**: `SpaceCustomFieldDefinition`, `ProjectCustomFieldDefinition`, `TaskCustomFieldValue`
- **Comments & Mentions**: `TaskComment`, `TaskMention`
- **Attachments**: `TaskAttachment`
- **Inbox**: `InboxItem`, `Reminder`
- **Views**: `SavedListView`
- **Activity**: `TaskActivityLog`
- **Files**: `File`
- **Integrations**: `GoogleCalendarIntegration`

### API Endpoints

Base URL: `/api/delivery/`

#### Spaces
- `GET /spaces/` - List spaces
- `GET /spaces/{id}/` - Get space details
- `POST /spaces/` - Create space
- `GET /spaces/browse_all/` - Browse available/joined spaces
- `GET /spaces/{id}/dashboard/` - Space dashboard metrics

#### Projects
- `GET /projects/` - List projects
- `GET /projects/{id}/` - Get project details
- `POST /projects/` - Create project
- `POST /projects/{id}/duplicate/` - Duplicate project
- `GET /projects/{id}/dashboard/` - Project dashboard metrics

#### Tasks
- `GET /tasks/` - List tasks (canonical list view)
- `GET /tasks/{id}/` - Get task details
- `POST /tasks/` - Create task
- `PATCH /tasks/{id}/` - Update task
- `POST /tasks/{id}/duplicate/` - Duplicate task
- `POST /tasks/{id}/move/` - Move task across projects/spaces
- `POST /tasks/{id}/complete/` - Complete task (handles recurrence)
- `GET /tasks/personal/` - Get personal tasks

#### Time Tracking
- `GET /time-entries/` - List time entries
- `POST /time-entries/` - Create time entry
- `POST /time-entries/start_timer/` - Start timer (auto-stops existing)
- `POST /time-entries/stop_timer/` - Stop active timer
- `GET /time-entries/active_timer/` - Get active timer
- `GET /time-entries/summary/` - Time summary (by task/project)

#### Inbox
- `GET /inbox-items/` - List inbox items
- `POST /inbox-items/{id}/mark_read/` - Mark as read
- `POST /inbox-items/mark_all_read/` - Mark all as read

### Business Logic Services

Located in `backend/project_delivery/services.py`:

1. **TaskDuplicationService**: Duplicates tasks with full structure (subtasks, checklists, attachments, custom fields, tags, dependencies)
2. **TaskMoveService**: Moves tasks across projects/spaces with custom field migration
3. **RecurrenceService**: Creates next occurrence when recurring task is completed
4. **TimerService**: Enforces one active timer per user
5. **DashboardMetricsService**: Calculates project and space dashboard metrics
6. **MentionService**: Processes @mentions in comments and creates inbox items

### Key Features

#### Task Completion Validation
- Implemented in `Task.clean()` method
- Prevents completion if any checklist item is incomplete
- Raises `ValidationError` with clear message

#### Recurrence Engine
- Next occurrence created only when current task is completed
- Supports daily, weekly, bi-weekly, monthly frequencies
- Configurable: include subtasks, checklists, attachments

#### Timer Enforcement
- One active timer per user enforced in `TimerService.start_timer()`
- Automatically stops existing timer when starting new one
- Timer duration calculated from `started_at` to `ended_at`

## Frontend Implementation

### Tech Stack

- **Framework**: Next.js 15.5.2 (App Router)
- **React**: 19.1.0
- **UI Libraries**: Radix UI, Tailwind CSS 4
- **State Management**: TanStack React Query
- **Forms**: React Hook Form + Zod validation
- **Icons**: Lucide React

### Structure

```
frontend/
├── app/delivery/          # Delivery module routes
│   ├── page.tsx           # Home page
│   ├── calendar/          # Calendar page
│   ├── inbox/             # Inbox page
│   ├── settings/          # Settings page
│   ├── spaces/[id]/       # Space detail
│   ├── projects/[id]/      # Project detail
│   └── tasks/[id]/        # Task detail
├── components/delivery/   # Delivery components
│   ├── TaskDrawer.tsx     # Task detail drawer
│   ├── KanbanView.tsx     # Kanban board
│   ├── CreateSpaceModal.tsx
│   ├── CreateProjectModal.tsx
│   ├── CreateTaskModal.tsx
│   ├── DeliverySidebar.tsx
│   ├── DeliveryTopBar.tsx
│   ├── GoogleCalendarSync.tsx
│   ├── FileUpload.tsx
│   └── FileManager.tsx
├── hooks/useDelivery.ts   # React Query hooks
└── lib/
    ├── api/delivery.ts    # API client
    └── validation/delivery.ts  # Zod schemas
```

### Pages

1. **Home** (`/delivery`): Lists all spaces
2. **Space Detail** (`/delivery/spaces/[id]`): Shows projects in space, space dashboard
3. **Project Detail** (`/delivery/projects/[id]`): Task list/Kanban view, project dashboard
4. **Task Detail** (`/delivery/tasks/[id]`): Task drawer with all details
5. **Calendar** (`/delivery/calendar`): Day/Week/Month views with unscheduled section
6. **Inbox** (`/delivery/inbox`): Mentions, notifications, reminders
7. **Settings** (`/delivery/settings`): Google Calendar sync, preferences

### Features

#### Calendar Views
- **Day View**: Single day with hourly breakdown
- **Week View**: 7-day grid with tasks
- **Month View**: Full month calendar grid
- **Unscheduled Section**: Tasks without due dates (delivery risk indicator)

#### Kanban View
- Derived from list (doesn't own state)
- Drag-and-drop between status columns
- Shows task cards with priority, owners, due dates
- Updates task status via API

#### Task Drawer
- Slide-in drawer from right
- Tabs: Details, Subtasks, Checklist, Dependencies, Time, Activity
- Inline editing for title, description, dates
- File attachments section
- Comments with @mention support

#### Form Validation
- Zod schemas for all forms
- Client-side validation with error messages
- Server-side error handling
- Field-level error display

#### File Management
- Drag-and-drop upload
- File list with download/delete
- Supports all file types
- Scoped to space/project/task

#### Google Calendar Sync
- OAuth integration UI
- Sync settings (owned tasks only, include completed, etc.)
- Manual sync trigger
- Sync status display

## Setup Instructions

### Backend

1. **Run Migrations**:
```bash
cd backend
python manage.py makemigrations project_delivery
python manage.py migrate project_delivery
```

2. **Create Default Priorities** (optional):
You may want to create default priorities (Low, Medium, High) for each space.

### Frontend

1. **Install Dependencies** (already done):
```bash
cd frontend
npm install
```

2. **Start Dev Server**:
```bash
npm run dev
```

3. **Access**:
Navigate to `http://localhost:3000/delivery`

## API Usage Examples

### Create a Space
```typescript
const space = await spacesApi.create({
  name: 'Marketing Team',
  description: 'Marketing projects and tasks',
  is_public: false,
});
```

### Create a Project
```typescript
const project = await projectsApi.create({
  space: spaceId,
  name: 'Website Redesign',
  description: 'Complete website overhaul',
  is_public: true,
  assign_space_admins_as_project_admins: true,
});
```

### Create a Task
```typescript
const task = await tasksApi.create({
  space: spaceId,
  project: projectId,
  title: 'Design homepage',
  description: 'Create new homepage design',
  due_date: '2025-12-25T00:00:00Z',
  owner_ids: [userId1, userId2],
  tag_ids: [tagId1],
});
```

### Start Timer
```typescript
const timer = await timeEntriesApi.startTimer(taskId);
// Automatically stops any existing active timer
```

### Complete Task (with recurrence)
```typescript
await tasksApi.complete(taskId, statusId);
// If task is recurring, next occurrence is automatically created
```

## Testing Checklist

- [ ] Create space (public/private)
- [ ] Create project in space
- [ ] Create task in project
- [ ] Add subtasks and checklist items
- [ ] Try to complete task with incomplete checklist (should fail)
- [ ] Complete all checklist items, then complete task (should succeed)
- [ ] Duplicate task with options
- [ ] Move task to different project
- [ ] Start timer (should stop existing timer)
- [ ] View calendar (day/week/month)
- [ ] View Kanban board
- [ ] Upload file to task
- [ ] Add comment with @mention
- [ ] Check inbox for mention notification
- [ ] View project dashboard metrics
- [ ] View space dashboard metrics

## Future Enhancements

1. **Advanced Calendar**: Recurring task preview, calendar export
2. **Enhanced Kanban**: Custom column widths, swimlanes
3. **Time Reports**: PDF/CSV export with filters
4. **Custom Views**: More filter options, saved view sharing
5. **Mobile App**: React Native implementation
6. **Webhooks**: External integrations
7. **Templates**: Project and task templates

## Notes

- All dates stored in UTC, displayed in user's timezone
- Soft deletion for tasks (deleted_at field)
- Activity log tracks all changes
- Mentions create inbox items and email notifications
- Recurrence engine runs synchronously on task completion
- Timer enforcement prevents multiple active timers per user

# Delivery Management Platform

A complete project delivery management system with task tracking, time management, and team collaboration features.

## Features

- **Spaces & Projects**: Organize work into spaces and projects with customizable workflows
- **Task Management**: Full-featured task system with subtasks, checklists, dependencies, and priorities
- **Time Tracking**: Track time spent on tasks with timer functionality
- **Calendar Views**: Day, week, and month calendar views with unscheduled task tracking
- **Kanban Boards**: Visual kanban boards derived from task lists
- **Team Collaboration**: Comments, mentions, and activity logs
- **Customer Management**: Link projects to customer accounts and contacts
- **File Management**: Attach files to tasks, projects, and spaces
- **Google Calendar Integration**: Sync tasks with Google Calendar
- **Inbox**: Centralized inbox for mentions, notifications, and reminders
- **Custom Fields**: Define custom fields at space and project levels
- **Workflow Automation**: Automate task workflows with rules

## Architecture

### Backend
- **Framework**: Django 5.2.5 with Django REST Framework
- **Database**: PostgreSQL (configurable)
- **API**: RESTful API with comprehensive endpoints

### Frontend
- **Framework**: Next.js 15.5.2 (App Router)
- **React**: 19.1.0
- **UI Libraries**: Radix UI, Tailwind CSS 4
- **State Management**: TanStack React Query
- **Forms**: React Hook Form + Zod validation

## Project Structure

```
delivery-management-platform/
├── backend/
│   └── project_delivery/     # Django app with models, views, serializers
├── frontend/
│   ├── app/delivery/         # Next.js pages
│   ├── components/delivery/  # React components
│   ├── hooks/                # React Query hooks
│   └── lib/                  # API client and utilities
└── docs/
    └── PROJECT_DELIVERY_IMPLEMENTATION.md
```

## Setup

### Backend Setup

1. Install dependencies:
```bash
cd backend
pip install -r requirements.txt
```

2. Configure Django settings (add to your Django project's settings.py):
```python
INSTALLED_APPS = [
    # ... other apps
    'project_delivery',
]

# Add to urls.py
urlpatterns = [
    # ... other patterns
    path('api/delivery/', include('project_delivery.urls')),
]
```

3. Run migrations:
```bash
python manage.py migrate project_delivery
```

### Frontend Setup

1. Install dependencies:
```bash
cd frontend
npm install
```

2. Configure environment variables:
```bash
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

3. Run development server:
```bash
npm run dev
```

## Documentation

See `docs/PROJECT_DELIVERY_IMPLEMENTATION.md` for detailed implementation guide.

## License

[Add your license here]


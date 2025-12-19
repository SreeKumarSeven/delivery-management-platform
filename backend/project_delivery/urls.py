from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    # User & Onboarding
    UserPreferenceViewSet, PersonalTaskStatusViewSet, TeamInvitationViewSet,
    HomeDashboardViewSet,
    # Spaces
    SpaceViewSet, SpaceMembershipViewSet,
    # Projects
    ProjectViewSet, ProjectMembershipViewSet, ProjectTaskStatusViewSet,
    ProjectMilestoneViewSet, ProjectTemplateViewSet, ProjectTemplateTaskViewSet,
    # Tasks
    TaskViewSet, SubtaskViewSet, ChecklistItemViewSet, TaskDependencyViewSet,
    TaskCommentViewSet, TaskAttachmentViewSet,
    TaskPriorityViewSet, TaskTagViewSet,
    # Customers
    CustomerAccountViewSet, CustomerContactViewSet,
    # Time Tracking & Issues / Intake
    TimeEntryViewSet, IssueViewSet, InboundEmailViewSet,
    # Custom Fields
    SpaceCustomFieldDefinitionViewSet, ProjectCustomFieldDefinitionViewSet,
    TaskCustomFieldValueViewSet,
    # Inbox
    InboxItemViewSet, ReminderViewSet,
    # Calendar
    CalendarViewSet,
    # Saved Views
    SavedListViewViewSet, TaskActivityLogViewSet,
    # Files & Integrations
    FileViewSet, GoogleCalendarIntegrationViewSet,
    # Billing & Client Portal
    InvoiceViewSet, ClientPortalAccessViewSet,
    # Workflow Automation
    WorkflowRuleViewSet,
)

router = DefaultRouter()

# User & Onboarding
router.register(r'preferences', UserPreferenceViewSet, basename='user-preference')
router.register(r'personal-task-statuses', PersonalTaskStatusViewSet, basename='personal-task-status')
router.register(r'team-invitations', TeamInvitationViewSet, basename='team-invitation')
router.register(r'home', HomeDashboardViewSet, basename='home-dashboard')

# Spaces
router.register(r'spaces', SpaceViewSet, basename='space')
router.register(r'space-memberships', SpaceMembershipViewSet, basename='space-membership')

# Projects
router.register(r'projects', ProjectViewSet, basename='project')
router.register(r'project-memberships', ProjectMembershipViewSet, basename='project-membership')
router.register(r'project-task-statuses', ProjectTaskStatusViewSet, basename='project-task-status')
router.register(r'project-milestones', ProjectMilestoneViewSet, basename='project-milestone')
router.register(r'project-templates', ProjectTemplateViewSet, basename='project-template')
router.register(r'project-template-tasks', ProjectTemplateTaskViewSet, basename='project-template-task')

# Tasks
router.register(r'tasks', TaskViewSet, basename='task')
router.register(r'subtasks', SubtaskViewSet, basename='subtask')
router.register(r'checklist-items', ChecklistItemViewSet, basename='checklist-item')
router.register(r'task-dependencies', TaskDependencyViewSet, basename='task-dependency')
router.register(r'task-comments', TaskCommentViewSet, basename='task-comment')
router.register(r'task-attachments', TaskAttachmentViewSet, basename='task-attachment')

# Priorities & Tags
router.register(r'task-priorities', TaskPriorityViewSet, basename='task-priority')
router.register(r'task-tags', TaskTagViewSet, basename='task-tag')

# Customers
router.register(r'customer-accounts', CustomerAccountViewSet, basename='customer-account')
router.register(r'customer-contacts', CustomerContactViewSet, basename='customer-contact')

# Time Tracking & Issues / Intake
router.register(r'time-entries', TimeEntryViewSet, basename='time-entry')
router.register(r'issues', IssueViewSet, basename='issue')
router.register(r'inbound-emails', InboundEmailViewSet, basename='inbound-email')
router.register(r'invoices', InvoiceViewSet, basename='invoice')

# Custom Fields
router.register(r'space-custom-field-definitions', SpaceCustomFieldDefinitionViewSet, basename='space-custom-field-definition')
router.register(r'project-custom-field-definitions', ProjectCustomFieldDefinitionViewSet, basename='project-custom-field-definition')
router.register(r'task-custom-field-values', TaskCustomFieldValueViewSet, basename='task-custom-field-value')

# Inbox
router.register(r'inbox-items', InboxItemViewSet, basename='inbox-item')
router.register(r'reminders', ReminderViewSet, basename='reminder')

# Calendar
router.register(r'calendar', CalendarViewSet, basename='calendar')

# Saved Views
router.register(r'saved-list-views', SavedListViewViewSet, basename='saved-list-view')

# Activity Logs
router.register(r'task-activity-logs', TaskActivityLogViewSet, basename='task-activity-log')

# Files
router.register(r'files', FileViewSet, basename='file')

# Google Calendar
router.register(r'google-calendar-integrations', GoogleCalendarIntegrationViewSet, basename='google-calendar-integration')

# Client Portal
router.register(r'client-portal-access', ClientPortalAccessViewSet, basename='client-portal-access')

# Workflow Automation
router.register(r'workflow-rules', WorkflowRuleViewSet, basename='workflow-rule')

urlpatterns = [
    path('', include(router.urls)),
]


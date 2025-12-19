from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.views import APIView
from django.db.models import Q, Count, Sum, F
from django.utils import timezone
from datetime import timedelta
import uuid
import secrets

try:
    from django_filters.rest_framework import DjangoFilterBackend
except ImportError:
    # django-filter not installed, use basic filtering
    DjangoFilterBackend = None

from .models import (
    UserPreference, PersonalTaskStatus, TeamInvitation,
    Space, SpaceMembership,
    Project, ProjectMembership, ProjectTaskStatus,
    ProjectMilestone, ProjectTemplate, ProjectTemplateTask,
    Task, Subtask, ChecklistItem, TaskDependency,
    TaskPriority, TaskTag,
    CustomerAccount, CustomerContact,
    TimeEntry, Issue, InboundEmail, ClientPortalAccess,
    WorkflowRule,
    Invoice, InvoiceLineItem,
    SpaceCustomFieldDefinition, ProjectCustomFieldDefinition, TaskCustomFieldValue,
    TaskComment, TaskMention, TaskAttachment,
    InboxItem, Reminder,
    SavedListView, TaskActivityLog,
    File, GoogleCalendarIntegration,
)
from .serializers import *
from .services import (
    TaskDuplicationService, TaskMoveService, RecurrenceService,
    TimerService, DashboardMetricsService, WorkflowAutomationService,
    MentionService,
)


# ==================== User Preference & Onboarding Viewsets ====================

class UserPreferenceViewSet(viewsets.ModelViewSet):
    """ViewSet for managing user preferences"""
    queryset = UserPreference.objects.all()
    serializer_class = UserPreferenceSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Filter by current user"""
        return UserPreference.objects.filter(user=self.request.user)
    
    def get_object(self):
        """Get or create user preference"""
        obj, created = UserPreference.objects.get_or_create(user=self.request.user)
        return obj
    
    @action(detail=False, methods=['get', 'patch'])
    def me(self, request):
        """Get or update current user's preferences"""
        obj, created = UserPreference.objects.get_or_create(user=request.user)
        
        if request.method == 'PATCH':
            serializer = UserPreferenceSerializer(obj, data=request.data, partial=True)
            if serializer.is_valid():
                serializer.save()
                return Response(serializer.data)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        return Response(UserPreferenceSerializer(obj).data)
    
    @action(detail=False, methods=['post'])
    def complete_onboarding(self, request):
        """Complete the onboarding wizard"""
        serializer = OnboardingSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        data = serializer.validated_data
        user = request.user
        
        # Update user preference
        pref, created = UserPreference.objects.get_or_create(user=user)
        pref.organization_name = data.get('organization_name', '')
        pref.default_view = data.get('default_view', 'list')
        pref.onboarding_completed = True
        pref.onboarding_step = 3
        pref.save()
        
        # Send team invitations if provided
        team_emails = data.get('team_emails', [])
        invitations_created = []
        for email in team_emails:
            if email != user.email:
                invitation = TeamInvitation.objects.create(
                    organization_id=uuid.uuid4(),  # Placeholder - should come from actual org
                    email=email,
                    invited_by=user,
                    role='member',
                    invitation_token=secrets.token_urlsafe(32),
                    expires_at=timezone.now() + timedelta(days=7),
                )
                invitations_created.append(invitation)
        
        return Response({
            'preferences': UserPreferenceSerializer(pref).data,
            'invitations_sent': len(invitations_created),
        })


class PersonalTaskStatusViewSet(viewsets.ReadOnlyModelViewSet):
    """ViewSet for personal task statuses (read-only, system-managed)"""
    queryset = PersonalTaskStatus.objects.all()
    serializer_class = PersonalTaskStatusSerializer
    permission_classes = [IsAuthenticated]
    ordering = ['order_index']


class TeamInvitationViewSet(viewsets.ModelViewSet):
    """ViewSet for managing team invitations"""
    queryset = TeamInvitation.objects.all()
    serializer_class = TeamInvitationSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['organization_id', 'status']
    
    def get_queryset(self):
        """Filter by invitations sent by current user"""
        return TeamInvitation.objects.filter(invited_by=self.request.user)
    
    @action(detail=False, methods=['post'])
    def send_invitations(self, request):
        """Send multiple team invitations"""
        serializer = TeamInvitationCreateSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        data = serializer.validated_data
        user = request.user
        
        invitations = []
        for email in data['emails']:
            # Check if invitation already exists
            existing = TeamInvitation.objects.filter(
                email=email,
                organization_id=data['organization_id'],
                status='pending'
            ).first()
            
            if existing:
                continue
            
            invitation = TeamInvitation.objects.create(
                organization_id=data['organization_id'],
                email=email,
                invited_by=user,
                role=data['role'],
                invitation_token=secrets.token_urlsafe(32),
                expires_at=timezone.now() + timedelta(days=7),
            )
            invitations.append(invitation)
        
        return Response({
            'invitations': TeamInvitationSerializer(invitations, many=True).data,
            'count': len(invitations)
        }, status=status.HTTP_201_CREATED)
    
    @action(detail=True, methods=['post'])
    def resend(self, request, pk=None):
        """Resend an invitation"""
        invitation = self.get_object()
        invitation.invitation_token = secrets.token_urlsafe(32)
        invitation.expires_at = timezone.now() + timedelta(days=7)
        invitation.status = 'pending'
        invitation.save()
        
        # TODO: Actually send email
        
        return Response(TeamInvitationSerializer(invitation).data)
    
    @action(detail=True, methods=['post'])
    def cancel(self, request, pk=None):
        """Cancel an invitation"""
        invitation = self.get_object()
        invitation.status = 'expired'
        invitation.save()
        return Response(TeamInvitationSerializer(invitation).data)


# ==================== Home Dashboard ViewSet ====================

class HomeDashboardViewSet(viewsets.ViewSet):
    """ViewSet for home dashboard data (My Activity)"""
    permission_classes = [IsAuthenticated]
    
    @action(detail=False, methods=['get'])
    def my_activity(self, request):
        """Get My Activity dashboard data"""
        user = request.user
        
        # Date range filter
        period = request.query_params.get('period', 'this_month')
        now = timezone.now()
        
        if period == 'this_month':
            start_date = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        elif period == 'last_month':
            first_day = now.replace(day=1)
            start_date = (first_day - timedelta(days=1)).replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        elif period == 'this_week':
            start_date = now - timedelta(days=now.weekday())
            start_date = start_date.replace(hour=0, minute=0, second=0, microsecond=0)
        else:
            start_date = now - timedelta(days=30)
        
        # Get user's tasks
        user_tasks = Task.objects.filter(
            owners=user,
            deleted_at__isnull=True,
        )
        
        # Tasks created in period
        period_tasks = user_tasks.filter(created_at__gte=start_date)
        
        # Calculate metrics
        total_tasks = period_tasks.count()
        completed_tasks = period_tasks.filter(
            Q(status__is_done=True) | Q(personal_status__is_done=True)
        ).count()
        pending_tasks = total_tasks - completed_tasks
        
        # On-time completion rate
        completed_on_time = period_tasks.filter(
            Q(status__is_done=True) | Q(personal_status__is_done=True),
            completed_at__lte=F('due_date')
        ).count()
        
        on_time_rate = 0
        if completed_tasks > 0:
            on_time_rate = round((completed_on_time / completed_tasks) * 100, 1)
        
        # My Tasks - upcoming and overdue
        my_tasks_upcoming = user_tasks.filter(
            Q(status__is_done=False) | Q(status__isnull=True, personal_status__is_done=False) | Q(status__isnull=True, personal_status__isnull=True),
            due_date__gte=now
        ).order_by('due_date')[:10]
        
        my_tasks_overdue = user_tasks.filter(
            Q(status__is_done=False) | Q(status__isnull=True, personal_status__is_done=False) | Q(status__isnull=True, personal_status__isnull=True),
            due_date__lt=now
        ).order_by('due_date')[:10]
        
        # Assigned by me
        assigned_by_me = Task.objects.filter(
            created_by=user,
            deleted_at__isnull=True,
        ).exclude(owners=user).filter(
            Q(status__is_done=False) | Q(status__isnull=True, personal_status__is_done=False) | Q(status__isnull=True, personal_status__isnull=True)
        )[:10]
        
        # My recurring tasks
        recurring_tasks = user_tasks.filter(is_recurring=True)[:10]
        
        # Time log summary
        time_entries = TimeEntry.objects.filter(
            user=user,
            created_at__gte=start_date
        )
        
        total_seconds = time_entries.aggregate(total=Sum('duration_seconds'))['total'] or 0
        billable_seconds = time_entries.filter(is_billable=True).aggregate(total=Sum('duration_seconds'))['total'] or 0
        non_billable_seconds = time_entries.filter(is_billable=False).aggregate(total=Sum('duration_seconds'))['total'] or 0
        
        return Response({
            'total_tasks': total_tasks,
            'completed_tasks': completed_tasks,
            'pending_tasks': pending_tasks,
            'on_time_completion_rate': on_time_rate,
            'my_tasks': {
                'upcoming': TaskListSerializer(my_tasks_upcoming, many=True).data,
                'overdue': TaskListSerializer(my_tasks_overdue, many=True).data,
            },
            'assigned_by_me': {
                'pending': TaskListSerializer(assigned_by_me.filter(
                    Q(status__is_done=False) | Q(status__isnull=True)
                ), many=True).data,
                'overdue': TaskListSerializer(assigned_by_me.filter(
                    due_date__lt=now
                ), many=True).data,
            },
            'my_recurring_tasks': TaskListSerializer(recurring_tasks, many=True).data,
            'time_log': {
                'total_hours': round(total_seconds / 3600, 2),
                'billable_hours': round(billable_seconds / 3600, 2),
                'non_billable_hours': round(non_billable_seconds / 3600, 2),
            },
        })

    @action(detail=False, methods=['get'])
    def kpis(self, request):
        """
        Enhanced personal KPIs & productivity metrics for the current user.
        Returns high‑level stats used on reporting dashboards.
        """
        user = request.user
        now = timezone.now()

        period = request.query_params.get('period', 'last_30_days')
        if period == 'this_week':
            start_date = now - timedelta(days=now.weekday())
        elif period == 'this_month':
            start_date = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        else:  # last_30_days
            start_date = now - timedelta(days=30)

        # Tasks created/completed
        created_tasks = Task.objects.filter(created_by=user, created_at__gte=start_date, deleted_at__isnull=True)
        completed_tasks = created_tasks.filter(
            Q(status__is_done=True) | Q(personal_status__is_done=True)
        )

        # Average cycle time in days (created -> completed_at)
        cycle_times = []
        for t in completed_tasks.exclude(completed_at__isnull=True):
            delta = t.completed_at - t.created_at
            cycle_times.append(delta.total_seconds() / 86400.0)
        avg_cycle_time = round(sum(cycle_times) / len(cycle_times), 2) if cycle_times else 0

        # On‑time vs overdue completions
        completed_on_time = completed_tasks.filter(
            completed_at__lte=F('due_date'),
            due_date__isnull=False,
        ).count()
        completed_late = completed_tasks.filter(
            completed_at__gt=F('due_date'),
            due_date__isnull=False,
        ).count()
        on_time_rate = round(
            (completed_on_time / (completed_on_time + completed_late) * 100),
            1,
        ) if (completed_on_time + completed_late) > 0 else 0

        # Time tracking KPIs
        time_entries = TimeEntry.objects.filter(user=user, created_at__gte=start_date, is_active=False)
        total_seconds = time_entries.aggregate(total=Sum('duration_seconds'))['total'] or 0
        billable_seconds = time_entries.filter(is_billable=True).aggregate(total=Sum('duration_seconds'))['total'] or 0
        non_billable_seconds = time_entries.filter(is_billable=False).aggregate(total=Sum('duration_seconds'))['total'] or 0

        total_hours = total_seconds / 3600
        billable_hours = billable_seconds / 3600
        non_billable_hours = non_billable_seconds / 3600
        focus_rate = round((billable_hours / total_hours) * 100, 1) if total_hours > 0 else 0

        return Response({
            'period_start': start_date,
            'period_end': now,
            'tasks': {
                'created': created_tasks.count(),
                'completed': completed_tasks.count(),
                'avg_cycle_time_days': avg_cycle_time,
                'completed_on_time': completed_on_time,
                'completed_late': completed_late,
                'on_time_rate': on_time_rate,
            },
            'time': {
                'total_hours': round(total_hours, 2),
                'billable_hours': round(billable_hours, 2),
                'non_billable_hours': round(non_billable_hours, 2),
                'billable_focus_rate': focus_rate,
            },
        })
    
    @action(detail=False, methods=['get'])
    def personal_tasks(self, request):
        """Get personal tasks for the current user"""
        user = request.user
        
        # Get personal tasks
        personal_tasks = Task.objects.filter(
            is_personal=True,
            created_by=user,
            deleted_at__isnull=True
        )
        
        # Apply filters
        status_filter = request.query_params.get('status')
        if status_filter:
            personal_tasks = personal_tasks.filter(personal_status__key=status_filter)
        
        # Group by filter
        group_by = request.query_params.get('group_by', 'none')
        
        if group_by == 'status':
            # Return tasks grouped by status
            statuses = PersonalTaskStatus.objects.all().order_by('order_index')
            grouped = {}
            for status_obj in statuses:
                grouped[status_obj.key] = {
                    'status': PersonalTaskStatusSerializer(status_obj).data,
                    'tasks': TaskListSerializer(
                        personal_tasks.filter(personal_status=status_obj),
                        many=True
                    ).data
                }
            # Add unassigned tasks
            grouped['unassigned'] = {
                'status': None,
                'tasks': TaskListSerializer(
                    personal_tasks.filter(personal_status__isnull=True),
                    many=True
                ).data
            }
            return Response({
                'grouped': grouped,
                'statuses': PersonalTaskStatusSerializer(statuses, many=True).data
            })
        
        # Default: return flat list
        return Response({
            'tasks': TaskListSerializer(personal_tasks, many=True).data,
            'statuses': PersonalTaskStatusSerializer(
                PersonalTaskStatus.objects.all().order_by('order_index'),
                many=True
            ).data
        })


# ==================== Space Viewsets ====================

class SpaceViewSet(viewsets.ModelViewSet):
    """ViewSet for managing spaces"""
    queryset = Space.objects.all()
    serializer_class = SpaceSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter] + ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['is_public', 'organization_id']
    search_fields = ['name', 'description']
    ordering_fields = ['name', 'created_at']
    ordering = ['name']
    
    def get_queryset(self):
        """Filter spaces by user membership"""
        user = self.request.user
        return Space.objects.filter(
            Q(memberships__user=user, memberships__is_active=True) |
            Q(is_public=True, organization_id__isnull=False)
        ).distinct()
    
    @action(detail=False, methods=['get'])
    def browse_all(self, request):
        """Browse all available spaces"""
        user = request.user
        available = Space.objects.filter(
            is_public=True,
            organization_id__isnull=False
        ).exclude(
            memberships__user=user
        ).distinct()
        
        joined = Space.objects.filter(
            memberships__user=user,
            memberships__is_active=True
        ).distinct()
        
        return Response({
            'available': SpaceSerializer(available, many=True).data,
            'joined': SpaceSerializer(joined, many=True).data,
        })
    
    @action(detail=True, methods=['get'])
    def dashboard(self, request, pk=None):
        """Get space dashboard metrics"""
        space = self.get_object()
        metrics = DashboardMetricsService.get_space_metrics(space)
        return Response(metrics)

    @action(detail=True, methods=['get'])
    def kpis(self, request, pk=None):
        """
        Enhanced KPIs for a space, building on dashboard metrics.
        Exposes additional reporting‑friendly aggregates.
        """
        space = self.get_object()
        metrics = DashboardMetricsService.get_space_metrics(space)

        # Total billable vs non‑billable hours are already present; add utilization style KPIs.
        total_hours = metrics.get('total_hours', 0) or 0
        billable_hours = metrics.get('billable_hours', 0) or 0
        utilization_rate = round((billable_hours / total_hours) * 100, 1) if total_hours > 0 else 0

        metrics['utilization_rate'] = utilization_rate
        return Response(metrics)


class SpaceMembershipViewSet(viewsets.ModelViewSet):
    """ViewSet for managing space memberships"""
    queryset = SpaceMembership.objects.all()
    serializer_class = SpaceMembershipSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['space', 'user', 'role', 'is_active']
    
    def get_serializer_class(self):
        if self.action == 'create':
            return SpaceMembershipCreateSerializer
        return SpaceMembershipSerializer


# ==================== Project Viewsets ====================

class ProjectViewSet(viewsets.ModelViewSet):
    """ViewSet for managing projects"""
    queryset = Project.objects.all()
    serializer_class = ProjectSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter] + ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['space', 'status', 'customer_account', 'is_public']
    search_fields = ['name', 'description']
    ordering_fields = ['name', 'created_at', 'due_date']
    ordering = ['-created_at']
    
    def get_queryset(self):
        """Filter projects by user membership"""
        user = self.request.user
        return Project.objects.filter(
            Q(memberships__user=user, memberships__is_active=True) |
            Q(space__memberships__user=user, space__memberships__is_active=True, is_public=True)
        ).distinct()
    
    @action(detail=True, methods=['post'])
    def duplicate(self, request, pk=None):
        """Duplicate a project with options"""
        project = self.get_object()
        options = request.data.get('options', {})
        
        # Create new project
        new_project = Project.objects.create(
            space=project.space,
            name=f"{project.name} (Copy)",
            description=project.description,
            is_public=project.is_public,
            status='active',
            customer_account=project.customer_account if not options.get('reassign_customer') else None,
        )
        
        # Copy memberships
        for membership in project.memberships.filter(is_active=True):
            ProjectMembership.objects.create(
                project=new_project,
                user=membership.user,
                role=membership.role,
                is_active=True,
            )
        
        # Copy task statuses
        for status_obj in project.task_statuses.all():
            ProjectTaskStatus.objects.create(
                project=new_project,
                key=status_obj.key,
                label=status_obj.label,
                color=status_obj.color,
                order_index=status_obj.order_index,
                is_done=status_obj.is_done,
            )
        
        # Copy tasks if requested
        if options.get('include_tasks', False):
            for task in project.tasks.filter(deleted_at__isnull=True):
                TaskDuplicationService.duplicate_task(
                    task,
                    include_subtasks=options.get('include_subtasks', True),
                    include_checklists=options.get('include_checklists', True),
                    include_attachments=options.get('include_attachments', False),
                    include_custom_fields=options.get('include_custom_fields', True),
                    include_tags=options.get('include_tags', True),
                    new_project=new_project,
                )
        
        return Response(ProjectSerializer(new_project).data, status=status.HTTP_201_CREATED)
    
    @action(detail=True, methods=['get'])
    def dashboard(self, request, pk=None):
        """Get project dashboard metrics"""
        project = self.get_object()
        metrics = DashboardMetricsService.get_project_metrics(project)
        # Enrich with profitability summary and milestones
        metrics['profitability'] = project.profitability_summary
        metrics['milestones'] = ProjectMilestoneSerializer(
            project.milestones.all().order_by('order_index'),
            many=True,
        ).data
        return Response(metrics)

    @action(detail=True, methods=['get'])
    def kpis(self, request, pk=None):
        """
        Enhanced KPIs for a project, suitable for reporting views.
        Wraps dashboard metrics and surfaces a few convenience ratios.
        """
        project = self.get_object()
        metrics = DashboardMetricsService.get_project_metrics(project)

        total_tasks = metrics.get('total_tasks', 0) or 0
        completed_tasks = metrics.get('completed_tasks', 0) or 0
        completion_rate = round((completed_tasks / total_tasks) * 100, 1) if total_tasks > 0 else 0

        billable_hours = metrics.get('billable_hours', 0) or 0
        non_billable_hours = metrics.get('non_billable_hours', 0) or 0
        total_hours = billable_hours + non_billable_hours
        focus_rate = round((billable_hours / total_hours) * 100, 1) if total_hours > 0 else 0

        metrics['completion_rate'] = completion_rate
        metrics['billable_focus_rate'] = focus_rate
        metrics['profitability'] = project.profitability_summary
        metrics['milestones'] = ProjectMilestoneSerializer(
            project.milestones.all().order_by('order_index'),
            many=True,
        ).data
        return Response(metrics)

    @action(detail=True, methods=['get'])
    def milestones(self, request, pk=None):
        """List milestones for this project."""
        project = self.get_object()
        milestones = project.milestones.all().order_by('order_index')
        return Response(ProjectMilestoneSerializer(milestones, many=True).data)

    @action(detail=True, methods=['post'])
    def add_milestone(self, request, pk=None):
        """Create a milestone within this project."""
        project = self.get_object()
        serializer = ProjectMilestoneSerializer(data=request.data)
        if serializer.is_valid():
            milestone = serializer.save(project=project)
            return Response(ProjectMilestoneSerializer(milestone).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ProjectMembershipViewSet(viewsets.ModelViewSet):
    """ViewSet for managing project memberships"""
    queryset = ProjectMembership.objects.all()
    serializer_class = ProjectMembershipSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['project', 'user', 'role', 'is_active']
    
    def get_serializer_class(self):
        if self.action == 'create':
            return ProjectMembershipCreateSerializer
        return ProjectMembershipSerializer


class ProjectTaskStatusViewSet(viewsets.ModelViewSet):
    """ViewSet for managing project task statuses"""
    queryset = ProjectTaskStatus.objects.all()
    serializer_class = ProjectTaskStatusSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['project']
    ordering = ['order_index']
    
    @action(detail=True, methods=['post'])
    def reorder(self, request, pk=None):
        """Reorder statuses"""
        status_obj = self.get_object()
        new_order = request.data.get('order_index')
        if new_order is not None:
            status_obj.order_index = new_order
            status_obj.save()
        return Response(ProjectTaskStatusSerializer(status_obj).data)
    
    def destroy(self, request, *args, **kwargs):
        """Delete status with reassignment"""
        status_obj = self.get_object()
        reassign_to_id = request.data.get('reassign_to_status_id')
        
        if reassign_to_id:
            reassign_to = ProjectTaskStatus.objects.get(id=reassign_to_id)
            status_obj.tasks.update(status=reassign_to)
        
        return super().destroy(request, *args, **kwargs)


# ==================== Task Viewsets ====================

class TaskViewSet(viewsets.ModelViewSet):
    """ViewSet for managing tasks - canonical list view"""
    queryset = Task.objects.filter(deleted_at__isnull=True)
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter] + ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['space', 'project', 'status', 'priority', 'is_personal', 'is_recurring']
    search_fields = ['title', 'description']
    ordering_fields = ['created_at', 'due_date', 'start_date', 'end_date']
    ordering = ['-created_at']
    
    def get_serializer_class(self):
        if self.action == 'create':
            return TaskCreateSerializer
        return TaskSerializer
    
    def get_queryset(self):
        """Filter tasks by user access"""
        user = self.request.user
        queryset = Task.objects.filter(deleted_at__isnull=True)
        
        # Filter by space/project membership
        user_spaces = Space.objects.filter(memberships__user=user, memberships__is_active=True)
        user_projects = Project.objects.filter(memberships__user=user, memberships__is_active=True)
        
        queryset = queryset.filter(
            Q(space__in=user_spaces) |
            Q(project__in=user_projects) |
            Q(is_personal=True, owners=user)
        ).distinct()
        
        # Additional filters
        status_filter = self.request.query_params.get('status')
        if status_filter:
            queryset = queryset.filter(status__key=status_filter)
        
        owner_filter = self.request.query_params.get('owner')
        if owner_filter:
            queryset = queryset.filter(owners=owner_filter)
        
        tag_filter = self.request.query_params.get('tag')
        if tag_filter:
            queryset = queryset.filter(tags=tag_filter)
        
        due_date_from = self.request.query_params.get('due_date_from')
        if due_date_from:
            queryset = queryset.filter(due_date__gte=due_date_from)
        
        due_date_to = self.request.query_params.get('due_date_to')
        if due_date_to:
            queryset = queryset.filter(due_date__lte=due_date_to)
        
        return queryset
    
    @action(detail=True, methods=['post'])
    def duplicate(self, request, pk=None):
        """Duplicate a task"""
        task = self.get_object()
        options = request.data.get('options', {})
        
        new_task = TaskDuplicationService.duplicate_task(
            task,
            include_subtasks=options.get('include_subtasks', True),
            include_checklists=options.get('include_checklists', True),
            include_attachments=options.get('include_attachments', False),
            include_custom_fields=options.get('include_custom_fields', True),
            include_tags=options.get('include_tags', True),
            include_dependencies=options.get('include_dependencies', False),
            new_project=options.get('new_project_id') and Project.objects.get(id=options['new_project_id']),
            new_space=options.get('new_space_id') and Space.objects.get(id=options['new_space_id']),
        )
        
        return Response(TaskSerializer(new_task).data, status=status.HTTP_201_CREATED)
    
    @action(detail=True, methods=['post'])
    def move(self, request, pk=None):
        """Move a task to a new project/space"""
        task = self.get_object()
        new_project_id = request.data.get('new_project_id')
        new_space_id = request.data.get('new_space_id')
        new_status_id = request.data.get('new_status_id')
        
        new_project = Project.objects.get(id=new_project_id) if new_project_id else None
        new_space = Space.objects.get(id=new_space_id) if new_space_id else None
        new_status = ProjectTaskStatus.objects.get(id=new_status_id) if new_status_id else None
        
        updated_task = TaskMoveService.move_task(task, new_project, new_space, new_status)
        
        return Response(TaskSerializer(updated_task).data)
    
    @action(detail=True, methods=['post'])
    def complete(self, request, pk=None):
        """Complete a task (handles recurrence)"""
        task = self.get_object()
        status_id = request.data.get('status_id')
        
        if status_id:
            new_status = ProjectTaskStatus.objects.get(id=status_id)
            task.status = new_status
            task.save()
            
            # Handle recurrence
            if task.is_recurring and new_status.is_done:
                RecurrenceService.create_next_occurrence(task)

            # Trigger basic workflow automation for task completion
            WorkflowAutomationService.handle_task_event('task_completed', task)
            
            return Response(TaskSerializer(task).data)
        
        return Response({'error': 'status_id required'}, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=False, methods=['get'])
    def personal(self, request):
        """Get personal tasks"""
        user = request.user
        personal_tasks = Task.objects.filter(
            is_personal=True,
            owners=user,
            deleted_at__isnull=True
        )
        return Response(TaskSerializer(personal_tasks, many=True).data)


class SubtaskViewSet(viewsets.ModelViewSet):
    """ViewSet for managing subtasks"""
    queryset = Subtask.objects.all()
    serializer_class = SubtaskSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['task', 'status']


class ChecklistItemViewSet(viewsets.ModelViewSet):
    """ViewSet for managing checklist items"""
    queryset = ChecklistItem.objects.all()
    serializer_class = ChecklistItemSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['task', 'is_completed']


class TaskDependencyViewSet(viewsets.ModelViewSet):
    """ViewSet for managing task dependencies"""
    queryset = TaskDependency.objects.all()
    serializer_class = TaskDependencySerializer
    permission_classes = [IsAuthenticated]
    filter_backends = ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['task', 'depends_on', 'type']


class TaskCommentViewSet(viewsets.ModelViewSet):
    """ViewSet for managing task comments"""
    queryset = TaskComment.objects.all()
    serializer_class = TaskCommentSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['task', 'author']
    ordering = ['created_at']
    
    def perform_create(self, serializer):
        comment = serializer.save(author=self.request.user)
        # Process mentions
        MentionService.process_mentions(comment, comment.content)


class TaskAttachmentViewSet(viewsets.ModelViewSet):
    """ViewSet for managing task attachments"""
    queryset = TaskAttachment.objects.all()
    serializer_class = TaskAttachmentSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['task']


# ==================== Priority & Tag Viewsets ====================

class TaskPriorityViewSet(viewsets.ModelViewSet):
    """ViewSet for managing task priorities"""
    queryset = TaskPriority.objects.all()
    serializer_class = TaskPrioritySerializer
    permission_classes = [IsAuthenticated]
    filter_backends = ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['space']
    ordering = ['order_index']


class TaskTagViewSet(viewsets.ModelViewSet):
    """ViewSet for managing task tags"""
    queryset = TaskTag.objects.all()
    serializer_class = TaskTagSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter] + ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['space']
    search_fields = ['name']


# ==================== Project Milestone Viewsets ====================

class ProjectMilestoneViewSet(viewsets.ModelViewSet):
    """ViewSet for managing project milestones."""
    queryset = ProjectMilestone.objects.all()
    serializer_class = ProjectMilestoneSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['project', 'status']
    ordering = ['order_index']


# ==================== Project Template Viewsets ====================

class ProjectTemplateViewSet(viewsets.ModelViewSet):
    """ViewSet for managing project templates."""
    queryset = ProjectTemplate.objects.all()
    serializer_class = ProjectTemplateSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['space']

    def get_queryset(self):
        user = self.request.user
        # Limit to spaces the user belongs to
        user_spaces = Space.objects.filter(memberships__user=user, memberships__is_active=True)
        return ProjectTemplate.objects.filter(space__in=user_spaces)

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class ProjectTemplateTaskViewSet(viewsets.ModelViewSet):
    """ViewSet for managing template tasks within a project template."""
    queryset = ProjectTemplateTask.objects.all()
    serializer_class = ProjectTemplateTaskSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['template']

# ==================== Customer Viewsets ====================

class CustomerAccountViewSet(viewsets.ModelViewSet):
    """ViewSet for managing customer accounts"""
    queryset = CustomerAccount.objects.all()
    serializer_class = CustomerAccountSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter] + ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['space']
    search_fields = ['name', 'email', 'industry']


class CustomerContactViewSet(viewsets.ModelViewSet):
    """ViewSet for managing customer contacts"""
    queryset = CustomerContact.objects.all()
    serializer_class = CustomerContactSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter] + ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['account']
    search_fields = ['name', 'email', 'phone']


# ==================== Time Entry Viewsets ====================

class TimeEntryViewSet(viewsets.ModelViewSet):
    """ViewSet for managing time entries"""
    queryset = TimeEntry.objects.all()
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.OrderingFilter] + ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['task', 'user', 'space', 'project', 'is_billable', 'is_active']
    ordering_fields = ['created_at', 'started_at']
    ordering = ['-created_at']
    
    def get_serializer_class(self):
        if self.action == 'create':
            return TimeEntryCreateSerializer
        return TimeEntrySerializer
    
    def get_queryset(self):
        """Filter by user's time entries"""
        user = self.request.user
        return TimeEntry.objects.filter(user=user)
    
    @action(detail=False, methods=['post'])
    def start_timer(self, request):
        """Start a timer for a task"""
        task_id = request.data.get('task_id')
        is_billable = request.data.get('is_billable', True)
        note = request.data.get('note', '')
        
        try:
            task = Task.objects.get(id=task_id)
        except Task.DoesNotExist:
            return Response({'error': 'Task not found'}, status=status.HTTP_404_NOT_FOUND)
        
        user = request.user
        
        # Stop any existing active timers
        TimeEntry.stop_all_active_timers(user)
        
        # Create new timer
        timer = TimeEntry.objects.create(
            task=task,
            user=user,
            mode='timer',
            duration_seconds=0,
            started_at=timezone.now(),
            is_active=True,
            is_billable=is_billable,
            note=note,
            space=task.space,
            project=task.project,
        )
        
        return Response(TimeEntrySerializer(timer).data, status=status.HTTP_201_CREATED)
    
    @action(detail=False, methods=['post'])
    def stop_timer(self, request):
        """Stop the active timer"""
        user = request.user
        timer = TimeEntry.get_active_timer(user)
        
        if timer:
            timer.stop_timer()
            return Response(TimeEntrySerializer(timer).data)
        
        return Response({'error': 'No active timer'}, status=status.HTTP_404_NOT_FOUND)
    
    @action(detail=False, methods=['get'])
    def active_timer(self, request):
        """Get the active timer"""
        user = request.user
        timer = TimeEntry.get_active_timer(user)
        
        if timer:
            return Response(TimeEntrySerializer(timer).data)
        return Response(None)
    
    @action(detail=False, methods=['get'])
    def active_timers(self, request):
        """Get all active timers (should be at most one)"""
        user = request.user
        timers = TimeEntry.objects.filter(user=user, is_active=True)
        return Response(TimeEntrySerializer(timers, many=True).data)
    
    @action(detail=False, methods=['get'])
    def summary(self, request):
        """Get time entry summary"""
        queryset = self.get_queryset().filter(is_active=False)  # Only completed entries
        
        # Filter by date range if provided
        date_from = request.query_params.get('date_from')
        date_to = request.query_params.get('date_to')
        
        if date_from:
            queryset = queryset.filter(created_at__gte=date_from)
        if date_to:
            queryset = queryset.filter(created_at__lte=date_to)
        
        # Aggregate by task
        by_task = queryset.values('task__title', 'task__id').annotate(
            total_seconds=Sum('duration_seconds'),
            billable_seconds=Sum('duration_seconds', filter=Q(is_billable=True)),
            non_billable_seconds=Sum('duration_seconds', filter=Q(is_billable=False)),
        )
        
        # Aggregate by project
        by_project = queryset.values('project__name', 'project__id').annotate(
            total_seconds=Sum('duration_seconds'),
            billable_seconds=Sum('duration_seconds', filter=Q(is_billable=True)),
        )
        
        total_seconds = queryset.aggregate(total=Sum('duration_seconds'))['total'] or 0
        
        return Response({
            'by_task': list(by_task),
            'by_project': list(by_project),
            'total_hours': round(total_seconds / 3600, 2),
        })

    @action(detail=False, methods=['get'])
    def timesheet(self, request):
        """
        Get a timesheet-style aggregation for the current user.
        Groups entries by day with total/billable/non-billable hours.
        """
        user = request.user
        queryset = self.get_queryset().filter(is_active=False)

        # Date range: default to current week (Mon–Sun)
        today = timezone.now().date()
        week_start = today - timedelta(days=today.weekday())

        date_from = request.query_params.get('date_from')
        date_to = request.query_params.get('date_to')

        if date_from:
            queryset = queryset.filter(created_at__date__gte=date_from)
        else:
            queryset = queryset.filter(created_at__date__gte=week_start)

        if date_to:
            queryset = queryset.filter(created_at__date__lte=date_to)

        # Group by day in Python for simplicity
        days = {}
        for entry in queryset.order_by('created_at'):
            day = (entry.started_at.date() if entry.started_at else entry.created_at.date())
            if day not in days:
                days[day] = {
                    'date': day,
                    'entries': [],
                    'total_seconds': 0,
                    'billable_seconds': 0,
                    'non_billable_seconds': 0,
                }
            bucket = days[day]
            bucket['entries'].append(entry)
            bucket['total_seconds'] += entry.duration_seconds
            if entry.is_billable:
                bucket['billable_seconds'] += entry.duration_seconds
            else:
                bucket['non_billable_seconds'] += entry.duration_seconds

        # Build serializer-friendly list
        day_summaries = []
        for day in sorted(days.keys()):
            bucket = days[day]
            day_summaries.append({
                'date': bucket['date'],
                'total_hours': round(bucket['total_seconds'] / 3600, 2),
                'billable_hours': round(bucket['billable_seconds'] / 3600, 2),
                'non_billable_hours': round(bucket['non_billable_seconds'] / 3600, 2),
                'entries': bucket['entries'],
            })

        serializer = TimesheetDaySerializer(day_summaries, many=True)
        return Response(serializer.data)


# ==================== Issue & Inbound Email Viewsets ====================


class IssueViewSet(viewsets.ModelViewSet):
    """ViewSet for lightweight issue tracking."""
    queryset = Issue.objects.all()
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter] + ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['space', 'project', 'task', 'status', 'severity', 'issue_type', 'assignee', 'customer_contact']
    search_fields = ['title', 'description', 'external_reference']
    ordering_fields = ['created_at', 'updated_at']
    ordering = ['-created_at']

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return IssueCreateSerializer
        return IssueSerializer

    def get_queryset(self):
        """Limit issues to spaces/projects the user belongs to."""
        user = self.request.user
        user_spaces = Space.objects.filter(memberships__user=user, memberships__is_active=True)
        user_projects = Project.objects.filter(memberships__user=user, memberships__is_active=True)
        return Issue.objects.filter(
            Q(space__in=user_spaces) | Q(project__in=user_projects)
        ).distinct()

    def perform_create(self, serializer):
        serializer.save()


class InboundEmailViewSet(viewsets.ModelViewSet):
    """
    ViewSet for inbound emails.
    Create records from emails, then convert them into tasks via `process` action.
    """
    queryset = InboundEmail.objects.all()
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter] + ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['space', 'project', 'status', 'from_email', 'to_email']
    search_fields = ['subject', 'body_text', 'body_html', 'from_email', 'to_email']
    ordering_fields = ['received_at', 'created_at']
    ordering = ['-received_at']

    def get_serializer_class(self):
        if self.action in ['create']:
            return InboundEmailCreateSerializer
        return InboundEmailSerializer

    def get_queryset(self):
        """Limit inbound emails to spaces the user belongs to."""
        user = self.request.user
        user_spaces = Space.objects.filter(memberships__user=user, memberships__is_active=True)
        return InboundEmail.objects.filter(space__in=user_spaces)

    @action(detail=True, methods=['post'])
    def process(self, request, pk=None):
        """
        Convert this inbound email into a task (email-to-task intake).

        - Creates a task in the email's space/project.
        - Links the created task back on the email.
        """
        email = self.get_object()

        if email.status == 'processed' and email.created_task_id:
            return Response(InboundEmailSerializer(email).data)

        # Build basic task payload
        title = email.subject or f"Email from {email.from_email}"
        description_parts = []
        if email.body_text:
            description_parts.append(email.body_text)
        if email.body_html:
            # Keep HTML separate so the frontend can render or strip as needed
            description_parts.append("\n\n--- HTML BODY ---\n\n")
            description_parts.append(email.body_html)
        description = "\n".join(description_parts).strip()

        # Create task in same space/project
        task = Task.objects.create(
            space=email.space,
            project=email.project,
            title=title,
            description=description,
            created_by=request.user,
        )

        email.created_task = task
        email.status = 'processed'
        email.processed_at = timezone.now()
        email.error_message = ''
        email.save()

        return Response(InboundEmailSerializer(email).data, status=status.HTTP_200_OK)


# ==================== Custom Field Viewsets ====================
# ==================== Custom Field Viewsets ====================

class SpaceCustomFieldDefinitionViewSet(viewsets.ModelViewSet):
    """ViewSet for managing space custom field definitions"""
    queryset = SpaceCustomFieldDefinition.objects.all()
    serializer_class = SpaceCustomFieldDefinitionSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['space', 'applies_to']


class ProjectCustomFieldDefinitionViewSet(viewsets.ModelViewSet):
    """ViewSet for managing project custom field definitions"""
    queryset = ProjectCustomFieldDefinition.objects.all()
    serializer_class = ProjectCustomFieldDefinitionSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['project']


class TaskCustomFieldValueViewSet(viewsets.ModelViewSet):
    """ViewSet for managing task custom field values"""
    queryset = TaskCustomFieldValue.objects.all()
    serializer_class = TaskCustomFieldValueSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['task']


# ==================== Inbox Viewsets ====================

class InboxItemViewSet(viewsets.ReadOnlyModelViewSet):
    """ViewSet for inbox items - supports 3 tabs: Mentions, Notifications, Reminders"""
    queryset = InboxItem.objects.all()
    serializer_class = InboxItemSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.OrderingFilter] + ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['type', 'is_read']
    ordering = ['-created_at']
    
    def get_queryset(self):
        """Filter by current user"""
        return InboxItem.objects.filter(user=self.request.user)
    
    @action(detail=False, methods=['get'])
    def mentions(self, request):
        """Get mentions tab items"""
        queryset = self.get_queryset().filter(type__in=InboxItem.MENTION_TYPES)
        
        # Apply filter
        filter_param = request.query_params.get('filter', 'all')
        if filter_param == 'unread':
            queryset = queryset.filter(is_read=False)
        elif filter_param == 'read':
            queryset = queryset.filter(is_read=True)
        
        return Response({
            'items': InboxItemSerializer(queryset, many=True).data,
            'unread_count': queryset.filter(is_read=False).count(),
            'total_count': queryset.count(),
        })
    
    @action(detail=False, methods=['get'])
    def notifications(self, request):
        """Get notifications tab items"""
        queryset = self.get_queryset().filter(type__in=InboxItem.NOTIFICATION_TYPES)
        
        # Apply filter
        filter_param = request.query_params.get('filter', 'all')
        if filter_param == 'unread':
            queryset = queryset.filter(is_read=False)
        elif filter_param == 'read':
            queryset = queryset.filter(is_read=True)
        
        return Response({
            'items': InboxItemSerializer(queryset, many=True).data,
            'unread_count': queryset.filter(is_read=False).count(),
            'total_count': queryset.count(),
        })
    
    @action(detail=False, methods=['get'])
    def reminders_list(self, request):
        """Get reminders tab items (from InboxItem with type=reminder)"""
        queryset = self.get_queryset().filter(type__in=InboxItem.REMINDER_TYPES)
        
        # Apply filter
        filter_param = request.query_params.get('filter', 'all')
        if filter_param == 'unread':
            queryset = queryset.filter(is_read=False)
        elif filter_param == 'read':
            queryset = queryset.filter(is_read=True)
        
        return Response({
            'items': InboxItemSerializer(queryset, many=True).data,
            'unread_count': queryset.filter(is_read=False).count(),
            'total_count': queryset.count(),
        })
    
    @action(detail=False, methods=['get'])
    def counts(self, request):
        """Get unread counts for all tabs"""
        queryset = self.get_queryset()
        
        return Response({
            'mentions': queryset.filter(type__in=InboxItem.MENTION_TYPES, is_read=False).count(),
            'notifications': queryset.filter(type__in=InboxItem.NOTIFICATION_TYPES, is_read=False).count(),
            'reminders': queryset.filter(type__in=InboxItem.REMINDER_TYPES, is_read=False).count(),
            'total': queryset.filter(is_read=False).count(),
        })
    
    @action(detail=True, methods=['post'])
    def mark_read(self, request, pk=None):
        """Mark inbox item as read"""
        item = self.get_object()
        item.is_read = True
        item.read_at = timezone.now()
        item.save()
        return Response(InboxItemSerializer(item).data)
    
    @action(detail=False, methods=['post'])
    def mark_all_read(self, request):
        """Mark all inbox items as read"""
        tab = request.data.get('tab', 'all')
        queryset = self.get_queryset().filter(is_read=False)
        
        if tab == 'mentions':
            queryset = queryset.filter(type__in=InboxItem.MENTION_TYPES)
        elif tab == 'notifications':
            queryset = queryset.filter(type__in=InboxItem.NOTIFICATION_TYPES)
        elif tab == 'reminders':
            queryset = queryset.filter(type__in=InboxItem.REMINDER_TYPES)
        
        count = queryset.count()
        queryset.update(is_read=True, read_at=timezone.now())
        
        return Response({'status': 'ok', 'marked_count': count})


class ReminderViewSet(viewsets.ModelViewSet):
    """ViewSet for managing reminders"""
    queryset = Reminder.objects.all()
    serializer_class = ReminderSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['task', 'user', 'is_sent']
    
    def get_queryset(self):
        """Filter by current user"""
        return Reminder.objects.filter(user=self.request.user)
    
    def perform_create(self, serializer):
        """Create reminder and optionally create inbox item"""
        reminder = serializer.save(user=self.request.user)
        return reminder
    
    @action(detail=False, methods=['get'])
    def upcoming(self, request):
        """Get upcoming reminders"""
        now = timezone.now()
        queryset = self.get_queryset().filter(
            is_sent=False,
            remind_at__gte=now
        ).order_by('remind_at')[:20]
        
        return Response(ReminderSerializer(queryset, many=True).data)


# ==================== Calendar Viewsets ====================

class CalendarViewSet(viewsets.ViewSet):
    """ViewSet for calendar data"""
    permission_classes = [IsAuthenticated]
    
    @action(detail=False, methods=['get'])
    def tasks(self, request):
        """Get tasks for calendar view"""
        user = request.user
        
        # Date range parameters
        start_date = request.query_params.get('start')
        end_date = request.query_params.get('end')
        view = request.query_params.get('view', 'month')  # month, week, day
        
        # Base queryset - tasks user has access to
        queryset = Task.objects.filter(
            Q(owners=user) | Q(created_by=user),
            deleted_at__isnull=True
        ).distinct()
        
        # Filter by date range
        if start_date:
            queryset = queryset.filter(
                Q(due_date__gte=start_date) | Q(start_date__gte=start_date)
            )
        if end_date:
            queryset = queryset.filter(
                Q(due_date__lte=end_date) | Q(start_date__lte=end_date)
            )
        
        # Separate scheduled and unscheduled tasks
        scheduled_tasks = queryset.filter(
            Q(due_date__isnull=False) | Q(start_date__isnull=False)
        )
        unscheduled_tasks = queryset.filter(
            due_date__isnull=True,
            start_date__isnull=True
        )
        
        return Response({
            'scheduled': TaskListSerializer(scheduled_tasks, many=True).data,
            'unscheduled': TaskListSerializer(unscheduled_tasks, many=True).data,
        })
    
    @action(detail=False, methods=['get'])
    def events(self, request):
        """Get calendar events in a format suitable for calendar rendering"""
        user = request.user
        
        # Date range
        start_date = request.query_params.get('start')
        end_date = request.query_params.get('end')
        
        # Get tasks
        queryset = Task.objects.filter(
            Q(owners=user) | Q(created_by=user),
            deleted_at__isnull=True,
            due_date__isnull=False
        ).distinct()
        
        if start_date:
            queryset = queryset.filter(due_date__gte=start_date)
        if end_date:
            queryset = queryset.filter(due_date__lte=end_date)
        
        # Format as calendar events
        events = []
        for task in queryset:
            current_status = task.current_status
            events.append({
                'id': str(task.id),
                'title': task.title,
                'start': task.start_date.isoformat() if task.start_date else task.due_date.isoformat(),
                'end': task.due_date.isoformat() if task.due_date else None,
                'color': current_status.color if current_status else '#3B82F6',
                'is_personal': task.is_personal,
                'is_completed': task.is_completed,
                'is_overdue': task.is_overdue,
                'status_label': current_status.label if current_status else None,
            })
        
        return Response(events)


# ==================== Saved View Viewsets ====================

class SavedListViewViewSet(viewsets.ModelViewSet):
    """ViewSet for managing saved list views"""
    queryset = SavedListView.objects.all()
    serializer_class = SavedListViewSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['space']
    
    def get_queryset(self):
        """Filter by current user"""
        return SavedListView.objects.filter(user=self.request.user)


# ==================== Activity Log Viewsets ====================

class TaskActivityLogViewSet(viewsets.ReadOnlyModelViewSet):
    """ViewSet for task activity logs"""
    queryset = TaskActivityLog.objects.all()
    serializer_class = TaskActivityLogSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.OrderingFilter] + ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['task', 'user', 'action_type']
    ordering = ['-created_at']


# ==================== File Viewsets ====================

class FileViewSet(viewsets.ModelViewSet):
    """ViewSet for managing files"""
    queryset = File.objects.all()
    serializer_class = FileSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['space', 'project', 'task']


# ==================== Google Calendar Viewsets ====================

class GoogleCalendarIntegrationViewSet(viewsets.ModelViewSet):
    """ViewSet for managing Google Calendar integration"""
    queryset = GoogleCalendarIntegration.objects.all()
    serializer_class = GoogleCalendarIntegrationSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Filter by current user"""
        return GoogleCalendarIntegration.objects.filter(user=self.request.user)
    
    @action(detail=False, methods=['post'])
    def sync(self, request):
        """Trigger Google Calendar sync"""
        integration = self.get_queryset().first()
        if not integration or not integration.is_enabled:
            return Response({'error': 'Integration not enabled'}, status=status.HTTP_400_BAD_REQUEST)
        
        # TODO: Implement actual Google Calendar sync
        # This would use Google Calendar API to sync tasks
        
        integration.last_sync_at = timezone.now()
        integration.last_sync_status = 'success'
        integration.save()
        
        return Response({'status': 'sync initiated'})


# ==================== Invoice Viewsets ====================

class InvoiceViewSet(viewsets.ModelViewSet):
    """ViewSet for managing invoices built from time entries."""
    queryset = Invoice.objects.all()
    permission_classes = [IsAuthenticated]
    filter_backends = ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['space', 'customer_account', 'project', 'status']

    def get_serializer_class(self):
        if self.action == 'create':
            return InvoiceCreateSerializer
        return InvoiceSerializer

    def get_queryset(self):
        """Limit to invoices in spaces where the user is a member."""
        user = self.request.user
        user_spaces = Space.objects.filter(memberships__user=user, memberships__is_active=True)
        return Invoice.objects.filter(space__in=user_spaces)

    def perform_create(self, serializer):
        serializer.save()


# ==================== Client Portal Viewsets ====================

class ClientPortalAccessViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing client portal access mappings.
    This is internal/admin-only scaffolding – actual client portal UI
    can consume these records and apply access filters.
    """
    queryset = ClientPortalAccess.objects.all()
    permission_classes = [IsAuthenticated]
    filter_backends = ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['customer_account', 'contact', 'invited_email', 'is_active', 'role']

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return ClientPortalAccessCreateSerializer
        return ClientPortalAccessSerializer

    def get_queryset(self):
        """
        For now, expose all records to authenticated users; in a real deployment
        you can restrict by organization/space.
        """
        return super().get_queryset()


# ==================== Workflow Automation Viewsets ====================

class WorkflowRuleViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing workflow automation rules.
    Rules are scoped to spaces the user belongs to.
    """
    queryset = WorkflowRule.objects.all()
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter] + ([DjangoFilterBackend] if DjangoFilterBackend else [])
    filterset_fields = ['space', 'project', 'trigger_event', 'is_active']
    search_fields = ['name', 'description']
    ordering_fields = ['name', 'created_at', 'last_run_at']
    ordering = ['space', 'name']

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return WorkflowRuleCreateSerializer
        return WorkflowRuleSerializer

    def get_queryset(self):
        """Limit rules to spaces/projects the user belongs to."""
        user = self.request.user
        user_spaces = Space.objects.filter(memberships__user=user, memberships__is_active=True)
        return WorkflowRule.objects.filter(space__in=user_spaces)

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    @action(detail=True, methods=['post'])
    def toggle_active(self, request, pk=None):
        """Toggle the is_active flag on a rule."""
        rule = self.get_object()
        rule.is_active = not rule.is_active
        rule.save(update_fields=['is_active', 'updated_at'])
        return Response(WorkflowRuleSerializer(rule).data)

    @action(detail=True, methods=['post'])
    def test_run(self, request, pk=None):
        """
        Manually trigger the rule against a specific task (for testing).
        Expects {"task_id": "<uuid>"} in request body.
        """
        rule = self.get_object()
        task_id = request.data.get('task_id')
        if not task_id:
            return Response({'error': 'task_id is required'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            task = Task.objects.get(id=task_id)
        except Task.DoesNotExist:
            return Response({'error': 'Task not found'}, status=status.HTTP_404_NOT_FOUND)

        # Execute the rule's actions for the given task
        WorkflowAutomationService._execute_actions_for_task(rule, task)
        return Response({
            'status': 'executed',
            'rule': WorkflowRuleSerializer(rule).data,
            'task_id': str(task.id),
        })


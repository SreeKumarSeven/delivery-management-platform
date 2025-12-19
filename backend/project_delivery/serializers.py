from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.utils import timezone
from .models import (
    UserPreference, PersonalTaskStatus, TeamInvitation,
    Space, SpaceMembership,
    Project, ProjectMembership, ProjectTaskStatus, WorkflowRule,
    ProjectMilestone, ProjectTemplate, ProjectTemplateTask,
    Task, Subtask, ChecklistItem, TaskDependency,
    TaskPriority, TaskTag,
    CustomerAccount, CustomerContact,
    TimeEntry, Issue, InboundEmail, ClientPortalAccess,
    Invoice, InvoiceLineItem,
    SpaceCustomFieldDefinition, ProjectCustomFieldDefinition, TaskCustomFieldValue,
    TaskComment, TaskMention, TaskAttachment,
    InboxItem, Reminder,
    SavedListView, TaskActivityLog,
    File, GoogleCalendarIntegration,
)

User = get_user_model()


# ==================== User Preference Serializers ====================

class UserPreferenceSerializer(serializers.ModelSerializer):
    """User preference serializer"""
    class Meta:
        model = UserPreference
        fields = [
            'id', 'user', 'onboarding_completed', 'onboarding_step',
            'organization_name', 'default_view', 'home_tab', 'default_billable',
            'email_on_mention', 'email_on_task_assigned', 'email_on_task_completed',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'user', 'created_at', 'updated_at']


class OnboardingSerializer(serializers.Serializer):
    """Serializer for onboarding wizard"""
    organization_name = serializers.CharField(max_length=255, required=False)
    team_emails = serializers.ListField(
        child=serializers.EmailField(),
        required=False,
        default=[]
    )
    default_view = serializers.ChoiceField(
        choices=['list', 'kanban'],
        default='list'
    )


# ==================== Personal Task Status Serializers ====================

class PersonalTaskStatusSerializer(serializers.ModelSerializer):
    """Personal task status serializer"""
    task_count = serializers.SerializerMethodField()
    
    class Meta:
        model = PersonalTaskStatus
        fields = [
            'id', 'key', 'label', 'color', 'order_index', 'is_done',
            'is_system', 'task_count', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'is_system', 'created_at', 'updated_at']
    
    def get_task_count(self, obj):
        return obj.tasks.filter(deleted_at__isnull=True).count()


# ==================== Team Invitation Serializers ====================

class TeamInvitationSerializer(serializers.ModelSerializer):
    """Team invitation serializer"""
    invited_by_name = serializers.CharField(source='invited_by.username', read_only=True)
    is_expired = serializers.BooleanField(read_only=True)
    
    class Meta:
        model = TeamInvitation
        fields = [
            'id', 'organization_id', 'email', 'invited_by', 'invited_by_name',
            'role', 'status', 'expires_at', 'accepted_at', 'accepted_by',
            'is_expired', 'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'invitation_token', 'accepted_at', 'accepted_by',
            'created_at', 'updated_at'
        ]


class TeamInvitationCreateSerializer(serializers.Serializer):
    """Serializer for creating team invitations"""
    emails = serializers.ListField(
        child=serializers.EmailField(),
        min_length=1
    )
    role = serializers.ChoiceField(
        choices=['org_admin', 'member', 'guest'],
        default='member'
    )
    organization_id = serializers.UUIDField()


# ==================== User Serializers ====================

class UserSerializer(serializers.ModelSerializer):
    """Basic user serializer"""
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'avatar_url']
        read_only_fields = ['id']


# ==================== Space Serializers ====================

class SpaceSerializer(serializers.ModelSerializer):
    """Space serializer"""
    created_by = UserSerializer(read_only=True)
    member_count = serializers.SerializerMethodField()
    
    class Meta:
        model = Space
        fields = [
            'id', 'organization_id', 'name', 'description', 'is_public',
            'dashboard_config', 'created_by', 'created_at', 'updated_at',
            'member_count'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def get_member_count(self, obj):
        return obj.memberships.filter(is_active=True).count()


class SpaceMembershipSerializer(serializers.ModelSerializer):
    """Space membership serializer"""
    user = UserSerializer(read_only=True)
    invited_by = UserSerializer(read_only=True)
    space = SpaceSerializer(read_only=True)
    
    class Meta:
        model = SpaceMembership
        fields = [
            'id', 'space', 'user', 'role', 'invited_by',
            'invited_at', 'joined_at', 'is_active',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'invited_at', 'created_at', 'updated_at']


class SpaceMembershipCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating space memberships"""
    class Meta:
        model = SpaceMembership
        fields = ['user', 'role', 'is_active']


# ==================== Customer Serializers ====================

class CustomerContactSerializer(serializers.ModelSerializer):
    """Customer contact serializer"""
    class Meta:
        model = CustomerContact
        fields = [
            'id', 'account', 'name', 'email',
            'phone', 'mobile',
            'role_title', 'website',
            'address', 'city', 'state', 'country', 'zip_code',
            'can_be_task_owner', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class CustomerAccountSerializer(serializers.ModelSerializer):
    """Customer account serializer"""
    contacts = CustomerContactSerializer(many=True, read_only=True)
    linked_projects_count = serializers.SerializerMethodField()
    
    class Meta:
        model = CustomerAccount
        fields = [
            'id', 'space', 'name', 'description',
            'website', 'industry',
            'email', 'phone',
            'address', 'city', 'state', 'country', 'zip_code',
            'primary_contact',
            'contacts', 'linked_projects_count',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def get_linked_projects_count(self, obj):
        return obj.linked_projects.count()


# ==================== Project Serializers ====================

class ProjectTaskStatusSerializer(serializers.ModelSerializer):
    """Project task status serializer"""
    task_count = serializers.SerializerMethodField()
    
    class Meta:
        model = ProjectTaskStatus
        fields = [
            'id', 'project', 'key', 'label', 'color', 'order_index',
            'is_done', 'task_count', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def get_task_count(self, obj):
        return obj.tasks.count()


class ProjectSerializer(serializers.ModelSerializer):
    """Project serializer"""
    created_by = UserSerializer(read_only=True)
    customer_account = CustomerAccountSerializer(read_only=True)
    task_statuses = ProjectTaskStatusSerializer(many=True, read_only=True)
    task_count = serializers.SerializerMethodField()
    completed_task_count = serializers.SerializerMethodField()
    progress_percentage = serializers.SerializerMethodField()
    profitability = serializers.SerializerMethodField()
    
    class Meta:
        model = Project
        fields = [
            'id', 'space', 'name', 'description', 'is_public', 'status',
            'priority', 'due_date', 'customer_account',
            'budget_hours', 'budget_amount', 'internal_cost_rate',
            'assign_space_admins_as_project_admins', 'dashboard_config',
            'created_by', 'created_at', 'updated_at',
            'task_statuses', 'task_count', 'completed_task_count',
            'progress_percentage', 'profitability',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def get_task_count(self, obj):
        return obj.tasks.filter(deleted_at__isnull=True).count()
    
    def get_completed_task_count(self, obj):
        return obj.tasks.filter(
            deleted_at__isnull=True,
            status__is_done=True
        ).count()
    
    def get_progress_percentage(self, obj):
        total = self.get_task_count(obj)
        if total == 0:
            return 0
        completed = self.get_completed_task_count(obj)
        return round((completed / total) * 100, 1)

    def get_profitability(self, obj):
        """Expose project's profitability_summary property."""
        return obj.profitability_summary


class ProjectMilestoneSerializer(serializers.ModelSerializer):
    """Serializer for project milestones."""
    project = serializers.PrimaryKeyRelatedField(read_only=True)
    is_overdue = serializers.SerializerMethodField()

    class Meta:
        model = ProjectMilestone
        fields = [
            'id', 'project', 'name', 'description', 'status',
            'start_date', 'due_date', 'completed_at',
            'order_index', 'is_overdue', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_is_overdue(self, obj):
        return obj.is_overdue


class ProjectTemplateTaskSerializer(serializers.ModelSerializer):
    """Serializer for tasks within a project template."""

    class Meta:
        model = ProjectTemplateTask
        fields = [
            'id', 'template', 'title', 'description',
            'priority_key', 'status_key', 'order_index',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class ProjectTemplateSerializer(serializers.ModelSerializer):
    """Serializer for project templates."""
    created_by = UserSerializer(read_only=True)
    template_tasks = ProjectTemplateTaskSerializer(many=True, read_only=True)

    class Meta:
        model = ProjectTemplate
        fields = [
            'id', 'space', 'name', 'description',
            'default_is_public', 'default_priority',
            'created_by', 'created_at', 'updated_at',
            'template_tasks',
        ]
        read_only_fields = ['id', 'created_by', 'created_at', 'updated_at']


class ProjectMembershipSerializer(serializers.ModelSerializer):
    """Project membership serializer"""
    user = UserSerializer(read_only=True)
    invited_by = UserSerializer(read_only=True)
    project = ProjectSerializer(read_only=True)
    
    class Meta:
        model = ProjectMembership
        fields = [
            'id', 'project', 'user', 'role', 'invited_by',
            'invited_at', 'joined_at', 'is_active',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'invited_at', 'created_at', 'updated_at']


class ProjectMembershipCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating project memberships"""
    class Meta:
        model = ProjectMembership
        fields = ['user', 'role', 'is_active']


# ==================== Task Priority & Tag Serializers ====================

class TaskPrioritySerializer(serializers.ModelSerializer):
    """Task priority serializer"""
    class Meta:
        model = TaskPriority
        fields = ['id', 'space', 'key', 'label', 'color', 'order_index', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class TaskTagSerializer(serializers.ModelSerializer):
    """Task tag serializer"""
    task_count = serializers.SerializerMethodField()
    
    class Meta:
        model = TaskTag
        fields = ['id', 'space', 'name', 'task_count', 'created_at']
        read_only_fields = ['id', 'created_at']
    
    def get_task_count(self, obj):
        return obj.tasks.count()


# ==================== Task Serializers ====================

class ChecklistItemSerializer(serializers.ModelSerializer):
    """Checklist item serializer"""
    class Meta:
        model = ChecklistItem
        fields = [
            'id', 'task', 'content', 'is_completed', 'completed_at',
            'order_index', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class SubtaskSerializer(serializers.ModelSerializer):
    """Subtask serializer"""
    owners = UserSerializer(many=True, read_only=True)
    
    class Meta:
        model = Subtask
        fields = [
            'id', 'task', 'title', 'description', 'owners', 'due_date',
            'status', 'completed_at', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class TaskDependencySerializer(serializers.ModelSerializer):
    """Task dependency serializer"""
    depends_on_title = serializers.CharField(source='depends_on.title', read_only=True)
    depends_on_status = serializers.CharField(source='depends_on.status.label', read_only=True)
    
    class Meta:
        model = TaskDependency
        fields = [
            'id', 'task', 'depends_on', 'depends_on_title', 'depends_on_status',
            'type', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']


class TaskCommentSerializer(serializers.ModelSerializer):
    """Task comment serializer"""
    author = UserSerializer(read_only=True)
    mentions = serializers.SerializerMethodField()
    
    class Meta:
        model = TaskComment
        fields = [
            'id', 'task', 'author', 'content', 'mentions',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def get_mentions(self, obj):
        return [m.mentioned_user.id for m in obj.mentions.all()]


class TaskAttachmentSerializer(serializers.ModelSerializer):
    """Task attachment serializer"""
    uploaded_by = UserSerializer(read_only=True)
    
    class Meta:
        model = TaskAttachment
        fields = [
            'id', 'task', 'file', 'filename', 'uploaded_by', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']


class TaskCustomFieldValueSerializer(serializers.ModelSerializer):
    """Task custom field value serializer"""
    field_definition = serializers.SerializerMethodField()
    
    class Meta:
        model = TaskCustomFieldValue
        fields = [
            'id', 'task', 'space_custom_field', 'project_custom_field',
            'field_definition', 'value', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def get_field_definition(self, obj):
        field = obj.space_custom_field or obj.project_custom_field
        if field:
            return {
                'id': str(field.id),
                'name': field.name,
                'key': field.key,
                'field_type': field.field_type,
            }
        return None


class TaskSerializer(serializers.ModelSerializer):
    """Task serializer - canonical task representation"""
    owners = UserSerializer(many=True, read_only=True)
    contact_owners = CustomerContactSerializer(many=True, read_only=True)
    status = ProjectTaskStatusSerializer(read_only=True)
    personal_status = PersonalTaskStatusSerializer(read_only=True)
    priority = TaskPrioritySerializer(read_only=True)
    tags = TaskTagSerializer(many=True, read_only=True)
    created_by = UserSerializer(read_only=True)
    
    # Related objects
    subtasks = SubtaskSerializer(many=True, read_only=True)
    checklist_items = ChecklistItemSerializer(many=True, read_only=True)
    dependencies = TaskDependencySerializer(many=True, read_only=True)
    comments = TaskCommentSerializer(many=True, read_only=True)
    attachments = TaskAttachmentSerializer(many=True, read_only=True)
    custom_field_values = TaskCustomFieldValueSerializer(many=True, read_only=True)
    
    # Computed fields
    is_overdue = serializers.BooleanField(read_only=True)
    is_blocked = serializers.BooleanField(read_only=True)
    is_completed = serializers.BooleanField(read_only=True)
    checklist_completion_percentage = serializers.SerializerMethodField()
    current_status_label = serializers.SerializerMethodField()
    current_status_color = serializers.SerializerMethodField()
    
    class Meta:
        model = Task
        fields = [
            'id', 'space', 'project', 'title', 'description',
            'status', 'personal_status', 'priority', 'start_date', 'due_date', 'end_date',
            'completed_at', 'owners', 'contact_owners', 'tags',
            'is_personal', 'is_recurring', 'recurrence_frequency',
            'recurrence_count', 'recurrence_end_date', 'recurrence_settings',
            'created_by', 'created_at', 'updated_at', 'deleted_at',
            'subtasks', 'checklist_items', 'dependencies', 'comments',
            'attachments', 'custom_field_values',
            'is_overdue', 'is_blocked', 'is_completed', 'checklist_completion_percentage',
            'current_status_label', 'current_status_color'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def get_checklist_completion_percentage(self, obj):
        items = obj.checklist_items.all()
        if not items.exists():
            return 100
        completed = items.filter(is_completed=True).count()
        return round((completed / items.count()) * 100, 1)
    
    def get_current_status_label(self, obj):
        """Get the label of the current status"""
        current = obj.current_status
        return current.label if current else None
    
    def get_current_status_color(self, obj):
        """Get the color of the current status"""
        current = obj.current_status
        return current.color if current else None


class TaskCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating tasks"""
    owner_ids = serializers.ListField(
        child=serializers.UUIDField(),
        write_only=True,
        required=False
    )
    contact_owner_ids = serializers.ListField(
        child=serializers.UUIDField(),
        write_only=True,
        required=False
    )
    tag_ids = serializers.ListField(
        child=serializers.UUIDField(),
        write_only=True,
        required=False
    )
    
    class Meta:
        model = Task
        fields = [
            'space', 'project', 'title', 'description', 'status', 'personal_status',
            'priority', 'start_date', 'due_date', 'end_date', 'is_personal',
            'is_recurring', 'recurrence_frequency', 'recurrence_count',
            'recurrence_end_date', 'recurrence_settings',
            'owner_ids', 'contact_owner_ids', 'tag_ids'
        ]
    
    def create(self, validated_data):
        owner_ids = validated_data.pop('owner_ids', [])
        contact_owner_ids = validated_data.pop('contact_owner_ids', [])
        tag_ids = validated_data.pop('tag_ids', [])
        
        # Set default personal status for personal tasks
        if validated_data.get('is_personal') and not validated_data.get('personal_status'):
            default_status = PersonalTaskStatus.objects.filter(key='open').first()
            if default_status:
                validated_data['personal_status'] = default_status
        
        task = Task.objects.create(**validated_data)
        
        if owner_ids:
            task.owners.set(owner_ids)
        if contact_owner_ids:
            task.contact_owners.set(contact_owner_ids)
        if tag_ids:
            task.tags.set(tag_ids)
        
        return task


class TaskListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for task lists (performance optimized)"""
    owners = UserSerializer(many=True, read_only=True)
    status = ProjectTaskStatusSerializer(read_only=True)
    personal_status = PersonalTaskStatusSerializer(read_only=True)
    priority = TaskPrioritySerializer(read_only=True)
    tags = TaskTagSerializer(many=True, read_only=True)
    is_overdue = serializers.BooleanField(read_only=True)
    is_completed = serializers.BooleanField(read_only=True)
    current_status_label = serializers.SerializerMethodField()
    current_status_color = serializers.SerializerMethodField()
    
    class Meta:
        model = Task
        fields = [
            'id', 'space', 'project', 'title', 'status', 'personal_status',
            'priority', 'due_date', 'owners', 'tags', 'is_personal',
            'is_recurring', 'is_overdue', 'is_completed',
            'current_status_label', 'current_status_color', 'created_at'
        ]
    
    def get_current_status_label(self, obj):
        current = obj.current_status
        return current.label if current else None
    
    def get_current_status_color(self, obj):
        current = obj.current_status
        return current.color if current else None


# ==================== Time Entry Serializers ====================

class TimeEntrySerializer(serializers.ModelSerializer):
    """Time entry serializer"""
    user = UserSerializer(read_only=True)
    task_title = serializers.CharField(source='task.title', read_only=True)
    duration_hours = serializers.SerializerMethodField()
    current_duration_seconds = serializers.SerializerMethodField()
    
    class Meta:
        model = TimeEntry
        fields = [
            'id', 'task', 'task_title', 'user', 'mode', 'duration_seconds',
            'duration_hours', 'current_duration_seconds', 'started_at', 'ended_at',
            'is_active', 'is_billable', 'note', 'space', 'project',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def get_duration_hours(self, obj):
        return round(obj.duration_seconds / 3600, 2)
    
    def get_current_duration_seconds(self, obj):
        """Get current duration including active time"""
        if obj.is_active and obj.started_at:
            delta = timezone.now() - obj.started_at
            return int(delta.total_seconds())
        return obj.duration_seconds


class TimeEntryCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating time entries"""
    class Meta:
        model = TimeEntry
        fields = [
            'task', 'mode', 'duration_seconds', 'started_at', 'ended_at',
            'is_billable', 'note'
        ]
    
    def create(self, validated_data):
        task = validated_data['task']
        user = self.context['request'].user
        
        # Enforce one active timer per user - stop any existing active timers
        if validated_data.get('mode') == 'timer':
            TimeEntry.stop_all_active_timers(user)
            validated_data['is_active'] = True
            validated_data['started_at'] = timezone.now()
        
        validated_data['user'] = user
        validated_data['space'] = task.space if task.space else None
        validated_data['project'] = task.project if task.project else None
        
        return TimeEntry.objects.create(**validated_data)


class TimesheetDaySerializer(serializers.Serializer):
    """Serializer for a single day in a timesheet."""
    date = serializers.DateField()
    total_hours = serializers.FloatField()
    billable_hours = serializers.FloatField()
    non_billable_hours = serializers.FloatField()
    entries = TimeEntrySerializer(many=True)


# ==================== Issue & Inbound Email Serializers ====================


class IssueSerializer(serializers.ModelSerializer):
    """Serializer for issues (lightweight issue tracking)."""
    reporter = UserSerializer(read_only=True)
    assignee = UserSerializer(read_only=True)
    customer_contact = CustomerContactSerializer(read_only=True)

    class Meta:
        model = Issue
        fields = [
            'id', 'space', 'project', 'task',
            'title', 'description',
            'status', 'severity', 'issue_type',
            'reporter', 'assignee', 'customer_contact',
            'is_client_visible', 'external_reference',
            'resolved_at', 'closed_at',
            'created_at', 'updated_at',
        ]
        read_only_fields = [
            'id', 'reporter', 'resolved_at', 'closed_at',
            'created_at', 'updated_at',
        ]


class IssueCreateSerializer(serializers.ModelSerializer):
    """
    Serializer for creating/updating issues.
    Allows assigning by IDs instead of nested user/contact objects.
    """
    assignee_id = serializers.UUIDField(write_only=True, required=False)
    customer_contact_id = serializers.UUIDField(write_only=True, required=False)

    class Meta:
        model = Issue
        fields = [
            'space', 'project', 'task',
            'title', 'description',
            'status', 'severity', 'issue_type',
            'assignee_id', 'customer_contact_id',
            'is_client_visible', 'external_reference',
        ]

    def create(self, validated_data):
        request = self.context.get('request')
        user = getattr(request, 'user', None)

        assignee_id = validated_data.pop('assignee_id', None)
        customer_contact_id = validated_data.pop('customer_contact_id', None)

        issue = Issue.objects.create(
            reporter=user,
            **validated_data,
        )

        if assignee_id:
            from .models import User  # local import to avoid circular in type checkers
            try:
                issue.assignee_id = assignee_id
            except Exception:
                pass
        if customer_contact_id:
            try:
                issue.customer_contact_id = customer_contact_id
            except Exception:
                pass
        issue.save()
        return issue

    def update(self, instance, validated_data):
        assignee_id = validated_data.pop('assignee_id', None)
        customer_contact_id = validated_data.pop('customer_contact_id', None)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        if assignee_id is not None:
            instance.assignee_id = assignee_id
        if customer_contact_id is not None:
            instance.customer_contact_id = customer_contact_id

        # Auto-populate resolved/closed timestamps
        if instance.status == 'resolved' and instance.resolved_at is None:
            instance.resolved_at = timezone.now()
        if instance.status == 'closed' and instance.closed_at is None:
            instance.closed_at = timezone.now()

        instance.save()
        return instance


class InboundEmailSerializer(serializers.ModelSerializer):
    """Serializer for inbound emails."""
    created_task = TaskListSerializer(read_only=True)

    class Meta:
        model = InboundEmail
        fields = [
            'id', 'space', 'project',
            'from_email', 'to_email',
            'subject', 'body_text', 'body_html',
            'message_id', 'status',
            'received_at', 'processed_at', 'error_message',
            'created_task', 'created_at', 'updated_at',
        ]
        read_only_fields = [
            'id', 'status', 'processed_at', 'error_message',
            'created_task', 'created_at', 'updated_at',
        ]


class InboundEmailCreateSerializer(serializers.ModelSerializer):
    """
    Serializer for creating inbound emails from an email gateway or UI.
    Processing into a task is handled via a separate action.
    """

    class Meta:
        model = InboundEmail
        fields = [
            'space', 'project',
            'from_email', 'to_email',
            'subject', 'body_text', 'body_html',
            'message_id',
        ]


# ==================== Invoice Serializers ====================

# ==================== Invoice Serializers ====================

class InvoiceLineItemSerializer(serializers.ModelSerializer):
    """Serializer for invoice line items."""
    time_entries = TimeEntrySerializer(many=True, read_only=True)

    class Meta:
        model = InvoiceLineItem
        fields = [
            'id', 'invoice', 'description',
            'hours', 'rate', 'amount',
            'time_entries', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class InvoiceSerializer(serializers.ModelSerializer):
    """Serializer for invoices."""
    customer_account = CustomerAccountSerializer(read_only=True)
    project = ProjectSerializer(read_only=True)
    line_items = InvoiceLineItemSerializer(many=True, read_only=True)

    class Meta:
        model = Invoice
        fields = [
            'id', 'space', 'customer_account', 'project',
            'number', 'status', 'currency',
            'issue_date', 'due_date',
            'notes', 'subtotal_amount', 'tax_amount', 'total_amount',
            'created_by', 'created_at', 'updated_at',
            'line_items',
        ]
        read_only_fields = ['id', 'created_by', 'created_at', 'updated_at', 'subtotal_amount', 'tax_amount', 'total_amount']


class InvoiceCreateSerializer(serializers.ModelSerializer):
    """
    Serializer for creating invoices.
    Optionally accepts a list of time_entry_ids to seed a single summary line item.
    """
    time_entry_ids = serializers.ListField(
        child=serializers.UUIDField(),
        write_only=True,
        required=False,
    )

    class Meta:
        model = Invoice
        fields = [
            'space', 'customer_account', 'project',
            'number', 'status', 'currency',
            'issue_date', 'due_date',
            'notes', 'time_entry_ids',
        ]

    def create(self, validated_data):
        time_entry_ids = validated_data.pop('time_entry_ids', [])
        request = self.context.get('request')
        user = getattr(request, 'user', None)

        invoice = Invoice.objects.create(
            created_by=user,
            **validated_data,
        )

        # If time entries are provided, create a single rolled-up line item
        if time_entry_ids:
            entries = TimeEntry.objects.filter(
                id__in=time_entry_ids,
                user=user  # safety: only own entries
            )
            total_seconds = sum(e.duration_seconds for e in entries)
            total_hours = round(total_seconds / 3600, 2)

            # Simple default rate: 0 (frontend or another module can set rate/amount)
            line = InvoiceLineItem.objects.create(
                invoice=invoice,
                description="Time entries",
                hours=total_hours,
                rate=0,
                amount=0,
            )
            line.time_entries.set(entries)

        return invoice


class ClientPortalAccessSerializer(serializers.ModelSerializer):
    """Serializer for client portal access records."""
    customer_account = CustomerAccountSerializer(read_only=True)
    contact = CustomerContactSerializer(read_only=True)
    user = UserSerializer(read_only=True)

    class Meta:
        model = ClientPortalAccess
        fields = [
            'id', 'customer_account', 'contact', 'user',
            'invited_email', 'role',
            'can_view_projects', 'can_view_tasks', 'can_view_issues', 'can_upload_files',
            'is_active', 'last_accessed_at',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'user', 'last_accessed_at', 'created_at', 'updated_at']


class ClientPortalAccessCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating/updating client portal access (internal admin use)."""

    class Meta:
        model = ClientPortalAccess
        fields = [
            'customer_account', 'contact',
            'invited_email', 'role',
            'can_view_projects', 'can_view_tasks', 'can_view_issues', 'can_upload_files',
            'is_active',
        ]


# ==================== Custom Field Serializers ====================

class SpaceCustomFieldDefinitionSerializer(serializers.ModelSerializer):
    """Space custom field definition serializer"""
    class Meta:
        model = SpaceCustomFieldDefinition
        fields = [
            'id', 'space', 'name', 'key', 'field_type', 'applies_to',
            'config', 'order_index', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class ProjectCustomFieldDefinitionSerializer(serializers.ModelSerializer):
    """Project custom field definition serializer"""
    class Meta:
        model = ProjectCustomFieldDefinition
        fields = [
            'id', 'project', 'name', 'key', 'field_type', 'config',
            'order_index', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


# ==================== Inbox Serializers ====================

class InboxItemSerializer(serializers.ModelSerializer):
    """Inbox item serializer"""
    task_title = serializers.CharField(source='task.title', read_only=True)
    from_user = UserSerializer(read_only=True)
    tab_category = serializers.CharField(read_only=True)
    type_display = serializers.CharField(source='get_type_display', read_only=True)
    
    class Meta:
        model = InboxItem
        fields = [
            'id', 'user', 'type', 'type_display', 'tab_category',
            'task', 'task_title', 'from_user', 'title', 'body',
            'metadata', 'is_read', 'read_at', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']


class ReminderSerializer(serializers.ModelSerializer):
    """Reminder serializer"""
    task_title = serializers.CharField(source='task.title', read_only=True)
    is_overdue = serializers.SerializerMethodField()
    
    class Meta:
        model = Reminder
        fields = [
            'id', 'task', 'task_title', 'user', 'remind_at', 'message',
            'is_sent', 'sent_at', 'is_overdue', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']
    
    def get_is_overdue(self, obj):
        """Check if reminder is overdue (past remind_at but not sent)"""
        if obj.is_sent:
            return False
        return timezone.now() > obj.remind_at


# ==================== Saved View Serializers ====================

class SavedListViewSerializer(serializers.ModelSerializer):
    """Saved list view serializer"""
    class Meta:
        model = SavedListView
        fields = [
            'id', 'user', 'space', 'name', 'filters', 'sort_config',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


# ==================== Activity Log Serializers ====================

class TaskActivityLogSerializer(serializers.ModelSerializer):
    """Task activity log serializer"""
    user = UserSerializer(read_only=True)
    
    class Meta:
        model = TaskActivityLog
        fields = [
            'id', 'task', 'user', 'action_type', 'description', 'changes',
            'created_at'
        ]
        read_only_fields = ['id', 'created_at']


# ==================== File Serializers ====================

class FileSerializer(serializers.ModelSerializer):
    """File serializer"""
    uploaded_by = UserSerializer(read_only=True)
    file_size_mb = serializers.SerializerMethodField()
    
    class Meta:
        model = File
        fields = [
            'id', 'space', 'project', 'task', 'file', 'filename',
            'file_size', 'file_size_mb', 'mime_type', 'description',
            'uploaded_by', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def get_file_size_mb(self, obj):
        return round(obj.file_size / (1024 * 1024), 2)


# ==================== Google Calendar Integration Serializers ====================

class GoogleCalendarIntegrationSerializer(serializers.ModelSerializer):
    """Google Calendar integration serializer"""
    user = UserSerializer(read_only=True)
    is_token_expired = serializers.BooleanField(read_only=True)
    
    class Meta:
        model = GoogleCalendarIntegration
        fields = [
            'id', 'user', 'is_enabled', 'calendar_id',
            'sync_owned_tasks_only', 'include_completed_tasks',
            'sync_tasks_without_due_date', 'last_sync_at',
            'last_sync_status', 'last_sync_error', 'is_token_expired',
            'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'last_sync_at', 'last_sync_status', 'last_sync_error',
            'is_token_expired', 'created_at', 'updated_at'
        ]
        extra_kwargs = {
            'access_token': {'write_only': True},
            'refresh_token': {'write_only': True},
            'token_expires_at': {'write_only': True},
        }


# ==================== Dashboard Serializers ====================

class MyActivitySerializer(serializers.Serializer):
    """Serializer for My Activity dashboard data"""
    total_tasks = serializers.IntegerField()
    completed_tasks = serializers.IntegerField()
    pending_tasks = serializers.IntegerField()
    on_time_completion_rate = serializers.FloatField()
    my_tasks = TaskListSerializer(many=True)
    assigned_by_me = TaskListSerializer(many=True)
    my_recurring_tasks = TaskListSerializer(many=True)
    time_log_summary = serializers.DictField()
    

class TimeLogSummarySerializer(serializers.Serializer):
    """Serializer for time log summary"""
    total_hours = serializers.FloatField()
    billable_hours = serializers.FloatField()
    non_billable_hours = serializers.FloatField()
    entries = TimeEntrySerializer(many=True)


# ==================== Workflow Rule Serializers ====================


class WorkflowRuleSerializer(serializers.ModelSerializer):
    """Read serializer for workflow automation rules."""
    created_by = UserSerializer(read_only=True)

    class Meta:
        model = WorkflowRule
        fields = [
            'id', 'space', 'project', 'name', 'description',
            'trigger_event', 'is_active', 'conditions', 'actions',
            'created_by', 'created_at', 'updated_at', 'last_run_at',
        ]
        read_only_fields = ['id', 'created_by', 'created_at', 'updated_at', 'last_run_at']


class WorkflowRuleCreateSerializer(serializers.ModelSerializer):
    """Write serializer for creating/updating workflow rules."""

    class Meta:
        model = WorkflowRule
        fields = [
            'space', 'project', 'name', 'description',
            'trigger_event', 'is_active', 'conditions', 'actions',
        ]


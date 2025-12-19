import uuid
from django.db import models
from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.utils import timezone

User = get_user_model()

# Organization reference - storing as UUID for now since Organization model may not exist
# Can be converted to FK later when Organization model is available


class UserPreference(models.Model):
    """
    User Preference model - stores user-specific settings and preferences.
    Includes onboarding state and default view preferences.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='delivery_preferences')
    
    # Onboarding
    onboarding_completed = models.BooleanField(default=False)
    onboarding_step = models.IntegerField(default=1, help_text="Current onboarding step (1-3)")
    organization_name = models.CharField(max_length=255, blank=True)
    
    # View Preferences
    DEFAULT_VIEW_CHOICES = [
        ('list', 'List View'),
        ('kanban', 'Kanban View'),
    ]
    default_view = models.CharField(max_length=20, choices=DEFAULT_VIEW_CHOICES, default='list')
    
    # Home Dashboard Preferences
    home_tab = models.CharField(
        max_length=20, 
        choices=[('my_activity', 'My Activity'), ('personal_tasks', 'Personal Tasks')],
        default='my_activity'
    )
    
    # Time Log Preferences
    default_billable = models.BooleanField(default=True, help_text="Default billable state for new time entries")
    
    # Notification Preferences
    email_on_mention = models.BooleanField(default=True)
    email_on_task_assigned = models.BooleanField(default=True)
    email_on_task_completed = models.BooleanField(default=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'delivery_user_preferences'
    
    def __str__(self):
        return f"Preferences for {self.user.username}"


class PersonalTaskStatus(models.Model):
    """
    Personal Task Status model - global statuses for personal tasks.
    These are system-wide defaults: OPEN, IN-PROGRESS, COMPLETED, ON-HOLD
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Status Details
    key = models.CharField(max_length=50, unique=True, help_text="Internal key (e.g., 'open', 'in_progress')")
    label = models.CharField(max_length=100)
    color = models.CharField(max_length=7, help_text="Hex color code")
    order_index = models.IntegerField(default=0)
    is_done = models.BooleanField(
        default=False,
        help_text="If True, tasks with this status are considered completed"
    )
    
    # System flag - cannot be deleted if True
    is_system = models.BooleanField(default=True, help_text="System statuses cannot be deleted")
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'delivery_personal_task_statuses'
        ordering = ['order_index']
    
    def __str__(self):
        return self.label
    
    @classmethod
    def get_defaults(cls):
        """Return default personal task statuses"""
        return [
            {'key': 'open', 'label': 'OPEN', 'color': '#3B82F6', 'order_index': 0, 'is_done': False},
            {'key': 'in_progress', 'label': 'IN-PROGRESS', 'color': '#F59E0B', 'order_index': 1, 'is_done': False},
            {'key': 'completed', 'label': 'COMPLETED', 'color': '#10B981', 'order_index': 2, 'is_done': True},
            {'key': 'on_hold', 'label': 'ON-HOLD', 'color': '#EF4444', 'order_index': 3, 'is_done': False},
        ]


class TeamInvitation(models.Model):
    """
    Team Invitation model - tracks team member invitations during onboarding and later.
    """
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('accepted', 'Accepted'),
        ('declined', 'Declined'),
        ('expired', 'Expired'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Organization context
    organization_id = models.UUIDField(
        db_index=True,
        help_text="Organization ID this invitation belongs to"
    )
    
    # Invitation details
    email = models.EmailField()
    invited_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sent_team_invitations')
    
    # Role assignment
    role = models.CharField(
        max_length=20,
        choices=[
            ('org_admin', 'Org Admin'),
            ('member', 'Member'),
            ('guest', 'Guest'),
        ],
        default='member'
    )
    
    # Status
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    
    # Tokens
    invitation_token = models.CharField(max_length=255, unique=True)
    
    # Timestamps
    expires_at = models.DateTimeField()
    accepted_at = models.DateTimeField(null=True, blank=True)
    accepted_by = models.ForeignKey(
        User, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='accepted_team_invitations'
    )
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'delivery_team_invitations'
        indexes = [
            models.Index(fields=['organization_id', 'status']),
            models.Index(fields=['email', 'status']),
            models.Index(fields=['invitation_token']),
        ]
    
    def __str__(self):
        return f"Invitation to {self.email} ({self.status})"
    
    @property
    def is_expired(self):
        return timezone.now() > self.expires_at


class Space(models.Model):
    """
    Space model - the hard isolation boundary for project delivery.
    All projects, tasks, customers, and custom fields are scoped to a space.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Organization reference - stored as UUID for now
    # Can be converted to FK when Organization model is available
    organization_id = models.UUIDField(
        null=True,
        blank=True,
        db_index=True,
        help_text="Organization ID this space belongs to"
    )
    
    # Basic Information
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    
    # Permission Settings
    is_public = models.BooleanField(
        default=False,
        help_text="Public spaces are visible to all org members, private spaces require invitation"
    )
    
    # Dashboard Configuration
    dashboard_config = models.JSONField(default=dict, blank=True)
    
    # Metadata
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='created_spaces')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'delivery_spaces'
        ordering = ['name']
        indexes = [
            models.Index(fields=['organization_id', 'is_public']),
            models.Index(fields=['created_at']),
        ]
    
    def __str__(self):
        return self.name


class SpaceMembership(models.Model):
    """
    Space membership model - defines user roles within a space.
    Roles: space_admin, member, guest
    """
    ROLE_CHOICES = [
        ('space_admin', 'Space Admin'),
        ('member', 'Member'),
        ('guest', 'Guest'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    space = models.ForeignKey(Space, on_delete=models.CASCADE, related_name='memberships')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='space_memberships')
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='member')
    
    # Invitation tracking
    invited_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='invited_space_memberships')
    invited_at = models.DateTimeField(auto_now_add=True)
    joined_at = models.DateTimeField(null=True, blank=True)
    
    # Status
    is_active = models.BooleanField(default=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'delivery_space_memberships'
        unique_together = ['space', 'user']
        indexes = [
            models.Index(fields=['space', 'is_active']),
            models.Index(fields=['user', 'is_active']),
        ]
    
    def __str__(self):
        return f"{self.user.username} - {self.space.name} ({self.role})"


class CustomerAccount(models.Model):
    """
    Customer Account model - companies/organizations that are customers.
    Scoped to space.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    space = models.ForeignKey(Space, on_delete=models.CASCADE, related_name='customer_accounts')
    
    # Basic Information
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    website = models.URLField(blank=True)
    industry = models.CharField(max_length=100, blank=True)
    
    # Contact Information
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=20, blank=True)
    
    # Address Information (for Customers › Accounts UI)
    address = models.CharField(max_length=255, blank=True)
    city = models.CharField(max_length=100, blank=True)
    state = models.CharField(max_length=100, blank=True)
    country = models.CharField(max_length=100, blank=True)
    zip_code = models.CharField(max_length=20, blank=True)
    
    # Primary contact link (for "Primary contact" column)
    primary_contact = models.ForeignKey(
        "CustomerContact",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="primary_for_accounts",
    )
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'delivery_customer_accounts'
        ordering = ['name']
        indexes = [
            models.Index(fields=['space']),
        ]
    
    def __str__(self):
        return self.name


class CustomerContact(models.Model):
    """
    Customer Contact model - individuals belonging to customer accounts.
    Can be assigned as task owners.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    account = models.ForeignKey(CustomerAccount, on_delete=models.CASCADE, related_name='contacts')
    
    # Basic Information
    name = models.CharField(max_length=255)
    email = models.EmailField(blank=True)
    
    # Phone numbers
    phone = models.CharField(
        max_length=20,
        blank=True,
        help_text="Primary phone number",
    )
    mobile = models.CharField(
        max_length=20,
        blank=True,
        help_text="Mobile number",
    )
    
    # Role / title and public profile info
    role_title = models.CharField(max_length=100, blank=True)
    website = models.URLField(blank=True)
    
    # Address Information (for Customers › Contacts UI)
    address = models.CharField(max_length=255, blank=True)
    city = models.CharField(max_length=100, blank=True)
    state = models.CharField(max_length=100, blank=True)
    country = models.CharField(max_length=100, blank=True)
    zip_code = models.CharField(max_length=20, blank=True)
    
    # Task Assignment
    can_be_task_owner = models.BooleanField(default=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'delivery_customer_contacts'
        ordering = ['name']
        indexes = [
            models.Index(fields=['account']),
        ]
    
    def __str__(self):
        return f"{self.name} ({self.account.name})"


class Project(models.Model):
    """
    Project model - delivery units within a space.
    Projects have their own workflows, statuses, dashboards, and members.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    space = models.ForeignKey(Space, on_delete=models.CASCADE, related_name='projects')
    
    # Basic Information
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    
    # Permission Settings
    is_public = models.BooleanField(
        default=False,
        help_text="Public projects are visible to all space members, private projects require invitation"
    )
    
    # Project Status (internal, not task status)
    STATUS_CHOICES = [
        ('active', 'Active'),
        ('completed', 'Completed'),
        ('archived', 'Archived'),
    ]
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active')
    
    # Priority
    priority = models.CharField(max_length=20, blank=True)
    
    # Dates
    due_date = models.DateTimeField(null=True, blank=True)
    
    # Customer Link
    customer_account = models.ForeignKey(
        CustomerAccount,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='linked_projects'
    )
    
    # Settings
    assign_space_admins_as_project_admins = models.BooleanField(
        default=True,
        help_text="Automatically assign space admins as project admins"
    )
    
    # Dashboard Configuration
    dashboard_config = models.JSONField(default=dict, blank=True)
    
    # Budget & Profitability (optional, for agencies tracking margins)
    budget_hours = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
        help_text="Planned billable hours for this project"
    )
    budget_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        null=True,
        blank=True,
        help_text="Planned revenue/budget in project currency"
    )
    internal_cost_rate = models.DecimalField(
        max_digits=8,
        decimal_places=2,
        null=True,
        blank=True,
        help_text="Average internal cost rate per hour (for profitability calculations)"
    )
    
    # Metadata
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='created_projects')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'delivery_projects'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['space', 'status']),
            models.Index(fields=['customer_account']),
            models.Index(fields=['due_date']),
        ]
    
    def __str__(self):
        return self.name

    @property
    def total_logged_seconds(self):
        """Total time logged on this project (all entries, billable + non-billable)."""
        from django.db.models import Sum
        agg = self.time_entries.aggregate(total=Sum('duration_seconds'))
        return agg['total'] or 0

    @property
    def total_logged_hours(self):
        return round(self.total_logged_seconds / 3600, 2)

    @property
    def billable_seconds(self):
        from django.db.models import Sum
        agg = self.time_entries.filter(is_billable=True).aggregate(total=Sum('duration_seconds'))
        return agg['total'] or 0

    @property
    def billable_hours(self):
        return round(self.billable_seconds / 3600, 2)

    @property
    def non_billable_seconds(self):
        from django.db.models import Sum
        agg = self.time_entries.filter(is_billable=False).aggregate(total=Sum('duration_seconds'))
        return agg['total'] or 0

    @property
    def non_billable_hours(self):
        return round(self.non_billable_seconds / 3600, 2)

    @property
    def estimated_internal_cost(self):
        """
        Rough internal cost = internal_cost_rate * total_logged_hours.
        Only computed if internal_cost_rate is set.
        """
        if self.internal_cost_rate is None:
            return None
        return round(self.internal_cost_rate * self.total_logged_hours, 2)

    @property
    def estimated_revenue(self):
        """
        Simple revenue model:
        - If budget_amount is set, use that as planned revenue.
        - Otherwise, approximate using budget_hours vs billable_hours (frontend can refine).
        """
        if self.budget_amount is not None:
            return self.budget_amount
        if self.budget_hours is None or self.budget_hours == 0:
            return None
        # If we only know budget_hours, we expose utilization; revenue is external.
        return None

    @property
    def utilization_percentage(self):
        """How much of budgeted hours have been consumed (billable_hours / budget_hours)."""
        if not self.budget_hours or self.budget_hours == 0:
            return None
        return round((self.billable_hours / float(self.budget_hours)) * 100, 1)

    @property
    def profitability_summary(self):
        """
        Lightweight profitability snapshot used on dashboards:
        - billable_hours, non_billable_hours
        - estimated_internal_cost (if available)
        - budget_amount, utilization_percentage
        """
        return {
            'billable_hours': self.billable_hours,
            'non_billable_hours': self.non_billable_hours,
            'budget_hours': float(self.budget_hours) if self.budget_hours is not None else None,
            'budget_amount': float(self.budget_amount) if self.budget_amount is not None else None,
            'estimated_internal_cost': float(self.estimated_internal_cost) if self.estimated_internal_cost is not None else None,
            'utilization_percentage': self.utilization_percentage,
        }


class ProjectMilestone(models.Model):
    """
    Project Milestone model - key delivery checkpoints within a project.
    Milestones roll up multiple tasks and contribute to project tracking.
    """
    STATUS_CHOICES = [
        ('not_started', 'Not Started'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('blocked', 'Blocked'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='milestones')

    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='not_started')

    # Optional linkage to tasks (many tasks can be attached to a milestone)
    tasks = models.ManyToManyField(
        'Task',
        related_name='milestones',
        blank=True,
        help_text="Tasks that contribute to this milestone"
    )

    # Dates
    start_date = models.DateTimeField(null=True, blank=True)
    due_date = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    # Ordering within project
    order_index = models.IntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'delivery_project_milestones'
        ordering = ['order_index', 'due_date']
        indexes = [
            models.Index(fields=['project', 'order_index']),
            models.Index(fields=['project', 'status']),
            models.Index(fields=['due_date']),
        ]

    def __str__(self):
        return f"{self.project.name} - {self.name}"

    @property
    def is_overdue(self):
        if not self.due_date or self.status == 'completed':
            return False
        return timezone.now() > self.due_date


class ProjectTemplate(models.Model):
    """
    Project Template model - reusable blueprint for new projects.
    Stores high-level metadata; template tasks define the structure.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    space = models.ForeignKey(
        Space,
        on_delete=models.CASCADE,
        related_name='project_templates',
        help_text="Templates are scoped to a space"
    )

    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)

    # Optional default settings
    default_is_public = models.BooleanField(default=True)
    default_priority = models.CharField(max_length=20, blank=True)

    # Meta
    created_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_project_templates'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'delivery_project_templates'
        ordering = ['name']
        indexes = [
            models.Index(fields=['space', 'name']),
        ]

    def __str__(self):
        return f"{self.space.name} - {self.name}"


class ProjectTemplateTask(models.Model):
    """
    Project Template Task model - defines the default task structure for a template.
    This is a lightweight version of Task used only for template duplication.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    template = models.ForeignKey(ProjectTemplate, on_delete=models.CASCADE, related_name='template_tasks')

    title = models.CharField(max_length=500)
    description = models.TextField(blank=True)
    priority_key = models.CharField(
        max_length=50,
        blank=True,
        help_text="Matches TaskPriority.key in the destination space (optional)"
    )
    status_key = models.CharField(
        max_length=50,
        blank=True,
        help_text="Matches ProjectTaskStatus.key in the destination project (optional)"
    )

    # Relative ordering under the project
    order_index = models.IntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'delivery_project_template_tasks'
        ordering = ['order_index']
        indexes = [
            models.Index(fields=['template', 'order_index']),
        ]

    def __str__(self):
        return f"{self.template.name} - {self.title}"


class ProjectMembership(models.Model):
    """
    Project membership model - defines user roles within a project.
    Roles: project_admin, member, guest
    """
    ROLE_CHOICES = [
        ('project_admin', 'Project Admin'),
        ('member', 'Member'),
        ('guest', 'Guest'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='memberships')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='project_memberships')
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='member')
    
    # Invitation tracking
    invited_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='invited_project_memberships')
    invited_at = models.DateTimeField(auto_now_add=True)
    joined_at = models.DateTimeField(null=True, blank=True)
    
    # Status
    is_active = models.BooleanField(default=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'delivery_project_memberships'
        unique_together = ['project', 'user']
        indexes = [
            models.Index(fields=['project', 'is_active']),
            models.Index(fields=['user', 'is_active']),
        ]
    
    def __str__(self):
        return f"{self.user.username} - {self.project.name} ({self.role})"


class TaskPriority(models.Model):
    """
    Task Priority model - space-scoped priorities.
    Default priorities: Low, Medium, High
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    space = models.ForeignKey(Space, on_delete=models.CASCADE, related_name='task_priorities')
    
    # Priority Details
    key = models.CharField(max_length=50, help_text="Internal key (e.g., 'low', 'medium', 'high')")
    label = models.CharField(max_length=100)
    color = models.CharField(max_length=7, default='#6B7280', help_text="Hex color code")
    order_index = models.IntegerField(default=0)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'delivery_task_priorities'
        unique_together = ['space', 'key']
        ordering = ['order_index']
        indexes = [
            models.Index(fields=['space', 'order_index']),
        ]
    
    def __str__(self):
        return f"{self.space.name} - {self.label}"


class TaskTag(models.Model):
    """
    Task Tag model - free-form tags for tasks, scoped to space.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    space = models.ForeignKey(Space, on_delete=models.CASCADE, related_name='task_tags')
    name = models.CharField(max_length=100)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'delivery_task_tags'
        unique_together = ['space', 'name']
        indexes = [
            models.Index(fields=['space', 'name']),
        ]
    
    def __str__(self):
        return f"{self.space.name} - {self.name}"


class ProjectTaskStatus(models.Model):
    """
    Project Task Status model - project-scoped custom statuses.
    Each project can define its own status workflow.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='task_statuses')
    
    # Status Details
    key = models.CharField(max_length=50, help_text="Internal key (e.g., 'todo', 'in_progress', 'done')")
    label = models.CharField(max_length=100)
    color = models.CharField(max_length=7, default='#6B7280', help_text="Hex color code")
    order_index = models.IntegerField(default=0)
    is_done = models.BooleanField(
        default=False,
        help_text="If True, tasks with this status are considered completed"
    )
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'delivery_project_task_statuses'
        unique_together = ['project', 'key']
        ordering = ['order_index']
        indexes = [
            models.Index(fields=['project', 'order_index']),
            models.Index(fields=['project', 'is_done']),
        ]
    
    def __str__(self):
        return f"{self.project.name} - {self.label}"


class Task(models.Model):
    """
    Task model - the canonical execution atom.
    Everything meaningful happens at task level.
    List view is the canonical source of truth.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    space = models.ForeignKey(Space, on_delete=models.CASCADE, related_name='tasks')
    project = models.ForeignKey(
        Project,
        on_delete=models.CASCADE,
        related_name='tasks',
        null=True,
        blank=True,
        help_text="Null for personal tasks"
    )
    
    # Basic Information
    title = models.CharField(max_length=500)
    description = models.TextField(blank=True, help_text="Rich description, no character limit")
    
    # Status and Priority
    # For project tasks - use project-scoped status
    status = models.ForeignKey(
        ProjectTaskStatus,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='tasks',
        help_text="Project-scoped status (for project tasks)"
    )
    # For personal tasks - use global personal task status
    personal_status = models.ForeignKey(
        PersonalTaskStatus,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='tasks',
        help_text="Personal task status (for personal tasks)"
    )
    priority = models.ForeignKey(
        TaskPriority,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='tasks'
    )
    
    # Dates
    start_date = models.DateTimeField(null=True, blank=True)
    due_date = models.DateTimeField(null=True, blank=True)
    end_date = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    
    # Owners - Multiple users can own a task
    owners = models.ManyToManyField(User, related_name='owned_tasks', blank=True)
    
    # Customer Contact Owners (in addition to users)
    contact_owners = models.ManyToManyField(CustomerContact, related_name='owned_tasks', blank=True)
    
    # Tags
    tags = models.ManyToManyField(TaskTag, related_name='tasks', blank=True)
    
    # Personal Tasks
    is_personal = models.BooleanField(
        default=False,
        help_text="True for tasks not attached to any space/project"
    )
    
    # Recurrence
    is_recurring = models.BooleanField(default=False)
    recurrence_frequency = models.CharField(
        max_length=20,
        choices=[
            ('daily', 'Daily'),
            ('weekly', 'Weekly'),
            ('biweekly', 'Bi-weekly'),
            ('monthly', 'Monthly'),
        ],
        blank=True
    )
    recurrence_count = models.IntegerField(null=True, blank=True, help_text="Number of occurrences")
    recurrence_end_date = models.DateTimeField(null=True, blank=True, help_text="End date for recurrence")
    recurrence_settings = models.JSONField(default=dict, blank=True, help_text="Additional recurrence settings")
    
    # Metadata
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='created_delivery_tasks')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    deleted_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        db_table = 'delivery_tasks'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['space', 'project']),
            models.Index(fields=['project', 'status']),
            models.Index(fields=['due_date']),
            models.Index(fields=['is_personal']),
            models.Index(fields=['is_recurring']),
            models.Index(fields=['deleted_at']),
        ]
    
    def __str__(self):
        return self.title
    
    def clean(self):
        """Validate task before saving"""
        # Determine if task is being marked as completed
        is_completed = False
        if self.is_personal and self.personal_status and self.personal_status.is_done:
            is_completed = True
        elif not self.is_personal and self.status and self.status.is_done:
            is_completed = True
        
        # If task is being marked as completed, check that all checklist items are complete
        if is_completed and self.pk:  # Only check if task already exists
            incomplete_checklists = self.checklist_items.filter(is_completed=False).exists()
            if incomplete_checklists:
                raise ValidationError(
                    "Cannot mark task as completed. All checklist items must be completed first."
                )
    
    def save(self, *args, **kwargs):
        """Override save to enforce checklist completion rule and update completed_at"""
        self.clean()
        super().save(*args, **kwargs)
        
        # Determine completion status
        is_done = False
        if self.is_personal and self.personal_status and self.personal_status.is_done:
            is_done = True
        elif not self.is_personal and self.status and self.status.is_done:
            is_done = True
        
        # Update completed_at timestamp
        if is_done and not self.completed_at:
            self.completed_at = timezone.now()
            super().save(update_fields=['completed_at'])
        elif not is_done and self.completed_at:
            self.completed_at = None
            super().save(update_fields=['completed_at'])
    
    @property
    def is_overdue(self):
        """Check if task is overdue"""
        is_done = False
        if self.is_personal and self.personal_status and self.personal_status.is_done:
            is_done = True
        elif not self.is_personal and self.status and self.status.is_done:
            is_done = True
        
        if not self.due_date or is_done:
            return False
        return timezone.now() > self.due_date
    
    @property
    def is_completed(self):
        """Check if task is completed"""
        if self.is_personal and self.personal_status:
            return self.personal_status.is_done
        elif not self.is_personal and self.status:
            return self.status.is_done
        return False
    
    @property
    def current_status(self):
        """Get the current status (either project status or personal status)"""
        if self.is_personal:
            return self.personal_status
        return self.status
    
    @property
    def is_blocked(self):
        """Check if task is blocked by dependencies"""
        return self.dependencies.filter(
            type='blocked_by',
            depends_on__status__is_done=False
        ).exists()


class Subtask(models.Model):
    """
    Subtask model - assignable subtasks with due dates and owners.
    Count toward workload.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name='subtasks')
    
    # Basic Information
    title = models.CharField(max_length=500)
    description = models.TextField(blank=True)
    
    # Assignment
    owners = models.ManyToManyField(User, related_name='owned_subtasks', blank=True)
    
    # Dates
    due_date = models.DateTimeField(null=True, blank=True)
    
    # Status
    STATUS_CHOICES = [
        ('open', 'Open'),
        ('completed', 'Completed'),
    ]
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='open')
    completed_at = models.DateTimeField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'delivery_subtasks'
        ordering = ['created_at']
        indexes = [
            models.Index(fields=['task', 'status']),
            models.Index(fields=['due_date']),
        ]
    
    def __str__(self):
        return f"{self.task.title} - {self.title}"


class ChecklistItem(models.Model):
    """
    Checklist Item model - simple checklist items that must be completed before task closure.
    Not assignable individually.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name='checklist_items')
    
    content = models.CharField(max_length=500)
    is_completed = models.BooleanField(default=False)
    completed_at = models.DateTimeField(null=True, blank=True)
    
    order_index = models.IntegerField(default=0)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'delivery_checklist_items'
        ordering = ['order_index']
        indexes = [
            models.Index(fields=['task', 'is_completed']),
        ]
    
    def __str__(self):
        return f"{self.task.title} - {self.content}"


class TaskDependency(models.Model):
    """
    Task Dependency model - advisory dependencies between tasks.
    Two types: blocked_by, blocking
    """
    DEPENDENCY_TYPES = [
        ('blocked_by', 'Blocked By'),
        ('blocking', 'Blocking'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name='dependencies')
    depends_on = models.ForeignKey(
        Task,
        on_delete=models.CASCADE,
        related_name='dependent_tasks',
        help_text="The task this task depends on"
    )
    type = models.CharField(max_length=20, choices=DEPENDENCY_TYPES, default='blocked_by')
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'delivery_task_dependencies'
        unique_together = ['task', 'depends_on', 'type']
        indexes = [
            models.Index(fields=['task']),
            models.Index(fields=['depends_on']),
        ]
    
    def __str__(self):
        return f"{self.task.title} {self.get_type_display()} {self.depends_on.title}"


class TimeEntry(models.Model):
    """
    Time Entry model - task-native time tracking.
    Supports timer, manual duration, and start-end time entry modes.
    One active timer per user at any time.
    """
    MODE_CHOICES = [
        ('timer', 'Timer'),
        ('manual_duration', 'Manual Duration'),
        ('start_end', 'Start-End Time'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name='time_entries')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='time_entries')
    
    # Time Tracking
    mode = models.CharField(max_length=20, choices=MODE_CHOICES, default='manual_duration')
    duration_seconds = models.IntegerField(default=0, help_text="Total duration in seconds")
    
    # Start-End Times (for timer and start_end modes)
    started_at = models.DateTimeField(null=True, blank=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    
    # Active Timer Tracking - only one active timer per user
    is_active = models.BooleanField(
        default=False, 
        help_text="True if this timer is currently running"
    )
    
    # Billing
    is_billable = models.BooleanField(default=True, help_text="Whether this time entry is billable")
    note = models.TextField(blank=True)
    
    # Derived fields for easier aggregation
    space = models.ForeignKey(
        Space, 
        on_delete=models.CASCADE, 
        related_name='time_entries',
        null=True,
        blank=True
    )
    project = models.ForeignKey(
        Project,
        on_delete=models.CASCADE,
        related_name='time_entries',
        null=True,
        blank=True
    )
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'delivery_time_entries'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['task']),
            models.Index(fields=['user', 'started_at']),
            models.Index(fields=['user', 'is_active']),
            models.Index(fields=['space', 'is_billable']),
            models.Index(fields=['project', 'is_billable']),
        ]
    
    def __str__(self):
        hours = self.duration_seconds / 3600
        return f"{self.user.username} - {self.task.title} ({hours:.2f}h)"
    
    def stop_timer(self):
        """Stop the active timer and calculate duration"""
        if self.is_active and self.started_at:
            self.ended_at = timezone.now()
            delta = self.ended_at - self.started_at
            self.duration_seconds = int(delta.total_seconds())
            self.is_active = False
            self.save()
    
    @classmethod
    def get_active_timer(cls, user):
        """Get the user's currently active timer"""
        return cls.objects.filter(user=user, is_active=True).first()
    
    @classmethod
    def stop_all_active_timers(cls, user):
        """Stop all active timers for a user (should only be one)"""
        active_timers = cls.objects.filter(user=user, is_active=True)
        for timer in active_timers:
            timer.stop_timer()


class Issue(models.Model):
    """
    Issue model - lightweight issue/bug tracking entity.
    Closely linked to tasks so that list view remains canonical.
    """
    STATUS_CHOICES = [
        ('open', 'Open'),
        ('in_progress', 'In Progress'),
        ('resolved', 'Resolved'),
        ('closed', 'Closed'),
    ]
    SEVERITY_CHOICES = [
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
        ('critical', 'Critical'),
    ]
    TYPE_CHOICES = [
        ('bug', 'Bug'),
        ('feature_request', 'Feature Request'),
        ('improvement', 'Improvement'),
        ('risk', 'Risk'),
        ('other', 'Other'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    space = models.ForeignKey(
        Space,
        on_delete=models.CASCADE,
        related_name='issues',
        help_text="Issues are scoped to a space for isolation"
    )
    project = models.ForeignKey(
        Project,
        on_delete=models.CASCADE,
        related_name='issues',
        null=True,
        blank=True,
        help_text="Optional project link for project-scoped issues",
    )
    task = models.ForeignKey(
        Task,
        on_delete=models.SET_NULL,
        related_name='issues',
        null=True,
        blank=True,
        help_text="Optional task this issue is anchored to",
    )

    title = models.CharField(max_length=500)
    description = models.TextField(blank=True)

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='open')
    severity = models.CharField(max_length=20, choices=SEVERITY_CHOICES, default='medium')
    issue_type = models.CharField(max_length=30, choices=TYPE_CHOICES, default='bug')

    reporter = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='reported_issues',
    )
    assignee = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assigned_issues',
    )
    customer_contact = models.ForeignKey(
        CustomerContact,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='issues',
        help_text="Optional customer contact who reported the issue",
    )

    is_client_visible = models.BooleanField(
        default=True,
        help_text="If True, visible in client portal views"
    )
    external_reference = models.CharField(
        max_length=255,
        blank=True,
        help_text="Optional external reference (e.g., legacy ticket ID)",
    )

    resolved_at = models.DateTimeField(null=True, blank=True)
    closed_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'delivery_issues'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['space', 'status']),
            models.Index(fields=['project', 'status']),
            models.Index(fields=['assignee', 'status']),
        ]

    def __str__(self):
        return self.title


class InboundEmail(models.Model):
    """
    Inbound Email model - captures emails that can be converted into tasks.
    This is the backend for email-to-task intake (no 3rd party integration here).
    """
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('processed', 'Processed'),
        ('failed', 'Failed'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    space = models.ForeignKey(
        Space,
        on_delete=models.CASCADE,
        related_name='inbound_emails',
        help_text="Space this email should route into"
    )
    project = models.ForeignKey(
        Project,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='inbound_emails',
        help_text="Optional project this email relates to",
    )

    from_email = models.EmailField()
    to_email = models.EmailField()
    subject = models.CharField(max_length=500, blank=True)
    body_text = models.TextField(blank=True)
    body_html = models.TextField(blank=True)

    message_id = models.CharField(
        max_length=255,
        blank=True,
        help_text="Provider-specific message ID (if available)",
    )

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    received_at = models.DateTimeField(default=timezone.now)
    processed_at = models.DateTimeField(null=True, blank=True)
    error_message = models.TextField(blank=True)

    created_task = models.ForeignKey(
        Task,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='source_emails',
        help_text="Task created from this email, if any",
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'delivery_inbound_emails'
        ordering = ['-received_at']
        indexes = [
            models.Index(fields=['space', 'status']),
            models.Index(fields=['project', 'status']),
            models.Index(fields=['from_email']),
            models.Index(fields=['to_email']),
        ]

    def __str__(self):
        return self.subject or f"Email from {self.from_email}"


class ClientPortalAccess(models.Model):
    """
    Client Portal Access model - scaffolding for client-facing portal.
    Links customer accounts/contacts to users and controls what they can see.
    """
    ROLE_CHOICES = [
        ('owner', 'Client Owner'),
        ('member', 'Client Member'),
        ('viewer', 'Client Viewer'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    customer_account = models.ForeignKey(
        CustomerAccount,
        on_delete=models.CASCADE,
        related_name='client_portal_accesses',
    )
    contact = models.ForeignKey(
        CustomerContact,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='client_portal_accesses',
        help_text="Optional specific contact this access is for",
    )
    user = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='client_portal_accesses',
        help_text="Internal user representing this client (if they log in)",
    )

    invited_email = models.EmailField(
        help_text="Email used for client portal invitations / login",
    )
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='viewer')

    can_view_projects = models.BooleanField(default=True)
    can_view_tasks = models.BooleanField(default=True)
    can_view_issues = models.BooleanField(default=True)
    can_upload_files = models.BooleanField(default=False)

    is_active = models.BooleanField(default=True)
    last_accessed_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'delivery_client_portal_access'
        ordering = ['customer_account__name', 'invited_email']
        indexes = [
            models.Index(fields=['customer_account', 'is_active']),
            models.Index(fields=['invited_email']),
        ]

    def __str__(self):
        return f"{self.customer_account.name} - {self.invited_email}"


class WorkflowRule(models.Model):
    """
    Workflow Rule model - basic automation rules engine.
    Rules are space-scoped, optionally narrowed to a project.
    They react to simple trigger events and hold JSON conditions/actions
    that can be interpreted by a service layer.
    """
    TRIGGER_EVENTS = [
        ('task_created', 'Task Created'),
        ('task_completed', 'Task Completed'),
        ('task_overdue', 'Task Overdue'),
        ('time_logged', 'Time Logged'),
        ('issue_created', 'Issue Created'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    space = models.ForeignKey(
        Space,
        on_delete=models.CASCADE,
        related_name='workflow_rules',
        help_text="Rules are scoped to a space",
    )
    project = models.ForeignKey(
        Project,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='workflow_rules',
        help_text="Optional project-specific rule scope",
    )

    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)

    trigger_event = models.CharField(max_length=50, choices=TRIGGER_EVENTS)
    is_active = models.BooleanField(default=True)

    # Simple JSON structures for conditions and actions; interpreted by services.
    # Example condition: {"status_is": "done", "priority_in": ["high", "critical"]}
    # Example action: {"type": "inbox_notification", "message": "Task completed"}
    conditions = models.JSONField(default=dict, blank=True)
    actions = models.JSONField(default=dict, blank=True)

    created_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_workflow_rules',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    last_run_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'delivery_workflow_rules'
        ordering = ['space', 'name']
        indexes = [
            models.Index(fields=['space', 'trigger_event', 'is_active']),
            models.Index(fields=['project', 'trigger_event', 'is_active']),
        ]

    def __str__(self):
        scope = self.project.name if self.project else self.space.name
        return f"[{scope}] {self.name}"


class Invoice(models.Model):
    """
    Invoice model - minimal billing entity based on time entries.
    Stores high-level invoice metadata; line items link to specific time entries.
    """
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('sent', 'Sent'),
        ('paid', 'Paid'),
        ('void', 'Void'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    space = models.ForeignKey(
        Space,
        on_delete=models.CASCADE,
        related_name='invoices',
        help_text="Invoices are scoped to a space"
    )
    customer_account = models.ForeignKey(
        CustomerAccount,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='invoices',
    )
    project = models.ForeignKey(
        Project,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='invoices',
        help_text="Optional link to a primary project for this invoice",
    )

    # Invoice details
    number = models.CharField(max_length=50, blank=True, help_text="Human-readable invoice number")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft')
    currency = models.CharField(max_length=10, default='USD')
    issue_date = models.DateField(default=timezone.now)
    due_date = models.DateField(null=True, blank=True)

    notes = models.TextField(blank=True)

    # Totals (denormalized for easy reporting)
    subtotal_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    tax_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    created_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_invoices',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'delivery_invoices'
        ordering = ['-issue_date', '-created_at']
        indexes = [
            models.Index(fields=['space', 'status']),
            models.Index(fields=['customer_account']),
            models.Index(fields=['project']),
        ]

    def __str__(self):
        return self.number or str(self.id)


class InvoiceLineItem(models.Model):
    """
    Invoice Line Item model - one or more time entries rolled up into a billable line.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    invoice = models.ForeignKey(Invoice, on_delete=models.CASCADE, related_name='line_items')

    description = models.CharField(max_length=255)
    # Hourly billing model
    hours = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    rate = models.DecimalField(max_digits=10, decimal_places=2, default=0, help_text="Rate per hour in invoice currency")
    amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    # Link back to underlying time entries (optional)
    time_entries = models.ManyToManyField(
        TimeEntry,
        related_name='invoice_line_items',
        blank=True,
        help_text="Time entries that contributed to this line item",
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'delivery_invoice_line_items'
        ordering = ['created_at']
        indexes = [
            models.Index(fields=['invoice']),
        ]

    def __str__(self):
        return f"{self.invoice} - {self.description}"



class SpaceCustomFieldDefinition(models.Model):
    """
    Space Custom Field Definition - space-level custom fields.
    Apply to all projects in that space.
    """
    FIELD_TYPES = [
        ('text', 'Text'),
        ('url', 'URL'),
        ('number', 'Number'),
        ('percentage', 'Percentage'),
        ('cost', 'Cost'),
        ('dropdown', 'Dropdown'),
        ('boolean', 'Boolean'),
    ]
    
    APPLIES_TO_CHOICES = [
        ('task', 'Task'),
        ('project', 'Project'),
        ('customer_account', 'Customer Account'),
        ('contact', 'Contact'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    space = models.ForeignKey(Space, on_delete=models.CASCADE, related_name='custom_field_definitions')
    
    name = models.CharField(max_length=255)
    key = models.SlugField(max_length=255, help_text="Internal key (slug)")
    field_type = models.CharField(max_length=20, choices=FIELD_TYPES)
    applies_to = models.CharField(max_length=20, choices=APPLIES_TO_CHOICES, default='task')
    
    # Configuration (e.g., dropdown options)
    config = models.JSONField(default=dict, blank=True)
    
    # Ordering
    order_index = models.IntegerField(default=0)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'delivery_space_custom_field_definitions'
        unique_together = ['space', 'key', 'applies_to']
        ordering = ['order_index']
        indexes = [
            models.Index(fields=['space', 'applies_to']),
        ]
    
    def __str__(self):
        return f"{self.space.name} - {self.name} ({self.get_field_type_display()})"


class ProjectCustomFieldDefinition(models.Model):
    """
    Project Custom Field Definition - project-level custom fields.
    Apply only to that project.
    """
    FIELD_TYPES = [
        ('text', 'Text'),
        ('url', 'URL'),
        ('number', 'Number'),
        ('percentage', 'Percentage'),
        ('cost', 'Cost'),
        ('dropdown', 'Dropdown'),
        ('boolean', 'Boolean'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='custom_field_definitions')
    
    name = models.CharField(max_length=255)
    key = models.SlugField(max_length=255, help_text="Internal key (slug)")
    field_type = models.CharField(max_length=20, choices=FIELD_TYPES)
    
    # Configuration (e.g., dropdown options)
    config = models.JSONField(default=dict, blank=True)
    
    # Ordering
    order_index = models.IntegerField(default=0)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'delivery_project_custom_field_definitions'
        unique_together = ['project', 'key']
        ordering = ['order_index']
        indexes = [
            models.Index(fields=['project']),
        ]
    
    def __str__(self):
        return f"{self.project.name} - {self.name} ({self.get_field_type_display()})"


class TaskCustomFieldValue(models.Model):
    """
    Task Custom Field Value - stores custom field values for tasks.
    Can reference either space-level or project-level custom field definitions.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name='custom_field_values')
    
    # Either space_custom_field OR project_custom_field must be set
    space_custom_field = models.ForeignKey(
        SpaceCustomFieldDefinition,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='task_values'
    )
    project_custom_field = models.ForeignKey(
        ProjectCustomFieldDefinition,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='task_values'
    )
    
    # Value stored as JSON to support different field types
    value = models.JSONField()
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'delivery_task_custom_field_values'
        unique_together = [
            ['task', 'space_custom_field'],
            ['task', 'project_custom_field'],
        ]
        indexes = [
            models.Index(fields=['task']),
        ]
    
    def clean(self):
        """Validate that exactly one custom field is set"""
        if not (self.space_custom_field or self.project_custom_field):
            raise ValidationError("Either space_custom_field or project_custom_field must be set")
        if self.space_custom_field and self.project_custom_field:
            raise ValidationError("Cannot set both space_custom_field and project_custom_field")
    
    def __str__(self):
        field = self.space_custom_field or self.project_custom_field
        return f"{self.task.title} - {field.name}: {self.value}"


class TaskComment(models.Model):
    """
    Task Comment model - comments on tasks with mention support.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name='comments')
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name='task_comments')
    
    content = models.TextField()
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'delivery_task_comments'
        ordering = ['created_at']
        indexes = [
            models.Index(fields=['task', 'created_at']),
        ]
    
    def __str__(self):
        return f"Comment on {self.task.title} by {self.author.username}"


class TaskMention(models.Model):
    """
    Task Mention model - tracks @mentions in comments.
    Creates inbox items and notifications.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    comment = models.ForeignKey(TaskComment, on_delete=models.CASCADE, related_name='mentions')
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name='mentions')
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name='created_mentions')
    mentioned_user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='mentions')
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'delivery_task_mentions'
        unique_together = ['comment', 'mentioned_user']
        indexes = [
            models.Index(fields=['mentioned_user', 'created_at']),
            models.Index(fields=['task']),
        ]
    
    def __str__(self):
        return f"{self.author.username} mentioned {self.mentioned_user.username} in {self.task.title}"


class TaskAttachment(models.Model):
    """
    Task Attachment model - file attachments on tasks.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name='attachments')
    file = models.FileField(upload_to='delivery_task_attachments/')
    filename = models.CharField(max_length=255)
    uploaded_by = models.ForeignKey(User, on_delete=models.CASCADE)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'delivery_task_attachments'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['task']),
        ]
    
    def __str__(self):
        return f"{self.filename} - {self.task.title}"


class InboxItem(models.Model):
    """
    Inbox Item model - inbox entries for mentions, notifications, and reminders.
    Supports 3 tabs in the Inbox: Mentions, Notifications, Reminders
    """
    TYPE_CHOICES = [
        # Mentions tab
        ('mention', 'Mention'),
        # Notifications tab
        ('task_assigned', 'Task Assigned'),
        ('task_completed', 'Task Completed'),
        ('task_comment', 'Task Comment'),
        ('task_due_soon', 'Task Due Soon'),
        ('task_overdue', 'Task Overdue'),
        ('project_update', 'Project Update'),
        ('team_invitation', 'Team Invitation'),
        ('general', 'General Notification'),
        # Reminders tab (linked to Reminder model)
        ('reminder', 'Reminder'),
    ]
    
    # Category mapping for tabs
    MENTION_TYPES = ['mention']
    NOTIFICATION_TYPES = ['task_assigned', 'task_completed', 'task_comment', 
                          'task_due_soon', 'task_overdue', 'project_update', 
                          'team_invitation', 'general']
    REMINDER_TYPES = ['reminder']
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='inbox_items')
    type = models.CharField(max_length=20, choices=TYPE_CHOICES)
    
    # Link to task
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name='inbox_items', null=True, blank=True)
    
    # Link to related entities
    from_user = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='sent_inbox_items',
        help_text="User who triggered this inbox item (e.g., who mentioned, assigned, etc.)"
    )
    
    # Content
    title = models.CharField(max_length=255)
    body = models.TextField(blank=True)
    
    # Additional metadata
    metadata = models.JSONField(default=dict, blank=True, help_text="Extra data like task_id, project_id, etc.")
    
    # Status
    is_read = models.BooleanField(default=False)
    read_at = models.DateTimeField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'delivery_inbox_items'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'is_read', 'created_at']),
            models.Index(fields=['user', 'type']),
        ]
    
    def __str__(self):
        return f"{self.user.username} - {self.get_type_display()} - {self.title}"
    
    @property
    def tab_category(self):
        """Returns which tab this item belongs to: mentions, notifications, or reminders"""
        if self.type in self.MENTION_TYPES:
            return 'mentions'
        elif self.type in self.NOTIFICATION_TYPES:
            return 'notifications'
        elif self.type in self.REMINDER_TYPES:
            return 'reminders'
        return 'notifications'  # Default


class Reminder(models.Model):
    """
    Reminder model - scheduled reminders for tasks.
    Creates inbox items when triggered.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name='reminders')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reminders')
    
    remind_at = models.DateTimeField()
    message = models.TextField(blank=True)
    
    # Status
    is_sent = models.BooleanField(default=False)
    sent_at = models.DateTimeField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'delivery_reminders'
        ordering = ['remind_at']
        indexes = [
            models.Index(fields=['user', 'remind_at', 'is_sent']),
            models.Index(fields=['task']),
        ]
    
    def __str__(self):
        return f"Reminder for {self.user.username} - {self.task.title} at {self.remind_at}"


class SavedListView(models.Model):
    """
    Saved List View model - user-specific saved filtered list views.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='saved_list_views')
    space = models.ForeignKey(
        Space,
        on_delete=models.CASCADE,
        related_name='saved_list_views',
        null=True,
        blank=True
    )
    
    name = models.CharField(max_length=255)
    
    # Filter configuration
    filters = models.JSONField(default=dict, blank=True)
    sort_config = models.JSONField(default=dict, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'delivery_saved_list_views'
        ordering = ['name']
        indexes = [
            models.Index(fields=['user', 'space']),
        ]
    
    def __str__(self):
        return f"{self.user.username} - {self.name}"


class TaskActivityLog(models.Model):
    """
    Task Activity Log model - tracks all changes to tasks for activity timeline.
    """
    ACTION_TYPES = [
        ('created', 'Created'),
        ('updated', 'Updated'),
        ('status_changed', 'Status Changed'),
        ('assigned', 'Assigned'),
        ('commented', 'Commented'),
        ('attachment_added', 'Attachment Added'),
        ('time_logged', 'Time Logged'),
        ('moved', 'Moved'),
        ('duplicated', 'Duplicated'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name='activity_logs')
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='task_activity_logs')
    
    action_type = models.CharField(max_length=20, choices=ACTION_TYPES)
    description = models.TextField()
    
    # Change details
    changes = models.JSONField(default=dict, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'delivery_task_activity_logs'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['task', 'created_at']),
            models.Index(fields=['user']),
        ]
    
    def __str__(self):
        return f"{self.task.title} - {self.get_action_type_display()} by {self.user.username if self.user else 'System'}"


class File(models.Model):
    """
    File model - general file storage for space/project level files.
    Can be linked to tasks, projects, or space-level.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    space = models.ForeignKey(Space, on_delete=models.CASCADE, related_name='files')
    
    # Optional links
    project = models.ForeignKey(
        Project,
        on_delete=models.CASCADE,
        related_name='files',
        null=True,
        blank=True
    )
    task = models.ForeignKey(
        Task,
        on_delete=models.CASCADE,
        related_name='linked_files',
        null=True,
        blank=True
    )
    
    # File details
    file = models.FileField(upload_to='delivery_files/')
    filename = models.CharField(max_length=255)
    file_size = models.BigIntegerField(help_text="File size in bytes")
    mime_type = models.CharField(max_length=100, blank=True)
    
    # Metadata
    description = models.TextField(blank=True)
    uploaded_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='uploaded_files')
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'delivery_files'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['space', 'project']),
            models.Index(fields=['task']),
        ]
    
    def __str__(self):
        return f"{self.filename} ({self.space.name})"


class GoogleCalendarIntegration(models.Model):
    """
    Google Calendar Integration model - stores OAuth tokens and sync settings.
    User-scoped integration for syncing tasks to Google Calendar.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='google_calendar_integration')
    
    # OAuth tokens
    access_token = models.TextField(help_text="Google OAuth access token")
    refresh_token = models.TextField(blank=True, help_text="Google OAuth refresh token")
    token_expires_at = models.DateTimeField(null=True, blank=True)
    
    # Sync settings
    is_enabled = models.BooleanField(default=False)
    calendar_id = models.CharField(max_length=255, blank=True, help_text="Google Calendar ID to sync to")
    sync_owned_tasks_only = models.BooleanField(
        default=True,
        help_text="Only sync tasks owned by the user"
    )
    include_completed_tasks = models.BooleanField(
        default=False,
        help_text="Include completed tasks in sync"
    )
    sync_tasks_without_due_date = models.BooleanField(
        default=False,
        help_text="Sync tasks without due dates"
    )
    
    # Sync metadata
    last_sync_at = models.DateTimeField(null=True, blank=True)
    last_sync_status = models.CharField(
        max_length=20,
        choices=[
            ('success', 'Success'),
            ('error', 'Error'),
            ('in_progress', 'In Progress'),
        ],
        blank=True
    )
    last_sync_error = models.TextField(blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'delivery_google_calendar_integrations'
        indexes = [
            models.Index(fields=['user', 'is_enabled']),
        ]
    
    def __str__(self):
        return f"Google Calendar - {self.user.username}"
    
    def is_token_expired(self):
        """Check if access token is expired"""
        if not self.token_expires_at:
            return False
        return timezone.now() > self.token_expires_at

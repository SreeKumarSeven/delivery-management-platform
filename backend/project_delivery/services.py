"""
Business logic services for project delivery module.
Handles complex operations like task duplication, moving, recurrence, etc.
"""
from django.utils import timezone
from django.db import transaction, models
from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from datetime import timedelta
from .models import (
    Task, Subtask, ChecklistItem, TaskDependency, TaskAttachment,
    TimeEntry, TaskActivityLog, TaskComment, TaskMention, InboxItem,
    ProjectTaskStatus, TaskCustomFieldValue,
    Project, ProjectTemplate, ProjectTemplateTask,
    WorkflowRule,
)

User = get_user_model()


class TaskDuplicationService:
    """Service for duplicating tasks with full structure"""
    
    @staticmethod
    def duplicate_task(
        task,
        include_subtasks=True,
        include_checklists=True,
        include_attachments=False,
        include_custom_fields=True,
        include_tags=True,
        include_dependencies=False,
        new_project=None,
        new_space=None,
        new_customer_account=None
    ):
        """
        Duplicate a task with specified options.
        
        Args:
            task: Task instance to duplicate
            include_subtasks: Include subtasks
            include_checklists: Include checklist items
            include_attachments: Include file attachments
            include_custom_fields: Include custom field values
            include_tags: Include tags
            include_dependencies: Include task dependencies
            new_project: Optional new project (if moving)
            new_space: Optional new space (if moving)
            new_customer_account: Optional new customer account
        
        Returns:
            New Task instance
        """
        with transaction.atomic():
            # Determine new space and project
            space = new_space or task.space
            project = new_project or task.project
            
            # Create new task
            new_task = Task.objects.create(
                space=space,
                project=project,
                title=f"{task.title} (Copy)",
                description=task.description,
                status=None,  # Will be set based on project
                priority=task.priority,
                start_date=task.start_date,
                due_date=task.due_date,
                end_date=task.end_date,
                is_personal=task.is_personal,
                is_recurring=False,  # Don't copy recurrence
                created_by=task.created_by,
            )
            
            # Copy owners
            new_task.owners.set(task.owners.all())
            new_task.contact_owners.set(task.contact_owners.all())
            
            # Copy tags
            if include_tags:
                new_task.tags.set(task.tags.all())
            
            # Copy subtasks
            if include_subtasks:
                for subtask in task.subtasks.all():
                    new_subtask = Subtask.objects.create(
                        task=new_task,
                        title=subtask.title,
                        description=subtask.description,
                        due_date=subtask.due_date,
                        status=subtask.status,
                    )
                    new_subtask.owners.set(subtask.owners.all())
            
            # Copy checklist items
            if include_checklists:
                for item in task.checklist_items.all():
                    ChecklistItem.objects.create(
                        task=new_task,
                        content=item.content,
                        order_index=item.order_index,
                    )
            
            # Copy attachments
            if include_attachments:
                for attachment in task.attachments.all():
                    TaskAttachment.objects.create(
                        task=new_task,
                        file=attachment.file,
                        filename=attachment.filename,
                        uploaded_by=attachment.uploaded_by,
                    )
            
            # Copy custom field values
            if include_custom_fields:
                for cf_value in task.custom_field_values.all():
                    # Only copy if the custom field definition exists in new space/project
                    if cf_value.space_custom_field:
                        # Check if space custom field exists in new space
                        if cf_value.space_custom_field.space == space:
                            TaskCustomFieldValue.objects.create(
                                task=new_task,
                                space_custom_field=cf_value.space_custom_field,
                                value=cf_value.value,
                            )
                    elif cf_value.project_custom_field:
                        # Check if project custom field exists in new project
                        if project and cf_value.project_custom_field.project == project:
                            TaskCustomFieldValue.objects.create(
                                task=new_task,
                                project_custom_field=cf_value.project_custom_field,
                                value=cf_value.value,
                            )
            
            # Copy dependencies (only if staying in same project)
            if include_dependencies and project == task.project:
                for dep in task.dependencies.all():
                    TaskDependency.objects.create(
                        task=new_task,
                        depends_on=dep.depends_on,
                        type=dep.type,
                    )
            
            # Log activity
            TaskActivityLog.objects.create(
                task=new_task,
                user=task.created_by,
                action_type='duplicated',
                description=f"Duplicated from task: {task.title}",
                changes={'source_task_id': str(task.id)}
            )
            
            return new_task


class ProjectTemplateService:
    """Service for creating projects from templates."""

    @staticmethod
    @transaction.atomic
    def create_project_from_template(template: Project, template_source: ProjectTemplate, created_by: User, **overrides):
        """
        Create a new project based on a ProjectTemplate.

        Args:
            template_source: ProjectTemplate instance
            created_by: User
            overrides: dict with optional overrides:
                - name
                - description
                - customer_account
                - is_public
                - priority

        Returns:
            Project instance
        """
        space = template_source.space

        project = Project.objects.create(
            space=space,
            name=overrides.get('name') or template_source.name,
            description=overrides.get('description') or template_source.description,
            is_public=overrides.get('is_public', template_source.default_is_public),
            priority=overrides.get('priority', template_source.default_priority),
            customer_account=overrides.get('customer_account'),
            created_by=created_by,
        )

        # Optionally copy space-level default statuses or let frontend set them up.
        # Create tasks from template tasks
        for tmpl_task in template_source.template_tasks.all():
            # Map priority via key if possible
            priority = None
            if tmpl_task.priority_key:
                priority = project.space.task_priorities.filter(key=tmpl_task.priority_key).first()

            task = Task.objects.create(
                space=space,
                project=project,
                title=tmpl_task.title,
                description=tmpl_task.description,
                priority=priority,
                created_by=created_by,
            )

            # Map status via key if project statuses already exist
            if tmpl_task.status_key:
                status = project.task_statuses.filter(key=tmpl_task.status_key).first()
                if status:
                    task.status = status
                    task.save(update_fields=['status'])

        TaskActivityLog.objects.create(
            task=None,
            user=created_by,
            action_type='created',
            description=f"Project created from template {template_source.name}",
            changes={'project_id': str(project.id), 'template_id': str(template_source.id)},
        )

        return project


class TaskMoveService:
    """Service for moving tasks across projects and spaces"""
    
    @staticmethod
    def move_task(task, new_project=None, new_space=None, new_status=None):
        """
        Move a task to a new project/space.
        
        Args:
            task: Task instance to move
            new_project: New project (can be None for personal tasks)
            new_space: New space (required)
            new_status: Optional new status (will use default if not provided)
        
        Returns:
            Updated Task instance
        """
        with transaction.atomic():
            old_project = task.project
            old_space = task.space
            
            # Update space
            if new_space:
                task.space = new_space
            
            # Update project
            if new_project:
                task.project = new_project
            elif new_project is None and not task.is_personal:
                # Explicitly set to None if moving to personal
                task.project = None
                task.is_personal = True
            
            # Update status
            if new_status:
                task.status = new_status
            elif new_project:
                # Set default status for new project (first status by order)
                default_status = new_project.task_statuses.filter(
                    is_done=False
                ).order_by('order_index').first()
                if default_status:
                    task.status = default_status
            
            # Remove custom field values that don't exist in new space/project
            if new_space:
                # Remove space custom field values from old space
                task.custom_field_values.filter(
                    space_custom_field__space=old_space
                ).exclude(
                    space_custom_field__space=new_space
                ).delete()
            
            if new_project and old_project:
                # Remove project custom field values from old project
                task.custom_field_values.filter(
                    project_custom_field__project=old_project
                ).exclude(
                    project_custom_field__project=new_project
                ).delete()
            
            task.save()
            
            # Log activity
            TaskActivityLog.objects.create(
                task=task,
                user=task.created_by,
                action_type='moved',
                description=f"Moved from {old_space.name} to {new_space.name if new_space else 'personal'}",
                changes={
                    'old_space_id': str(old_space.id),
                    'new_space_id': str(new_space.id) if new_space else None,
                    'old_project_id': str(old_project.id) if old_project else None,
                    'new_project_id': str(new_project.id) if new_project else None,
                }
            )
            
            return task


class RecurrenceService:
    """Service for handling task recurrence"""
    
    @staticmethod
    def create_next_occurrence(task):
        """
        Create the next occurrence of a recurring task.
        Called when a recurring task is completed.
        
        Args:
            task: Completed recurring task
        
        Returns:
            New Task instance (next occurrence) or None if recurrence ended
        """
        if not task.is_recurring:
            return None
        
        if not task.status or not task.status.is_done:
            return None
        
        # Check if recurrence has ended
        if task.recurrence_end_date and timezone.now() > task.recurrence_end_date:
            return None
        
        # Calculate next occurrence date
        next_date = RecurrenceService._calculate_next_date(
            task.due_date or task.start_date or timezone.now(),
            task.recurrence_frequency,
            task.recurrence_settings
        )
        
        if not next_date:
            return None
        
        # Check recurrence count limit
        if task.recurrence_count:
            # Count existing occurrences
            existing_count = Task.objects.filter(
                created_by=task.created_by,
                title__startswith=task.title.split(' (Copy)')[0],
                is_recurring=True
            ).count()
            
            if existing_count >= task.recurrence_count:
                return None
        
        # Create next occurrence using duplication service
        new_task = TaskDuplicationService.duplicate_task(
            task,
            include_subtasks=task.recurrence_settings.get('include_subtasks', False),
            include_checklists=task.recurrence_settings.get('include_checklists', True),
            include_attachments=task.recurrence_settings.get('include_attachments', False),
            include_custom_fields=True,
            include_tags=True,
            include_dependencies=False,
        )
        
        # Update dates for new occurrence
        if task.start_date:
            new_task.start_date = next_date
        if task.due_date:
            new_task.due_date = next_date
        
        # Reset status to initial
        if new_task.project:
            initial_status = new_task.project.task_statuses.filter(
                is_done=False
            ).order_by('order_index').first()
            if initial_status:
                new_task.status = initial_status
        
        new_task.is_recurring = True
        new_task.completed_at = None
        new_task.save()
        
        # Log activity
        TaskActivityLog.objects.create(
            task=new_task,
            user=task.created_by,
            action_type='created',
            description=f"Recurring task occurrence created from {task.title}",
            changes={'recurrence_source_task_id': str(task.id)}
        )
        
        return new_task
    
    @staticmethod
    def _calculate_next_date(current_date, frequency, settings):
        """Calculate next occurrence date based on frequency"""
        if not current_date:
            return None
        
        if frequency == 'daily':
            return current_date + timedelta(days=1)
        elif frequency == 'weekly':
            days = settings.get('days_of_week', [])
            if days:
                # Find next matching day of week
                current_weekday = current_date.weekday()
                for day_offset in range(1, 8):
                    next_date = current_date + timedelta(days=day_offset)
                    if next_date.weekday() in days:
                        return next_date
            return current_date + timedelta(weeks=1)
        elif frequency == 'biweekly':
            return current_date + timedelta(weeks=2)
        elif frequency == 'monthly':
            # Add one month
            if current_date.month == 12:
                return current_date.replace(year=current_date.year + 1, month=1)
            else:
                return current_date.replace(month=current_date.month + 1)
        
        return None


class TimerService:
    """Service for managing time tracking timers"""
    
    @staticmethod
    def start_timer(user, task, is_billable=True, note=''):
        """
        Start a timer for a task.
        Automatically stops any existing active timer for the user.
        
        Args:
            user: User instance
            task: Task instance
            is_billable: Whether the time is billable (default True)
            note: Optional note for the time entry
        
        Returns:
            TimeEntry instance (the new timer)
        """
        with transaction.atomic():
            # Stop any existing active timer using model method
            TimeEntry.stop_all_active_timers(user)
            
            # Create new timer with is_active flag
            timer = TimeEntry.objects.create(
                task=task,
                user=user,
                mode='timer',
                duration_seconds=0,
                started_at=timezone.now(),
                ended_at=None,
                is_active=True,
                is_billable=is_billable,
                note=note,
                space=task.space if task.space else None,
                project=task.project if task.project else None,
            )
            
            return timer
    
    @staticmethod
    def stop_active_timer(user):
        """
        Stop the active timer for a user.
        
        Args:
            user: User instance
        
        Returns:
            TimeEntry instance (stopped timer) or None
        """
        active_timer = TimeEntry.get_active_timer(user)
        
        if active_timer:
            active_timer.stop_timer()
            return active_timer
        
        return None
    
    @staticmethod
    def get_active_timer(user):
        """
        Get the active timer for a user.
        
        Args:
            user: User instance
        
        Returns:
            TimeEntry instance or None
        """
        return TimeEntry.get_active_timer(user)
    
    @staticmethod
    def get_all_active_timers(user):
        """
        Get all active timers for a user (should only be one).
        
        Args:
            user: User instance
        
        Returns:
            QuerySet of TimeEntry instances
        """
        return TimeEntry.objects.filter(user=user, is_active=True)


class DashboardMetricsService:
    """Service for calculating dashboard metrics"""
    
    @staticmethod
    def get_project_metrics(project):
        """
        Calculate project dashboard metrics.
        
        Returns:
            dict with metrics
        """
        tasks = project.tasks.filter(deleted_at__isnull=True)
        total_tasks = tasks.count()
        
        completed_tasks = tasks.filter(status__is_done=True).count()
        pending_tasks = total_tasks - completed_tasks
        
        # On-time completion rate
        completed_with_due_date = tasks.filter(
            status__is_done=True,
            due_date__isnull=False,
            completed_at__isnull=False
        )
        on_time_count = sum(
            1 for t in completed_with_due_date
            if t.completed_at and t.due_date and t.completed_at <= t.due_date
        )
        on_time_rate = (on_time_count / completed_with_due_date.count() * 100) if completed_with_due_date.exists() else 0
        
        # Overdue tasks
        overdue_tasks = tasks.filter(
            status__is_done=False,
            due_date__lt=timezone.now()
        ).count()
        
        # Upcoming deadlines (next 7 days)
        upcoming_deadline = timezone.now() + timedelta(days=7)
        upcoming_deadlines = tasks.filter(
            status__is_done=False,
            due_date__gte=timezone.now(),
            due_date__lte=upcoming_deadline
        ).count()
        
        # Tasks without deadlines
        tasks_without_deadlines = tasks.filter(
            status__is_done=False,
            due_date__isnull=True
        ).count()
        
        # Status distribution
        status_distribution = {}
        for status in project.task_statuses.all():
            status_distribution[status.key] = {
                'label': status.label,
                'color': status.color,
                'count': status.tasks.filter(deleted_at__isnull=True).count(),
            }
        
        # User workload
        user_workload = {}
        for membership in project.memberships.filter(is_active=True):
            user = membership.user
            user_tasks = tasks.filter(owners=user, status__is_done=False).count()
            user_subtasks = Subtask.objects.filter(
                task__project=project,
                owners=user,
                status='open'
            ).count()
            if user_tasks > 0 or user_subtasks > 0:
                user_workload[str(user.id)] = {
                    'user': user.username,
                    'tasks': user_tasks,
                    'subtasks': user_subtasks,
                    'total': user_tasks + user_subtasks,
                }
        
        # Billable vs non-billable hours
        time_entries = TimeEntry.objects.filter(project=project)
        billable_hours = sum(
            te.duration_seconds for te in time_entries.filter(is_billable=True)
        ) / 3600
        non_billable_hours = sum(
            te.duration_seconds for te in time_entries.filter(is_billable=False)
        ) / 3600
        
        return {
            'total_tasks': total_tasks,
            'completed_tasks': completed_tasks,
            'pending_tasks': pending_tasks,
            'on_time_completion_rate': round(on_time_rate, 1),
            'overdue_tasks': overdue_tasks,
            'upcoming_deadlines': upcoming_deadlines,
            'tasks_without_deadlines': tasks_without_deadlines,
            'status_distribution': status_distribution,
            'user_workload': user_workload,
            'billable_hours': round(billable_hours, 2),
            'non_billable_hours': round(non_billable_hours, 2),
        }
    
    @staticmethod
    def get_space_metrics(space):
        """
        Calculate space dashboard metrics.
        
        Returns:
            dict with metrics
        """
        projects = space.projects.all()
        total_projects = projects.count()
        
        # Aggregate task statistics
        all_tasks = Task.objects.filter(space=space, deleted_at__isnull=True)
        total_tasks = all_tasks.count()
        completed_tasks = all_tasks.filter(status__is_done=True).count()
        
        # Time aggregation
        time_entries = TimeEntry.objects.filter(space=space)
        total_hours = sum(te.duration_seconds for te in time_entries) / 3600
        billable_hours = sum(
            te.duration_seconds for te in time_entries.filter(is_billable=True)
        ) / 3600
        
        # User workload across projects
        user_workload = {}
        for membership in space.memberships.filter(is_active=True):
            user = membership.user
            user_tasks = all_tasks.filter(owners=user, status__is_done=False).count()
            user_subtasks = Subtask.objects.filter(
                task__space=space,
                owners=user,
                status='open'
            ).count()
            if user_tasks > 0 or user_subtasks > 0:
                user_workload[str(user.id)] = {
                    'user': user.username,
                    'tasks': user_tasks,
                    'subtasks': user_subtasks,
                    'total': user_tasks + user_subtasks,
                }
        
        return {
            'total_projects': total_projects,
            'total_tasks': total_tasks,
            'completed_tasks': completed_tasks,
            'pending_tasks': total_tasks - completed_tasks,
            'total_hours': round(total_hours, 2),
            'billable_hours': round(billable_hours, 2),
            'user_workload': user_workload,
        }


class WorkflowAutomationService:
    """
    Service for evaluating and (in a basic way) executing workflow rules.

    The goal here is intentionally minimal:
    - Rules are matched by trigger_event, space, and optionally project.
    - Conditions and actions are stored as JSON blobs and interpreted
      only for a couple of simple cases so that the UI can expose a
      configuration surface without hard‑coding all behavior.

    Supported (basic) action today:
      - {"type": "inbox_notification", "message": "...", "for": "owners|creator"}
    """

    @staticmethod
    def _get_matching_rules(space, project, trigger_event: str):
        qs = WorkflowRule.objects.filter(
            space=space,
            trigger_event=trigger_event,
            is_active=True,
        )
        if project:
            qs = qs.filter(models.Q(project__isnull=True) | models.Q(project=project))
        else:
            qs = qs.filter(project__isnull=True)
        return qs

    @staticmethod
    def handle_task_event(trigger_event: str, task: Task):
        """
        Entry point for task-related events:
        - task_created
        - task_completed
        - task_overdue
        """
        if not task.space:
            return

        rules = WorkflowAutomationService._get_matching_rules(
            space=task.space,
            project=task.project,
            trigger_event=trigger_event,
        )
        for rule in rules:
            WorkflowAutomationService._execute_actions_for_task(rule, task)

    @staticmethod
    def _execute_actions_for_task(rule: WorkflowRule, task: Task):
        """Very small subset of possible actions; safe defaults."""
        actions = rule.actions or {}
        action_type = actions.get('type')

        if action_type == 'inbox_notification':
            message = actions.get('message') or rule.name
            target = actions.get('for', 'owners')

            # Determine recipients
            recipients = []
            if target in ('owners', 'owners_and_creator'):
                recipients.extend(list(task.owners.all()))
            if target in ('creator', 'owners_and_creator') and task.created_by:
                recipients.append(task.created_by)

            # Deduplicate
            seen_ids = set()
            unique_recipients = []
            for u in recipients:
                if u.id not in seen_ids:
                    seen_ids.add(u.id)
                    unique_recipients.append(u)

            for user in unique_recipients:
                InboxItem.objects.create(
                    user=user,
                    type='general',
                    task=task,
                    title=message,
                    body=f"Automation rule '{rule.name}' triggered for task '{task.title}'.",
                    metadata={
                        'rule_id': str(rule.id),
                        'task_id': str(task.id),
                        'trigger_event': rule.trigger_event,
                    },
                )

        # Update last_run_at
        rule.last_run_at = timezone.now()
        rule.save(update_fields=['last_run_at'])


class MentionService:
    """Service for handling @mentions in comments"""
    
    @staticmethod
    def process_mentions(comment, content):
        """
        Process @mentions in comment content and create mention records.
        
        Args:
            comment: TaskComment instance
            content: Comment content text
        
        Returns:
            list of TaskMention instances created
        """
        mentions = []
        # Simple @username pattern matching
        # In production, use a more robust parser
        import re
        mention_pattern = r'@(\w+)'
        matches = re.findall(mention_pattern, content)
        
        for username in matches:
            try:
                mentioned_user = User.objects.get(username=username)
                mention, created = TaskMention.objects.get_or_create(
                    comment=comment,
                    task=comment.task,
                    author=comment.author,
                    mentioned_user=mentioned_user,
                )
                if created:
                    mentions.append(mention)
                    
                    # Create inbox item
                    InboxItem.objects.create(
                        user=mentioned_user,
                        type='mention',
                        task=comment.task,
                        title=f"{comment.author.username} mentioned you",
                        body=f"{comment.author.username} mentioned you in a comment on task: {comment.task.title}",
                    )
            except User.DoesNotExist:
                pass
        
        return mentions


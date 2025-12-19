# Generated manually for project_delivery app

from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion
import uuid


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name='Space',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('name', models.CharField(max_length=255)),
                ('description', models.TextField(blank=True)),
                ('is_public', models.BooleanField(default=False, help_text='Public spaces are visible to all org members, private spaces require invitation')),
                ('dashboard_config', models.JSONField(blank=True, default=dict)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('created_by', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='created_spaces', to=settings.AUTH_USER_MODEL)),
                ('organization_id', models.UUIDField(blank=True, db_index=True, help_text='Organization ID this space belongs to', null=True)),
            ],
            options={
                'db_table': 'delivery_spaces',
                'ordering': ['name'],
            },
        ),
        migrations.CreateModel(
            name='TaskPriority',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('key', models.CharField(help_text="Internal key (e.g., 'low', 'medium', 'high')", max_length=50)),
                ('label', models.CharField(max_length=100)),
                ('color', models.CharField(default='#6B7280', help_text='Hex color code', max_length=7)),
                ('order_index', models.IntegerField(default=0)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('space', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='task_priorities', to='project_delivery.space')),
            ],
            options={
                'db_table': 'delivery_task_priorities',
                'ordering': ['order_index'],
                'unique_together': {('space', 'key')},
            },
        ),
        migrations.CreateModel(
            name='TaskTag',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('name', models.CharField(max_length=100)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('space', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='task_tags', to='project_delivery.space')),
            ],
            options={
                'db_table': 'delivery_task_tags',
                'unique_together': {('space', 'name')},
            },
        ),
        migrations.CreateModel(
            name='CustomerAccount',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('name', models.CharField(max_length=255)),
                ('website', models.URLField(blank=True)),
                ('industry', models.CharField(blank=True, max_length=100)),
                ('notes', models.TextField(blank=True)),
                ('email', models.EmailField(blank=True, max_length=254)),
                ('phone', models.CharField(blank=True, max_length=20)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('space', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='customer_accounts', to='project_delivery.space')),
            ],
            options={
                'db_table': 'delivery_customer_accounts',
                'ordering': ['name'],
            },
        ),
        migrations.CreateModel(
            name='CustomerContact',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('name', models.CharField(max_length=255)),
                ('email', models.EmailField(blank=True, max_length=254)),
                ('phone', models.CharField(blank=True, max_length=20)),
                ('role_title', models.CharField(blank=True, max_length=100)),
                ('can_be_task_owner', models.BooleanField(default=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('account', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='contacts', to='project_delivery.customeraccount')),
            ],
            options={
                'db_table': 'delivery_customer_contacts',
                'ordering': ['name'],
            },
        ),
        migrations.CreateModel(
            name='Project',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('name', models.CharField(max_length=255)),
                ('description', models.TextField(blank=True)),
                ('is_public', models.BooleanField(default=False, help_text='Public projects are visible to all space members, private projects require invitation')),
                ('status', models.CharField(choices=[('active', 'Active'), ('completed', 'Completed'), ('archived', 'Archived')], default='active', max_length=20)),
                ('priority', models.CharField(blank=True, max_length=20)),
                ('due_date', models.DateTimeField(blank=True, null=True)),
                ('assign_space_admins_as_project_admins', models.BooleanField(default=True, help_text='Automatically assign space admins as project admins')),
                ('dashboard_config', models.JSONField(blank=True, default=dict)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('created_by', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='created_projects', to=settings.AUTH_USER_MODEL)),
                ('customer_account', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='linked_projects', to='project_delivery.customeraccount')),
                ('space', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='projects', to='project_delivery.space')),
            ],
            options={
                'db_table': 'delivery_projects',
                'ordering': ['-created_at'],
            },
        ),
        migrations.CreateModel(
            name='ProjectTaskStatus',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('key', models.CharField(help_text="Internal key (e.g., 'todo', 'in_progress', 'done')", max_length=50)),
                ('label', models.CharField(max_length=100)),
                ('color', models.CharField(default='#6B7280', help_text='Hex color code', max_length=7)),
                ('order_index', models.IntegerField(default=0)),
                ('is_done', models.BooleanField(default=False, help_text='If True, tasks with this status are considered completed')),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('project', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='task_statuses', to='project_delivery.project')),
            ],
            options={
                'db_table': 'delivery_project_task_statuses',
                'ordering': ['order_index'],
                'unique_together': {('project', 'key')},
            },
        ),
        migrations.CreateModel(
            name='Task',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('title', models.CharField(max_length=500)),
                ('description', models.TextField(blank=True, help_text='Rich description, no character limit')),
                ('start_date', models.DateTimeField(blank=True, null=True)),
                ('due_date', models.DateTimeField(blank=True, null=True)),
                ('end_date', models.DateTimeField(blank=True, null=True)),
                ('completed_at', models.DateTimeField(blank=True, null=True)),
                ('is_personal', models.BooleanField(default=False, help_text='True for tasks not attached to any space/project')),
                ('is_recurring', models.BooleanField(default=False)),
                ('recurrence_frequency', models.CharField(blank=True, choices=[('daily', 'Daily'), ('weekly', 'Weekly'), ('biweekly', 'Bi-weekly'), ('monthly', 'Monthly')], max_length=20)),
                ('recurrence_count', models.IntegerField(blank=True, help_text='Number of occurrences', null=True)),
                ('recurrence_end_date', models.DateTimeField(blank=True, help_text='End date for recurrence', null=True)),
                ('recurrence_settings', models.JSONField(blank=True, default=dict, help_text='Additional recurrence settings')),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('deleted_at', models.DateTimeField(blank=True, null=True)),
                ('contact_owners', models.ManyToManyField(blank=True, related_name='owned_tasks', to='project_delivery.customercontact')),
                ('created_by', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='created_delivery_tasks', to=settings.AUTH_USER_MODEL)),
                ('owners', models.ManyToManyField(blank=True, related_name='owned_tasks', to=settings.AUTH_USER_MODEL)),
                ('priority', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='tasks', to='project_delivery.taskpriority')),
                ('project', models.ForeignKey(blank=True, help_text='Null for personal tasks', null=True, on_delete=django.db.models.deletion.CASCADE, related_name='tasks', to='project_delivery.project')),
                ('space', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='tasks', to='project_delivery.space')),
                ('status', models.ForeignKey(blank=True, help_text='Project-scoped status', null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='tasks', to='project_delivery.projecttaskstatus')),
                ('tags', models.ManyToManyField(blank=True, related_name='tasks', to='project_delivery.tasktag')),
            ],
            options={
                'db_table': 'delivery_tasks',
                'ordering': ['-created_at'],
            },
        ),
        migrations.CreateModel(
            name='Subtask',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('title', models.CharField(max_length=500)),
                ('description', models.TextField(blank=True)),
                ('due_date', models.DateTimeField(blank=True, null=True)),
                ('status', models.CharField(choices=[('open', 'Open'), ('completed', 'Completed')], default='open', max_length=20)),
                ('completed_at', models.DateTimeField(blank=True, null=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('owners', models.ManyToManyField(blank=True, related_name='owned_subtasks', to=settings.AUTH_USER_MODEL)),
                ('task', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='subtasks', to='project_delivery.task')),
            ],
            options={
                'db_table': 'delivery_subtasks',
                'ordering': ['created_at'],
            },
        ),
        migrations.CreateModel(
            name='SpaceMembership',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('role', models.CharField(choices=[('space_admin', 'Space Admin'), ('member', 'Member'), ('guest', 'Guest')], default='member', max_length=20)),
                ('invited_at', models.DateTimeField(auto_now_add=True)),
                ('joined_at', models.DateTimeField(blank=True, null=True)),
                ('is_active', models.BooleanField(default=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('invited_by', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='invited_space_memberships', to=settings.AUTH_USER_MODEL)),
                ('space', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='memberships', to='project_delivery.space')),
                ('user', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='space_memberships', to=settings.AUTH_USER_MODEL)),
            ],
            options={
                'db_table': 'delivery_space_memberships',
                'unique_together': {('space', 'user')},
            },
        ),
        migrations.CreateModel(
            name='ProjectMembership',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('role', models.CharField(choices=[('project_admin', 'Project Admin'), ('member', 'Member'), ('guest', 'Guest')], default='member', max_length=20)),
                ('invited_at', models.DateTimeField(auto_now_add=True)),
                ('joined_at', models.DateTimeField(blank=True, null=True)),
                ('is_active', models.BooleanField(default=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('invited_by', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='invited_project_memberships', to=settings.AUTH_USER_MODEL)),
                ('project', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='memberships', to='project_delivery.project')),
                ('user', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='project_memberships', to=settings.AUTH_USER_MODEL)),
            ],
            options={
                'db_table': 'delivery_project_memberships',
                'unique_together': {('project', 'user')},
            },
        ),
        migrations.CreateModel(
            name='ChecklistItem',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('content', models.CharField(max_length=500)),
                ('is_completed', models.BooleanField(default=False)),
                ('completed_at', models.DateTimeField(blank=True, null=True)),
                ('order_index', models.IntegerField(default=0)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('task', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='checklist_items', to='project_delivery.task')),
            ],
            options={
                'db_table': 'delivery_checklist_items',
                'ordering': ['order_index'],
            },
        ),
        migrations.CreateModel(
            name='TaskDependency',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('type', models.CharField(choices=[('blocked_by', 'Blocked By'), ('blocking', 'Blocking')], default='blocked_by', max_length=20)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('depends_on', models.ForeignKey(help_text='The task this task depends on', on_delete=django.db.models.deletion.CASCADE, related_name='dependent_tasks', to='project_delivery.task')),
                ('task', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='dependencies', to='project_delivery.task')),
            ],
            options={
                'db_table': 'delivery_task_dependencies',
                'unique_together': {('task', 'depends_on', 'type')},
            },
        ),
        migrations.CreateModel(
            name='TimeEntry',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('mode', models.CharField(choices=[('timer', 'Timer'), ('manual_duration', 'Manual Duration'), ('start_end', 'Start-End Time')], default='manual_duration', max_length=20)),
                ('duration_seconds', models.IntegerField(help_text='Total duration in seconds')),
                ('started_at', models.DateTimeField(blank=True, null=True)),
                ('ended_at', models.DateTimeField(blank=True, null=True)),
                ('is_billable', models.BooleanField(help_text='Whether this time entry is billable')),
                ('note', models.TextField(blank=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('project', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='time_entries', to='project_delivery.project')),
                ('space', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='time_entries', to='project_delivery.space')),
                ('task', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='time_entries', to='project_delivery.task')),
                ('user', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='time_entries', to=settings.AUTH_USER_MODEL)),
            ],
            options={
                'db_table': 'delivery_time_entries',
                'ordering': ['-created_at'],
            },
        ),
        migrations.CreateModel(
            name='SpaceCustomFieldDefinition',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('name', models.CharField(max_length=255)),
                ('key', models.SlugField(help_text='Internal key (slug)', max_length=255)),
                ('field_type', models.CharField(choices=[('text', 'Text'), ('url', 'URL'), ('number', 'Number'), ('percentage', 'Percentage'), ('cost', 'Cost'), ('dropdown', 'Dropdown'), ('boolean', 'Boolean')], max_length=20)),
                ('applies_to', models.CharField(choices=[('task', 'Task'), ('project', 'Project'), ('customer_account', 'Customer Account'), ('contact', 'Contact')], default='task', max_length=20)),
                ('config', models.JSONField(blank=True, default=dict)),
                ('order_index', models.IntegerField(default=0)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('space', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='custom_field_definitions', to='project_delivery.space')),
            ],
            options={
                'db_table': 'delivery_space_custom_field_definitions',
                'ordering': ['order_index'],
                'unique_together': {('space', 'key', 'applies_to')},
            },
        ),
        migrations.CreateModel(
            name='ProjectCustomFieldDefinition',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('name', models.CharField(max_length=255)),
                ('key', models.SlugField(help_text='Internal key (slug)', max_length=255)),
                ('field_type', models.CharField(choices=[('text', 'Text'), ('url', 'URL'), ('number', 'Number'), ('percentage', 'Percentage'), ('cost', 'Cost'), ('dropdown', 'Dropdown'), ('boolean', 'Boolean')], max_length=20)),
                ('config', models.JSONField(blank=True, default=dict)),
                ('order_index', models.IntegerField(default=0)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('project', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='custom_field_definitions', to='project_delivery.project')),
            ],
            options={
                'db_table': 'delivery_project_custom_field_definitions',
                'ordering': ['order_index'],
                'unique_together': {('project', 'key')},
            },
        ),
        migrations.CreateModel(
            name='TaskCustomFieldValue',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('value', models.JSONField()),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('project_custom_field', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='task_values', to='project_delivery.projectcustomfielddefinition')),
                ('space_custom_field', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='task_values', to='project_delivery.spacecustomfielddefinition')),
                ('task', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='custom_field_values', to='project_delivery.task')),
            ],
            options={
                'db_table': 'delivery_task_custom_field_values',
            },
        ),
        migrations.CreateModel(
            name='TaskComment',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('content', models.TextField()),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('author', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='task_comments', to=settings.AUTH_USER_MODEL)),
                ('task', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='comments', to='project_delivery.task')),
            ],
            options={
                'db_table': 'delivery_task_comments',
                'ordering': ['created_at'],
            },
        ),
        migrations.CreateModel(
            name='TaskMention',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('author', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='created_mentions', to=settings.AUTH_USER_MODEL)),
                ('comment', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='mentions', to='project_delivery.taskcomment')),
                ('mentioned_user', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='mentions', to=settings.AUTH_USER_MODEL)),
                ('task', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='mentions', to='project_delivery.task')),
            ],
            options={
                'db_table': 'delivery_task_mentions',
                'unique_together': {('comment', 'mentioned_user')},
            },
        ),
        migrations.CreateModel(
            name='TaskAttachment',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('file', models.FileField(upload_to='delivery_task_attachments/')),
                ('filename', models.CharField(max_length=255)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('task', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='attachments', to='project_delivery.task')),
                ('uploaded_by', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to=settings.AUTH_USER_MODEL)),
            ],
            options={
                'db_table': 'delivery_task_attachments',
                'ordering': ['-created_at'],
            },
        ),
        migrations.CreateModel(
            name='InboxItem',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('type', models.CharField(choices=[('mention', 'Mention'), ('notification', 'Notification'), ('reminder', 'Reminder')], max_length=20)),
                ('title', models.CharField(max_length=255)),
                ('body', models.TextField(blank=True)),
                ('is_read', models.BooleanField(default=False)),
                ('read_at', models.DateTimeField(blank=True, null=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('task', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='inbox_items', to='project_delivery.task')),
                ('user', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='inbox_items', to=settings.AUTH_USER_MODEL)),
            ],
            options={
                'db_table': 'delivery_inbox_items',
                'ordering': ['-created_at'],
            },
        ),
        migrations.CreateModel(
            name='Reminder',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('remind_at', models.DateTimeField()),
                ('message', models.TextField(blank=True)),
                ('is_sent', models.BooleanField(default=False)),
                ('sent_at', models.DateTimeField(blank=True, null=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('task', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='reminders', to='project_delivery.task')),
                ('user', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='reminders', to=settings.AUTH_USER_MODEL)),
            ],
            options={
                'db_table': 'delivery_reminders',
                'ordering': ['remind_at'],
            },
        ),
        migrations.CreateModel(
            name='SavedListView',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('name', models.CharField(max_length=255)),
                ('filters', models.JSONField(blank=True, default=dict)),
                ('sort_config', models.JSONField(blank=True, default=dict)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('space', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='saved_list_views', to='project_delivery.space')),
                ('user', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='saved_list_views', to=settings.AUTH_USER_MODEL)),
            ],
            options={
                'db_table': 'delivery_saved_list_views',
                'ordering': ['name'],
            },
        ),
        migrations.CreateModel(
            name='TaskActivityLog',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('action_type', models.CharField(choices=[('created', 'Created'), ('updated', 'Updated'), ('status_changed', 'Status Changed'), ('assigned', 'Assigned'), ('commented', 'Commented'), ('attachment_added', 'Attachment Added'), ('time_logged', 'Time Logged'), ('moved', 'Moved'), ('duplicated', 'Duplicated')], max_length=20)),
                ('description', models.TextField()),
                ('changes', models.JSONField(blank=True, default=dict)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('task', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='activity_logs', to='project_delivery.task')),
                ('user', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='task_activity_logs', to=settings.AUTH_USER_MODEL)),
            ],
            options={
                'db_table': 'delivery_task_activity_logs',
                'ordering': ['-created_at'],
            },
        ),
        migrations.AddIndex(
            model_name='space',
            index=models.Index(fields=['organization_id', 'is_public'], name='delivery_sp_organiz_idx'),
        ),
        migrations.AddIndex(
            model_name='space',
            index=models.Index(fields=['created_at'], name='delivery_sp_created_idx'),
        ),
        migrations.AddIndex(
            model_name='taskpriority',
            index=models.Index(fields=['space', 'order_index'], name='delivery_ta_space_i_idx'),
        ),
        migrations.AddIndex(
            model_name='tasktag',
            index=models.Index(fields=['space', 'name'], name='delivery_ta_space_n_idx'),
        ),
        migrations.AddIndex(
            model_name='customeraccount',
            index=models.Index(fields=['space'], name='delivery_cu_space_i_idx'),
        ),
        migrations.AddIndex(
            model_name='project',
            index=models.Index(fields=['space', 'status'], name='delivery_pr_space_s_idx'),
        ),
        migrations.AddIndex(
            model_name='project',
            index=models.Index(fields=['customer_account'], name='delivery_pr_custome_idx'),
        ),
        migrations.AddIndex(
            model_name='project',
            index=models.Index(fields=['due_date'], name='delivery_pr_due_dat_idx'),
        ),
        migrations.AddIndex(
            model_name='projecttaskstatus',
            index=models.Index(fields=['project', 'order_index'], name='delivery_pr_project_idx'),
        ),
        migrations.AddIndex(
            model_name='projecttaskstatus',
            index=models.Index(fields=['project', 'is_done'], name='delivery_pr_project_idx2'),
        ),
        migrations.AddIndex(
            model_name='task',
            index=models.Index(fields=['space', 'project'], name='delivery_ta_space_p_idx'),
        ),
        migrations.AddIndex(
            model_name='task',
            index=models.Index(fields=['project', 'status'], name='delivery_ta_project_idx'),
        ),
        migrations.AddIndex(
            model_name='task',
            index=models.Index(fields=['due_date'], name='delivery_ta_due_dat_idx'),
        ),
        migrations.AddIndex(
            model_name='task',
            index=models.Index(fields=['is_personal'], name='delivery_ta_is_pers_idx'),
        ),
        migrations.AddIndex(
            model_name='task',
            index=models.Index(fields=['is_recurring'], name='delivery_ta_is_recur_idx'),
        ),
        migrations.AddIndex(
            model_name='task',
            index=models.Index(fields=['deleted_at'], name='delivery_ta_deleted_idx'),
        ),
        migrations.AddIndex(
            model_name='subtask',
            index=models.Index(fields=['task', 'status'], name='delivery_su_task_s_idx'),
        ),
        migrations.AddIndex(
            model_name='subtask',
            index=models.Index(fields=['due_date'], name='delivery_su_due_dat_idx'),
        ),
        migrations.AddIndex(
            model_name='spacemembership',
            index=models.Index(fields=['space', 'is_active'], name='delivery_sp_space_i_idx'),
        ),
        migrations.AddIndex(
            model_name='spacemembership',
            index=models.Index(fields=['user', 'is_active'], name='delivery_sp_user_i_idx'),
        ),
        migrations.AddIndex(
            model_name='projectmembership',
            index=models.Index(fields=['project', 'is_active'], name='delivery_pr_project_idx3'),
        ),
        migrations.AddIndex(
            model_name='projectmembership',
            index=models.Index(fields=['user', 'is_active'], name='delivery_pr_user_i_idx'),
        ),
        migrations.AddIndex(
            model_name='checklistitem',
            index=models.Index(fields=['task', 'is_completed'], name='delivery_ch_task_i_idx'),
        ),
        migrations.AddIndex(
            model_name='taskdependency',
            index=models.Index(fields=['task'], name='delivery_ta_task_i_idx'),
        ),
        migrations.AddIndex(
            model_name='taskdependency',
            index=models.Index(fields=['depends_on'], name='delivery_ta_depends_idx'),
        ),
        migrations.AddIndex(
            model_name='timeentry',
            index=models.Index(fields=['task'], name='delivery_ti_task_i_idx'),
        ),
        migrations.AddIndex(
            model_name='timeentry',
            index=models.Index(fields=['user', 'started_at'], name='delivery_ti_user_s_idx'),
        ),
        migrations.AddIndex(
            model_name='timeentry',
            index=models.Index(fields=['space', 'is_billable'], name='delivery_ti_space_i_idx'),
        ),
        migrations.AddIndex(
            model_name='timeentry',
            index=models.Index(fields=['project', 'is_billable'], name='delivery_ti_project_idx'),
        ),
        migrations.AddIndex(
            model_name='spacecustomfielddefinition',
            index=models.Index(fields=['space', 'applies_to'], name='delivery_sp_space_a_idx'),
        ),
        migrations.AddIndex(
            model_name='projectcustomfielddefinition',
            index=models.Index(fields=['project'], name='delivery_pr_project_idx4'),
        ),
        migrations.AddIndex(
            model_name='taskcustomfieldvalue',
            index=models.Index(fields=['task'], name='delivery_ta_task_i_idx2'),
        ),
        migrations.AddIndex(
            model_name='taskcomment',
            index=models.Index(fields=['task', 'created_at'], name='delivery_ta_task_c_idx'),
        ),
        migrations.AddIndex(
            model_name='taskmention',
            index=models.Index(fields=['mentioned_user', 'created_at'], name='delivery_ta_mentione_idx'),
        ),
        migrations.AddIndex(
            model_name='taskmention',
            index=models.Index(fields=['task'], name='delivery_ta_task_i_idx3'),
        ),
        migrations.AddIndex(
            model_name='inboxitem',
            index=models.Index(fields=['user', 'is_read', 'created_at'], name='delivery_in_user_i_idx'),
        ),
        migrations.AddIndex(
            model_name='inboxitem',
            index=models.Index(fields=['user', 'type'], name='delivery_in_user_t_idx'),
        ),
        migrations.AddIndex(
            model_name='reminder',
            index=models.Index(fields=['user', 'remind_at', 'is_sent'], name='delivery_re_user_r_idx'),
        ),
        migrations.AddIndex(
            model_name='reminder',
            index=models.Index(fields=['task'], name='delivery_re_task_i_idx'),
        ),
        migrations.AddIndex(
            model_name='savedlistview',
            index=models.Index(fields=['user', 'space'], name='delivery_sa_user_s_idx'),
        ),
        migrations.AddIndex(
            model_name='taskactivitylog',
            index=models.Index(fields=['task', 'created_at'], name='delivery_ta_task_c_idx2'),
        ),
        migrations.AddIndex(
            model_name='taskactivitylog',
            index=models.Index(fields=['user'], name='delivery_ta_user_i_idx'),
        ),
        migrations.AlterUniqueTogether(
            name='taskcustomfieldvalue',
            unique_together={('task', 'space_custom_field'), ('task', 'project_custom_field')},
        ),
    ]

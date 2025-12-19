"""
Management command to seed default data for Project Delivery module.
Creates default PersonalTaskStatus entries if they don't exist.
"""

from django.core.management.base import BaseCommand
from project_delivery.models import PersonalTaskStatus


class Command(BaseCommand):
    help = 'Seed default data for Project Delivery module'

    def handle(self, *args, **options):
        self.stdout.write('Seeding default Personal Task Statuses...')
        
        # Get default statuses
        defaults = PersonalTaskStatus.get_defaults()
        
        created_count = 0
        updated_count = 0
        
        for status_data in defaults:
            status, created = PersonalTaskStatus.objects.update_or_create(
                key=status_data['key'],
                defaults={
                    'label': status_data['label'],
                    'color': status_data['color'],
                    'order_index': status_data['order_index'],
                    'is_done': status_data['is_done'],
                    'is_system': True,
                }
            )
            
            if created:
                created_count += 1
                self.stdout.write(self.style.SUCCESS(f'  Created: {status.label}'))
            else:
                updated_count += 1
                self.stdout.write(f'  Updated: {status.label}')
        
        self.stdout.write(self.style.SUCCESS(
            f'\nDone! Created: {created_count}, Updated: {updated_count}'
        ))


from django.apps import AppConfig


class ProjectDeliveryConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'project_delivery'
    
    def ready(self):
        """Import signals when app is ready"""
        try:
            import project_delivery.signals  # noqa
        except ImportError:
            pass

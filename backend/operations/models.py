from django.db import models


class Vendor(models.Model):
    name = models.CharField(max_length=255)
    code = models.CharField(max_length=25, unique=True)
    contact_email = models.EmailField(null=True, blank=True)
    contact_phone = models.CharField(max_length=50, null=True, blank=True)

    def __str__(self):
        return self.name

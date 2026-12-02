from django.core.exceptions import ValidationError
from django.core.validators import RegexValidator
from django.db import models
from django.db.models import Q
from django.utils import timezone


phone_10_digit_validator = RegexValidator(
    regex=r'^\d{10}$',
    message='Contact number must be exactly 10 digits.',
)


class Department(models.Model):
    """Academic department entity backed by MySQL with protective student relations."""

    department_name = models.CharField(max_length=100, unique=True)
    department_code = models.CharField(max_length=10, unique=True)
    description = models.TextField(blank=True, default='')
    hod_name = models.CharField(max_length=100)
    email = models.EmailField(unique=True)
    contact_number = models.CharField(
        max_length=10,
        validators=[phone_10_digit_validator],
    )
    established_date = models.DateField()
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'departments'
        ordering = ['department_name']
        constraints = [
            models.CheckConstraint(
                condition=Q(contact_number__regex=r'^[0-9]{10}$'),
                name='dept_contact_number_10_digits',
            ),
        ]

    def clean(self):
        """Normalize string fields and enforce model-level date validation."""
        if self.department_name:
            self.department_name = self.department_name.strip()
        if self.department_code:
            self.department_code = self.department_code.strip().upper()
        if self.hod_name:
            self.hod_name = self.hod_name.strip()
        if self.email:
            self.email = self.email.strip().lower()
        if self.contact_number:
            self.contact_number = self.contact_number.strip()
        if self.description:
            self.description = self.description.strip()

        if self.established_date and self.established_date > timezone.localdate():
            raise ValidationError({'established_date': 'Established date cannot be in the future.'})

    def __str__(self):
        return f'{self.department_code} - {self.department_name}'

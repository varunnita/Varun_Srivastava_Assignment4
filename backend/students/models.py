from decimal import Decimal
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator, RegexValidator
from django.db import models
from django.db.models import Q
from django.utils import timezone


phone_10_digit_validator = RegexValidator(
    regex=r'^\d{10}$',
    message='Phone number must be exactly 10 digits.',
)


class Student(models.Model):
    """Student entity linked to exactly one Department via protective ForeignKey."""

    GENDER_MALE = 'Male'
    GENDER_FEMALE = 'Female'
    GENDER_OTHER = 'Other'
    GENDER_CHOICES = [
        (GENDER_MALE, 'Male'),
        (GENDER_FEMALE, 'Female'),
        (GENDER_OTHER, 'Other'),
    ]

    STATUS_ACTIVE = 'Active'
    STATUS_INACTIVE = 'Inactive'
    STATUS_GRADUATED = 'Graduated'
    STATUS_CHOICES = [
        (STATUS_ACTIVE, 'Active'),
        (STATUS_INACTIVE, 'Inactive'),
        (STATUS_GRADUATED, 'Graduated'),
    ]

    roll_number = models.CharField(max_length=20, unique=True)
    first_name = models.CharField(max_length=50)
    last_name = models.CharField(max_length=50)
    email = models.EmailField(unique=True)
    phone_number = models.CharField(
        max_length=10,
        validators=[phone_10_digit_validator],
    )
    date_of_birth = models.DateField()
    gender = models.CharField(max_length=10, choices=GENDER_CHOICES)
    address = models.TextField()
    admission_date = models.DateField()
    course_name = models.CharField(max_length=100)
    percentage = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        validators=[
            MinValueValidator(Decimal('0.00')),
            MaxValueValidator(Decimal('100.00')),
        ],
    )
    student_status = models.CharField(
        max_length=15,
        choices=STATUS_CHOICES,
        default=STATUS_ACTIVE,
    )
    department = models.ForeignKey(
        'departments.Department',
        on_delete=models.PROTECT,
        related_name='students',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'students'
        ordering = ['roll_number']
        constraints = [
            models.CheckConstraint(
                condition=Q(
                    percentage__gte=Decimal('0.00'),
                    percentage__lte=Decimal('100.00'),
                ),
                name='student_percentage_between_0_and_100',
            ),
            models.CheckConstraint(
                condition=Q(phone_number__regex=r'^[0-9]{10}$'),
                name='student_phone_number_10_digits',
            ),
            models.CheckConstraint(
                condition=Q(gender__in=['Male', 'Female', 'Other']),
                name='student_valid_gender_choice',
            ),
            models.CheckConstraint(
                condition=Q(student_status__in=['Active', 'Inactive', 'Graduated']),
                name='student_valid_status_choice',
            ),
        ]

    def clean(self):
        """Normalize fields and enforce date/age validation."""
        if self.roll_number:
            self.roll_number = self.roll_number.strip().upper()
        if self.first_name:
            self.first_name = self.first_name.strip()
        if self.last_name:
            self.last_name = self.last_name.strip()
        if self.email:
            self.email = self.email.strip().lower()
        if self.phone_number:
            self.phone_number = self.phone_number.strip()
        if self.address:
            self.address = self.address.strip()
        if self.course_name:
            self.course_name = self.course_name.strip()

        today = timezone.localdate()
        if self.date_of_birth:
            if self.date_of_birth > today:
                raise ValidationError({'date_of_birth': 'Date of birth cannot be in the future.'})
            age = (today.year - self.date_of_birth.year) - (
                (today.month, today.day) < (self.date_of_birth.month, self.date_of_birth.day)
            )
            if age < 16:
                raise ValidationError({'date_of_birth': 'Student must be at least 16 years old.'})

        if self.admission_date and self.admission_date > today:
            raise ValidationError({'admission_date': 'Admission date cannot be in the future.'})

    def __str__(self):
        return f'{self.roll_number} - {self.first_name} {self.last_name}'

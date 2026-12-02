import re
from decimal import Decimal
from django.utils import timezone
from rest_framework import serializers
from departments.models import Department
from .models import Student


class StudentSerializer(serializers.ModelSerializer):
    """Serializer for Student CRUD, partial updates, and active-department eligibility."""

    full_name = serializers.SerializerMethodField(read_only=True)
    department_name = serializers.CharField(
        source='department.department_name',
        read_only=True,
    )
    department_code = serializers.CharField(
        source='department.department_code',
        read_only=True,
    )
    department_is_active = serializers.BooleanField(
        source='department.is_active',
        read_only=True,
    )

    class Meta:
        model = Student
        fields = [
            'id',
            'roll_number',
            'first_name',
            'last_name',
            'full_name',
            'email',
            'phone_number',
            'date_of_birth',
            'gender',
            'address',
            'admission_date',
            'course_name',
            'percentage',
            'student_status',
            'department',
            'department_name',
            'department_code',
            'department_is_active',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'full_name',
            'department_name',
            'department_code',
            'department_is_active',
            'created_at',
            'updated_at',
        ]
        extra_kwargs = {
            'roll_number': {'validators': []},
            'email': {'validators': []},
            'department': {
                'queryset': Department.objects.all(),
                'error_messages': {
                    'does_not_exist': 'Selected department does not exist.',
                    'null': 'Department is required.',
                },
            },
        }

    def get_full_name(self, obj):
        return f'{obj.first_name} {obj.last_name}'.strip()

    def _exclude_self(self, queryset):
        if self.instance is not None:
            return queryset.exclude(pk=self.instance.pk)
        return queryset

    def validate_roll_number(self, value):
        cleaned = (value or '').strip().upper()
        if not cleaned:
            raise serializers.ValidationError('Roll number is required.')
        if self._exclude_self(Student.objects.filter(roll_number__iexact=cleaned)).exists():
            raise serializers.ValidationError('A student with this roll number already exists.')
        return cleaned

    def validate_first_name(self, value):
        cleaned = (value or '').strip()
        if not cleaned:
            raise serializers.ValidationError('First name is required.')
        return cleaned

    def validate_last_name(self, value):
        cleaned = (value or '').strip()
        if not cleaned:
            raise serializers.ValidationError('Last name is required.')
        return cleaned

    def validate_email(self, value):
        cleaned = (value or '').strip().lower()
        if not cleaned:
            raise serializers.ValidationError('Email address is required.')
        if self._exclude_self(Student.objects.filter(email__iexact=cleaned)).exists():
            raise serializers.ValidationError('A student with this email already exists.')
        return cleaned

    def validate_phone_number(self, value):
        cleaned = (value or '').strip()
        if not re.match(r'^\d{10}$', cleaned):
            raise serializers.ValidationError('Phone number must be exactly 10 digits.')
        return cleaned

    def validate_date_of_birth(self, value):
        today = timezone.localdate()
        if value > today:
            raise serializers.ValidationError('Date of birth cannot be in the future.')
        age = (today.year - value.year) - (
            (today.month, today.day) < (value.month, value.day)
        )
        if age < 16:
            raise serializers.ValidationError('Student must be at least 16 years old.')
        return value

    def validate_admission_date(self, value):
        if value > timezone.localdate():
            raise serializers.ValidationError('Admission date cannot be in the future.')
        return value

    def validate_address(self, value):
        cleaned = (value or '').strip()
        if not cleaned:
            raise serializers.ValidationError('Address is required.')
        return cleaned

    def validate_course_name(self, value):
        cleaned = (value or '').strip()
        if not cleaned:
            raise serializers.ValidationError('Course name is required.')
        return cleaned

    def validate_percentage(self, value):
        if value < Decimal('0.00') or value > Decimal('100.00'):
            raise serializers.ValidationError('Percentage must be between 0 and 100 inclusive.')
        return value

    def validate(self, attrs):
        dob = attrs.get('date_of_birth') or (self.instance.date_of_birth if self.instance else None)
        admission = attrs.get('admission_date') or (self.instance.admission_date if self.instance else None)
        if dob and admission and admission < dob:
            raise serializers.ValidationError(
                {'admission_date': 'Admission date cannot be earlier than date of birth.'}
            )

        if 'department' in attrs:
            target_dept = attrs['department']
            is_new_assignment = (
                self.instance is None or target_dept.pk != self.instance.department_id
            )
            if is_new_assignment and not target_dept.is_active:
                msg = (
                    'Cannot assign a new student to an inactive department.'
                    if self.instance is None
                    else 'Students can only be transferred to an existing active department.'
                )
                raise serializers.ValidationError({'department': msg})

        return attrs

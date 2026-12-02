import re
from django.utils import timezone
from rest_framework import serializers
from .models import Department


class DepartmentSerializer(serializers.ModelSerializer):
    """Serializer for Department CRUD with full field and uniqueness validation."""

    student_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Department
        fields = [
            'id',
            'department_name',
            'department_code',
            'description',
            'hod_name',
            'email',
            'contact_number',
            'established_date',
            'is_active',
            'student_count',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'student_count', 'created_at', 'updated_at']
        extra_kwargs = {
            'department_name': {'validators': []},
            'department_code': {'validators': []},
            'email': {'validators': []},
        }

    def to_representation(self, instance):
        """Ensure student_count is accurate even on create/update without annotation."""
        data = super().to_representation(instance)
        if hasattr(instance, 'student_count'):
            data['student_count'] = instance.student_count
        else:
            data['student_count'] = instance.students.count()
        return data

    def _exclude_self(self, queryset):
        if self.instance is not None:
            return queryset.exclude(pk=self.instance.pk)
        return queryset

    def validate_department_name(self, value):
        cleaned = (value or '').strip()
        if not cleaned:
            raise serializers.ValidationError('Department name is required.')
        if self._exclude_self(Department.objects.filter(department_name__iexact=cleaned)).exists():
            raise serializers.ValidationError('A department with this name already exists.')
        return cleaned

    def validate_department_code(self, value):
        cleaned = (value or '').strip().upper()
        if not cleaned:
            raise serializers.ValidationError('Department code is required.')
        if not re.match(r'^[A-Z0-9_-]{2,10}$', cleaned):
            raise serializers.ValidationError(
                'Department code must be 2 to 10 characters (letters, digits, - or _).'
            )
        if self._exclude_self(Department.objects.filter(department_code__iexact=cleaned)).exists():
            raise serializers.ValidationError('A department with this code already exists.')
        return cleaned

    def validate_hod_name(self, value):
        cleaned = (value or '').strip()
        if not cleaned:
            raise serializers.ValidationError('HOD name is required.')
        return cleaned

    def validate_email(self, value):
        cleaned = (value or '').strip().lower()
        if not cleaned:
            raise serializers.ValidationError('Department email is required.')
        if self._exclude_self(Department.objects.filter(email__iexact=cleaned)).exists():
            raise serializers.ValidationError('A department with this email already exists.')
        return cleaned

    def validate_contact_number(self, value):
        cleaned = (value or '').strip()
        if not re.match(r'^\d{10}$', cleaned):
            raise serializers.ValidationError('Contact number must be exactly 10 digits.')
        return cleaned

    def validate_established_date(self, value):
        if value > timezone.localdate():
            raise serializers.ValidationError('Established date cannot be in the future.')
        return value

    def validate_description(self, value):
        return (value or '').strip()

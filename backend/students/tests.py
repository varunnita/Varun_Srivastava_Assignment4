from datetime import date, timedelta
from rest_framework import status
from rest_framework.test import APITestCase

from departments.models import Department
from .models import Student


class StudentAPITests(APITestCase):
    """Tests for Student CRUD, validations, transfers, filters, and dashboard summary."""

    def setUp(self):
        self.cs_dept = Department.objects.create(
            department_name='Computer Science',
            department_code='CS',
            hod_name='Dr. Alan Turing',
            email='cs@university.edu',
            contact_number='9876543210',
            established_date=date(2005, 8, 1),
            is_active=True,
        )
        self.it_dept = Department.objects.create(
            department_name='Information Technology',
            department_code='IT',
            hod_name='Dr. Tim Berners-Lee',
            email='it@university.edu',
            contact_number='9876543211',
            established_date=date(2008, 7, 1),
            is_active=True,
        )
        self.inactive_dept = Department.objects.create(
            department_name='Mining Engineering',
            department_code='MIN',
            hod_name='Dr. George Agricola',
            email='min@university.edu',
            contact_number='9876543212',
            established_date=date(1998, 4, 10),
            is_active=False,
        )
        self.student = Student.objects.create(
            roll_number='CS2026001',
            first_name='Aarav',
            last_name='Sharma',
            email='aarav@student.edu',
            phone_number='0912345678',
            date_of_birth=date(2004, 3, 15),
            gender='Male',
            address='221B Tech Park',
            admission_date=date(2024, 8, 1),
            course_name='B.Tech CSE',
            percentage='88.50',
            student_status='Active',
            department=self.cs_dept,
        )

    def test_create_valid_student_and_preserve_leading_zero_phone(self):
        payload = {
            'roll_number': 'it2026002',
            'first_name': 'Priya',
            'last_name': 'Nair',
            'email': 'priya@student.edu',
            'phone_number': '0123456789',
            'date_of_birth': '2005-06-20',
            'gender': 'Female',
            'address': '45 Residency Road',
            'admission_date': '2024-08-10',
            'course_name': 'B.Tech IT',
            'percentage': '91.25',
            'student_status': 'Active',
            'department': self.it_dept.id,
        }
        res = self.client.post('/api/students/', payload, format='json')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res.data['roll_number'], 'IT2026002')
        self.assertEqual(res.data['phone_number'], '0123456789')
        self.assertEqual(res.data['department_code'], 'IT')

    def test_reject_inactive_department_on_create_and_transfer(self):
        payload = {
            'roll_number': 'MIN2026001',
            'first_name': 'Rohan',
            'last_name': 'Verma',
            'email': 'rohan@student.edu',
            'phone_number': '9988776655',
            'date_of_birth': '2004-01-12',
            'gender': 'Male',
            'address': '12 Hill Road',
            'admission_date': '2024-08-10',
            'course_name': 'B.Tech Mining',
            'percentage': '75.00',
            'student_status': 'Active',
            'department': self.inactive_dept.id,
        }
        res_create = self.client.post('/api/students/', payload, format='json')
        self.assertEqual(res_create.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('department', res_create.data)

        res_transfer = self.client.patch(
            f'/api/students/{self.student.id}/',
            {'department': self.inactive_dept.id},
            format='json',
        )
        self.assertEqual(res_transfer.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('department', res_transfer.data)

    def test_reject_underage_future_dates_invalid_percentage_and_phone(self):
        too_young_dob = (date.today() - timedelta(days=365 * 14)).isoformat()
        future_admission = (date.today() + timedelta(days=2)).isoformat()
        payload = {
            'roll_number': 'CS2026099',
            'first_name': 'Test',
            'last_name': 'User',
            'email': 'bad-email',
            'phone_number': '12345abcde',
            'date_of_birth': too_young_dob,
            'gender': 'Other',
            'address': 'Some address',
            'admission_date': future_admission,
            'course_name': 'B.Tech CSE',
            'percentage': '105.50',
            'student_status': 'Active',
            'department': self.cs_dept.id,
        }
        res = self.client.post('/api/students/', payload, format='json')
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        for field in ('email', 'phone_number', 'date_of_birth', 'admission_date', 'percentage'):
            self.assertIn(field, res.data)

    def test_transfer_student_to_active_department_and_allow_edit_when_dept_deactivated(self):
        res_transfer = self.client.patch(
            f'/api/students/{self.student.id}/',
            {'department': self.it_dept.id},
            format='json',
        )
        self.assertEqual(res_transfer.status_code, status.HTTP_200_OK)
        self.assertEqual(res_transfer.data['department'], self.it_dept.id)

        # Deactivate IT department and update student phone without changing department
        self.it_dept.is_active = False
        self.it_dept.save()

        res_edit = self.client.patch(
            f'/api/students/{self.student.id}/',
            {'phone_number': '9998887776', 'department': self.it_dept.id},
            format='json',
        )
        self.assertEqual(res_edit.status_code, status.HTTP_200_OK)
        self.assertEqual(res_edit.data['phone_number'], '9998887776')

    def test_search_filter_and_dashboard_summary(self):
        Student.objects.create(
            roll_number='IT2026010',
            first_name='Meera',
            last_name='Iyer',
            email='meera@student.edu',
            phone_number='9123456780',
            date_of_birth=date(2001, 2, 20),
            gender='Female',
            address='78 Lake View',
            admission_date=date(2022, 7, 15),
            course_name='B.Tech IT',
            percentage='92.00',
            student_status='Graduated',
            department=self.it_dept,
        )

        res_search = self.client.get('/api/students/?search=Aarav%20Sharma')
        self.assertEqual(res_search.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res_search.data), 1)

        res_status = self.client.get('/api/students/?status=Graduated')
        self.assertEqual(res_status.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res_status.data), 1)
        self.assertEqual(res_status.data[0]['roll_number'], 'IT2026010')

        res_summary = self.client.get('/api/dashboard/summary/')
        self.assertEqual(res_summary.status_code, status.HTTP_200_OK)
        self.assertEqual(res_summary.data['total_departments'], 3)
        self.assertEqual(res_summary.data['total_students'], 2)
        self.assertEqual(res_summary.data['active_students'], 1)
        self.assertEqual(res_summary.data['inactive_students'], 0)
        self.assertEqual(res_summary.data['graduated_students'], 1)

    def test_unsupported_method_returns_405_and_missing_record_returns_404(self):
        res_405 = self.client.put('/api/students/', {}, format='json')
        self.assertEqual(res_405.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)

        res_404 = self.client.get('/api/students/99999/')
        self.assertEqual(res_404.status_code, status.HTTP_404_NOT_FOUND)

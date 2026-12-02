from datetime import date, timedelta
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from students.models import Student
from .models import Department


class DepartmentAPITests(APITestCase):
    """Tests for Department CRUD, validation, search, filtering, and deletion rules."""

    def setUp(self):
        self.active_dept = Department.objects.create(
            department_name='Computer Science',
            department_code='CS',
            description='Computing and AI',
            hod_name='Dr. Alan Turing',
            email='cs@university.edu',
            contact_number='0987654321',
            established_date=date(2005, 8, 1),
            is_active=True,
        )
        self.inactive_dept = Department.objects.create(
            department_name='Civil Engineering',
            department_code='CE',
            description='Structural Engineering',
            hod_name='Dr. Emily Roebling',
            email='ce@university.edu',
            contact_number='0123456789',
            established_date=date(2001, 6, 15),
            is_active=False,
        )

    def test_create_valid_department(self):
        payload = {
            'department_name': '  Electronics & Communication  ',
            'department_code': ' ece ',
            'description': 'Embedded systems',
            'hod_name': 'Dr. Claude Shannon',
            'email': 'ECE@university.edu',
            'contact_number': '0112233445',
            'established_date': '2010-01-15',
            'is_active': True,
        }
        res = self.client.post('/api/departments/', payload, format='json')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res.data['department_name'], 'Electronics & Communication')
        self.assertEqual(res.data['department_code'], 'ECE')
        self.assertEqual(res.data['contact_number'], '0112233445')
        self.assertEqual(res.data['email'], 'ece@university.edu')

    def test_reject_duplicate_name_code_email(self):
        payload = {
            'department_name': 'computer science',
            'department_code': 'cs',
            'hod_name': 'Someone',
            'email': 'CS@university.edu',
            'contact_number': '9876543210',
            'established_date': '2012-01-01',
        }
        res = self.client.post('/api/departments/', payload, format='json')
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('department_name', res.data)
        self.assertIn('department_code', res.data)
        self.assertIn('email', res.data)

    def test_reject_invalid_phone_and_future_date(self):
        future_date = (date.today() + timedelta(days=5)).isoformat()
        payload = {
            'department_name': 'Physics',
            'department_code': 'PHY',
            'hod_name': 'Dr. Marie Curie',
            'email': 'invalid-email',
            'contact_number': '12345',
            'established_date': future_date,
        }
        res = self.client.post('/api/departments/', payload, format='json')
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('email', res.data)
        self.assertIn('contact_number', res.data)
        self.assertIn('established_date', res.data)

    def test_search_and_active_filtering(self):
        res_active = self.client.get('/api/departments/?is_active=true')
        self.assertEqual(res_active.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res_active.data), 1)
        self.assertEqual(res_active.data[0]['department_code'], 'CS')

        res_search = self.client.get('/api/departments/?search=civil')
        self.assertEqual(res_search.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res_search.data), 1)
        self.assertEqual(res_search.data[0]['department_code'], 'CE')

    def test_prevent_delete_department_with_students(self):
        Student.objects.create(
            roll_number='CS2026001',
            first_name='Ada',
            last_name='Lovelace',
            email='ada@student.edu',
            phone_number='0987654321',
            date_of_birth=date(2004, 5, 10),
            gender='Female',
            address='123 Analytical Engine Way',
            admission_date=date(2024, 9, 1),
            course_name='B.Tech CS',
            percentage='94.50',
            student_status='Active',
            department=self.active_dept,
        )
        res = self.client.delete(f'/api/departments/{self.active_dept.id}/')
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('detail', res.data)
        self.assertTrue(Department.objects.filter(pk=self.active_dept.id).exists())

    def test_delete_empty_department_succeeds(self):
        res = self.client.delete(f'/api/departments/{self.inactive_dept.id}/')
        self.assertEqual(res.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Department.objects.filter(pk=self.inactive_dept.id).exists())

    def test_department_students_endpoint(self):
        Student.objects.create(
            roll_number='CS2026002',
            first_name='Grace',
            last_name='Hopper',
            email='grace@student.edu',
            phone_number='9876501234',
            date_of_birth=date(2003, 12, 9),
            gender='Female',
            address='456 Compiler Ave',
            admission_date=date(2024, 9, 1),
            course_name='B.Tech CS',
            percentage='96.00',
            student_status='Active',
            department=self.active_dept,
        )
        res = self.client.get(f'/api/departments/{self.active_dept.id}/students/')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data), 1)
        self.assertEqual(res.data[0]['roll_number'], 'CS2026002')

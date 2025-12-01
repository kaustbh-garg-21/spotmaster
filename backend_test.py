import requests
import sys
import json
from datetime import datetime, timezone, timedelta

class ParkingManagementTester:
    def __init__(self, base_url="https://spotmaster.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tenant_token = None
        self.staff_token = None
        self.tenant_id = None
        self.location_id = None
        self.customer_id = None
        self.booking_id = None
        self.log_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=30)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json() if response.content else {}
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"Response: {response.text}")
                self.failed_tests.append({
                    "test": name,
                    "expected": expected_status,
                    "actual": response.status_code,
                    "response": response.text
                })
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.failed_tests.append({
                "test": name,
                "error": str(e)
            })
            return False, {}

    def test_tenant_registration(self):
        """Test tenant registration"""
        tenant_data = {
            "name": f"Test Parking Corp {datetime.now().strftime('%H%M%S')}",
            "email": f"test_tenant_{datetime.now().strftime('%H%M%S')}@example.com",
            "password": "TestPass123!"
        }
        
        success, response = self.run_test(
            "Tenant Registration",
            "POST",
            "auth/tenant/register",
            200,
            data=tenant_data
        )
        
        if success and 'token' in response:
            self.tenant_token = response['token']
            self.tenant_id = response['id']
            print(f"✅ Tenant registered with ID: {self.tenant_id}")
            return True
        return False

    def test_tenant_login(self):
        """Test tenant login with existing credentials"""
        login_data = {
            "email": f"test_tenant_{datetime.now().strftime('%H%M%S')}@example.com",
            "password": "TestPass123!",
            "user_type": "tenant"
        }
        
        success, response = self.run_test(
            "Tenant Login",
            "POST", 
            "auth/login",
            200,
            data=login_data
        )
        return success

    def test_create_location(self):
        """Test creating a parking location"""
        location_data = {
            "name": f"Test Parking Lot {datetime.now().strftime('%H%M%S')}",
            "address": "123 Test Street",
            "city": "Test City",
            "country": "Test Country",
            "total_spaces": 500
        }
        
        success, response = self.run_test(
            "Create Location",
            "POST",
            "locations",
            200,
            data=location_data,
            token=self.tenant_token
        )
        
        if success and 'id' in response:
            self.location_id = response['id']
            print(f"✅ Location created with ID: {self.location_id}")
            return True
        return False

    def test_get_locations(self):
        """Test getting all locations"""
        success, response = self.run_test(
            "Get Locations",
            "GET",
            "locations",
            200,
            token=self.tenant_token
        )
        
        if success and isinstance(response, list):
            print(f"✅ Found {len(response)} locations")
            return True
        return False

    def test_create_staff_user(self):
        """Test creating a staff user"""
        user_data = {
            "tenant_id": self.tenant_id,
            "name": f"Test Staff {datetime.now().strftime('%H%M%S')}",
            "email": f"test_staff_{datetime.now().strftime('%H%M%S')}@example.com",
            "password": "StaffPass123!",
            "role": "staff"
        }
        
        success, response = self.run_test(
            "Create Staff User",
            "POST",
            "users",
            200,
            data=user_data,
            token=self.tenant_token
        )
        
        if success and 'id' in response:
            print(f"✅ Staff user created with ID: {response['id']}")
            return True
        return False

    def test_staff_login(self):
        """Test staff user login"""
        login_data = {
            "email": f"test_staff_{datetime.now().strftime('%H%M%S')}@example.com",
            "password": "StaffPass123!",
            "user_type": "user"
        }
        
        success, response = self.run_test(
            "Staff Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if success and 'token' in response:
            self.staff_token = response['token']
            return True
        return False

    def test_create_customer(self):
        """Test creating a customer"""
        customer_data = {
            "name": f"Test Customer {datetime.now().strftime('%H%M%S')}",
            "email": f"customer_{datetime.now().strftime('%H%M%S')}@example.com",
            "phone": "+1234567890"
        }
        
        success, response = self.run_test(
            "Create Customer",
            "POST",
            "customers",
            200,
            data=customer_data
        )
        
        if success and 'id' in response:
            self.customer_id = response['id']
            print(f"✅ Customer created with ID: {self.customer_id}")
            return True
        return False

    def test_create_booking(self):
        """Test creating a booking"""
        if not self.location_id or not self.customer_id:
            print("❌ Cannot test booking - missing location or customer")
            return False
            
        start_time = datetime.now(timezone.utc)
        end_time = start_time + timedelta(hours=2)
        
        booking_data = {
            "customer_id": self.customer_id,
            "location_id": self.location_id,
            "vehicle_number": "TEST123",
            "start_time": start_time.isoformat(),
            "end_time": end_time.isoformat(),
            "amount": 10.0
        }
        
        success, response = self.run_test(
            "Create Booking",
            "POST",
            "bookings",
            200,
            data=booking_data
        )
        
        if success and 'id' in response:
            self.booking_id = response['id']
            print(f"✅ Booking created with ID: {self.booking_id}")
            return True
        return False

    def test_entry_log(self):
        """Test logging vehicle entry"""
        if not self.location_id:
            print("❌ Cannot test entry log - missing location")
            return False
            
        # First get a space from the location
        success, spaces = self.run_test(
            "Get Location Spaces",
            "GET",
            f"locations/{self.location_id}/spaces",
            200,
            token=self.tenant_token
        )
        
        if not success or not spaces:
            print("❌ Cannot get spaces for entry log")
            return False
            
        space_id = spaces[0]['id']
        
        log_data = {
            "location_id": self.location_id,
            "space_id": space_id,
            "vehicle_number": "ENTRY123",
            "entry_time": datetime.now(timezone.utc).isoformat(),
            "amount": 5.0
        }
        
        success, response = self.run_test(
            "Log Entry",
            "POST",
            "logs/entry",
            200,
            data=log_data,
            token=self.tenant_token
        )
        
        if success and 'id' in response:
            self.log_id = response['id']
            print(f"✅ Entry logged with ID: {self.log_id}")
            return True
        return False

    def test_exit_log(self):
        """Test logging vehicle exit"""
        if not self.log_id:
            print("❌ Cannot test exit log - missing entry log")
            return False
            
        success, response = self.run_test(
            "Log Exit",
            "PUT",
            f"logs/{self.log_id}/exit?amount=15.0",
            200,
            token=self.tenant_token
        )
        return success

    def test_dashboard_stats(self):
        """Test getting dashboard statistics"""
        success, response = self.run_test(
            "Dashboard Stats",
            "GET",
            "dashboard/stats",
            200,
            token=self.tenant_token
        )
        
        if success and 'total_revenue' in response:
            print(f"✅ Dashboard stats: Revenue=${response.get('total_revenue', 0)}, Locations={response.get('total_locations', 0)}")
            return True
        return False

    def test_revenue_trend(self):
        """Test getting revenue trend"""
        success, response = self.run_test(
            "Revenue Trend",
            "GET",
            "dashboard/revenue-trend",
            200,
            token=self.tenant_token
        )
        
        if success and 'labels' in response and 'data' in response:
            print(f"✅ Revenue trend: {len(response['labels'])} days of data")
            return True
        return False

    def test_get_logs(self):
        """Test getting entry/exit logs"""
        success, response = self.run_test(
            "Get Logs",
            "GET",
            "logs",
            200,
            token=self.tenant_token
        )
        
        if success and isinstance(response, list):
            print(f"✅ Found {len(response)} log entries")
            return True
        return False

    def test_get_users(self):
        """Test getting users"""
        success, response = self.run_test(
            "Get Users",
            "GET",
            "users",
            200,
            token=self.tenant_token
        )
        
        if success and isinstance(response, list):
            print(f"✅ Found {len(response)} users")
            return True
        return False

    def test_public_locations(self):
        """Test public locations endpoint"""
        success, response = self.run_test(
            "Public Locations",
            "GET",
            "public/locations",
            200
        )
        
        if success and isinstance(response, list):
            print(f"✅ Found {len(response)} public locations")
            return True
        return False

    def test_location_availability(self):
        """Test location availability endpoint"""
        if not self.location_id:
            print("❌ Cannot test availability - missing location")
            return False
            
        success, response = self.run_test(
            "Location Availability",
            "GET",
            f"locations/{self.location_id}/availability",
            200
        )
        
        if success and 'total_spaces' in response:
            print(f"✅ Availability: {response.get('available_spaces', 0)}/{response.get('total_spaces', 0)} spaces")
            return True
        return False

def main():
    print("🚀 Starting Parking Management System Backend Tests")
    print("=" * 60)
    
    tester = ParkingManagementTester()
    
    # Run all tests in sequence
    test_sequence = [
        tester.test_tenant_registration,
        tester.test_create_location,
        tester.test_get_locations,
        tester.test_create_staff_user,
        tester.test_create_customer,
        tester.test_create_booking,
        tester.test_entry_log,
        tester.test_exit_log,
        tester.test_dashboard_stats,
        tester.test_revenue_trend,
        tester.test_get_logs,
        tester.test_get_users,
        tester.test_public_locations,
        tester.test_location_availability
    ]
    
    for test_func in test_sequence:
        try:
            test_func()
        except Exception as e:
            print(f"❌ Test {test_func.__name__} failed with exception: {str(e)}")
            tester.failed_tests.append({
                "test": test_func.__name__,
                "error": str(e)
            })
    
    # Print results
    print("\n" + "=" * 60)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.failed_tests:
        print(f"\n❌ Failed Tests ({len(tester.failed_tests)}):")
        for failure in tester.failed_tests:
            print(f"  - {failure.get('test', 'Unknown')}: {failure.get('error', failure.get('response', 'Unknown error'))}")
    
    success_rate = (tester.tests_passed / tester.tests_run * 100) if tester.tests_run > 0 else 0
    print(f"\n🎯 Success Rate: {success_rate:.1f}%")
    
    return 0 if success_rate >= 80 else 1

if __name__ == "__main__":
    sys.exit(main())
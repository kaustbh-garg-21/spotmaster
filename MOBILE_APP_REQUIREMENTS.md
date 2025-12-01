# Smart Parking Mobile App - Requirements Document
## For Emergent Mobile Agent

---

## Overview
Convert the existing Smart Parking web application into a native mobile app using Expo (React Native) for iOS and Android. The mobile app should connect to the existing FastAPI backend.

---

## Backend Information

**Backend URL:** Use environment variable from `.env`
**API Base:** `${BACKEND_URL}/api`

### Authentication
- JWT token-based authentication
- Store token in AsyncStorage
- Header format: `Authorization: Bearer {token}`

---

## App Structure

### Target Users: **CUSTOMERS ONLY**
This mobile app is for parking customers (not tenants/staff). Separate tenant/staff management stays on web.

---

## Screens & Features

### 1. **Splash Screen**
- App logo (Car icon with "SpotMaster")
- Brand colors: Cyan/Blue gradient background

### 2. **Authentication Screens**

#### 2.1 Login Screen
- **API:** `POST /api/auth/customer/login`
- **Fields:**
  - Email (email input)
  - Password (secure text)
- **Button:** "Sign In"
- **Link:** "Don't have account? Register"

**Request:**
```json
{
  "email": "customer@test.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "token": "jwt_token_here",
  "user_type": "customer",
  "id": "customer_id",
  "name": "Customer Name",
  "email": "customer@test.com"
}
```

#### 2.2 Registration Screen
- **API:** `POST /api/auth/customer/register`
- **Fields:**
  - Full Name
  - Email
  - Phone Number
  - Password
- **Button:** "Create Account"
- **Link:** "Already have account? Sign In"

**Request:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "phone": "+1234567890",
  "password": "secure123"
}
```

---

### 3. **Main App (After Login)**

#### 3.1 Home/Dashboard Screen
- **API:** `GET /api/customers/me` (get customer info)
- **API:** `GET /api/public/locations` (get all parking locations)

**Display:**
- Welcome message with customer name
- List of available parking locations with:
  - Location name
  - Address
  - City, Country
  - Available spaces (green badge)
  - Occupied spaces (red badge)
  - Total spaces
  - "View Map" button
  - "Book Now" button

**Pull to refresh:** Reload locations and availability

---

#### 3.2 My Vehicles Screen
- **API:** `GET /api/vehicles` (list customer vehicles)
- **API:** `POST /api/vehicles` (add vehicle)

**Display:**
- List of registered vehicles showing:
  - License plate (large)
  - Make & Model
  - Color
  - RFID Tag (monospace font)
  - Edit/Delete buttons

**Add Vehicle Form:**
- License Plate (required)
- RFID Tag (required)
- Make (optional)
- Model (optional)
- Color (optional)

**Request:**
```json
{
  "license_plate": "ABC123",
  "rfid_tag": "RFID001",
  "make": "Toyota",
  "model": "Camry",
  "color": "Blue"
}
```

---

#### 3.3 RFID Scan Screen
- **API:** `POST /api/rfid/scan`
- **Camera Feature:** Use native camera to scan RFID (if possible) or manual entry

**Form:**
- Select Vehicle (dropdown)
- Select Location (dropdown)
- Scan Type: Entry / Exit (toggle buttons)
- "Simulate Scan" button

**Request:**
```json
{
  "rfid_tag": "RFID001",
  "location_id": "location_uuid",
  "scan_type": "entry"
}
```

**Success Response (Entry):**
```json
{
  "success": true,
  "message": "Welcome! Parking space assigned.",
  "space_assigned": {
    "space_id": "space_uuid",
    "space_number": 125,
    "floor": 2,
    "zone": "B",
    "location": "Floor 2, Zone B, Spot 125",
    "x": 250.0,
    "y": 200.0
  },
  "navigation": {
    "directions": "Proceed to Floor 2, Zone B. Your parking spot is 125.",
    "distance": 45.5
  }
}
```

**Display on Success:**
- Success checkmark animation
- Assigned space number (LARGE)
- Floor and Zone
- Navigation directions
- Distance from entrance
- "View on Map" button

---

#### 3.4 Parking Map Screen
- **API:** `GET /api/parking/map/{location_id}`
- **Parameter:** location_id (from selected location)

**Display:**
- Floor selector (tabs: Floor 1, Floor 2, etc.)
- Zone sections (A, B, C, D)
- Grid of parking spaces with colors:
  - **Green:** Available
  - **Red:** Occupied
  - **Yellow:** Reserved
  - **Blue with border:** Your car (highlight)
- Legend showing color meanings
- Real-time updates (refresh every 5 seconds)

**Space tap:** Show space number and status

---

#### 3.5 Find My Car Screen
- **API:** `GET /api/parking/my-car/{location_id}`

**Display:**
- Location selector
- If car found:
  - Large car icon
  - Space number (bold, large)
  - Floor and Zone
  - "Parked since" time
  - Distance from entrance
  - Directions to car
  - "View on Map" button with car highlighted
- If not found:
  - "No active parking" message
  - "Scan Entry" button

**Response:**
```json
{
  "found": true,
  "space_number": 125,
  "floor": 2,
  "zone": "B",
  "location": "Floor 2, Zone B, Spot 125",
  "coordinates": {"x": 250.0, "y": 200.0},
  "directions": "Your car is parked on Floor 2, Zone B, Spot 125",
  "distance_from_entrance": 45.5,
  "vehicle_number": "ABC123",
  "parked_since": "2024-12-01T10:30:00Z"
}
```

---

#### 3.6 Booking Screen
- **API:** `GET /api/public/locations/{location_id}/availability`
- **API:** `POST /api/bookings`

**Form:**
- Select Location (dropdown)
- Vehicle Number (from registered vehicles)
- Start Date & Time (datetime picker)
- End Date & Time (datetime picker)
- Show calculated amount (auto-calculate: $5/hour)
- Show available spaces count
- "Confirm Booking" button

**Request:**
```json
{
  "customer_id": "customer_id_from_token",
  "location_id": "location_uuid",
  "vehicle_number": "ABC123",
  "start_time": "2024-12-05T10:00:00Z",
  "end_time": "2024-12-05T18:00:00Z",
  "amount": 40.00
}
```

---

#### 3.7 My Bookings Screen
- **API:** `GET /api/bookings/customer/{customer_id}`

**Display:**
- List of bookings (active and past)
- Each booking shows:
  - Location name
  - Date and time
  - Duration
  - Amount
  - Status badge (Active/Completed/Cancelled)
  - Space number (if assigned)

---

#### 3.8 Profile Screen
- Display customer info
- Edit profile option
- Change password
- Notification settings
- Logout button

---

## Bottom Navigation

**5 Tabs:**
1. **Home** (Locations list) - Icon: Home
2. **My Vehicles** - Icon: Car
3. **Scan** (RFID) - Icon: Camera/QR
4. **Find Car** - Icon: Search/Navigation
5. **Profile** - Icon: User

---

## Design Guidelines

### Colors
- **Primary:** Cyan (#0891b2)
- **Primary Dark:** (#0e7490)
- **Secondary:** Blue (#3b82f6)
- **Success:** Green (#22c55e)
- **Error:** Red (#ef4444)
- **Warning:** Yellow (#eab308)
- **Background:** Light gray (#f3f4f6)
- **Card Background:** White (#ffffff)

### Typography
- **Headings:** Space Grotesk (Bold)
- **Body:** Inter (Regular)
- **Monospace:** (For RFID tags, space numbers)

### Components
- Use native components (TouchableOpacity, ScrollView, FlatList)
- Add pull-to-refresh on all lists
- Loading states with spinners
- Error handling with toast/snackbar
- Success animations

---

## Features to Implement

### Must Have:
✅ Customer authentication (login/register)
✅ Vehicle management (add/view/edit)
✅ RFID scan simulation (entry/exit)
✅ View parking locations
✅ Real-time availability display
✅ Parking map visualization
✅ Find my car feature
✅ Booking system
✅ My bookings history

### Nice to Have:
- Push notifications for parking reminders
- QR code scanning for RFID tags
- GPS navigation to parking location
- Payment integration
- Dark mode support
- Offline mode (cache data)

---

## API Endpoints Summary

### Authentication
- `POST /api/auth/customer/register` - Register customer
- `POST /api/auth/customer/login` - Login customer
- `GET /api/customers/me` - Get current customer

### Vehicles
- `GET /api/vehicles` - List customer vehicles
- `POST /api/vehicles` - Add new vehicle

### RFID
- `POST /api/rfid/scan` - Scan entry/exit

### Parking
- `GET /api/public/locations` - List all locations
- `GET /api/public/locations/{id}/availability` - Check availability
- `GET /api/parking/map/{location_id}` - Get parking map
- `GET /api/parking/my-car/{location_id}` - Find my car

### Bookings
- `POST /api/bookings` - Create booking
- `GET /api/bookings/customer/{customer_id}` - My bookings

---

## Environment Variables

Create `.env` file:
```
BACKEND_URL=https://spotmaster.preview.emergentagent.com
API_BASE_URL=${BACKEND_URL}/api
```

---

## Testing Credentials

**Customer Account:**
- Email: `customer@test.com`
- Password: `customer123`
- Has vehicle: TEST123 (Tesla Model 3)
- RFID Tag: RFID-TEST-001

---

## Notes for Mobile Agent

1. **Backend is already built** - Just consume the APIs
2. **Use AsyncStorage** for token persistence
3. **Implement JWT interceptor** for authenticated requests
4. **Add loading states** for all API calls
5. **Handle errors gracefully** with user-friendly messages
6. **Use FlatList** for efficient list rendering
7. **Implement pull-to-refresh** on all data screens
8. **Add navigation** using React Navigation
9. **Test on both iOS and Android**
10. **Follow Expo best practices**

---

## Priority Implementation Order

1. Authentication (Login/Register)
2. Home screen (Locations list)
3. My Vehicles
4. RFID Scan
5. Parking Map
6. Find My Car
7. Bookings
8. Profile

---

## Additional Resources

- Backend API is RESTful with JSON responses
- All dates are in ISO 8601 format (UTC)
- IDs are UUIDs (string format)
- Distance measurements in meters
- Amounts in USD (float, 2 decimals)

---

**This document contains everything needed to build the mobile app matching the web version!**

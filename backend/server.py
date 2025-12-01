from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
from passlib.context import CryptContext
import math

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = "HS256"
security = HTTPBearer()

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# ============ MODELS ============

class TenantCreate(BaseModel):
    name: str
    email: EmailStr
    password: str

class Tenant(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    email: str
    created_at: str

class UserCreate(BaseModel):
    tenant_id: str
    email: EmailStr
    password: str
    name: str
    role: str = "staff"  # admin, manager, staff

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    tenant_id: str
    email: str
    name: str
    role: str
    created_at: str

class CustomerRegister(BaseModel):
    name: str
    email: EmailStr
    password: str
    phone: str

class CustomerLogin(BaseModel):
    email: EmailStr
    password: str

class CustomerResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    email: str
    phone: str
    created_at: str

class VehicleCreate(BaseModel):
    license_plate: str
    rfid_tag: str
    make: Optional[str] = None
    model: Optional[str] = None
    color: Optional[str] = None

class Vehicle(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    customer_id: str
    license_plate: str
    rfid_tag: str
    make: Optional[str] = None
    model: Optional[str] = None
    color: Optional[str] = None
    created_at: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str
    user_type: str = "tenant"  # tenant or user

class LoginResponse(BaseModel):
    token: str
    user_type: str
    id: str
    name: str
    email: str
    tenant_id: Optional[str] = None

class ParkingLocationCreate(BaseModel):
    name: str
    address: str
    city: str
    country: str
    total_spaces: int = 500
    floors: int = 1
    zones_per_floor: int = 4

class ParkingLocation(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    tenant_id: str
    name: str
    address: str
    city: str
    country: str
    total_spaces: int
    occupied_spaces: int = 0
    floors: int = 1
    zones_per_floor: int = 4
    created_at: str

class ParkingSpaceUpdate(BaseModel):
    floor: Optional[int] = None
    zone: Optional[str] = None
    x_coordinate: Optional[float] = None
    y_coordinate: Optional[float] = None

class ParkingSpace(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    location_id: str
    space_number: int
    floor: int = 1
    zone: str = "A"
    x_coordinate: float = 0.0
    y_coordinate: float = 0.0
    is_occupied: bool = False
    vehicle_number: Optional[str] = None
    customer_id: Optional[str] = None
    status: str = "available"  # available, occupied, reserved, maintenance

class RFIDScanRequest(BaseModel):
    rfid_tag: str
    location_id: str
    scan_type: str = "entry"  # entry or exit

class RFIDScanResponse(BaseModel):
    success: bool
    message: str
    space_assigned: Optional[dict] = None
    navigation: Optional[dict] = None

class CustomerCreate(BaseModel):
    name: str
    email: EmailStr
    phone: str

class Customer(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    email: str
    phone: str
    created_at: str

class BookingCreate(BaseModel):
    customer_id: str
    location_id: str
    vehicle_number: str
    start_time: str
    end_time: str
    amount: float

class Booking(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    customer_id: str
    location_id: str
    space_id: Optional[str] = None
    vehicle_number: str
    start_time: str
    end_time: str
    amount: float
    status: str = "active"  # active, completed, cancelled
    created_at: str

class EntryExitLogCreate(BaseModel):
    location_id: str
    space_id: str
    vehicle_number: str
    entry_time: str
    amount: float = 0

class EntryExitLog(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    location_id: str
    space_id: str
    vehicle_number: str
    customer_id: Optional[str] = None
    entry_time: str
    exit_time: Optional[str] = None
    duration: Optional[int] = None  # in minutes
    amount: float
    created_at: str

class DashboardStats(BaseModel):
    total_revenue: float
    total_cars_today: int
    total_locations: int
    total_spaces: int
    occupied_spaces: int
    available_spaces: int
    occupancy_rate: float
    revenue_today: float
    revenue_this_month: float

class IoTDeviceUpdate(BaseModel):
    location_id: str
    space_number: int
    is_occupied: bool
    vehicle_number: Optional[str] = None

# ============ HELPER FUNCTIONS ============

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_jwt_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(days=7)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_jwt_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    payload = decode_jwt_token(token)
    return payload

def calculate_distance(x1: float, y1: float, x2: float, y2: float) -> float:
    """Calculate Euclidean distance between two points"""
    return math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2)

def get_zone_name(zone_number: int) -> str:
    """Convert zone number to letter (0->A, 1->B, etc.)"""
    return chr(65 + zone_number)

# ============ AUTH ROUTES ============

@api_router.post("/auth/tenant/register", response_model=LoginResponse)
async def register_tenant(tenant_data: TenantCreate):
    # Check if tenant exists
    existing = await db.tenants.find_one({"email": tenant_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    tenant = {
        "id": str(uuid.uuid4()),
        "name": tenant_data.name,
        "email": tenant_data.email,
        "password_hash": hash_password(tenant_data.password),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.tenants.insert_one(tenant)
    
    token = create_jwt_token({"id": tenant["id"], "email": tenant["email"], "type": "tenant"})
    
    return LoginResponse(
        token=token,
        user_type="tenant",
        id=tenant["id"],
        name=tenant["name"],
        email=tenant["email"]
    )

@api_router.post("/auth/login", response_model=LoginResponse)
async def login(login_data: LoginRequest):
    if login_data.user_type == "tenant":
        user = await db.tenants.find_one({"email": login_data.email})
        if not user or not verify_password(login_data.password, user["password_hash"]):
            raise HTTPException(status_code=401, detail="Invalid credentials")
        
        token = create_jwt_token({"id": user["id"], "email": user["email"], "type": "tenant"})
        return LoginResponse(
            token=token,
            user_type="tenant",
            id=user["id"],
            name=user["name"],
            email=user["email"]
        )
    else:
        user = await db.users.find_one({"email": login_data.email})
        if not user or not verify_password(login_data.password, user["password_hash"]):
            raise HTTPException(status_code=401, detail="Invalid credentials")
        
        token = create_jwt_token({"id": user["id"], "email": user["email"], "type": "user", "tenant_id": user["tenant_id"]})
        return LoginResponse(
            token=token,
            user_type="user",
            id=user["id"],
            name=user["name"],
            email=user["email"],
            tenant_id=user["tenant_id"]
        )

# ============ CUSTOMER AUTH ROUTES ============

@api_router.post("/auth/customer/register", response_model=LoginResponse)
async def register_customer(customer_data: CustomerRegister):
    # Check if customer exists
    existing = await db.customers.find_one({"email": customer_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    customer = {
        "id": str(uuid.uuid4()),
        "name": customer_data.name,
        "email": customer_data.email,
        "phone": customer_data.phone,
        "password_hash": hash_password(customer_data.password),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.customers.insert_one(customer)
    
    token = create_jwt_token({"id": customer["id"], "email": customer["email"], "type": "customer"})
    
    return LoginResponse(
        token=token,
        user_type="customer",
        id=customer["id"],
        name=customer["name"],
        email=customer["email"]
    )

@api_router.post("/auth/customer/login", response_model=LoginResponse)
async def customer_login(login_data: CustomerLogin):
    customer = await db.customers.find_one({"email": login_data.email})
    if not customer or not verify_password(login_data.password, customer["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_jwt_token({"id": customer["id"], "email": customer["email"], "type": "customer"})
    return LoginResponse(
        token=token,
        user_type="customer",
        id=customer["id"],
        name=customer["name"],
        email=customer["email"]
    )

@api_router.get("/customers/me", response_model=CustomerResponse)
async def get_current_customer(current_user: dict = Depends(get_current_user)):
    if current_user.get("type") != "customer":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    customer = await db.customers.find_one({"id": current_user["id"]}, {"_id": 0, "password_hash": 0})
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

# ============ VEHICLE MANAGEMENT ROUTES ============

@api_router.post("/vehicles", response_model=Vehicle)
async def create_vehicle(vehicle_data: VehicleCreate, current_user: dict = Depends(get_current_user)):
    if current_user.get("type") != "customer":
        raise HTTPException(status_code=403, detail="Only customers can register vehicles")
    
    # Check if RFID tag already exists
    existing = await db.vehicles.find_one({"rfid_tag": vehicle_data.rfid_tag})
    if existing:
        raise HTTPException(status_code=400, detail="RFID tag already registered")
    
    vehicle = {
        "id": str(uuid.uuid4()),
        "customer_id": current_user["id"],
        "license_plate": vehicle_data.license_plate,
        "rfid_tag": vehicle_data.rfid_tag,
        "make": vehicle_data.make,
        "model": vehicle_data.model,
        "color": vehicle_data.color,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.vehicles.insert_one(vehicle)
    return vehicle

@api_router.get("/vehicles", response_model=List[Vehicle])
async def get_my_vehicles(current_user: dict = Depends(get_current_user)):
    if current_user.get("type") != "customer":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    vehicles = await db.vehicles.find({"customer_id": current_user["id"]}, {"_id": 0}).to_list(1000)
    return vehicles

# ============ RFID SCANNING ROUTES ============

@api_router.post("/rfid/scan", response_model=RFIDScanResponse)
async def rfid_scan(scan_data: RFIDScanRequest):
    """Handle RFID scan at entry or exit"""
    # Find vehicle by RFID tag
    vehicle = await db.vehicles.find_one({"rfid_tag": scan_data.rfid_tag})
    if not vehicle:
        return RFIDScanResponse(
            success=False,
            message="RFID tag not registered. Please register your vehicle first."
        )
    
    customer = await db.customers.find_one({"id": vehicle["customer_id"]})
    location = await db.parking_locations.find_one({"id": scan_data.location_id})
    
    if not location:
        return RFIDScanResponse(success=False, message="Invalid location")
    
    if scan_data.scan_type == "entry":
        # Check if vehicle already has an active entry
        active_log = await db.entry_exit_logs.find_one({
            "vehicle_number": vehicle["license_plate"],
            "location_id": scan_data.location_id,
            "exit_time": None
        })
        
        if active_log:
            # Get space info
            space = await db.parking_spaces.find_one({"id": active_log["space_id"]}, {"_id": 0})
            return RFIDScanResponse(
                success=True,
                message=f"Welcome back! Your vehicle is already parked.",
                space_assigned={
                    "space_number": space["space_number"],
                    "floor": space["floor"],
                    "zone": space["zone"],
                    "location": f"Floor {space['floor']}, Zone {space['zone']}, Spot {space['space_number']}"
                }
            )
        
        # Find nearest available space
        available_spaces = await db.parking_spaces.find({
            "location_id": scan_data.location_id,
            "status": "available",
            "is_occupied": False
        }, {"_id": 0}).to_list(1000)
        
        if not available_spaces:
            return RFIDScanResponse(
                success=False,
                message="No available parking spaces at this location"
            )
        
        # Assign nearest space (assuming entry point is at 0,0)
        nearest_space = min(available_spaces, key=lambda s: calculate_distance(0, 0, s["x_coordinate"], s["y_coordinate"]))
        
        # Update space status
        await db.parking_spaces.update_one(
            {"id": nearest_space["id"]},
            {"$set": {
                "is_occupied": True,
                "vehicle_number": vehicle["license_plate"],
                "customer_id": vehicle["customer_id"],
                "status": "occupied"
            }}
        )
        
        # Update location occupied count
        await db.parking_locations.update_one(
            {"id": scan_data.location_id},
            {"$inc": {"occupied_spaces": 1}}
        )
        
        # Create entry log
        entry_log = {
            "id": str(uuid.uuid4()),
            "location_id": scan_data.location_id,
            "space_id": nearest_space["id"],
            "vehicle_number": vehicle["license_plate"],
            "customer_id": vehicle["customer_id"],
            "entry_time": datetime.now(timezone.utc).isoformat(),
            "exit_time": None,
            "duration": None,
            "amount": 0,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.entry_exit_logs.insert_one(entry_log)
        
        # Generate navigation instructions
        directions = f"Proceed to Floor {nearest_space['floor']}, Zone {nearest_space['zone']}. Your parking spot number is {nearest_space['space_number']}."
        
        return RFIDScanResponse(
            success=True,
            message=f"Welcome {customer['name']}! Parking space assigned.",
            space_assigned={
                "space_id": nearest_space["id"],
                "space_number": nearest_space["space_number"],
                "floor": nearest_space["floor"],
                "zone": nearest_space["zone"],
                "location": f"Floor {nearest_space['floor']}, Zone {nearest_space['zone']}, Spot {nearest_space['space_number']}",
                "x": nearest_space["x_coordinate"],
                "y": nearest_space["y_coordinate"]
            },
            navigation={
                "directions": directions,
                "distance": round(calculate_distance(0, 0, nearest_space["x_coordinate"], nearest_space["y_coordinate"]), 2)
            }
        )
    
    else:  # exit
        # Find active entry log
        active_log = await db.entry_exit_logs.find_one({
            "vehicle_number": vehicle["license_plate"],
            "location_id": scan_data.location_id,
            "exit_time": None
        })
        
        if not active_log:
            return RFIDScanResponse(
                success=False,
                message="No active parking session found"
            )
        
        # Calculate duration and amount
        entry_time = datetime.fromisoformat(active_log["entry_time"])
        exit_time = datetime.now(timezone.utc)
        duration = int((exit_time - entry_time).total_seconds() / 60)
        amount = max(5, duration * 0.1)  # $5 minimum or $0.1 per minute
        
        # Update log
        await db.entry_exit_logs.update_one(
            {"id": active_log["id"]},
            {"$set": {
                "exit_time": exit_time.isoformat(),
                "duration": duration,
                "amount": round(amount, 2)
            }}
        )
        
        # Update space status
        await db.parking_spaces.update_one(
            {"id": active_log["space_id"]},
            {"$set": {
                "is_occupied": False,
                "vehicle_number": None,
                "customer_id": None,
                "status": "available"
            }}
        )
        
        # Update location occupied count
        await db.parking_locations.update_one(
            {"id": scan_data.location_id},
            {"$inc": {"occupied_spaces": -1}}
        )
        
        return RFIDScanResponse(
            success=True,
            message=f"Thank you {customer['name']}! Total: ${round(amount, 2)} for {duration} minutes",
            navigation={
                "duration_minutes": duration,
                "amount": round(amount, 2)
            }
        )

# ============ FIND MY CAR ROUTE ============

@api_router.get("/parking/my-car/{location_id}")
async def find_my_car(location_id: str, current_user: dict = Depends(get_current_user)):
    """Find where customer's car is parked"""
    if current_user.get("type") != "customer":
        raise HTTPException(status_code=403, detail="Only customers can use this feature")
    
    # Find active parking session
    active_log = await db.entry_exit_logs.find_one({
        "customer_id": current_user["id"],
        "location_id": location_id,
        "exit_time": None
    })
    
    if not active_log:
        raise HTTPException(status_code=404, detail="No active parking session found at this location")
    
    # Get space details
    space = await db.parking_spaces.find_one({"id": active_log["space_id"]}, {"_id": 0})
    
    if not space:
        raise HTTPException(status_code=404, detail="Parking space not found")
    
    # Calculate route from entry (0,0) to car
    distance = calculate_distance(0, 0, space["x_coordinate"], space["y_coordinate"])
    
    return {
        "found": True,
        "space_number": space["space_number"],
        "floor": space["floor"],
        "zone": space["zone"],
        "location": f"Floor {space['floor']}, Zone {space['zone']}, Spot {space['space_number']}",
        "coordinates": {
            "x": space["x_coordinate"],
            "y": space["y_coordinate"]
        },
        "directions": f"Your car is parked on Floor {space['floor']}, Zone {space['zone']}, Spot {space['space_number']}",
        "distance_from_entrance": round(distance, 2),
        "vehicle_number": active_log["vehicle_number"],
        "parked_since": active_log["entry_time"]
    }

# ============ PARKING MAP ROUTE ============

@api_router.get("/parking/map/{location_id}")
async def get_parking_map(location_id: str, current_user: dict = Depends(get_current_user)):
    """Get visual parking map with all spaces"""
    location = await db.parking_locations.find_one({"id": location_id}, {"_id": 0})
    if not location:
        raise HTTPException(status_code=404, detail="Location not found")
    
    spaces = await db.parking_spaces.find({"location_id": location_id}, {"_id": 0}).to_list(10000)
    
    # Group by floor and zone
    map_data = {}
    for space in spaces:
        floor = space["floor"]
        zone = space["zone"]
        
        if floor not in map_data:
            map_data[floor] = {}
        if zone not in map_data[floor]:
            map_data[floor][zone] = []
        
        # Check if this is customer's car
        is_my_car = False
        if current_user.get("type") == "customer" and space.get("customer_id") == current_user["id"]:
            is_my_car = True
        
        map_data[floor][zone].append({
            "space_number": space["space_number"],
            "status": space["status"],
            "is_occupied": space["is_occupied"],
            "x": space["x_coordinate"],
            "y": space["y_coordinate"],
            "is_my_car": is_my_car
        })
    
    return {
        "location": location,
        "map": map_data,
        "total_spaces": len(spaces),
        "occupied": sum(1 for s in spaces if s["is_occupied"]),
        "available": sum(1 for s in spaces if not s["is_occupied"])
    }

# ============ TENANT ROUTES ============

@api_router.get("/tenants/me", response_model=Tenant)
async def get_current_tenant(current_user: dict = Depends(get_current_user)):
    if current_user.get("type") != "tenant":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    tenant = await db.tenants.find_one({"id": current_user["id"]}, {"_id": 0, "password_hash": 0})
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return tenant

# ============ USER MANAGEMENT ROUTES ============

@api_router.post("/users", response_model=User)
async def create_user(user_data: UserCreate, current_user: dict = Depends(get_current_user)):
    if current_user.get("type") != "tenant":
        raise HTTPException(status_code=403, detail="Only tenants can create users")
    
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user = {
        "id": str(uuid.uuid4()),
        "tenant_id": user_data.tenant_id,
        "email": user_data.email,
        "password_hash": hash_password(user_data.password),
        "name": user_data.name,
        "role": user_data.role,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user)
    user.pop("password_hash")
    return user

@api_router.get("/users", response_model=List[User])
async def get_users(current_user: dict = Depends(get_current_user)):
    if current_user.get("type") == "tenant":
        tenant_id = current_user["id"]
    else:
        tenant_id = current_user.get("tenant_id")
    
    users = await db.users.find({"tenant_id": tenant_id}, {"_id": 0, "password_hash": 0}).to_list(1000)
    return users

# ============ PARKING LOCATION ROUTES ============

@api_router.post("/locations", response_model=ParkingLocation)
async def create_location(location_data: ParkingLocationCreate, current_user: dict = Depends(get_current_user)):
    if current_user.get("type") == "tenant":
        tenant_id = current_user["id"]
    else:
        tenant_id = current_user.get("tenant_id")
    
    location = {
        "id": str(uuid.uuid4()),
        "tenant_id": tenant_id,
        "name": location_data.name,
        "address": location_data.address,
        "city": location_data.city,
        "country": location_data.country,
        "total_spaces": location_data.total_spaces,
        "occupied_spaces": 0,
        "floors": location_data.floors,
        "zones_per_floor": location_data.zones_per_floor,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.parking_locations.insert_one(location)
    
    # Initialize parking spaces with floor and zone layout
    spaces = []
    spaces_per_zone = location_data.total_spaces // (location_data.floors * location_data.zones_per_floor)
    space_number = 1
    
    for floor in range(1, location_data.floors + 1):
        for zone_num in range(location_data.zones_per_floor):
            zone = get_zone_name(zone_num)
            for i in range(spaces_per_zone):
                # Create a grid layout for coordinates
                row = i // 10
                col = i % 10
                x = zone_num * 50 + col * 5
                y = floor * 50 + row * 5
                
                space = {
                    "id": str(uuid.uuid4()),
                    "location_id": location["id"],
                    "space_number": space_number,
                    "floor": floor,
                    "zone": zone,
                    "x_coordinate": float(x),
                    "y_coordinate": float(y),
                    "is_occupied": False,
                    "vehicle_number": None,
                    "customer_id": None,
                    "status": "available"
                }
                spaces.append(space)
                space_number += 1
    
    # Add remaining spaces to first zone if any
    remaining = location_data.total_spaces - len(spaces)
    for i in range(remaining):
        row = (spaces_per_zone + i) // 10
        col = (spaces_per_zone + i) % 10
        space = {
            "id": str(uuid.uuid4()),
            "location_id": location["id"],
            "space_number": space_number,
            "floor": 1,
            "zone": "A",
            "x_coordinate": float(col * 5),
            "y_coordinate": float(row * 5),
            "is_occupied": False,
            "vehicle_number": None,
            "customer_id": None,
            "status": "available"
        }
        spaces.append(space)
        space_number += 1
    
    if spaces:
        await db.parking_spaces.insert_many(spaces)
    
    return location

@api_router.get("/locations", response_model=List[ParkingLocation])
async def get_locations(current_user: dict = Depends(get_current_user)):
    if current_user.get("type") == "tenant":
        tenant_id = current_user["id"]
    else:
        tenant_id = current_user.get("tenant_id")
    
    locations = await db.parking_locations.find({"tenant_id": tenant_id}, {"_id": 0}).to_list(1000)
    return locations

@api_router.get("/locations/{location_id}", response_model=ParkingLocation)
async def get_location(location_id: str, current_user: dict = Depends(get_current_user)):
    location = await db.parking_locations.find_one({"id": location_id}, {"_id": 0})
    if not location:
        raise HTTPException(status_code=404, detail="Location not found")
    return location

@api_router.put("/spaces/{space_id}/coordinates")
async def update_space_coordinates(space_id: str, update: ParkingSpaceUpdate, current_user: dict = Depends(get_current_user)):
    """Update space coordinates from blueprint scanning"""
    if current_user.get("type") not in ["tenant", "user"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    
    if not update_data:
        raise HTTPException(status_code=400, detail="No update data provided")
    
    result = await db.parking_spaces.update_one({"id": space_id}, {"$set": update_data})
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Space not found")
    
    return {"message": "Space updated successfully"}

# ============ PARKING SPACE ROUTES ============

@api_router.get("/locations/{location_id}/spaces", response_model=List[ParkingSpace])
async def get_location_spaces(location_id: str, current_user: dict = Depends(get_current_user)):
    spaces = await db.parking_spaces.find({"location_id": location_id}, {"_id": 0}).to_list(10000)
    return spaces

@api_router.get("/locations/{location_id}/availability")
async def get_location_availability(location_id: str):
    total = await db.parking_spaces.count_documents({"location_id": location_id})
    occupied = await db.parking_spaces.count_documents({"location_id": location_id, "is_occupied": True})
    available = total - occupied
    
    return {
        "location_id": location_id,
        "total_spaces": total,
        "occupied_spaces": occupied,
        "available_spaces": available,
        "occupancy_rate": round((occupied / total * 100) if total > 0 else 0, 2)
    }

# ============ CUSTOMER ROUTES ============

@api_router.post("/customers", response_model=Customer)
async def create_customer(customer_data: CustomerCreate):
    existing = await db.customers.find_one({"email": customer_data.email})
    if existing:
        return existing
    
    customer = {
        "id": str(uuid.uuid4()),
        "name": customer_data.name,
        "email": customer_data.email,
        "phone": customer_data.phone,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.customers.insert_one(customer)
    return customer

@api_router.get("/customers", response_model=List[Customer])
async def get_customers(current_user: dict = Depends(get_current_user)):
    customers = await db.customers.find({}, {"_id": 0, "password_hash": 0}).to_list(1000)
    return customers

# ============ BOOKING ROUTES ============

@api_router.post("/bookings", response_model=Booking)
async def create_booking(booking_data: BookingCreate):
    space = await db.parking_spaces.find_one({
        "location_id": booking_data.location_id,
        "is_occupied": False,
        "status": "available"
    })
    
    if not space:
        raise HTTPException(status_code=400, detail="No available spaces")
    
    booking = {
        "id": str(uuid.uuid4()),
        "customer_id": booking_data.customer_id,
        "location_id": booking_data.location_id,
        "space_id": space["id"],
        "vehicle_number": booking_data.vehicle_number,
        "start_time": booking_data.start_time,
        "end_time": booking_data.end_time,
        "amount": booking_data.amount,
        "status": "active",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.bookings.insert_one(booking)
    
    await db.parking_spaces.update_one(
        {"id": space["id"]},
        {"$set": {"status": "reserved", "vehicle_number": booking_data.vehicle_number}}
    )
    
    return booking

@api_router.get("/bookings", response_model=List[Booking])
async def get_bookings(current_user: dict = Depends(get_current_user)):
    bookings = await db.bookings.find({}, {"_id": 0}).to_list(1000)
    return bookings

@api_router.get("/bookings/customer/{customer_id}", response_model=List[Booking])
async def get_customer_bookings(customer_id: str):
    bookings = await db.bookings.find({"customer_id": customer_id}, {"_id": 0}).to_list(1000)
    return bookings

# ============ ENTRY/EXIT LOG ROUTES ============

@api_router.post("/logs/entry", response_model=EntryExitLog)
async def log_entry(log_data: EntryExitLogCreate, current_user: dict = Depends(get_current_user)):
    log = {
        "id": str(uuid.uuid4()),
        "location_id": log_data.location_id,
        "space_id": log_data.space_id,
        "vehicle_number": log_data.vehicle_number,
        "entry_time": log_data.entry_time,
        "exit_time": None,
        "duration": None,
        "amount": log_data.amount,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.entry_exit_logs.insert_one(log)
    
    await db.parking_spaces.update_one(
        {"id": log_data.space_id},
        {"$set": {"is_occupied": True, "vehicle_number": log_data.vehicle_number, "status": "occupied"}}
    )
    
    await db.parking_locations.update_one(
        {"id": log_data.location_id},
        {"$inc": {"occupied_spaces": 1}}
    )
    
    return log

@api_router.put("/logs/{log_id}/exit")
async def log_exit(log_id: str, amount: float, current_user: dict = Depends(get_current_user)):
    log = await db.entry_exit_logs.find_one({"id": log_id})
    if not log:
        raise HTTPException(status_code=404, detail="Log not found")
    
    exit_time = datetime.now(timezone.utc).isoformat()
    entry_time = datetime.fromisoformat(log["entry_time"])
    exit_time_dt = datetime.fromisoformat(exit_time)
    duration = int((exit_time_dt - entry_time).total_seconds() / 60)
    
    await db.entry_exit_logs.update_one(
        {"id": log_id},
        {"$set": {"exit_time": exit_time, "duration": duration, "amount": amount}}
    )
    
    await db.parking_spaces.update_one(
        {"id": log["space_id"]},
        {"$set": {"is_occupied": False, "vehicle_number": None, "status": "available"}}
    )
    
    await db.parking_locations.update_one(
        {"id": log["location_id"]},
        {"$inc": {"occupied_spaces": -1}}
    )
    
    return {"message": "Exit logged successfully", "duration_minutes": duration, "amount": amount}

@api_router.get("/logs", response_model=List[EntryExitLog])
async def get_logs(current_user: dict = Depends(get_current_user)):
    if current_user.get("type") == "tenant":
        tenant_id = current_user["id"]
    else:
        tenant_id = current_user.get("tenant_id")
    
    locations = await db.parking_locations.find({"tenant_id": tenant_id}, {"id": 1, "_id": 0}).to_list(1000)
    location_ids = [loc["id"] for loc in locations]
    
    logs = await db.entry_exit_logs.find({"location_id": {"$in": location_ids}}, {"_id": 0}).to_list(1000)
    return logs

# ============ DASHBOARD/ANALYTICS ROUTES ============

@api_router.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    if current_user.get("type") == "tenant":
        tenant_id = current_user["id"]
    else:
        tenant_id = current_user.get("tenant_id")
    
    locations = await db.parking_locations.find({"tenant_id": tenant_id}, {"_id": 0}).to_list(1000)
    location_ids = [loc["id"] for loc in locations]
    
    total_locations = len(locations)
    total_spaces = sum(loc["total_spaces"] for loc in locations)
    occupied_spaces = sum(loc.get("occupied_spaces", 0) for loc in locations)
    available_spaces = total_spaces - occupied_spaces
    occupancy_rate = round((occupied_spaces / total_spaces * 100) if total_spaces > 0 else 0, 2)
    
    all_logs = await db.entry_exit_logs.find({"location_id": {"$in": location_ids}}, {"_id": 0}).to_list(10000)
    total_revenue = sum(log.get("amount", 0) for log in all_logs if log.get("exit_time"))
    
    today = datetime.now(timezone.utc).date().isoformat()
    today_logs = [log for log in all_logs if log.get("entry_time", "").startswith(today)]
    total_cars_today = len(today_logs)
    revenue_today = sum(log.get("amount", 0) for log in today_logs if log.get("exit_time"))
    
    current_month = datetime.now(timezone.utc).strftime("%Y-%m")
    month_logs = [log for log in all_logs if log.get("entry_time", "").startswith(current_month)]
    revenue_this_month = sum(log.get("amount", 0) for log in month_logs if log.get("exit_time"))
    
    return DashboardStats(
        total_revenue=round(total_revenue, 2),
        total_cars_today=total_cars_today,
        total_locations=total_locations,
        total_spaces=total_spaces,
        occupied_spaces=occupied_spaces,
        available_spaces=available_spaces,
        occupancy_rate=occupancy_rate,
        revenue_today=round(revenue_today, 2),
        revenue_this_month=round(revenue_this_month, 2)
    )

@api_router.get("/dashboard/revenue-trend")
async def get_revenue_trend(current_user: dict = Depends(get_current_user)):
    if current_user.get("type") == "tenant":
        tenant_id = current_user["id"]
    else:
        tenant_id = current_user.get("tenant_id")
    
    locations = await db.parking_locations.find({"tenant_id": tenant_id}, {"_id": 0}).to_list(1000)
    location_ids = [loc["id"] for loc in locations]
    
    all_logs = await db.entry_exit_logs.find({"location_id": {"$in": location_ids}}, {"_id": 0}).to_list(10000)
    
    revenue_by_date = {}
    for i in range(6, -1, -1):
        date = (datetime.now(timezone.utc) - timedelta(days=i)).date().isoformat()
        revenue_by_date[date] = 0
    
    for log in all_logs:
        if log.get("exit_time"):
            date = log["entry_time"][:10]
            if date in revenue_by_date:
                revenue_by_date[date] += log.get("amount", 0)
    
    return {
        "labels": list(revenue_by_date.keys()),
        "data": [round(v, 2) for v in revenue_by_date.values()]
    }

# ============ IOT DEVICE SIMULATION ROUTES ============

@api_router.post("/iot/update")
async def iot_device_update(update: IoTDeviceUpdate):
    space = await db.parking_spaces.find_one({
        "location_id": update.location_id,
        "space_number": update.space_number
    })
    
    if not space:
        raise HTTPException(status_code=404, detail="Space not found")
    
    await db.parking_spaces.update_one(
        {"id": space["id"]},
        {"$set": {
            "is_occupied": update.is_occupied,
            "vehicle_number": update.vehicle_number,
            "status": "occupied" if update.is_occupied else "available"
        }}
    )
    
    if update.is_occupied and not space["is_occupied"]:
        await db.parking_locations.update_one(
            {"id": update.location_id},
            {"$inc": {"occupied_spaces": 1}}
        )
    elif not update.is_occupied and space["is_occupied"]:
        await db.parking_locations.update_one(
            {"id": update.location_id},
            {"$inc": {"occupied_spaces": -1}}
        )
    
    return {"message": "Space updated successfully"}

# ============ ACCESS CONTROL POINTS ============

class AccessPointCreate(BaseModel):
    location_id: str
    name: str
    type: str = "entry"  # entry, exit, both
    x_coordinate: float = 0.0
    y_coordinate: float = 0.0

class AccessPoint(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    location_id: str
    name: str
    type: str
    x_coordinate: float
    y_coordinate: float
    is_open: bool = False
    last_activity: Optional[str] = None
    created_at: str

@api_router.post("/access-points", response_model=AccessPoint)
async def create_access_point(point_data: AccessPointCreate, current_user: dict = Depends(get_current_user)):
    point = {
        "id": str(uuid.uuid4()),
        "location_id": point_data.location_id,
        "name": point_data.name,
        "type": point_data.type,
        "x_coordinate": point_data.x_coordinate,
        "y_coordinate": point_data.y_coordinate,
        "is_open": False,
        "last_activity": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.access_points.insert_one(point)
    return point

@api_router.get("/access-points/{location_id}", response_model=List[AccessPoint])
async def get_access_points(location_id: str, current_user: dict = Depends(get_current_user)):
    points = await db.access_points.find({"location_id": location_id}, {"_id": 0}).to_list(1000)
    return points

@api_router.post("/access-points/{point_id}/open")
async def open_access_point(point_id: str, current_user: dict = Depends(get_current_user)):
    \"\"\"Mock gate opening\"\"\"\n    result = await db.access_points.update_one(\n        {"id": point_id},\n        {\"$set\": {\n            \"is_open\": True,\n            \"last_activity\": datetime.now(timezone.utc).isoformat()\n        }}\n    )\n    if result.modified_count == 0:\n        raise HTTPException(status_code=404, detail=\"Access point not found\")\n    return {\"message\": \"Gate opened successfully\", \"status\": \"open\"}\n\n@api_router.post("/access-points/{point_id}/close")
async def close_access_point(point_id: str, current_user: dict = Depends(get_current_user)):\n    \"\"\"Mock gate closing\"\"\"\n    result = await db.access_points.update_one(\n        {"id": point_id},\n        {\"$set\": {\n            \"is_open\": False,\n            \"last_activity\": datetime.now(timezone.utc).isoformat()\n        }}\n    )\n    if result.modified_count == 0:\n        raise HTTPException(status_code=404, detail=\"Access point not found\")\n    return {\"message\": \"Gate closed successfully\", \"status\": \"closed\"}\n\n# ============ SMART SENSORS ============\n\nclass SensorCreate(BaseModel):\n    location_id: str\n    name: str\n    type: str = \"occupancy\"  # occupancy, motion, ultrasonic, camera\n    x_coordinate: float = 0.0\n    y_coordinate: float = 0.0\n\nclass Sensor(BaseModel):\n    model_config = ConfigDict(extra=\"ignore\")\n    id: str\n    location_id: str\n    name: str\n    type: str\n    x_coordinate: float\n    y_coordinate: float\n    status: str = \"active\"  # active, inactive, error\n    last_reading: Optional[str] = None\n    battery_level: Optional[int] = 100\n    created_at: str\n\n@api_router.post(\"/sensors\", response_model=Sensor)\nasync def create_sensor(sensor_data: SensorCreate, current_user: dict = Depends(get_current_user)):\n    sensor = {\n        \"id\": str(uuid.uuid4()),\n        \"location_id\": sensor_data.location_id,\n        \"name\": sensor_data.name,\n        \"type\": sensor_data.type,\n        \"x_coordinate\": sensor_data.x_coordinate,\n        \"y_coordinate\": sensor_data.y_coordinate,\n        \"status\": \"active\",\n        \"last_reading\": datetime.now(timezone.utc).isoformat(),\n        \"battery_level\": 100,\n        \"created_at\": datetime.now(timezone.utc).isoformat()\n    }\n    await db.sensors.insert_one(sensor)\n    return sensor\n\n@api_router.get(\"/sensors/{location_id}\", response_model=List[Sensor])\nasync def get_sensors(location_id: str, current_user: dict = Depends(get_current_user)):\n    sensors = await db.sensors.find({\"location_id\": location_id}, {\"_id\": 0}).to_list(1000)\n    return sensors\n\n@api_router.post(\"/sensors/{sensor_id}/toggle\")\nasync def toggle_sensor(sensor_id: str, current_user: dict = Depends(get_current_user)):\n    \"\"\"Mock sensor status toggle\"\"\"\n    sensor = await db.sensors.find_one({\"id\": sensor_id})\n    if not sensor:\n        raise HTTPException(status_code=404, detail=\"Sensor not found\")\n    \n    new_status = \"inactive\" if sensor[\"status\"] == \"active\" else \"active\"\n    await db.sensors.update_one(\n        {\"id\": sensor_id},\n        {\"$set\": {\n            \"status\": new_status,\n            \"last_reading\": datetime.now(timezone.utc).isoformat()\n        }}\n    )\n    return {\"message\": f\"Sensor {new_status}\", \"status\": new_status}\n\n# ============ PUBLIC ROUTES ============\n\n@api_router.get(\"/public/locations\", response_model=List[ParkingLocation])\nasync def get_public_locations():\n    locations = await db.parking_locations.find({}, {\"_id\": 0}).to_list(1000)\n    return locations

@api_router.get("/public/locations/{location_id}/availability")
async def get_public_availability(location_id: str):
    total = await db.parking_spaces.count_documents({"location_id": location_id})
    available = await db.parking_spaces.count_documents({"location_id": location_id, "is_occupied": False, "status": "available"})
    
    return {
        "location_id": location_id,
        "available_spaces": available,
        "total_spaces": total
    }

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

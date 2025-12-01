from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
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
    created_at: str

class ParkingSpace(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    location_id: str
    space_number: int
    is_occupied: bool = False
    vehicle_number: Optional[str] = None
    status: str = "available"  # available, occupied, reserved, maintenance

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
    
    # Check if user exists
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
    
    # Remove password_hash from response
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
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.parking_locations.insert_one(location)
    
    # Initialize parking spaces
    spaces = []
    for i in range(1, location_data.total_spaces + 1):
        space = {
            "id": str(uuid.uuid4()),
            "location_id": location["id"],
            "space_number": i,
            "is_occupied": False,
            "vehicle_number": None,
            "status": "available"
        }
        spaces.append(space)
    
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
    # Check if customer exists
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
    customers = await db.customers.find({}, {"_id": 0}).to_list(1000)
    return customers

# ============ BOOKING ROUTES ============

@api_router.post("/bookings", response_model=Booking)
async def create_booking(booking_data: BookingCreate):
    # Find an available space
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
    
    # Update space status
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
    
    # Update space status
    await db.parking_spaces.update_one(
        {"id": log_data.space_id},
        {"$set": {"is_occupied": True, "vehicle_number": log_data.vehicle_number, "status": "occupied"}}
    )
    
    # Update location occupied count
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
    
    # Update space status
    await db.parking_spaces.update_one(
        {"id": log["space_id"]},
        {"$set": {"is_occupied": False, "vehicle_number": None, "status": "available"}}
    )
    
    # Update location occupied count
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
    
    # Get all locations for this tenant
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
    
    # Get all locations for this tenant
    locations = await db.parking_locations.find({"tenant_id": tenant_id}, {"_id": 0}).to_list(1000)
    location_ids = [loc["id"] for loc in locations]
    
    total_locations = len(locations)
    total_spaces = sum(loc["total_spaces"] for loc in locations)
    occupied_spaces = sum(loc.get("occupied_spaces", 0) for loc in locations)
    available_spaces = total_spaces - occupied_spaces
    occupancy_rate = round((occupied_spaces / total_spaces * 100) if total_spaces > 0 else 0, 2)
    
    # Calculate revenue
    all_logs = await db.entry_exit_logs.find({"location_id": {"$in": location_ids}}, {"_id": 0}).to_list(10000)
    total_revenue = sum(log.get("amount", 0) for log in all_logs if log.get("exit_time"))
    
    # Today's data
    today = datetime.now(timezone.utc).date().isoformat()
    today_logs = [log for log in all_logs if log.get("entry_time", "").startswith(today)]
    total_cars_today = len(today_logs)
    revenue_today = sum(log.get("amount", 0) for log in today_logs if log.get("exit_time"))
    
    # This month's data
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
    
    # Get all locations for this tenant
    locations = await db.parking_locations.find({"tenant_id": tenant_id}, {"_id": 0}).to_list(1000)
    location_ids = [loc["id"] for loc in locations]
    
    # Get last 7 days revenue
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
    """Simulates IoT device updating space occupancy"""
    space = await db.parking_spaces.find_one({
        "location_id": update.location_id,
        "space_number": update.space_number
    })
    
    if not space:
        raise HTTPException(status_code=404, detail="Space not found")
    
    # Update space
    await db.parking_spaces.update_one(
        {"id": space["id"]},
        {"$set": {
            "is_occupied": update.is_occupied,
            "vehicle_number": update.vehicle_number,
            "status": "occupied" if update.is_occupied else "available"
        }}
    )
    
    # Update location count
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

# ============ PUBLIC ROUTES (for customers) ============

@api_router.get("/public/locations", response_model=List[ParkingLocation])
async def get_public_locations():
    """Public endpoint for customers to view all locations"""
    locations = await db.parking_locations.find({}, {"_id": 0}).to_list(1000)
    return locations

@api_router.get("/public/locations/{location_id}/availability")
async def get_public_availability(location_id: str):
    """Public endpoint for customers to check availability"""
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

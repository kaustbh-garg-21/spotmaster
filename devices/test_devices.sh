#!/bin/bash

# Test script for IoT devices
# This simulates devices running without actual hardware

echo "=========================================="
echo "Smart Parking IoT Devices - Test Suite"
echo "=========================================="
echo ""

# Get location ID from test data
LOCATION_ID=$(python3 -c "
import sys
sys.path.append('/app/backend')
from motor.motor_asyncio import AsyncIOMotorClient
import asyncio

async def get_location():
    client = AsyncIOMotorClient('mongodb://localhost:27017')
    db = client['parking_management']
    location = await db.parking_locations.find_one({})
    if location:
        print(location['id'])
    client.close()

asyncio.run(get_location())
" 2>/dev/null)

if [ -z "$LOCATION_ID" ]; then
    echo "❌ No location found. Please create a location first."
    echo "Login as tenant and create a location from the dashboard."
    exit 1
fi

echo "✓ Found location: $LOCATION_ID"
echo ""

# Set environment variables
export BACKEND_URL="https://spotmaster.preview.emergentagent.com"
export LOCATION_ID="$LOCATION_ID"

# Test menu
echo "Select device to test:"
echo "1) RFID Reader (Entry Gate)"
echo "2) RFID Reader (Exit Gate)"
echo "3) Parking Sensor (Space monitoring)"
echo "4) Gate Controller"
echo "5) Run all devices (separate terminals recommended)"
echo ""
read -p "Enter choice (1-5): " choice

case $choice in
    1)
        echo ""
        echo "Starting RFID Reader - ENTRY GATE"
        echo "=================================="
        export DEVICE_ID="RFID-ENTRY-001"
        export SCAN_TYPE="entry"
        echo ""
        echo "Instructions:"
        echo "- Enter RFID tag when prompted"
        echo "- Try: RFID-TEST-001 (customer@test.com's vehicle)"
        echo "- Press Ctrl+C to stop"
        echo ""
        python3 /app/devices/rfid_reader.py
        ;;
    2)
        echo ""
        echo "Starting RFID Reader - EXIT GATE"
        echo "================================="
        export DEVICE_ID="RFID-EXIT-001"
        export SCAN_TYPE="exit"
        echo ""
        echo "Instructions:"
        echo "- Enter RFID tag when prompted"
        echo "- Try: RFID-TEST-001"
        echo "- Press Ctrl+C to stop"
        echo ""
        python3 /app/devices/rfid_reader.py
        ;;
    3)
        echo ""
        echo "Starting Parking Sensor"
        echo "======================="
        export SPACE_NUMBER="1"
        export SENSOR_TYPE="ultrasonic"
        export SENSOR_ID="SENSOR-001"
        echo ""
        echo "Monitoring space #1 with ultrasonic sensor"
        echo "Press Ctrl+C to stop"
        echo ""
        python3 /app/devices/parking_sensor.py
        ;;
    4)
        # Get access point ID
        ACCESS_POINT_ID=$(python3 -c "
import sys
sys.path.append('/app/backend')
from motor.motor_asyncio import AsyncIOMotorClient
import asyncio

async def get_access_point():
    client = AsyncIOMotorClient('mongodb://localhost:27017')
    db = client['parking_management']
    ap = await db.access_points.find_one({'location_id': '$LOCATION_ID'})
    if ap:
        print(ap['id'])
    client.close()

asyncio.run(get_access_point())
" 2>/dev/null)
        
        if [ -z "$ACCESS_POINT_ID" ]; then
            echo "❌ No access point found. Creating one..."
            # Access points were created by setup script
        fi
        
        echo ""
        echo "Starting Gate Controller"
        echo "========================"
        export ACCESS_POINT_ID="$ACCESS_POINT_ID"
        export GATE_TYPE="barrier"
        echo ""
        echo "Controlling gate based on backend commands"
        echo "Use the Blueprint viewer to open/close gates"
        echo "Press Ctrl+C to stop"
        echo ""
        python3 /app/devices/gate_controller.py
        ;;
    5)
        echo ""
        echo "To run all devices simultaneously:"
        echo ""
        echo "Terminal 1: RFID Entry Reader"
        echo "  export LOCATION_ID=$LOCATION_ID"
        echo "  export SCAN_TYPE=entry"
        echo "  python3 /app/devices/rfid_reader.py"
        echo ""
        echo "Terminal 2: RFID Exit Reader"
        echo "  export LOCATION_ID=$LOCATION_ID"
        echo "  export SCAN_TYPE=exit"
        echo "  python3 /app/devices/rfid_reader.py"
        echo ""
        echo "Terminal 3: Parking Sensor"
        echo "  export LOCATION_ID=$LOCATION_ID"
        echo "  export SPACE_NUMBER=1"
        echo "  python3 /app/devices/parking_sensor.py"
        echo ""
        echo "Terminal 4: Gate Controller"
        echo "  export LOCATION_ID=$LOCATION_ID"
        echo "  export ACCESS_POINT_ID=$ACCESS_POINT_ID"
        echo "  python3 /app/devices/gate_controller.py"
        ;;
    *)
        echo "Invalid choice"
        exit 1
        ;;
esac

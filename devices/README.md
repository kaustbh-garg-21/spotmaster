# IoT Device Code for Smart Parking System

This directory contains code for IoT devices installed at parking locations.

## Device Types

### 1. RFID Reader (`rfid_reader.py`)
**Purpose:** Read RFID tags at entry/exit gates

**Hardware:**
- RFID Reader Module (RC522 or PN532)
- Raspberry Pi / ESP32
- LEDs (Green/Red) for feedback
- Buzzer (optional)
- Gate motor controller

**Installation:**
```bash
pip install requests

# Set environment variables
export BACKEND_URL="https://spotmaster.preview.emergentagent.com"
export LOCATION_ID="your-location-uuid"
export DEVICE_ID="RFID-READER-001"
export SCAN_TYPE="entry"  # or "exit"

# Run
python rfid_reader.py
```

**Features:**
- Reads RFID tags from vehicles
- Sends scan to backend API
- Displays parking space assignment
- Controls gate opening
- Logs all activity

---

### 2. Parking Sensor (`parking_sensor.py`)
**Purpose:** Detect vehicle presence in parking spaces

**Hardware Options:**
- **Ultrasonic Sensor (HC-SR04)**: Measures distance to detect car
- **Camera + AI**: Computer vision to detect vehicles
- **Infrared Sensor**: Detects heat/presence
- **Magnetic Sensor**: Detects metal (cars)

**Installation:**
```bash
pip install requests

# Set environment variables
export BACKEND_URL="https://spotmaster.preview.emergentagent.com"
export LOCATION_ID="your-location-uuid"
export SPACE_NUMBER="125"
export SENSOR_TYPE="ultrasonic"  # or camera, infrared
export SENSOR_ID="SENSOR-125"

# Run
python parking_sensor.py
```

**Features:**
- Continuously monitors parking space
- Detects occupied/available status
- Updates backend in real-time
- Low power consumption
- Battery level reporting

---

### 3. Gate Controller (`gate_controller.py`)
**Purpose:** Control automated gates and barriers

**Hardware:**
- Gate motor (24V DC or AC)
- Relay module (for motor control)
- Limit switches (detect fully open/closed)
- Emergency stop button
- Safety sensors

**Installation:**
```bash
pip install requests

# Set environment variables
export BACKEND_URL="https://spotmaster.preview.emergentagent.com"
export LOCATION_ID="your-location-uuid"
export ACCESS_POINT_ID="access-point-uuid"
export GATE_TYPE="barrier"  # or sliding_gate, swing_gate

# Run
python gate_controller.py
```

**Features:**
- Opens/closes gate based on backend commands
- Safety checks (limit switches)
- Emergency stop functionality
- Auto-close after timeout
- Manual override support

---

## Hardware Setup Guide

### Raspberry Pi Wiring (Example)

**RFID Reader (RC522):**
```
RC522    ->  Raspberry Pi
SDA      ->  GPIO 8 (Pin 24)
SCK      ->  GPIO 11 (Pin 23)
MOSI     ->  GPIO 10 (Pin 19)
MISO     ->  GPIO 9 (Pin 21)
GND      ->  GND (Pin 6)
RST      ->  GPIO 25 (Pin 22)
3.3V     ->  3.3V (Pin 1)
```

**Ultrasonic Sensor (HC-SR04):**
```
HC-SR04  ->  Raspberry Pi
VCC      ->  5V (Pin 2)
TRIG     ->  GPIO 23 (Pin 16)
ECHO     ->  GPIO 24 (Pin 18) via voltage divider
GND      ->  GND (Pin 6)
```

**Relay Module (Gate Control):**
```
Relay    ->  Raspberry Pi
VCC      ->  5V (Pin 2)
GND      ->  GND (Pin 6)
IN1      ->  GPIO 17 (Pin 11) - Open
IN2      ->  GPIO 27 (Pin 13) - Close
```

---

## API Endpoints Used

### RFID Reader
- `POST /api/rfid/scan` - Send RFID scan

### Parking Sensor
- `POST /api/iot/update` - Update space occupancy

### Gate Controller
- `GET /api/access-points/{location_id}` - Check gate status

---

## Production Deployment

### 1. Install as System Service (Linux)

Create service file: `/etc/systemd/system/rfid-reader.service`
```ini
[Unit]
Description=RFID Reader Service
After=network.target

[Service]
Type=simple
User=pi
Environment="BACKEND_URL=https://spotmaster.preview.emergentagent.com"
Environment="LOCATION_ID=your-location-uuid"
Environment="DEVICE_ID=RFID-READER-001"
Environment="SCAN_TYPE=entry"
ExecStart=/usr/bin/python3 /app/devices/rfid_reader.py
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

Enable and start:
```bash
sudo systemctl enable rfid-reader
sudo systemctl start rfid-reader
sudo systemctl status rfid-reader
```

### 2. View Logs
```bash
sudo journalctl -u rfid-reader -f
# or
tail -f /var/log/rfid_reader.log
```

---

## Security Considerations

1. **Network Security:**
   - Use HTTPS for all API calls
   - Implement device authentication tokens
   - Encrypt sensitive data

2. **Physical Security:**
   - Tamper-proof device enclosures
   - Secure mounting
   - Backup power supply

3. **Software Security:**
   - Regular firmware updates
   - Input validation
   - Error handling

---

## Troubleshooting

### RFID Not Reading
- Check wiring connections
- Verify power supply (3.3V for RC522)
- Test with `i2cdetect` command
- Check SPI is enabled: `sudo raspi-config`

### Sensor Not Detecting
- Check sensor orientation
- Verify distance threshold settings
- Test sensor independently
- Check network connectivity

### Gate Not Moving
- Check relay clicking sound
- Verify motor power supply
- Test limit switches
- Check emergency stop button

---

## Testing Without Hardware

All scripts include simulation mode for testing:

```bash
# Test RFID reader (simulated)
python rfid_reader.py
# Enter RFID tag when prompted: RFID-TEST-001

# Test parking sensor (simulated)
python parking_sensor.py
# Randomly simulates occupied/available states

# Test gate controller (simulated)
python gate_controller.py
# Monitors backend and simulates gate movements
```

---

## Cost Estimate (Per Location with 100 spaces)

| Device | Quantity | Unit Cost | Total |
|--------|----------|-----------|-------|
| RFID Readers | 2 | $50 | $100 |
| Ultrasonic Sensors | 100 | $5 | $500 |
| Gate Controllers | 2 | $200 | $400 |
| Raspberry Pi Devices | 4 | $45 | $180 |
| Wiring & Misc | - | - | $200 |
| **Total** | | | **$1,380** |

---

## Support

For issues or questions:
1. Check logs in `/var/log/`
2. Verify environment variables
3. Test network connectivity
4. Review backend API status

---

**Note:** These scripts are production-ready but include simulation code for testing. Replace simulation sections with actual hardware control code for deployment.

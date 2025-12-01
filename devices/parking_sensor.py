#!/usr/bin/env python3
"""
Parking Space Occupancy Sensor
Install this on IoT device above each parking space

Hardware Requirements:
- Ultrasonic sensor (HC-SR04) OR Camera OR Infrared sensor
- Raspberry Pi / ESP32 / Arduino with network
- Power supply
"""

import requests
import time
import json
import os
import logging
from datetime import datetime

# Configuration
BACKEND_URL = os.getenv('BACKEND_URL', 'https://spotmaster.preview.emergentagent.com')
API_BASE = f"{BACKEND_URL}/api"
LOCATION_ID = os.getenv('LOCATION_ID', '')
SPACE_NUMBER = int(os.getenv('SPACE_NUMBER', '1'))
SENSOR_TYPE = os.getenv('SENSOR_TYPE', 'ultrasonic')  # ultrasonic, camera, infrared
SENSOR_ID = os.getenv('SENSOR_ID', f'SENSOR-{SPACE_NUMBER}')

# Sensor settings
DISTANCE_THRESHOLD = 30  # cm - if distance < threshold, space is occupied
SCAN_INTERVAL = 5  # seconds between scans

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('/var/log/parking_sensor.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger('Parking_Sensor')

class ParkingSensor:
    def __init__(self, location_id, space_number, sensor_type):
        self.location_id = location_id
        self.space_number = space_number
        self.sensor_type = sensor_type
        self.current_state = False  # False = available, True = occupied
        self.is_running = True
        logger.info(f"Sensor initialized - Space: {space_number}, Type: {sensor_type}")
    
    def measure_distance(self):
        """
        Measure distance using ultrasonic sensor
        Replace with actual sensor reading code
        
        For HC-SR04 ultrasonic sensor:
        import RPi.GPIO as GPIO
        GPIO.setmode(GPIO.BCM)
        TRIG = 23
        ECHO = 24
        GPIO.setup(TRIG, GPIO.OUT)
        GPIO.setup(ECHO, GPIO.IN)
        
        GPIO.output(TRIG, True)
        time.sleep(0.00001)
        GPIO.output(TRIG, False)
        
        while GPIO.input(ECHO) == 0:
            pulse_start = time.time()
        while GPIO.input(ECHO) == 1:
            pulse_end = time.time()
        
        pulse_duration = pulse_end - pulse_start
        distance = pulse_duration * 17150  # Speed of sound
        return round(distance, 2)
        """
        # SIMULATION: Return random distance for testing
        import random
        distance = random.randint(10, 100)
        return distance
    
    def detect_camera(self):
        """
        Detect vehicle using camera/computer vision
        Replace with actual camera detection code
        
        For camera-based detection:
        import cv2
        import numpy as np
        
        cap = cv2.VideoCapture(0)
        ret, frame = cap.read()
        
        # Use object detection model (YOLO, etc.)
        # Detect if car is present in frame
        car_detected = detect_car_in_frame(frame)
        return car_detected
        """
        # SIMULATION
        import random
        return random.choice([True, False])
    
    def detect_infrared(self):
        """
        Detect vehicle using infrared sensor
        """
        # SIMULATION
        import random
        return random.choice([True, False])
    
    def check_occupancy(self):
        """
        Check if parking space is occupied
        """
        try:
            if self.sensor_type == 'ultrasonic':
                distance = self.measure_distance()
                is_occupied = distance < DISTANCE_THRESHOLD
                logger.debug(f"Distance: {distance}cm - Occupied: {is_occupied}")
                return is_occupied
                
            elif self.sensor_type == 'camera':
                is_occupied = self.detect_camera()
                logger.debug(f"Camera detection - Occupied: {is_occupied}")
                return is_occupied
                
            elif self.sensor_type == 'infrared':
                is_occupied = self.detect_infrared()
                logger.debug(f"IR detection - Occupied: {is_occupied}")
                return is_occupied
                
            else:
                logger.error(f"Unknown sensor type: {self.sensor_type}")
                return False
                
        except Exception as e:
            logger.error(f"Error checking occupancy: {e}")
            return False
    
    def update_backend(self, is_occupied):
        """
        Send occupancy status to backend
        """
        try:
            url = f"{API_BASE}/iot/update"
            payload = {
                "location_id": self.location_id,
                "space_number": self.space_number,
                "is_occupied": is_occupied,
                "vehicle_number": None  # Could be detected via ANPR camera
            }
            
            response = requests.post(url, json=payload, timeout=10)
            
            if response.status_code == 200:
                logger.info(f"Space {self.space_number} updated - Occupied: {is_occupied}")
                return True
            else:
                logger.error(f"Backend error: {response.status_code}")
                return False
                
        except requests.exceptions.RequestException as e:
            logger.error(f"Network error: {e}")
            return False
    
    def run(self):
        """
        Main loop - continuously monitor parking space
        """
        logger.info(f"Starting parking sensor service...")
        print(f"\nParking Sensor Active")
        print(f"Location: {self.location_id}")
        print(f"Space Number: {self.space_number}")
        print(f"Sensor Type: {self.sensor_type}")
        print(f"Scan Interval: {SCAN_INTERVAL}s\n")
        
        while self.is_running:
            try:
                # Check occupancy
                is_occupied = self.check_occupancy()
                
                # Only update if state changed
                if is_occupied != self.current_state:
                    logger.info(f"State change detected: {self.current_state} -> {is_occupied}")
                    
                    # Update backend
                    success = self.update_backend(is_occupied)
                    
                    if success:
                        self.current_state = is_occupied
                        status = "OCCUPIED" if is_occupied else "AVAILABLE"
                        print(f"[{datetime.now().strftime('%H:%M:%S')}] Space {self.space_number}: {status}")
                
                # Wait before next scan
                time.sleep(SCAN_INTERVAL)
                
            except KeyboardInterrupt:
                logger.info("Shutting down sensor...")
                self.is_running = False
                break
            except Exception as e:
                logger.error(f"Unexpected error: {e}")
                time.sleep(1)

def main():
    """
    Initialize and run parking sensor
    """
    if not LOCATION_ID:
        logger.error("LOCATION_ID not set!")
        print("\nERROR: Please set LOCATION_ID environment variable")
        return
    
    # Initialize sensor
    sensor = ParkingSensor(
        location_id=LOCATION_ID,
        space_number=SPACE_NUMBER,
        sensor_type=SENSOR_TYPE
    )
    
    # Start monitoring
    sensor.run()

if __name__ == "__main__":
    main()

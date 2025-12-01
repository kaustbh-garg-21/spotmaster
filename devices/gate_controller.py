#!/usr/bin/env python3
"""
Access Gate/Barrier Controller
Controls automatic gates and barriers at entry/exit points

Hardware Requirements:
- Gate motor controller
- Relay module
- Limit switches for gate position
- Network connection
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
ACCESS_POINT_ID = os.getenv('ACCESS_POINT_ID', '')
GATE_TYPE = os.getenv('GATE_TYPE', 'barrier')  # barrier, sliding_gate, swing_gate

# GPIO pins (for Raspberry Pi)
# MOTOR_OPEN_PIN = 17
# MOTOR_CLOSE_PIN = 27
# LIMIT_SWITCH_OPEN = 22
# LIMIT_SWITCH_CLOSED = 23

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('/var/log/gate_controller.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger('Gate_Controller')

class GateController:
    def __init__(self, location_id, access_point_id, gate_type):
        self.location_id = location_id
        self.access_point_id = access_point_id
        self.gate_type = gate_type
        self.is_open = False
        self.is_running = True
        self.poll_interval = 2  # Check backend every 2 seconds
        logger.info(f"Gate controller initialized - Type: {gate_type}")
        
        # Initialize GPIO
        # self.setup_gpio()
    
    def setup_gpio(self):
        """
        Setup GPIO pins for gate control
        
        For Raspberry Pi:
        import RPi.GPIO as GPIO
        GPIO.setmode(GPIO.BCM)
        GPIO.setup(MOTOR_OPEN_PIN, GPIO.OUT)
        GPIO.setup(MOTOR_CLOSE_PIN, GPIO.OUT)
        GPIO.setup(LIMIT_SWITCH_OPEN, GPIO.IN, pull_up_down=GPIO.PUD_UP)
        GPIO.setup(LIMIT_SWITCH_CLOSED, GPIO.IN, pull_up_down=GPIO.PUD_UP)
        """
        pass
    
    def open_gate(self):
        """
        Open the gate/barrier
        """
        if self.is_open:
            logger.info("Gate already open")
            return True
        
        try:
            logger.info("Opening gate...")
            print(f"[{datetime.now().strftime('%H:%M:%S')}] 🚪 Opening gate...")
            
            # Hardware control
            # GPIO.output(MOTOR_OPEN_PIN, GPIO.HIGH)
            # while GPIO.input(LIMIT_SWITCH_OPEN) == GPIO.HIGH:
            #     time.sleep(0.1)
            # GPIO.output(MOTOR_OPEN_PIN, GPIO.LOW)
            
            # Simulation
            time.sleep(2)
            
            self.is_open = True
            logger.info("Gate opened successfully")
            print(f"[{datetime.now().strftime('%H:%M:%S')}] ✓ Gate OPEN")
            return True
            
        except Exception as e:
            logger.error(f"Error opening gate: {e}")
            return False
    
    def close_gate(self):
        """
        Close the gate/barrier
        """
        if not self.is_open:
            logger.info("Gate already closed")
            return True
        
        try:
            logger.info("Closing gate...")
            print(f"[{datetime.now().strftime('%H:%M:%S')}] 🚪 Closing gate...")
            
            # Hardware control
            # GPIO.output(MOTOR_CLOSE_PIN, GPIO.HIGH)
            # while GPIO.input(LIMIT_SWITCH_CLOSED) == GPIO.HIGH:
            #     time.sleep(0.1)
            # GPIO.output(MOTOR_CLOSE_PIN, GPIO.LOW)
            
            # Simulation
            time.sleep(2)
            
            self.is_open = False
            logger.info("Gate closed successfully")
            print(f"[{datetime.now().strftime('%H:%M:%S')}] ✓ Gate CLOSED")
            return True
            
        except Exception as e:
            logger.error(f"Error closing gate: {e}")
            return False
    
    def check_backend_status(self):
        """
        Check if backend wants to open/close gate
        """
        try:
            url = f"{API_BASE}/access-points/{self.access_point_id}"
            # Note: This endpoint would need to be added to return single access point
            # For now, we'll get all and filter
            url = f"{API_BASE}/access-points/{self.location_id}"
            
            # In production, add authentication token
            response = requests.get(url, timeout=10)
            
            if response.status_code == 200:
                access_points = response.json()
                for ap in access_points:
                    if ap['id'] == self.access_point_id:
                        return ap.get('is_open', False)
                return False
            else:
                logger.error(f"Backend error: {response.status_code}")
                return None
                
        except requests.exceptions.RequestException as e:
            logger.error(f"Network error: {e}")
            return None
    
    def run(self):
        """
        Main loop - monitor backend and control gate
        """
        logger.info("Starting gate controller service...")
        print(f"\nGate Controller Active")
        print(f"Location: {self.location_id}")
        print(f"Access Point: {self.access_point_id}")
        print(f"Gate Type: {self.gate_type}")
        print(f"Current State: {'OPEN' if self.is_open else 'CLOSED'}\n")
        
        while self.is_running:
            try:
                # Check backend for gate command
                should_be_open = self.check_backend_status()
                
                if should_be_open is not None:
                    # Sync gate state with backend
                    if should_be_open and not self.is_open:
                        self.open_gate()
                    elif not should_be_open and self.is_open:
                        self.close_gate()
                
                # Wait before next check
                time.sleep(self.poll_interval)
                
            except KeyboardInterrupt:
                logger.info("Shutting down gate controller...")
                # Close gate before shutdown
                if self.is_open:
                    self.close_gate()
                self.is_running = False
                break
            except Exception as e:
                logger.error(f"Unexpected error: {e}")
                time.sleep(1)

def main():
    """
    Initialize and run gate controller
    """
    if not LOCATION_ID or not ACCESS_POINT_ID:
        logger.error("LOCATION_ID or ACCESS_POINT_ID not set!")
        print("\nERROR: Please set environment variables")
        print("Required: LOCATION_ID, ACCESS_POINT_ID")
        return
    
    # Initialize controller
    controller = GateController(
        location_id=LOCATION_ID,
        access_point_id=ACCESS_POINT_ID,
        gate_type=GATE_TYPE
    )
    
    # Start controlling
    controller.run()

if __name__ == "__main__":
    main()

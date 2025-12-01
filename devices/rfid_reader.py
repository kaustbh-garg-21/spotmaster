#!/usr/bin/env python3
"""
RFID Reader Device - Entry/Exit Gate Controller
Install this on Raspberry Pi or IoT device at parking entry/exit points

Hardware Requirements:
- RFID Reader Module (RC522 or similar)
- Network connection (WiFi/Ethernet)
- Optional: LED indicators, buzzer for feedback
"""

import requests
import time
import json
import os
from datetime import datetime
import logging

# Configuration
BACKEND_URL = os.getenv('BACKEND_URL', 'https://spotmaster.preview.emergentagent.com')
API_BASE = f"{BACKEND_URL}/api"
LOCATION_ID = os.getenv('LOCATION_ID', '')  # Set your location ID
DEVICE_ID = os.getenv('DEVICE_ID', 'RFID-READER-001')
SCAN_TYPE = os.getenv('SCAN_TYPE', 'entry')  # 'entry' or 'exit'

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('/var/log/rfid_reader.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger('RFID_Reader')

class RFIDReader:
    def __init__(self, location_id, device_id, scan_type):
        self.location_id = location_id
        self.device_id = device_id
        self.scan_type = scan_type
        self.is_running = True
        logger.info(f"RFID Reader initialized - Location: {location_id}, Type: {scan_type}")
    
    def read_rfid_tag(self):
        """
        Read RFID tag from hardware reader
        Replace this with actual RFID reader library code
        
        For RC522 module, use:
        import RPi.GPIO as GPIO
        from mfrc522 import SimpleMFRC522
        reader = SimpleMFRC522()
        id, text = reader.read()
        """
        # SIMULATION: In production, read from actual RFID hardware
        # For testing, return a test tag
        try:
            # Simulated RFID read - replace with actual hardware read
            logger.info("Waiting for RFID tag...")
            time.sleep(2)  # Simulate scan delay
            
            # In production, this would be: id, text = rfid_reader.read()
            simulated_tag = input("Scan RFID tag (or press Enter to skip): ").strip()
            
            if simulated_tag:
                return simulated_tag
            return None
            
        except Exception as e:
            logger.error(f"Error reading RFID: {e}")
            return None
    
    def send_scan_to_backend(self, rfid_tag):
        """
        Send RFID scan to backend API
        """
        try:
            url = f"{API_BASE}/rfid/scan"
            payload = {
                "rfid_tag": rfid_tag,
                "location_id": self.location_id,
                "scan_type": self.scan_type
            }
            
            logger.info(f"Sending scan to backend: {rfid_tag}")
            response = requests.post(url, json=payload, timeout=10)
            
            if response.status_code == 200:
                result = response.json()
                logger.info(f"Scan successful: {result.get('message')}")
                return result
            else:
                logger.error(f"Backend error: {response.status_code} - {response.text}")
                return None
                
        except requests.exceptions.RequestException as e:
            logger.error(f"Network error: {e}")
            return None
    
    def display_result(self, result):
        """
        Display result on LED/LCD screen or trigger gate
        """
        if not result:
            self.show_error("Scan Failed")
            return
        
        if result.get('success'):
            # Show success - green LED, open gate
            self.show_success(result.get('message'))
            
            if self.scan_type == 'entry' and result.get('space_assigned'):
                space = result['space_assigned']
                navigation = result.get('navigation', {})
                
                print("\n" + "="*50)
                print("✓ ENTRY GRANTED")
                print("="*50)
                print(f"Welcome! Your parking space: {space['space_number']}")
                print(f"Floor: {space['floor']}, Zone: {space['zone']}")
                print(f"\nDirections: {navigation.get('directions', 'N/A')}")
                print(f"Distance: {navigation.get('distance', 'N/A')}m")
                print("="*50 + "\n")
                
            elif self.scan_type == 'exit' and result.get('navigation'):
                nav = result['navigation']
                print("\n" + "="*50)
                print("✓ EXIT PROCESSED")
                print("="*50)
                print(f"Duration: {nav.get('duration_minutes', 0)} minutes")
                print(f"Amount: ${nav.get('amount', 0)}")
                print("Thank you for parking with us!")
                print("="*50 + "\n")
        else:
            # Show error - red LED
            self.show_error(result.get('message', 'Unknown error'))
    
    def show_success(self, message):
        """
        Show success indication
        In production: Turn on green LED, open gate, play success sound
        """
        print(f"✓ SUCCESS: {message}")
        # TODO: Trigger GPIO pins for LED and gate motor
        # GPIO.output(GREEN_LED_PIN, GPIO.HIGH)
        # GPIO.output(GATE_MOTOR_PIN, GPIO.HIGH)
        time.sleep(0.5)
    
    def show_error(self, message):
        """
        Show error indication
        In production: Turn on red LED, play error sound
        """
        print(f"✗ ERROR: {message}")
        # TODO: Trigger GPIO pins for LED and buzzer
        # GPIO.output(RED_LED_PIN, GPIO.HIGH)
        # GPIO.output(BUZZER_PIN, GPIO.HIGH)
        time.sleep(0.5)
    
    def run(self):
        """
        Main loop - continuously scan for RFID tags
        """
        logger.info("Starting RFID reader service...")
        print(f"\nRFID Reader Active - {self.scan_type.upper()} Gate")
        print(f"Location: {self.location_id}")
        print(f"Device: {self.device_id}")
        print("\nWaiting for RFID scans...\n")
        
        while self.is_running:
            try:
                # Read RFID tag
                rfid_tag = self.read_rfid_tag()
                
                if rfid_tag:
                    # Send to backend
                    result = self.send_scan_to_backend(rfid_tag)
                    
                    # Display result
                    self.display_result(result)
                    
                    # Small delay before next scan
                    time.sleep(2)
                else:
                    # No tag detected, continue scanning
                    time.sleep(0.5)
                    
            except KeyboardInterrupt:
                logger.info("Shutting down RFID reader...")
                self.is_running = False
                break
            except Exception as e:
                logger.error(f"Unexpected error: {e}")
                time.sleep(1)

def main():
    """
    Initialize and run RFID reader
    """
    # Check configuration
    if not LOCATION_ID:
        logger.error("LOCATION_ID not set! Please configure environment variables.")
        print("\nERROR: Please set LOCATION_ID environment variable")
        print("Example: export LOCATION_ID='your-location-uuid'")
        return
    
    # Initialize reader
    reader = RFIDReader(
        location_id=LOCATION_ID,
        device_id=DEVICE_ID,
        scan_type=SCAN_TYPE
    )
    
    # Start scanning
    reader.run()

if __name__ == "__main__":
    main()

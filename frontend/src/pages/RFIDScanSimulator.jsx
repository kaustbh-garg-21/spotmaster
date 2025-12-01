import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import axios from "axios";
import { Car, ArrowLeft, MapPin, Navigation, CheckCircle, AlertCircle } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const RFIDScanSimulator = () => {
  const navigate = useNavigate();
  const [vehicles, setVehicles] = useState([]);
  const [locations, setLocations] = useState([]);
  const [selectedVehicle, setSelectedVehicle] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("");
  const [scanType, setScanType] = useState("entry");
  const [scanResult, setScanResult] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem("token");
      const config = { headers: { Authorization: `Bearer ${token}` } };

      const [vehiclesRes, locationsRes] = await Promise.all([
        axios.get(`${API}/vehicles`, config),
        axios.get(`${API}/public/locations`),
      ]);

      setVehicles(vehiclesRes.data);
      setLocations(locationsRes.data);
    } catch (error) {
      toast.error("Failed to load data");
    }
  };

  const handleScan = async () => {
    if (!selectedVehicle || !selectedLocation) {
      toast.error("Please select a vehicle and location");
      return;
    }

    setLoading(true);
    setScanResult(null);

    try {
      const vehicle = vehicles.find((v) => v.id === selectedVehicle);
      const response = await axios.post(`${API}/rfid/scan`, {
        rfid_tag: vehicle.rfid_tag,
        location_id: selectedLocation,
        scan_type: scanType,
      });

      setScanResult(response.data);
      if (response.data.success) {
        toast.success(response.data.message);
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || "Scan failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-cyan-50">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <Button variant="ghost" onClick={() => navigate("/customer/portal")} data-testid="back-to-portal-btn">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
              <div className="flex items-center space-x-2">
                <Car className="h-8 w-8 text-cyan-600" />
                <span className="text-2xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                  RFID Scan Simulator
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card className="border-none shadow-xl">
          <CardHeader className="text-center">
            <CardTitle className="text-3xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
              Simulate RFID Scan
            </CardTitle>
            <CardDescription>
              Test the automatic parking space assignment system
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Scan Type */}
            <div>
              <Label>Scan Type</Label>
              <div className="flex space-x-4 mt-2">
                <Button
                  type="button"
                  variant={scanType === "entry" ? "default" : "outline"}
                  className={scanType === "entry" ? "flex-1 bg-cyan-600 hover:bg-cyan-700" : "flex-1"}
                  onClick={() => setScanType("entry")}
                  data-testid="scan-type-entry-btn"
                >
                  Entry
                </Button>
                <Button
                  type="button"
                  variant={scanType === "exit" ? "default" : "outline"}
                  className={scanType === "exit" ? "flex-1 bg-cyan-600 hover:bg-cyan-700" : "flex-1"}
                  onClick={() => setScanType("exit")}
                  data-testid="scan-type-exit-btn"
                >
                  Exit
                </Button>
              </div>
            </div>

            {/* Vehicle Selection */}
            <div>
              <Label htmlFor="vehicle">Select Your Vehicle</Label>
              <Select value={selectedVehicle} onValueChange={setSelectedVehicle}>
                <SelectTrigger data-testid="vehicle-select">
                  <SelectValue placeholder="Choose a vehicle" />
                </SelectTrigger>
                <SelectContent>
                  {vehicles.map((vehicle) => (
                    <SelectItem key={vehicle.id} value={vehicle.id}>
                      {vehicle.license_plate} - {vehicle.make} {vehicle.model}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Location Selection */}
            <div>
              <Label htmlFor="location">Select Parking Location</Label>
              <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                <SelectTrigger data-testid="location-select">
                  <SelectValue placeholder="Choose a location" />
                </SelectTrigger>
                <SelectContent>
                  {locations.map((location) => (
                    <SelectItem key={location.id} value={location.id}>
                      <div className="flex items-center">
                        <MapPin className="h-4 w-4 mr-2" />
                        {location.name} - {location.city}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Scan Button */}
            <Button
              onClick={handleScan}
              className="w-full bg-cyan-600 hover:bg-cyan-700 py-6 text-lg"
              disabled={loading || !selectedVehicle || !selectedLocation}
              data-testid="simulate-scan-btn"
            >
              {loading ? "Scanning..." : `Simulate ${scanType === "entry" ? "Entry" : "Exit"} Scan`}
            </Button>

            {/* Scan Result */}
            {scanResult && (
              <Card className={scanResult.success ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"}>
                <CardContent className="pt-6">
                  <div className="flex items-start space-x-3">
                    {scanResult.success ? (
                      <CheckCircle className="h-6 w-6 text-green-600 mt-1" />
                    ) : (
                      <AlertCircle className="h-6 w-6 text-red-600 mt-1" />
                    )}
                    <div className="flex-1">
                      <h3 className="font-bold text-lg mb-2">{scanResult.message}</h3>
                      
                      {scanResult.space_assigned && (
                        <div className="space-y-3">
                          <div className="bg-white p-4 rounded-lg">
                            <h4 className="font-semibold mb-2">Assigned Parking Space:</h4>
                            <div className="grid grid-cols-2 gap-2 text-sm">
                              <div>
                                <span className="text-gray-600">Space Number:</span>
                                <p className="font-bold text-lg" data-testid="assigned-space-number">
                                  {scanResult.space_assigned.space_number}
                                </p>
                              </div>
                              <div>
                                <span className="text-gray-600">Floor:</span>
                                <p className="font-bold text-lg">{scanResult.space_assigned.floor}</p>
                              </div>
                              <div>
                                <span className="text-gray-600">Zone:</span>
                                <p className="font-bold text-lg">{scanResult.space_assigned.zone}</p>
                              </div>
                            </div>
                            <div className="mt-3 p-3 bg-cyan-50 rounded">
                              <p className="font-medium text-cyan-900">
                                {scanResult.space_assigned.location}
                              </p>
                            </div>
                          </div>

                          {scanResult.navigation && scanResult.navigation.directions && (
                            <div className="bg-white p-4 rounded-lg">
                              <div className="flex items-start space-x-2">
                                <Navigation className="h-5 w-5 text-cyan-600 mt-0.5" />
                                <div className="flex-1">
                                  <h4 className="font-semibold mb-1">Navigation:</h4>
                                  <p className="text-gray-700">{scanResult.navigation.directions}</p>
                                  {scanResult.navigation.distance && (
                                    <p className="text-sm text-gray-600 mt-2">
                                      Distance: {scanResult.navigation.distance}m from entrance
                                    </p>
                                  )}
                                </div>
                              </div>
                            </div>
                          )}

                          {scanResult.navigation && scanResult.navigation.duration_minutes && (
                            <div className="bg-white p-4 rounded-lg">
                              <h4 className="font-semibold mb-2">Parking Summary:</h4>
                              <div className="flex justify-between items-center">
                                <div>
                                  <span className="text-gray-600">Duration:</span>
                                  <p className="font-bold">{scanResult.navigation.duration_minutes} minutes</p>
                                </div>
                                <div className="text-right">
                                  <span className="text-gray-600">Amount:</span>
                                  <p className="text-2xl font-bold text-green-600">
                                    ${scanResult.navigation.amount}
                                  </p>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default RFIDScanSimulator;

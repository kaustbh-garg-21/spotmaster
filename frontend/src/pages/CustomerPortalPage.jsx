import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import axios from "axios";
import { Car, MapPin, Plus, LogOut, Navigation } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const CustomerPortalPage = ({ onLogout }) => {
  const navigate = useNavigate();
  const [customer, setCustomer] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [locations, setLocations] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [vehicleForm, setVehicleForm] = useState({
    license_plate: "",
    rfid_tag: "",
    make: "",
    model: "",
    color: "",
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem("token");
      const config = { headers: { Authorization: `Bearer ${token}` } };

      const [customerRes, vehiclesRes, locationsRes] = await Promise.all([
        axios.get(`${API}/customers/me`, config),
        axios.get(`${API}/vehicles`, config),
        axios.get(`${API}/public/locations`),
      ]);

      setCustomer(customerRes.data);
      setVehicles(vehiclesRes.data);
      setLocations(locationsRes.data);
    } catch (error) {
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const handleAddVehicle = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.post(`${API}/vehicles`, vehicleForm, config);
      toast.success("Vehicle registered successfully!");
      setDialogOpen(false);
      setVehicleForm({
        license_plate: "",
        rfid_tag: "",
        make: "",
        model: "",
        color: "",
      });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to register vehicle");
    }
  };

  const handleLogout = () => {
    onLogout();
    navigate("/");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <Car className="h-8 w-8 text-cyan-600" />
              <span className="text-2xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                SpotMaster
              </span>
            </div>
            <div className="flex items-center space-x-4">
              <Button
                variant="outline"
                onClick={() => navigate("/customer/rfid-scan")}
                className="text-cyan-600 hover:text-cyan-700"
                data-testid="rfid-scan-btn"
              >
                <Car className="h-4 w-4 mr-2" />
                RFID Scan
              </Button>
              <span className="text-sm text-gray-600">Welcome, {customer?.name}</span>
              <Button
                variant="ghost"
                onClick={handleLogout}
                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                data-testid="customer-logout-btn"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1
          className="text-4xl font-bold mb-8"
          style={{ fontFamily: 'Space Grotesk, sans-serif' }}
          data-testid="customer-portal-title"
        >
          My Parking Portal
        </h1>

        {/* My Vehicles Section */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-semibold">My Vehicles</h2>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-cyan-600 hover:bg-cyan-700" data-testid="add-vehicle-btn">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Vehicle
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Register New Vehicle</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleAddVehicle} className="space-y-4">
                  <div>
                    <Label htmlFor="license_plate">License Plate</Label>
                    <Input
                      id="license_plate"
                      value={vehicleForm.license_plate}
                      onChange={(e) => setVehicleForm({ ...vehicleForm, license_plate: e.target.value })}
                      required
                      data-testid="vehicle-license-input"
                    />
                  </div>
                  <div>
                    <Label htmlFor="rfid_tag">RFID Tag</Label>
                    <Input
                      id="rfid_tag"
                      value={vehicleForm.rfid_tag}
                      onChange={(e) => setVehicleForm({ ...vehicleForm, rfid_tag: e.target.value })}
                      required
                      data-testid="vehicle-rfid-input"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="make">Make</Label>
                      <Input
                        id="make"
                        value={vehicleForm.make}
                        onChange={(e) => setVehicleForm({ ...vehicleForm, make: e.target.value })}
                        data-testid="vehicle-make-input"
                      />
                    </div>
                    <div>
                      <Label htmlFor="model">Model</Label>
                      <Input
                        id="model"
                        value={vehicleForm.model}
                        onChange={(e) => setVehicleForm({ ...vehicleForm, model: e.target.value })}
                        data-testid="vehicle-model-input"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="color">Color</Label>
                    <Input
                      id="color"
                      value={vehicleForm.color}
                      onChange={(e) => setVehicleForm({ ...vehicleForm, color: e.target.value })}
                      data-testid="vehicle-color-input"
                    />
                  </div>
                  <Button type="submit" className="w-full bg-cyan-600 hover:bg-cyan-700" data-testid="register-vehicle-btn">
                    Register Vehicle
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {vehicles.length === 0 ? (
            <Card className="border-none shadow-md">
              <CardContent className="py-12 text-center">
                <Car className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">No vehicles registered</h3>
                <p className="text-gray-600 mb-4">Add your vehicle with RFID tag to use smart parking</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {vehicles.map((vehicle) => (
                <Card key={vehicle.id} className="border-none shadow-md" data-testid="vehicle-card">
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="bg-cyan-100 p-3 rounded-full">
                        <Car className="h-6 w-6 text-cyan-600" />
                      </div>
                    </div>
                    <h3 className="text-xl font-bold mb-2">{vehicle.license_plate}</h3>
                    {vehicle.make && vehicle.model && (
                      <p className="text-gray-600 mb-1">
                        {vehicle.make} {vehicle.model}
                      </p>
                    )}
                    {vehicle.color && <p className="text-sm text-gray-500 mb-2">Color: {vehicle.color}</p>}
                    <div className="mt-4 pt-4 border-t">
                      <p className="text-sm text-gray-600">RFID Tag</p>
                      <p className="font-mono text-sm">{vehicle.rfid_tag}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Available Locations */}
        <div>
          <h2 className="text-2xl font-semibold mb-4">Available Parking Locations</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {locations.map((location) => (
              <Card key={location.id} className="border-none shadow-md hover:shadow-lg transition-shadow duration-300" data-testid="location-card">
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <MapPin className="h-5 w-5 text-cyan-600" />
                    <span>{location.name}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm text-gray-600">Address</p>
                      <p className="font-medium">{location.address}</p>
                      <p className="text-sm text-gray-500">
                        {location.city}, {location.country}
                      </p>
                    </div>
                    <div className="flex justify-between items-center pt-3 border-t">
                      <div>
                        <p className="text-sm text-gray-600">Available</p>
                        <p className="text-2xl font-bold text-green-600">
                          {location.total_spaces - (location.occupied_spaces || 0)}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(`/customer/map/${location.id}`)}
                        data-testid="view-map-btn"
                      >
                        <Navigation className="h-4 w-4 mr-2" />
                        View Map
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};

export default CustomerPortalPage;

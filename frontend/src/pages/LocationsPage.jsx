import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import axios from "axios";
import { Car, MapPin, Plus, TrendingUp, Users, LogOut, Menu } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const LocationsPage = ({ onLogout }) => {
  const navigate = useNavigate();
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    address: "",
    city: "",
    country: "",
    total_spaces: 500,
  });

  useEffect(() => {
    fetchLocations();
  }, []);

  const fetchLocations = async () => {
    try {
      const token = localStorage.getItem("token");
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const response = await axios.get(`${API}/locations`, config);
      setLocations(response.data);
    } catch (error) {
      toast.error("Failed to fetch locations");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.post(`${API}/locations`, formData, config);
      toast.success("Location created successfully!");
      setDialogOpen(false);
      setFormData({ name: "", address: "", city: "", country: "", total_spaces: 500 });
      fetchLocations();
    } catch (error) {
      toast.error("Failed to create location");
    }
  };

  const handleLogout = () => {
    onLogout();
    navigate("/login");
  };

  const Sidebar = () => (
    <div className="w-64 bg-white border-r h-screen fixed left-0 top-0 flex flex-col">
      <div className="p-6 border-b">
        <div className="flex items-center space-x-2">
          <Car className="h-8 w-8 text-cyan-600" />
          <span className="text-2xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            SpotMaster
          </span>
        </div>
      </div>
      <nav className="flex-1 p-4">
        <Button
          variant="ghost"
          className="w-full justify-start mb-2"
          onClick={() => navigate("/dashboard")}
          data-testid="nav-dashboard-btn"
        >
          <TrendingUp className="h-4 w-4 mr-2" />
          Dashboard
        </Button>
        <Button
          variant="ghost"
          className="w-full justify-start mb-2 bg-cyan-50 text-cyan-700"
          onClick={() => navigate("/locations")}
          data-testid="nav-locations-btn"
        >
          <MapPin className="h-4 w-4 mr-2" />
          Locations
        </Button>
        <Button
          variant="ghost"
          className="w-full justify-start mb-2"
          onClick={() => navigate("/logs")}
          data-testid="nav-logs-btn"
        >
          <Car className="h-4 w-4 mr-2" />
          Entry/Exit Logs
        </Button>
        <Button
          variant="ghost"
          className="w-full justify-start mb-2"
          onClick={() => navigate("/users")}
          data-testid="nav-users-btn"
        >
          <Users className="h-4 w-4 mr-2" />
          Users
        </Button>
      </nav>
      <div className="p-4 border-t">
        <Button
          variant="ghost"
          className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50"
          onClick={handleLogout}
          data-testid="logout-btn"
        >
          <LogOut className="h-4 w-4 mr-2" />
          Logout
        </Button>
      </div>
    </div>
  );

  const MobileSidebar = () => (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden">
          <Menu className="h-6 w-6" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-64 p-0">
        <Sidebar />
      </SheetContent>
    </Sheet>
  );

  return (
    <div className="flex min-h-screen bg-gray-50">
      <div className="hidden md:block">
        <Sidebar />
      </div>

      <div className="flex-1 md:ml-64">
        <header className="bg-white border-b p-4 md:hidden">
          <div className="flex items-center justify-between">
            <MobileSidebar />
            <h1 className="text-xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
              Locations
            </h1>
            <div></div>
          </div>
        </header>

        <main className="p-6">
          <div className="max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-8">
              <h1
                className="text-4xl font-bold hidden md:block"
                style={{ fontFamily: 'Space Grotesk, sans-serif' }}
                data-testid="locations-title"
              >
                Parking Locations
              </h1>
              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-cyan-600 hover:bg-cyan-700" data-testid="add-location-btn">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Location
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create New Location</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <Label htmlFor="name">Location Name</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        required
                        data-testid="location-name-input"
                      />
                    </div>
                    <div>
                      <Label htmlFor="address">Address</Label>
                      <Input
                        id="address"
                        value={formData.address}
                        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                        required
                        data-testid="location-address-input"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="city">City</Label>
                        <Input
                          id="city"
                          value={formData.city}
                          onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                          required
                          data-testid="location-city-input"
                        />
                      </div>
                      <div>
                        <Label htmlFor="country">Country</Label>
                        <Input
                          id="country"
                          value={formData.country}
                          onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                          required
                          data-testid="location-country-input"
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="total_spaces">Total Spaces</Label>
                      <Input
                        id="total_spaces"
                        type="number"
                        value={formData.total_spaces}
                        onChange={(e) =>
                          setFormData({ ...formData, total_spaces: parseInt(e.target.value) })
                        }
                        required
                        data-testid="location-spaces-input"
                      />
                    </div>
                    <Button type="submit" className="w-full bg-cyan-600 hover:bg-cyan-700" data-testid="create-location-btn">
                      Create Location
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            {loading ? (
              <div className="text-center py-12">Loading...</div>
            ) : locations.length === 0 ? (
              <Card className="border-none shadow-md">
                <CardContent className="py-12 text-center">
                  <MapPin className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold mb-2">No locations yet</h3>
                  <p className="text-gray-600 mb-4">Get started by creating your first parking location</p>
                </CardContent>
              </Card>
            ) : (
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
                        <div className="space-y-3">
                          <div className="flex justify-between items-center pt-3 border-t">
                            <div>
                              <p className="text-sm text-gray-600">Total Spaces</p>
                              <p className="text-2xl font-bold">{location.total_spaces}</p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-600">Occupied</p>
                              <p className="text-2xl font-bold text-red-600">
                                {location.occupied_spaces || 0}
                              </p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-600">Available</p>
                              <p className="text-2xl font-bold text-green-600">
                                {location.total_spaces - (location.occupied_spaces || 0)}
                              </p>
                            </div>
                          </div>
                          <Button
                            variant="outline"
                            className="w-full"
                            onClick={() => navigate(`/blueprint/${location.id}`)}
                            data-testid="view-blueprint-btn"
                          >
                            <MapPin className="h-4 w-4 mr-2" />
                            View Blueprint & Controls
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default LocationsPage;

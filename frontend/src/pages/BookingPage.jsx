import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import axios from "axios";
import { Car, MapPin, ArrowLeft } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const BookingPage = () => {
  const navigate = useNavigate();
  const [locations, setLocations] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState("");
  const [availability, setAvailability] = useState(null);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    vehicle_number: "",
    start_time: "",
    end_time: "",
    amount: 0,
  });

  useEffect(() => {
    fetchLocations();
  }, []);

  useEffect(() => {
    if (selectedLocation) {
      fetchAvailability(selectedLocation);
      // Calculate amount based on duration (simple: $5 per hour)
      if (formData.start_time && formData.end_time) {
        const start = new Date(formData.start_time);
        const end = new Date(formData.end_time);
        const hours = Math.ceil((end - start) / (1000 * 60 * 60));
        setFormData({ ...formData, amount: hours * 5 });
      }
    }
  }, [selectedLocation, formData.start_time, formData.end_time]);

  const fetchLocations = async () => {
    try {
      const response = await axios.get(`${API}/public/locations`);
      setLocations(response.data);
    } catch (error) {
      toast.error("Failed to fetch locations");
    }
  };

  const fetchAvailability = async (locationId) => {
    try {
      const response = await axios.get(`${API}/public/locations/${locationId}/availability`);
      setAvailability(response.data);
    } catch (error) {
      toast.error("Failed to fetch availability");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Create customer first
      const customerRes = await axios.post(`${API}/customers`, {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
      });

      // Create booking
      await axios.post(`${API}/bookings`, {
        customer_id: customerRes.data.id,
        location_id: selectedLocation,
        vehicle_number: formData.vehicle_number,
        start_time: new Date(formData.start_time).toISOString(),
        end_time: new Date(formData.end_time).toISOString(),
        amount: formData.amount,
      });

      toast.success("Booking confirmed! Check your email for details.");
      setFormData({
        name: "",
        email: "",
        phone: "",
        vehicle_number: "",
        start_time: "",
        end_time: "",
        amount: 0,
      });
      setSelectedLocation("");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Booking failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-cyan-50">
      {/* Navigation */}
      <nav className="border-b bg-white/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <Car className="h-8 w-8 text-cyan-600" />
              <span className="text-2xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                SpotMaster
              </span>
            </div>
            <Button variant="ghost" onClick={() => navigate("/")} data-testid="back-home-btn">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Home
            </Button>
          </div>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto p-6 py-12">
        <Card className="border-none shadow-xl">
          <CardHeader className="text-center">
            <CardTitle className="text-3xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
              Book Your Parking Space
            </CardTitle>
            <CardDescription>Reserve your spot in advance and save time</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Location Selection */}
              <div>
                <Label htmlFor="location">Select Location</Label>
                <Select value={selectedLocation} onValueChange={setSelectedLocation} required>
                  <SelectTrigger data-testid="location-select">
                    <SelectValue placeholder="Choose a parking location" />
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
                {availability && (
                  <p className="text-sm mt-2" data-testid="availability-info">
                    <span className="text-green-600 font-medium">
                      {availability.available_spaces} spaces available
                    </span>{" "}
                    out of {availability.total_spaces}
                  </p>
                )}
              </div>

              {/* Customer Details */}
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Full Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    data-testid="customer-name-input"
                  />
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                    data-testid="customer-email-input"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    required
                    data-testid="customer-phone-input"
                  />
                </div>
                <div>
                  <Label htmlFor="vehicle_number">Vehicle Number</Label>
                  <Input
                    id="vehicle_number"
                    value={formData.vehicle_number}
                    onChange={(e) => setFormData({ ...formData, vehicle_number: e.target.value })}
                    required
                    data-testid="vehicle-number-input"
                  />
                </div>
              </div>

              {/* Booking Time */}
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="start_time">Start Time</Label>
                  <Input
                    id="start_time"
                    type="datetime-local"
                    value={formData.start_time}
                    onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                    required
                    data-testid="start-time-input"
                  />
                </div>
                <div>
                  <Label htmlFor="end_time">End Time</Label>
                  <Input
                    id="end_time"
                    type="datetime-local"
                    value={formData.end_time}
                    onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                    required
                    data-testid="end-time-input"
                  />
                </div>
              </div>

              {/* Amount */}
              {formData.amount > 0 && (
                <div className="bg-cyan-50 p-4 rounded-lg">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-medium">Total Amount:</span>
                    <span className="text-3xl font-bold text-cyan-600" data-testid="booking-amount">
                      ${formData.amount}
                    </span>
                  </div>
                </div>
              )}

              <Button
                type="submit"
                className="w-full bg-cyan-600 hover:bg-cyan-700 py-6 text-lg"
                disabled={loading || !selectedLocation}
                data-testid="confirm-booking-btn"
              >
                {loading ? "Processing..." : "Confirm Booking"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default BookingPage;

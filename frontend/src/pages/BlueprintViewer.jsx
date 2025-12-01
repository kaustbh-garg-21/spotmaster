import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import axios from "axios";
import { Car, ArrowLeft, Upload, ZoomIn, ZoomOut, Grid, DoorOpen, DoorClosed, Activity } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const BlueprintViewer = () => {
  const navigate = useNavigate();
  const { locationId } = useParams();
  const [location, setLocation] = useState(null);
  const [spaces, setSpaces] = useState([]);
  const [accessPoints, setAccessPoints] = useState([]);
  const [zoom, setZoom] = useState(1);
  const [loading, setLoading] = useState(true);
  const [blueprintUrl, setBlueprintUrl] = useState(null);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [sensors, setSensors] = useState([]);

  useEffect(() => {
    fetchData();
    // Refresh every 5 seconds for real-time updates
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, [locationId]);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem("token");
      const config = { headers: { Authorization: `Bearer ${token}` } };

      const [locationRes, spacesRes, accessRes, sensorsRes] = await Promise.all([
        axios.get(`${API}/locations/${locationId}`, config),
        axios.get(`${API}/locations/${locationId}/spaces`, config),
        axios.get(`${API}/access-points/${locationId}`, config),
        axios.get(`${API}/sensors/${locationId}`, config),
      ]);

      setLocation(locationRes.data);
      setSpaces(spacesRes.data);
      setAccessPoints(accessRes.data);
      setSensors(sensorsRes.data);
      
      // Check if blueprint exists
      if (locationRes.data.blueprint_url) {
        setBlueprintUrl(locationRes.data.blueprint_url);
      }
    } catch (error) {
      console.error("Failed to load data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAccessPointControl = async (pointId, action) => {
    try {
      const token = localStorage.getItem("token");
      const config = { headers: { Authorization: `Bearer ${token}` } };
      
      await axios.post(`${API}/access-points/${pointId}/${action}`, {}, config);
      toast.success(`Gate ${action === 'open' ? 'opened' : 'closed'} successfully`);
      fetchData();
    } catch (error) {
      toast.error("Failed to control access point");
    }
  };

  const handleSensorToggle = async (sensorId) => {
    try {
      const token = localStorage.getItem("token");
      const config = { headers: { Authorization: `Bearer ${token}` } };
      
      await axios.post(`${API}/sensors/${sensorId}/toggle`, {}, config);
      toast.success("Sensor status updated");
      fetchData();
    } catch (error) {
      toast.error("Failed to toggle sensor");
    }
  };

  const getSpaceColor = (space) => {
    if (space.is_occupied) return "#ef4444"; // red
    if (space.status === "reserved") return "#eab308"; // yellow
    if (space.status === "maintenance") return "#6b7280"; // gray
    return "#22c55e"; // green
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-xl">Loading blueprint...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <Button variant="ghost" onClick={() => navigate("/locations")} data-testid="back-btn">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
              <div className="flex items-center space-x-2">
                <Grid className="h-8 w-8 text-cyan-600" />
                <span className="text-2xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                  Blueprint View
                </span>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Button variant="outline" size="icon" onClick={() => setZoom(z => Math.max(0.5, z - 0.1))} data-testid="zoom-out-btn">
                <ZoomOut className="h-4 w-4" />
              </Button>
              <span className="text-sm">{Math.round(zoom * 100)}%</span>
              <Button variant="outline" size="icon" onClick={() => setZoom(z => Math.min(2, z + 0.1))} data-testid="zoom-in-btn">
                <ZoomIn className="h-4 w-4" />
              </Button>
              <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-cyan-600 hover:bg-cyan-700" data-testid="upload-blueprint-btn">
                    <Upload className="h-4 w-4 mr-2" />
                    Upload Blueprint
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Upload Building Blueprint</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label>Blueprint Image</Label>
                      <Input type="file" accept="image/*" />
                    </div>
                    <p className="text-sm text-gray-600">
                      Upload your building floor plan. The system will overlay parking space locations on this blueprint.
                    </p>
                    <Button className="w-full bg-cyan-600 hover:bg-cyan-700">
                      Upload & Process
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-4 gap-6">
          {/* Blueprint Canvas */}
          <div className="lg:col-span-3">
            <Card className="border-none shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>{location?.name} - Building Blueprint</span>
                  <div className="flex items-center space-x-2">
                    <Badge className="bg-green-100 text-green-700">
                      {spaces.filter(s => !s.is_occupied).length} Available
                    </Badge>
                    <Badge className="bg-red-100 text-red-700">
                      {spaces.filter(s => s.is_occupied).length} Occupied
                    </Badge>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-gray-100 rounded-lg overflow-auto" style={{ height: '600px' }}>
                  <div 
                    className="relative"
                    style={{ 
                      transform: `scale(${zoom})`,
                      transformOrigin: 'top left',
                      width: '1200px',
                      height: '800px',
                      background: blueprintUrl ? `url(${blueprintUrl})` : '#f3f4f6',
                      backgroundSize: 'contain',
                      backgroundRepeat: 'no-repeat'
                    }}
                  >
                    {/* Grid overlay if no blueprint */}
                    {!blueprintUrl && (
                      <div className="absolute inset-0" style={{
                        backgroundImage: 'linear-gradient(#e5e7eb 1px, transparent 1px), linear-gradient(90deg, #e5e7eb 1px, transparent 1px)',
                        backgroundSize: '50px 50px'
                      }} />
                    )}

                    {/* Parking Spaces */}
                    {spaces.map((space) => (
                      <div
                        key={space.id}
                        className="absolute rounded cursor-pointer hover:opacity-80 transition-opacity"
                        style={{
                          left: `${space.x_coordinate}px`,
                          top: `${space.y_coordinate}px`,
                          width: '40px',
                          height: '60px',
                          backgroundColor: getSpaceColor(space),
                          border: space.is_my_car ? '3px solid #3b82f6' : '1px solid #fff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'white',
                          fontSize: '12px',
                          fontWeight: 'bold'
                        }}
                        title={`Space ${space.space_number} - ${space.status}`}
                        data-testid={`space-${space.space_number}`}
                      >
                        {space.space_number}
                        {space.is_my_car && <Car className="absolute top-0 right-0 h-3 w-3" />}
                      </div>
                    ))}

                    {/* Access Points */}
                    {accessPoints.map((point) => (
                      <div
                        key={point.id}
                        className="absolute"
                        style={{
                          left: `${point.x_coordinate}px`,
                          top: `${point.y_coordinate}px`,
                        }}
                      >
                        <div className={`p-2 rounded-lg ${point.is_open ? 'bg-green-500' : 'bg-red-500'} text-white`}>
                          {point.is_open ? <DoorOpen className="h-6 w-6" /> : <DoorClosed className="h-6 w-6" />}
                        </div>
                      </div>
                    ))}

                    {/* Sensors */}
                    {sensors.map((sensor) => (
                      <div
                        key={sensor.id}
                        className="absolute"
                        style={{
                          left: `${sensor.x_coordinate}px`,
                          top: `${sensor.y_coordinate}px`,
                        }}
                      >
                        <div className={`p-1 rounded-full ${sensor.status === 'active' ? 'bg-blue-500' : 'bg-gray-400'}`}>
                          <Activity className="h-4 w-4 text-white" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Legend */}
                <div className="flex items-center justify-center space-x-6 mt-4 p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 bg-green-500 rounded"></div>
                    <span className="text-sm">Available</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 bg-red-500 rounded"></div>
                    <span className="text-sm">Occupied</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 bg-yellow-500 rounded"></div>
                    <span className="text-sm">Reserved</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 bg-gray-500 rounded"></div>
                    <span className="text-sm">Maintenance</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Control Panel */}
          <div className="lg:col-span-1 space-y-6">
            {/* Access Control */}
            <Card className="border-none shadow-md">
              <CardHeader>
                <CardTitle className="text-lg">Access Control Points</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {accessPoints.length === 0 ? (
                  <p className="text-sm text-gray-600">No access points configured</p>
                ) : (
                  accessPoints.map((point) => (
                    <div key={point.id} className="p-3 bg-gray-50 rounded-lg" data-testid={`access-point-${point.id}`}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-sm">{point.name}</span>
                        <Badge className={point.is_open ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}>
                          {point.is_open ? "Open" : "Closed"}
                        </Badge>
                      </div>
                      <p className="text-xs text-gray-600 mb-2">{point.type}</p>
                      <div className="flex space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1"
                          onClick={() => handleAccessPointControl(point.id, 'open')}
                          disabled={point.is_open}
                          data-testid={`open-gate-${point.id}`}
                        >
                          <DoorOpen className="h-3 w-3 mr-1" />
                          Open
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1"
                          onClick={() => handleAccessPointControl(point.id, 'close')}
                          disabled={!point.is_open}
                          data-testid={`close-gate-${point.id}`}
                        >
                          <DoorClosed className="h-3 w-3 mr-1" />
                          Close
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Sensors Status */}
            <Card className="border-none shadow-md">
              <CardHeader>
                <CardTitle className="text-lg">Smart Sensors</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {sensors.length === 0 ? (
                  <p className="text-sm text-gray-600">No sensors configured</p>
                ) : (
                  sensors.map((sensor) => (
                    <div key={sensor.id} className="p-3 bg-gray-50 rounded-lg" data-testid={`sensor-${sensor.id}`}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-sm">{sensor.name}</span>
                        <Badge className={sensor.status === 'active' ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-700"}>
                          {sensor.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-gray-600 mb-2">{sensor.type}</p>
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full"
                        onClick={() => handleSensorToggle(sensor.id)}
                        data-testid={`toggle-sensor-${sensor.id}`}
                      >
                        <Activity className="h-3 w-3 mr-1" />
                        Toggle Status
                      </Button>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Stats */}
            <Card className="border-none shadow-md">
              <CardHeader>
                <CardTitle className="text-lg">Real-Time Stats</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Total Spaces:</span>
                  <span className="font-bold">{spaces.length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Available:</span>
                  <span className="font-bold text-green-600">{spaces.filter(s => !s.is_occupied).length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Occupied:</span>
                  <span className="font-bold text-red-600">{spaces.filter(s => s.is_occupied).length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Occupancy:</span>
                  <span className="font-bold">
                    {spaces.length > 0 ? Math.round((spaces.filter(s => s.is_occupied).length / spaces.length) * 100) : 0}%
                  </span>
                </div>
                <div className="mt-4 pt-4 border-t">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Access Points:</span>
                    <span className="font-bold">{accessPoints.length}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Active Sensors:</span>
                    <span className="font-bold">{sensors.filter(s => s.status === 'active').length}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};

export default BlueprintViewer;

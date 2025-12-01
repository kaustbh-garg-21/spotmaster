import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import axios from "axios";
import { Car, ArrowLeft, Navigation, MapPin as MapPinIcon } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ParkingMapPage = () => {
  const navigate = useNavigate();
  const { locationId } = useParams();
  const [mapData, setMapData] = useState(null);
  const [myCarLocation, setMyCarLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeFloor, setActiveFloor] = useState(1);

  useEffect(() => {
    fetchMapData();
    findMyCar();
  }, [locationId]);

  const fetchMapData = async () => {
    try {
      const token = localStorage.getItem("token");
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const response = await axios.get(`${API}/parking/map/${locationId}`, config);
      setMapData(response.data);
      if (response.data.map && Object.keys(response.data.map).length > 0) {
        setActiveFloor(parseInt(Object.keys(response.data.map)[0]));
      }
    } catch (error) {
      toast.error("Failed to load parking map");
    } finally {
      setLoading(false);
    }
  };

  const findMyCar = async () => {
    try {
      const token = localStorage.getItem("token");
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const response = await axios.get(`${API}/parking/my-car/${locationId}`, config);
      setMyCarLocation(response.data);
    } catch (error) {
      // Car not parked at this location
    }
  };

  const getStatusColor = (status, isOccupied) => {
    if (isOccupied) return "bg-red-500";
    if (status === "reserved") return "bg-yellow-500";
    if (status === "maintenance") return "bg-gray-400";
    return "bg-green-500";
  };

  const getStatusText = (status, isOccupied) => {
    if (isOccupied) return "Occupied";
    if (status === "reserved") return "Reserved";
    if (status === "maintenance") return "Maintenance";
    return "Available";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-xl">Loading map...</div>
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
              <Button variant="ghost" onClick={() => navigate("/customer/portal")} data-testid="back-btn">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
              <div className="flex items-center space-x-2">
                <Car className="h-8 w-8 text-cyan-600" />
                <span className="text-2xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                  Parking Map
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Location Info */}
        <Card className="mb-6 border-none shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <MapPinIcon className="h-5 w-5 text-cyan-600" />
                <span>{mapData?.location?.name}</span>
              </div>
              <div className="flex items-center space-x-4">
                <Badge className="bg-green-100 text-green-700">
                  {mapData?.available} Available
                </Badge>
                <Badge className="bg-red-100 text-red-700">
                  {mapData?.occupied} Occupied
                </Badge>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600">
              {mapData?.location?.address}, {mapData?.location?.city}
            </p>
          </CardContent>
        </Card>

        {/* My Car Location */}
        {myCarLocation && (
          <Card className="mb-6 border-none shadow-md bg-cyan-50">
            <CardContent className="py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Car className="h-8 w-8 text-cyan-600" />
                  <div>
                    <h3 className="font-bold text-lg" data-testid="my-car-location">
                      Your car is parked at: {myCarLocation.location}
                    </h3>
                    <p className="text-sm text-gray-600">Vehicle: {myCarLocation.vehicle_number}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-600">Distance from entrance</p>
                  <p className="text-lg font-bold text-cyan-600">
                    {myCarLocation.distance_from_entrance}m
                  </p>
                </div>
              </div>
              <div className="mt-4 p-3 bg-white rounded-md">
                <div className="flex items-start space-x-2">
                  <Navigation className="h-5 w-5 text-cyan-600 mt-0.5" />
                  <div>
                    <p className="font-medium">Directions:</p>
                    <p className="text-gray-600">{myCarLocation.directions}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Floor Tabs */}
        <Card className="border-none shadow-md">
          <CardHeader>
            <CardTitle>Parking Spaces</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs value={activeFloor.toString()} onValueChange={(v) => setActiveFloor(parseInt(v))}>
              <TabsList className="mb-4">
                {mapData?.map && Object.keys(mapData.map).map((floor) => (
                  <TabsTrigger key={floor} value={floor} data-testid={`floor-tab-${floor}`}>
                    Floor {floor}
                  </TabsTrigger>
                ))}
              </TabsList>

              {mapData?.map && Object.keys(mapData.map).map((floor) => (
                <TabsContent key={floor} value={floor}>
                  {/* Legend */}
                  <div className="flex items-center space-x-6 mb-6 p-4 bg-gray-50 rounded-lg">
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
                    {myCarLocation && (
                      <div className="flex items-center space-x-2">
                        <div className="w-4 h-4 bg-blue-500 rounded border-2 border-blue-700"></div>
                        <span className="text-sm font-bold">Your Car</span>
                      </div>
                    )}
                  </div>

                  {/* Zones */}
                  <div className="space-y-8">
                    {Object.keys(mapData.map[floor]).sort().map((zone) => (
                      <div key={zone}>
                        <h3 className="text-xl font-bold mb-4 flex items-center space-x-2">
                          <span>Zone {zone}</span>
                          <Badge variant="outline">
                            {mapData.map[floor][zone].filter(s => !s.is_occupied).length} available
                          </Badge>
                        </h3>
                        <div className="grid grid-cols-10 gap-2">
                          {mapData.map[floor][zone].map((space) => (
                            <div
                              key={space.space_number}
                              className={`
                                relative aspect-square rounded-lg flex items-center justify-center
                                text-xs font-medium text-white cursor-pointer
                                hover:opacity-80 transition-opacity
                                ${space.is_my_car ? 'bg-blue-500 border-2 border-blue-700 ring-2 ring-blue-300' : getStatusColor(space.status, space.is_occupied)}
                              `}
                              title={`Space ${space.space_number} - ${getStatusText(space.status, space.is_occupied)}`}
                              data-testid={`parking-space-${space.space_number}`}
                            >
                              {space.space_number}
                              {space.is_my_car && (
                                <Car className="absolute top-0.5 right-0.5 h-3 w-3" />
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default ParkingMapPage;

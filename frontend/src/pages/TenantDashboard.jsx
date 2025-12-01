import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import axios from "axios";
import { Car, DollarSign, MapPin, TrendingUp, Users, LogOut, Menu } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const TenantDashboard = ({ onLogout }) => {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [revenueTrend, setRevenueTrend] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
    // Refresh data every 30 seconds
    const interval = setInterval(fetchDashboardData, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchDashboardData = async () => {
    try {
      const token = localStorage.getItem("token");
      const config = { headers: { Authorization: `Bearer ${token}` } };

      const [statsRes, trendRes] = await Promise.all([
        axios.get(`${API}/dashboard/stats`, config),
        axios.get(`${API}/dashboard/revenue-trend`, config),
      ]);

      setStats(statsRes.data);
      setRevenueTrend(trendRes.data);
    } catch (error) {
      toast.error("Failed to fetch dashboard data");
    } finally {
      setLoading(false);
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
          className="w-full justify-start mb-2 bg-cyan-50 text-cyan-700"
          onClick={() => navigate("/dashboard")}
          data-testid="nav-dashboard-btn"
        >
          <TrendingUp className="h-4 w-4 mr-2" />
          Dashboard
        </Button>
        <Button
          variant="ghost"
          className="w-full justify-start mb-2"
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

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
              Dashboard
            </h1>
            <div></div>
          </div>
        </header>

        <main className="p-6">
          <div className="max-w-7xl mx-auto">
            <h1
              className="text-4xl font-bold mb-8 hidden md:block"
              style={{ fontFamily: 'Space Grotesk, sans-serif' }}
              data-testid="dashboard-title"
            >
              Dashboard Overview
            </h1>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <Card className="border-none shadow-md">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Total Revenue</p>
                      <p className="text-3xl font-bold text-gray-900" data-testid="total-revenue">
                        ${stats?.total_revenue || 0}
                      </p>
                    </div>
                    <div className="bg-green-100 p-3 rounded-full">
                      <DollarSign className="h-6 w-6 text-green-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-none shadow-md">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Cars Today</p>
                      <p className="text-3xl font-bold text-gray-900" data-testid="cars-today">
                        {stats?.total_cars_today || 0}
                      </p>
                    </div>
                    <div className="bg-blue-100 p-3 rounded-full">
                      <Car className="h-6 w-6 text-blue-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-none shadow-md">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Locations</p>
                      <p className="text-3xl font-bold text-gray-900" data-testid="total-locations">
                        {stats?.total_locations || 0}
                      </p>
                    </div>
                    <div className="bg-purple-100 p-3 rounded-full">
                      <MapPin className="h-6 w-6 text-purple-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-none shadow-md">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Occupancy Rate</p>
                      <p className="text-3xl font-bold text-gray-900" data-testid="occupancy-rate">
                        {stats?.occupancy_rate || 0}%
                      </p>
                    </div>
                    <div className="bg-cyan-100 p-3 rounded-full">
                      <TrendingUp className="h-6 w-6 text-cyan-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Revenue and Spaces */}
            <div className="grid md:grid-cols-2 gap-6 mb-8">
              <Card className="border-none shadow-md">
                <CardHeader>
                  <CardTitle>Revenue Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Today</span>
                      <span className="text-xl font-bold" data-testid="revenue-today">
                        ${stats?.revenue_today || 0}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">This Month</span>
                      <span className="text-xl font-bold" data-testid="revenue-month">
                        ${stats?.revenue_this_month || 0}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">All Time</span>
                      <span className="text-xl font-bold">${stats?.total_revenue || 0}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-none shadow-md">
                <CardHeader>
                  <CardTitle>Space Utilization</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Total Spaces</span>
                      <span className="text-xl font-bold" data-testid="total-spaces">
                        {stats?.total_spaces || 0}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Occupied</span>
                      <span className="text-xl font-bold text-red-600" data-testid="occupied-spaces">
                        {stats?.occupied_spaces || 0}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Available</span>
                      <span className="text-xl font-bold text-green-600" data-testid="available-spaces">
                        {stats?.available_spaces || 0}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Revenue Trend */}
            {revenueTrend && (
              <Card className="border-none shadow-md">
                <CardHeader>
                  <CardTitle>7-Day Revenue Trend</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {revenueTrend.labels.map((label, idx) => (
                      <div key={idx} className="flex items-center space-x-4">
                        <span className="text-sm text-gray-600 w-24">{label}</span>
                        <div className="flex-1 bg-gray-200 rounded-full h-6 relative overflow-hidden">
                          <div
                            className="bg-cyan-600 h-full rounded-full flex items-center justify-end pr-2"
                            style={{
                              width: `${Math.min(
                                (revenueTrend.data[idx] / Math.max(...revenueTrend.data)) * 100,
                                100
                              )}%`,
                            }}
                          >
                            <span className="text-xs text-white font-medium">
                              ${revenueTrend.data[idx]}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default TenantDashboard;

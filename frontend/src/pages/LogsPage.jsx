import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import axios from "axios";
import { Car, MapPin, TrendingUp, Users, LogOut, Menu } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const LogsPage = ({ onLogout }) => {
  const navigate = useNavigate();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLogs();
    // Refresh logs every 30 seconds
    const interval = setInterval(fetchLogs, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchLogs = async () => {
    try {
      const token = localStorage.getItem("token");
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const response = await axios.get(`${API}/logs`, config);
      setLogs(response.data.sort((a, b) => new Date(b.entry_time) - new Date(a.entry_time)));
    } catch (error) {
      toast.error("Failed to fetch logs");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    onLogout();
    navigate("/login");
  };

  const formatDateTime = (isoString) => {
    if (!isoString) return "-";
    return new Date(isoString).toLocaleString();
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
          className="w-full justify-start mb-2"
          onClick={() => navigate("/locations")}
          data-testid="nav-locations-btn"
        >
          <MapPin className="h-4 w-4 mr-2" />
          Locations
        </Button>
        <Button
          variant="ghost"
          className="w-full justify-start mb-2 bg-cyan-50 text-cyan-700"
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
              Entry/Exit Logs
            </h1>
            <div></div>
          </div>
        </header>

        <main className="p-6">
          <div className="max-w-7xl mx-auto">
            <h1
              className="text-4xl font-bold mb-8 hidden md:block"
              style={{ fontFamily: 'Space Grotesk, sans-serif' }}
              data-testid="logs-title"
            >
              Entry/Exit Logs
            </h1>

            <Card className="border-none shadow-md">
              {loading ? (
                <div className="p-12 text-center">Loading...</div>
              ) : logs.length === 0 ? (
                <div className="p-12 text-center">
                  <Car className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold mb-2">No logs yet</h3>
                  <p className="text-gray-600">Entry and exit logs will appear here</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Vehicle Number</TableHead>
                        <TableHead>Entry Time</TableHead>
                        <TableHead>Exit Time</TableHead>
                        <TableHead>Duration</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {logs.map((log) => (
                        <TableRow key={log.id} data-testid="log-row">
                          <TableCell className="font-medium">{log.vehicle_number}</TableCell>
                          <TableCell>{formatDateTime(log.entry_time)}</TableCell>
                          <TableCell>{formatDateTime(log.exit_time)}</TableCell>
                          <TableCell>
                            {log.duration ? `${log.duration} mins` : "-"}
                          </TableCell>
                          <TableCell className="font-bold">${log.amount || 0}</TableCell>
                          <TableCell>
                            {log.exit_time ? (
                              <Badge className="bg-green-100 text-green-700 hover:bg-green-100">
                                Completed
                              </Badge>
                            ) : (
                              <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">
                                In Progress
                              </Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
};

export default LogsPage;

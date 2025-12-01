import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import axios from "axios";
import { Car, MapPin, Plus, TrendingUp, Users, LogOut, Menu, Mail } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const UsersPage = ({ onLogout }) => {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "staff",
  });

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem("token");
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const response = await axios.get(`${API}/users`, config);
      setUsers(response.data);
    } catch (error) {
      toast.error("Failed to fetch users");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      const tenantId = JSON.parse(atob(token.split('.')[1])).id;
      const config = { headers: { Authorization: `Bearer ${token}` } };
      
      await axios.post(
        `${API}/users`,
        {
          tenant_id: tenantId,
          name: formData.name,
          email: formData.email,
          password: formData.password,
          role: formData.role,
        },
        config
      );
      
      toast.success("User created successfully!");
      setDialogOpen(false);
      setFormData({ name: "", email: "", password: "", role: "staff" });
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to create user");
    }
  };

  const handleLogout = () => {
    onLogout();
    navigate("/login");
  };

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case "admin":
        return "bg-red-100 text-red-700 hover:bg-red-100";
      case "manager":
        return "bg-blue-100 text-blue-700 hover:bg-blue-100";
      default:
        return "bg-gray-100 text-gray-700 hover:bg-gray-100";
    }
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
          className="w-full justify-start mb-2"
          onClick={() => navigate("/logs")}
          data-testid="nav-logs-btn"
        >
          <Car className="h-4 w-4 mr-2" />
          Entry/Exit Logs
        </Button>
        <Button
          variant="ghost"
          className="w-full justify-start mb-2 bg-cyan-50 text-cyan-700"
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
              Users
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
                data-testid="users-title"
              >
                User Management
              </h1>
              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-cyan-600 hover:bg-cyan-700" data-testid="add-user-btn">
                    <Plus className="h-4 w-4 mr-2" />
                    Add User
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create New User</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <Label htmlFor="name">Full Name</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        required
                        data-testid="user-name-input"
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
                        data-testid="user-email-input"
                      />
                    </div>
                    <div>
                      <Label htmlFor="password">Password</Label>
                      <Input
                        id="password"
                        type="password"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        required
                        data-testid="user-password-input"
                      />
                    </div>
                    <div>
                      <Label htmlFor="role">Role</Label>
                      <Select value={formData.role} onValueChange={(value) => setFormData({ ...formData, role: value })}>
                        <SelectTrigger data-testid="user-role-select">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="staff">Staff</SelectItem>
                          <SelectItem value="manager">Manager</SelectItem>
                          <SelectItem value="admin">Admin</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <Button type="submit" className="w-full bg-cyan-600 hover:bg-cyan-700" data-testid="create-user-btn">
                      Create User
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            {loading ? (
              <div className="text-center py-12">Loading...</div>
            ) : users.length === 0 ? (
              <Card className="border-none shadow-md">
                <CardContent className="py-12 text-center">
                  <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold mb-2">No users yet</h3>
                  <p className="text-gray-600 mb-4">Add users to manage your parking locations</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {users.map((user) => (
                  <Card key={user.id} className="border-none shadow-md hover:shadow-lg transition-shadow duration-300" data-testid="user-card">
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="bg-cyan-100 p-3 rounded-full">
                          <Users className="h-6 w-6 text-cyan-600" />
                        </div>
                        <Badge className={getRoleBadgeColor(user.role)}>
                          {user.role}
                        </Badge>
                      </div>
                      <h3 className="text-xl font-bold mb-2">{user.name}</h3>
                      <div className="flex items-center text-gray-600 text-sm">
                        <Mail className="h-4 w-4 mr-2" />
                        {user.email}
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

export default UsersPage;

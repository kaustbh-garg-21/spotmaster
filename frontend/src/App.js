import { useState, useEffect } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import TenantDashboard from "./pages/TenantDashboard";
import LocationsPage from "./pages/LocationsPage";
import BookingPage from "./pages/BookingPage";
import LogsPage from "./pages/LogsPage";
import UsersPage from "./pages/UsersPage";
import CustomerRegisterPage from "./pages/CustomerRegisterPage";
import CustomerLoginPage from "./pages/CustomerLoginPage";
import CustomerPortalPage from "./pages/CustomerPortalPage";
import ParkingMapPage from "./pages/ParkingMapPage";
import RFIDScanSimulator from "./pages/RFIDScanSimulator";
import BlueprintViewer from "./pages/BlueprintViewer";
import { Toaster } from "@/components/ui/sonner";

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userType, setUserType] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const type = localStorage.getItem("userType");
    if (token) {
      setIsAuthenticated(true);
      setUserType(type);
    }
  }, []);

  const handleLogin = (token, type) => {
    localStorage.setItem("token", token);
    localStorage.setItem("userType", type);
    setIsAuthenticated(true);
    setUserType(type);
  };

  const handleLogout = () => {
    localStorage.clear();
    setIsAuthenticated(false);
    setUserType(null);
  };

  return (
    <div className="App">
      <Toaster position="top-right" />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage onLogin={handleLogin} />} />
          <Route path="/register" element={<RegisterPage onLogin={handleLogin} />} />
          <Route path="/booking" element={<BookingPage />} />
          
          {/* Customer Routes */}
          <Route path="/customer/register" element={<CustomerRegisterPage onLogin={handleLogin} />} />
          <Route path="/customer/login" element={<CustomerLoginPage onLogin={handleLogin} />} />
          <Route
            path="/customer/portal"
            element={
              isAuthenticated && userType === "customer" ? (
                <CustomerPortalPage onLogout={handleLogout} />
              ) : (
                <Navigate to="/customer/login" />
              )
            }
          />
          <Route
            path="/customer/map/:locationId"
            element={
              isAuthenticated && userType === "customer" ? (
                <ParkingMapPage />
              ) : (
                <Navigate to="/customer/login" />
              )
            }
          />
          <Route
            path="/customer/rfid-scan"
            element={
              isAuthenticated && userType === "customer" ? (
                <RFIDScanSimulator />
              ) : (
                <Navigate to="/customer/login" />
              )
            }
          />
          
          {/* Tenant Routes */}
          <Route
            path="/dashboard"
            element={
              isAuthenticated && (userType === "tenant" || userType === "user") ? (
                <TenantDashboard onLogout={handleLogout} />
              ) : (
                <Navigate to="/login" />
              )
            }
          />
          <Route
            path="/locations"
            element={
              isAuthenticated && (userType === "tenant" || userType === "user") ? (
                <LocationsPage onLogout={handleLogout} />
              ) : (
                <Navigate to="/login" />
              )
            }
          />
          <Route
            path="/blueprint/:locationId"
            element={
              isAuthenticated && (userType === "tenant" || userType === "user") ? (
                <BlueprintViewer />
              ) : (
                <Navigate to="/login" />
              )
            }
          />
          <Route
            path="/logs"
            element={
              isAuthenticated && (userType === "tenant" || userType === "user") ? (
                <LogsPage onLogout={handleLogout} />
              ) : (
                <Navigate to="/login" />
              )
            }
          />
          <Route
            path="/users"
            element={
              isAuthenticated && (userType === "tenant" || userType === "user") ? (
                <UsersPage onLogout={handleLogout} />
              ) : (
                <Navigate to="/login" />
              )
            }
          />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;

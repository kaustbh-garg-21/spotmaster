import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Car, BarChart3, Users, MapPin, Clock, Shield } from "lucide-react";

const LandingPage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-cyan-50">
      {/* Navigation */}
      <nav className="border-b bg-white/80 backdrop-blur-md fixed w-full top-0 z-50">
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
                variant="ghost"
                onClick={() => navigate("/customer/register")}
                data-testid="nav-customer-register-btn"
              >
                Customer Portal
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate("/login")}
                data-testid="nav-login-btn"
              >
                Tenant Login
              </Button>
              <Button
                onClick={() => navigate("/register")}
                className="bg-cyan-600 hover:bg-cyan-700"
                data-testid="nav-register-btn"
              >
                Get Started
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <h1
            className="text-5xl sm:text-6xl lg:text-7xl font-bold mb-6 bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 bg-clip-text text-transparent"
            style={{ fontFamily: 'Space Grotesk, sans-serif' }}
            data-testid="hero-title"
          >
            Smart Parking Management
          </h1>
          <p className="text-lg sm:text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
            Revolutionize your parking operations with real-time tracking, intelligent analytics, 
            and seamless booking experiences. Manage 500+ spaces per location with ease.
          </p>
          <div className="flex justify-center space-x-4">
            <Button
              size="lg"
              className="bg-cyan-600 hover:bg-cyan-700 text-lg px-8 py-6 rounded-full"
              onClick={() => navigate("/register")}
              data-testid="hero-get-started-btn"
            >
              Get Started Free
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="text-lg px-8 py-6 rounded-full"
              onClick={() => navigate("/booking")}
              data-testid="hero-book-space-btn"
            >
              Book a Space
            </Button>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20 px-4 bg-white/50">
        <div className="max-w-7xl mx-auto">
          <h2
            className="text-4xl font-bold text-center mb-12"
            style={{ fontFamily: 'Space Grotesk, sans-serif' }}
          >
            Powerful Features for Modern Parking
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <Card className="border-none shadow-lg hover:shadow-xl transition-shadow duration-300">
              <CardContent className="pt-6">
                <div className="bg-cyan-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                  <BarChart3 className="h-6 w-6 text-cyan-600" />
                </div>
                <h3 className="text-xl font-semibold mb-2" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                  Real-Time Analytics
                </h3>
                <p className="text-gray-600">
                  Track revenue, occupancy rates, and car flow with dynamic dashboards and insights.
                </p>
              </CardContent>
            </Card>

            <Card className="border-none shadow-lg hover:shadow-xl transition-shadow duration-300">
              <CardContent className="pt-6">
                <div className="bg-blue-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                  <MapPin className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="text-xl font-semibold mb-2" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                  Multi-Location Support
                </h3>
                <p className="text-gray-600">
                  Manage multiple parking locations with 500+ spaces each from a single dashboard.
                </p>
              </CardContent>
            </Card>

            <Card className="border-none shadow-lg hover:shadow-xl transition-shadow duration-300">
              <CardContent className="pt-6">
                <div className="bg-indigo-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                  <Clock className="h-6 w-6 text-indigo-600" />
                </div>
                <h3 className="text-xl font-semibold mb-2" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                  Entry/Exit Logging
                </h3>
                <p className="text-gray-600">
                  Automatically track vehicle entry and exit times with IoT device integration.
                </p>
              </CardContent>
            </Card>

            <Card className="border-none shadow-lg hover:shadow-xl transition-shadow duration-300">
              <CardContent className="pt-6">
                <div className="bg-teal-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                  <Users className="h-6 w-6 text-teal-600" />
                </div>
                <h3 className="text-xl font-semibold mb-2" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                  Multi-Tenant System
                </h3>
                <p className="text-gray-600">
                  Support multiple organizations with separate user management and access controls.
                </p>
              </CardContent>
            </Card>

            <Card className="border-none shadow-lg hover:shadow-xl transition-shadow duration-300">
              <CardContent className="pt-6">
                <div className="bg-purple-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                  <Car className="h-6 w-6 text-purple-600" />
                </div>
                <h3 className="text-xl font-semibold mb-2" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                  Smart Booking System
                </h3>
                <p className="text-gray-600">
                  Allow customers to book parking spaces in advance with instant confirmation.
                </p>
              </CardContent>
            </Card>

            <Card className="border-none shadow-lg hover:shadow-xl transition-shadow duration-300">
              <CardContent className="pt-6">
                <div className="bg-pink-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                  <Shield className="h-6 w-6 text-pink-600" />
                </div>
                <h3 className="text-xl font-semibold mb-2" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                  Secure & Reliable
                </h3>
                <p className="text-gray-600">
                  Enterprise-grade security with JWT authentication and encrypted data storage.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h2
            className="text-4xl font-bold mb-6"
            style={{ fontFamily: 'Space Grotesk, sans-serif' }}
          >
            Ready to Transform Your Parking Operations?
          </h2>
          <p className="text-lg text-gray-600 mb-8">
            Join hundreds of parking operators who trust SpotMaster to manage their facilities.
          </p>
          <Button
            size="lg"
            className="bg-cyan-600 hover:bg-cyan-700 text-lg px-10 py-6 rounded-full"
            onClick={() => navigate("/register")}
            data-testid="cta-get-started-btn"
          >
            Start Your Free Trial
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <div className="flex items-center justify-center space-x-2 mb-4">
            <Car className="h-6 w-6" />
            <span className="text-xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
              SpotMaster
            </span>
          </div>
          <p className="text-gray-400">
            © 2024 SpotMaster. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;

import { Routes, Route, Navigate } from "react-router-dom";

import Login from "./components/Login";
import Register from "./components/Register";
import Dashboard from "./pages/Dashboard";
import AdminDashboard from "./pages/admin/AdminDashboard";
import CategoryManagement from "./pages/admin/CategoryManagement";
import ServiceManagement from "./pages/admin/ServiceManagement";
import UserManagement from "./pages/admin/UserManagement";
import Services from "./pages/Services";
import ServiceDetails from "./pages/admin/ServiceDetails";
// Read logged-in user details.
const getStoredUser = () => {
  const userData = sessionStorage.getItem("user");

  if (!userData) return null;

  try {
    return JSON.parse(userData);
  } catch {
    return null;
  }
};

// Protect Admin Dashboard.
function AdminRoute() {
  const user = getStoredUser();
  const token = sessionStorage.getItem("token");

  if (!token || !user) {
    return <Navigate to="/" replace />;
  }

  if (user.role !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }

  return <AdminDashboard />;
}

// Protect Customer Dashboard.
function CustomerRoute() {
  const user = getStoredUser();
  const token = sessionStorage.getItem("token");

  if (!token || !user) {
    return <Navigate to="/" replace />;
  }

  if (user.role !== "customer") {
    return <Navigate to="/" replace />;
  }

  return <Dashboard />;
}

// Protect Category Management page.
function AdminRouteWithCategory() {
  const user = getStoredUser();
  const token = sessionStorage.getItem("token");

  if (!token || !user) {
    return <Navigate to="/" replace />;
  }

  if (user.role !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }

  return <CategoryManagement />;
}
function AdminRouteWithService() {
  const user = getStoredUser();
  const token = sessionStorage.getItem("token");

  if (!token || !user) {
    return <Navigate to="/" replace />;
  }

  if (user.role !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }

  return <ServiceManagement />;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />

      <Route path="/register" element={<Register />} />

      <Route path="/dashboard" element={<CustomerRoute />} />

      <Route path="/admin/dashboard" element={<AdminRoute />} />

      <Route path="/admin/categories" element={<AdminRouteWithCategory />} />
      <Route path="/admin/services" element={<AdminRouteWithService />} />
      <Route path="/admin/users" element={<UserManagement />} />
      <Route path="/services" element={<Services />} />
      <Route path="/services/:id" element={<ServiceDetails />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;

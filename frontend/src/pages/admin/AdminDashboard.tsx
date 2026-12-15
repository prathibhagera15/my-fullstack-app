import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import request from "../../utils/request";
import {
  getCategories,
  getServices,
  getUsers,
} from "../../constants.tsx/apiEndpoints";

// Shape of the logged-in user saved by Login in sessionStorage.
interface StoredUser {
  name?: string;
  email?: string;
  role?: string;
}

// Only the field we need from each user to calculate the counts.
interface UserSummary {
  role: string;
}

// Counts shown on the Users card.
interface UserCounts {
  total: number;
  customers: number;
  professionals: number;
}

// Read the logged-in user safely. Returns an empty object if nothing valid is stored.
const getStoredUser = (): StoredUser => {
  try {
    const raw = sessionStorage.getItem("user");
    return raw ? (JSON.parse(raw) as StoredUser) : {};
  } catch {
    return {};
  }
};

// Small inline icons (no extra dependency needed).
const icons = {
  dashboard: (
    <path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" />
  ),
  categories: (
    <path d="M4 4h6v6H4V4zm10 0h6v6h-6V4zM4 14h6v6H4v-6zm10 3a3 3 0 106 0 3 3 0 00-6 0z" />
  ),
  services: (
    <path d="M22.7 19l-9.1-9.1c.9-2.3.4-5-1.5-6.9-2-2-5-2.4-7.4-1.3L9 6 6 9 1.6 4.7C.4 7.1.9 10.1 2.9 12.1c1.9 1.9 4.6 2.4 6.9 1.5l9.1 9.1c.4.4 1 .4 1.4 0l2.3-2.3c.5-.4.5-1.1.1-1.4z" />
  ),
  users: (
    <path d="M16 11a4 4 0 10-8 0 4 4 0 008 0zM4 20c0-3.3 3.6-6 8-6s8 2.7 8 6v1H4v-1z" />
  ),
  logout: (
    <path d="M10 17l1.4-1.4-2.6-2.6H20v-2H8.8l2.6-2.6L10 7l-5 5 5 5zM4 5h8V3H4a2 2 0 00-2 2v14a2 2 0 002 2h8v-2H4V5z" />
  ),
  menu: <path d="M3 6h18v2H3V6zm0 5h18v2H3v-2zm0 5h18v2H3v-2z" />,
  close: (
    <path d="M18.3 5.7L12 12l6.3 6.3-1.4 1.4L10.6 13.4 4.3 19.7 2.9 18.3 9.2 12 2.9 5.7 4.3 4.3l6.3 6.3 6.3-6.3 1.4 1.4z" />
  ),
  arrow: <path d="M5 12h12.2l-4.6-4.6L14 6l7 7-7 7-1.4-1.4 4.6-4.6H5v-2z" />,
};

function Icon({
  name,
  className = "h-5 w-5",
}: {
  name: keyof typeof icons;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      {icons[name]}
    </svg>
  );
}

// Sidebar menu items.
const menuItems: {
  label: string;
  path: string;
  icon: keyof typeof icons;
}[] = [
  { label: "Dashboard", path: "/admin/dashboard", icon: "dashboard" },
  { label: "Categories", path: "/admin/categories", icon: "categories" },
  { label: "Services", path: "/admin/services", icon: "services" },
  { label: "Users", path: "/admin/users", icon: "users" },
];

function AdminDashboard() {
  const navigate = useNavigate();
  const user = getStoredUser();

  // Controls the sidebar drawer on mobile and tablet.
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Real counts from the existing APIs. null means "still loading or failed".
  const [categoryCount, setCategoryCount] = useState<number | null>(null);
  const [serviceCount, setServiceCount] = useState<number | null>(null);
  const [userCounts, setUserCounts] = useState<UserCounts | null>(null);

  // Logout Admin and clear the session.
  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    navigate("/");
  };

  // GET API: Fetch categories to show the total count.
  useEffect(() => {
    let isMounted = true;

    request(getCategories(), { method: "GET" })
      .then((response) => {
        if (isMounted) {
          setCategoryCount((response.categories || []).length);
        }
      })
      .catch((err) => {
        console.error("Failed to fetch categories:", err);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // GET API: Fetch services to show the total count.
  useEffect(() => {
    let isMounted = true;

    request(getServices(), { method: "GET" })
      .then((response) => {
        if (isMounted) {
          setServiceCount((response.services || []).length);
        }
      })
      .catch((err) => {
        console.error("Failed to fetch services:", err);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // GET API: Fetch users to show the total, customer and professional counts.
  useEffect(() => {
    let isMounted = true;

    request(getUsers(), { method: "GET" })
      .then((response) => {
        if (isMounted) {
          const users: UserSummary[] = response.users || [];

          setUserCounts({
            total: users.length,
            customers: users.filter((u) => u.role === "customer").length,
            professionals: users.filter((u) => u.role === "professional")
              .length,
          });
        }
      })
      .catch((err) => {
        console.error("Failed to fetch users:", err);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Show a dash while loading, or if the request failed.
  const formatCount = (count: number | null) =>
    count === null ? "—" : String(count);

  // First letter of the admin name for the avatar.
  const displayName = user.name || "Admin";
  const initial = displayName.charAt(0).toUpperCase();

  // Greeting based on the time of day.
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Dark overlay behind the sidebar on mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-[#172554] text-white transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="flex items-center justify-between px-6 py-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500 text-lg font-bold">
              G
            </div>

            <div>
              <p className="text-lg font-bold leading-tight">GharApp</p>
              <p className="text-xs text-blue-200">Admin Console</p>
            </div>
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-blue-200 hover:bg-white/10 lg:hidden"
            aria-label="Close menu"
          >
            <Icon name="close" />
          </button>
        </div>

        {/* Menu */}
        <nav className="flex-1 space-y-1 px-4">
          <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-blue-300">
            Menu
          </p>

          {menuItems.map((item) => {
            const isActive = item.path === "/admin/dashboard";

            return (
              <button
                key={item.label}
                onClick={() => {
                  navigate(item.path);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-orange-500 text-white shadow-sm"
                    : "text-blue-100 hover:bg-white/10"
                }`}
              >
                <Icon name={item.icon} />

                <span className="flex-1 text-left">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="border-t border-white/10 p-4">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-blue-100 hover:bg-white/10"
          >
            <Icon name="logout" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Area (pushed right on large screens to make room for the sidebar) */}
      <div className="lg:pl-64">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open menu"
            >
              <Icon name="menu" />
            </button>

            <div>
              <h1 className="text-lg font-bold text-slate-800">Dashboard</h1>
              <p className="hidden text-xs text-slate-500 sm:block">
                Overview of your GharApp platform
              </p>
            </div>
          </div>

          {/* Admin Profile */}
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-slate-800">
                {displayName}
              </p>
              <p className="text-xs text-slate-500">Administrator</p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#172554] text-sm font-bold text-white">
              {initial}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl space-y-8 p-4 sm:p-8">
          {/* Welcome Banner */}
          <section className="relative overflow-hidden rounded-2xl bg-[#172554] px-6 py-8 text-white shadow-sm sm:px-10">
            {/* Decorative circles */}
            <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-orange-500/20" />
            <div className="absolute -bottom-16 right-24 h-40 w-40 rounded-full bg-white/5" />

            <div className="relative">
              <p className="text-sm font-medium text-orange-300">{greeting}</p>

              <h2 className="mt-1 text-2xl font-bold sm:text-3xl">
                Welcome back, {displayName}
              </h2>

              <p className="mt-2 max-w-xl text-sm text-blue-100">
                Manage GharApp categories, services and users, and keep your
                platform organised from one place.
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  onClick={() => navigate("/admin/services")}
                  className="rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
                >
                  + Add Service
                </button>

                <button
                  onClick={() => navigate("/admin/categories")}
                  className="rounded-lg border border-white/30 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
                >
                  Manage Categories
                </button>
              </div>
            </div>
          </section>

          {/* Stats */}
          <section className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            {/* Categories stat */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                  Active Categories
                </p>

                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                  <Icon name="categories" />
                </div>
              </div>

              <p className="mt-3 text-3xl font-bold text-slate-800">
                {formatCount(categoryCount)}
              </p>
            </div>

            {/* Services stat */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                  Active Services
                </p>

                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                  <Icon name="services" />
                </div>
              </div>

              <p className="mt-3 text-3xl font-bold text-slate-800">
                {formatCount(serviceCount)}
              </p>
            </div>

            {/* Users stat */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                  Registered Users
                </p>

                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-50 text-green-600">
                  <Icon name="users" />
                </div>
              </div>

              <p className="mt-3 text-3xl font-bold text-slate-800">
                {formatCount(userCounts ? userCounts.total : null)}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                {userCounts
                  ? `${userCounts.customers} customers · ${userCounts.professionals} professionals`
                  : "Loading..."}
              </p>
            </div>
          </section>

          {/* Modules */}
          <section>
            <div className="mb-4">
              <h3 className="text-lg font-bold text-slate-800">Modules</h3>
              <p className="text-sm text-slate-500">
                Jump straight to the area you want to manage.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {/* Categories Card */}
              <button
                onClick={() => navigate("/admin/categories")}
                className="group rounded-xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:border-orange-300 hover:shadow-lg"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#172554] text-white">
                  <Icon name="categories" className="h-6 w-6" />
                </div>

                <h4 className="mt-4 text-lg font-semibold text-slate-800">
                  Categories
                </h4>

                <p className="mt-2 text-sm text-slate-500">
                  Create and manage service categories.
                </p>

                <p className="mt-4 flex items-center gap-2 text-sm font-medium text-orange-600">
                  Manage Categories
                  <Icon
                    name="arrow"
                    className="h-4 w-4 transition group-hover:translate-x-1"
                  />
                </p>
              </button>

              {/* Services Card */}
              <button
                onClick={() => navigate("/admin/services")}
                className="group rounded-xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:border-orange-300 hover:shadow-lg"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-500 text-white">
                  <Icon name="services" className="h-6 w-6" />
                </div>

                <h4 className="mt-4 text-lg font-semibold text-slate-800">
                  Services
                </h4>

                <p className="mt-2 text-sm text-slate-500">
                  Manage services and pricing.
                </p>

                <p className="mt-4 flex items-center gap-2 text-sm font-medium text-orange-600">
                  Manage Services
                  <Icon
                    name="arrow"
                    className="h-4 w-4 transition group-hover:translate-x-1"
                  />
                </p>
              </button>

              {/* Users Card */}
              <button
                onClick={() => navigate("/admin/users")}
                className="group rounded-xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:border-orange-300 hover:shadow-lg"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-600 text-white">
                  <Icon name="users" className="h-6 w-6" />
                </div>

                <h4 className="mt-4 text-lg font-semibold text-slate-800">
                  Users
                </h4>

                <p className="mt-2 text-sm text-slate-500">
                  View registered customers and professionals.
                </p>

                <p className="mt-4 flex items-center gap-2 text-sm font-medium text-orange-600">
                  View Users
                  <Icon
                    name="arrow"
                    className="h-4 w-4 transition group-hover:translate-x-1"
                  />
                </p>
              </button>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

export default AdminDashboard;

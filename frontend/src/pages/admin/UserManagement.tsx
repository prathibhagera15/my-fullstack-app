import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

import request from "../../utils/request";
import { getUsers, getUserById } from "../../constants.tsx/apiEndpoints";

// Define the structure of a user returned by the backend.
interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
  phone?: string;
  address?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

// Shape of the logged-in user saved by Login in sessionStorage.
interface StoredUser {
  name?: string;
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
  search: (
    <path d="M15.5 14h-.8l-.3-.3A6.5 6.5 0 109.5 16a6.5 6.5 0 004.2-1.6l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0a4.5 4.5 0 110-9 4.5 4.5 0 010 9z" />
  ),
  mail: (
    <path d="M20 4H4a2 2 0 00-2 2v12a2 2 0 002 2h16a2 2 0 002-2V6a2 2 0 00-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
  ),
  phone: (
    <path d="M6.6 10.8a15.1 15.1 0 006.6 6.6l2.2-2.2a1 1 0 011-.25 11.4 11.4 0 003.6.57 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.57a1 1 0 01-.25 1L6.6 10.8z" />
  ),
  location: (
    <path d="M12 2a7 7 0 00-7 7c0 5.3 7 13 7 13s7-7.7 7-13a7 7 0 00-7-7zm0 9.5a2.5 2.5 0 110-5 2.5 2.5 0 010 5z" />
  ),
  calendar: (
    <path d="M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V6a2 2 0 00-2-2zm0 16H5V10h14v10z" />
  ),
  shield: (
    <path d="M12 1L3 5v6c0 5.5 3.8 10.7 9 12 5.2-1.3 9-6.5 9-12V5l-9-4zm-1 15l-4-4 1.4-1.4L11 13.2l5.6-5.6L18 9l-7 7z" />
  ),
  id: (
    <path d="M3 5a2 2 0 012-2h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5zm5 3a2 2 0 100 4 2 2 0 000-4zm-3 8h6v-1c0-1.7-2-2.5-3-2.5S5 13.3 5 15v1zm9-7v2h5V9h-5zm0 4v2h5v-2h-5z" />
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

// Role filter tabs. An empty value means "all roles".
const roleTabs = [
  { label: "All", value: "" },
  { label: "Customers", value: "customer" },
  { label: "Professionals", value: "professional" },
  { label: "Admins", value: "admin" },
];

// Badge colours for each role.
const roleStyles: Record<string, string> = {
  customer: "bg-blue-50 text-blue-700",
  professional: "bg-orange-50 text-orange-600",
  admin: "bg-slate-200 text-slate-700",
};

// Show a date such as "12 Nov 2026". Returns a dash if the date is missing.
const formatDate = (value?: string) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};

// Show a date and time such as "12 Nov 2026, 4:30 pm".
const formatDateTime = (value?: string) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      });
};

// One row inside the details panel (icon, label and value).
function DetailRow({
  icon,
  label,
  value,
}: {
  icon: keyof typeof icons;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[#172554]">
        <Icon name={icon} className="h-5 w-5" />
      </div>

      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
          {label}
        </p>
        <p className="mt-0.5 break-words text-sm font-semibold text-slate-800">
          {value}
        </p>
      </div>
    </div>
  );
}

function UserManagement() {
  const navigate = useNavigate();
  const user = getStoredUser();

  // Store users received from MongoDB.
  const [users, setUsers] = useState<User[]>([]);

  // Manage loading and error messages.
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Controls the sidebar drawer on mobile and tablet.
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Search text and role filter (they filter the list on the page only).
  const [searchText, setSearchText] = useState("");
  const [filterRole, setFilterRole] = useState("");

  // Details panel: which user is open, the loaded details and their status.
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  // Remembers the latest clicked user, so a slow older request can't overwrite a newer one.
  const latestRequestId = useRef("");

  // Logout Admin and clear the session.
  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    navigate("/");
  };

  // GET API: Fetch all registered users when the page opens.
  useEffect(() => {
    let isMounted = true;

    const loadUsers = async () => {
      try {
        const response = await request(getUsers(), {
          method: "GET",
        });

        // Update state only if the component is still mounted.
        if (isMounted) {
          setUsers(response.users || []);
        }
      } catch (error: unknown) {
        if (isMounted) {
          if (axios.isAxiosError(error)) {
            setError(error.response?.data?.message || "Unable to fetch users.");
          } else {
            setError("Something went wrong while fetching users.");
          }
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadUsers();

    // Prevent state updates after the component is unmounted.
    return () => {
      isMounted = false;
    };
  }, []);

  // GET BY ID API: Open the details panel and fetch the selected user.
  const handleViewUser = async (id: string) => {
    latestRequestId.current = id;

    setSelectedUserId(id);
    setSelectedUser(null);
    setDetailError("");
    setDetailLoading(true);

    try {
      const response = await request(getUserById(id), {
        method: "GET",
      });

      // Ignore this response if the admin has already opened another user.
      if (latestRequestId.current !== id) return;

      // Works whether the backend returns { user: {...} } or the user directly.
      setSelectedUser(response.user || response);
    } catch (error: unknown) {
      if (latestRequestId.current !== id) return;

      if (axios.isAxiosError(error)) {
        setDetailError(
          error.response?.data?.message || "Unable to fetch user details.",
        );
      } else {
        setDetailError("Something went wrong while fetching user details.");
      }
    } finally {
      if (latestRequestId.current === id) {
        setDetailLoading(false);
      }
    }
  };

  // Close the details panel and clear its data.
  const handleCloseDetails = () => {
    latestRequestId.current = "";
    setSelectedUserId(null);
    setSelectedUser(null);
    setDetailError("");
    setDetailLoading(false);
  };

  // Close the panel when the admin presses the Escape key.
  useEffect(() => {
    if (!selectedUserId) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        latestRequestId.current = "";
        setSelectedUserId(null);
        setSelectedUser(null);
        setDetailError("");
        setDetailLoading(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedUserId]);

  // First letter of the admin name for the avatar.
  const displayName = user.name || "Admin";
  const initial = displayName.charAt(0).toUpperCase();

  // Counts for the summary cards.
  const customerCount = users.filter((u) => u.role === "customer").length;
  const professionalCount = users.filter(
    (u) => u.role === "professional",
  ).length;

  // Apply the search text and role filter to the user list.
  const visibleUsers = users.filter((u) => {
    const matchesSearch = `${u.name} ${u.email}`
      .toLowerCase()
      .includes(searchText.trim().toLowerCase());

    const matchesRole = filterRole === "" || u.role === filterRole;

    return matchesSearch && matchesRole;
  });

  // While the details load, show the basic info we already have from the list.
  const basicInfo = users.find((u) => u._id === selectedUserId);
  const panelUser = selectedUser || basicInfo || null;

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
            const isActive = item.path === "/admin/users";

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
              <h1 className="text-lg font-bold text-slate-800">Users</h1>
              <p className="hidden text-xs text-slate-500 sm:block">
                Dashboard / Users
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

        <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-8">
          {/* Page Title */}
          <section className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-600 text-white">
              <Icon name="users" className="h-6 w-6" />
            </div>

            <div>
              <h2 className="text-2xl font-bold text-slate-800">
                User Management
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                View registered customers and professionals.
              </p>
            </div>
          </section>

          {/* Summary Cards */}
          <section className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm font-medium text-slate-500">Total Users</p>
              <p className="mt-3 text-3xl font-bold text-slate-800">
                {loading ? "—" : users.length}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm font-medium text-slate-500">Customers</p>
              <p className="mt-3 text-3xl font-bold text-blue-700">
                {loading ? "—" : customerCount}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm font-medium text-slate-500">
                Professionals
              </p>
              <p className="mt-3 text-3xl font-bold text-orange-600">
                {loading ? "—" : professionalCount}
              </p>
            </div>
          </section>

          {/* User List */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div>
                <h3 className="text-lg font-bold text-slate-800">All Users</h3>

                <p className="text-sm text-slate-500">
                  Showing {visibleUsers.length} of {users.length}
                </p>
              </div>

              {/* Search */}
              <div className="relative w-full lg:w-72">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
                  <Icon name="search" className="h-4 w-4" />
                </span>

                <input
                  type="search"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Search by name or email..."
                  aria-label="Search users"
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-4 text-sm outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>
            </div>

            {/* Role filter tabs */}
            <div className="mb-5 flex flex-wrap gap-2">
              {roleTabs.map((tab) => (
                <button
                  key={tab.label}
                  onClick={() => setFilterRole(tab.value)}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                    filterRole === tab.value
                      ? "bg-[#172554] text-white shadow-sm"
                      : "border border-slate-200 bg-white text-slate-600 hover:border-orange-400"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Loading */}
            {loading && (
              <p className="py-10 text-center text-slate-500">
                Loading users...
              </p>
            )}

            {/* Error */}
            {!loading && error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
              >
                {error}
              </div>
            )}

            {/* Empty State */}
            {!loading && !error && users.length === 0 && (
              <div className="py-12 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                  <Icon name="users" className="h-7 w-7" />
                </div>

                <h4 className="mt-4 text-lg font-semibold text-slate-700">
                  No users found
                </h4>

                <p className="mt-2 text-sm text-slate-500">
                  Registered users will appear here.
                </p>
              </div>
            )}

            {/* No search results */}
            {!loading &&
              !error &&
              users.length > 0 &&
              visibleUsers.length === 0 && (
                <p className="py-10 text-center text-slate-500">
                  No users match your search.
                </p>
              )}

            {/* Users Table */}
            {!loading && !error && visibleUsers.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                      <th className="pb-3 pr-4 font-semibold">User</th>
                      <th className="pb-3 pr-4 font-semibold">Role</th>
                      <th className="pb-3 pr-4 font-semibold">Status</th>
                      <th className="pb-3 pr-4 font-semibold">Joined</th>
                      <th className="pb-3 text-right font-semibold">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {visibleUsers.map((item) => (
                      <tr
                        key={item._id}
                        onClick={() => handleViewUser(item._id)}
                        className={`cursor-pointer hover:bg-slate-50 ${
                          selectedUserId === item._id ? "bg-orange-50/50" : ""
                        }`}
                      >
                        {/* Name and email */}
                        <td className="py-4 pr-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#172554] text-sm font-bold text-white">
                              {(item.name || "?").charAt(0).toUpperCase()}
                            </div>

                            <div className="min-w-0">
                              <p className="truncate font-semibold text-slate-800">
                                {item.name}
                              </p>
                              <p className="truncate text-xs text-slate-500">
                                {item.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Role */}
                        <td className="py-4 pr-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                              roleStyles[item.role] ||
                              "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {item.role}
                          </span>
                        </td>

                        {/* Status */}
                        <td className="py-4 pr-4">
                          {item.isActive === false ? (
                            <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-600">
                              Inactive
                            </span>
                          ) : (
                            <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">
                              Active
                            </span>
                          )}
                        </td>

                        {/* Joined date */}
                        <td className="py-4 pr-4 text-slate-600">
                          {formatDate(item.createdAt)}
                        </td>

                        {/* View details */}
                        <td className="py-4 text-right">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleViewUser(item._id);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
                          >
                            View Details
                            <Icon name="arrow" className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </main>
      </div>

      {/* User Details Panel (slides in from the right) */}
      {selectedUserId && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/60"
          onClick={handleCloseDetails}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="user-details-title"
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col overflow-y-auto bg-slate-50 shadow-2xl"
          >
            {/* Panel Header */}
            <div className="relative overflow-hidden bg-[#172554] px-6 pb-8 pt-6 text-white">
              <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-orange-500/20" />

              <div className="relative flex items-center justify-between">
                <h3
                  id="user-details-title"
                  className="text-sm font-semibold uppercase tracking-wider text-orange-300"
                >
                  User Details
                </h3>

                <button
                  type="button"
                  onClick={handleCloseDetails}
                  className="rounded-lg p-1 text-blue-200 hover:bg-white/10"
                  aria-label="Close details"
                >
                  <Icon name="close" />
                </button>
              </div>

              {panelUser && (
                <div className="relative mt-6 flex items-center gap-4">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-orange-500 text-2xl font-bold">
                    {(panelUser.name || "?").charAt(0).toUpperCase()}
                  </div>

                  <div className="min-w-0">
                    <h4 className="truncate text-xl font-bold">
                      {panelUser.name}
                    </h4>

                    <p className="truncate text-sm text-blue-200">
                      {panelUser.email}
                    </p>

                    <div className="mt-2 flex flex-wrap gap-2">
                      <span
                        className={`rounded-full px-3 py-0.5 text-xs font-medium capitalize ${
                          roleStyles[panelUser.role] ||
                          "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {panelUser.role}
                      </span>

                      {panelUser.isActive === false ? (
                        <span className="rounded-full bg-red-50 px-3 py-0.5 text-xs font-medium text-red-600">
                          Inactive
                        </span>
                      ) : (
                        <span className="rounded-full bg-green-100 px-3 py-0.5 text-xs font-medium text-green-700">
                          Active
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Panel Body */}
            <div className="flex-1 space-y-3 p-6">
              {/* Loading */}
              {detailLoading && (
                <div className="space-y-3">
                  {[1, 2, 3, 4].map((item) => (
                    <div
                      key={item}
                      className="h-16 animate-pulse rounded-xl bg-slate-200"
                    />
                  ))}
                </div>
              )}

              {/* Error */}
              {!detailLoading && detailError && (
                <div className="space-y-3">
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
                  >
                    {detailError}
                  </div>

                  <button
                    onClick={() => handleViewUser(selectedUserId)}
                    className="rounded-lg bg-[#172554] px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-900"
                  >
                    Try Again
                  </button>
                </div>
              )}

              {/* Details */}
              {!detailLoading && !detailError && selectedUser && (
                <>
                  <DetailRow
                    icon="mail"
                    label="Email Address"
                    value={selectedUser.email || "—"}
                  />

                  {selectedUser.phone && (
                    <DetailRow
                      icon="phone"
                      label="Phone"
                      value={selectedUser.phone}
                    />
                  )}

                  {selectedUser.address && (
                    <DetailRow
                      icon="location"
                      label="Address"
                      value={selectedUser.address}
                    />
                  )}

                  <DetailRow
                    icon="shield"
                    label="Role"
                    value={
                      selectedUser.role
                        ? selectedUser.role.charAt(0).toUpperCase() +
                          selectedUser.role.slice(1)
                        : "—"
                    }
                  />

                  <DetailRow
                    icon="calendar"
                    label="Joined"
                    value={formatDateTime(selectedUser.createdAt)}
                  />

                  {selectedUser.updatedAt && (
                    <DetailRow
                      icon="calendar"
                      label="Last Updated"
                      value={formatDateTime(selectedUser.updatedAt)}
                    />
                  )}

                  <DetailRow
                    icon="id"
                    label="User ID"
                    value={selectedUser._id}
                  />
                </>
              )}
            </div>

            {/* Panel Footer */}
            <div className="border-t border-slate-200 bg-white p-4">
              <button
                type="button"
                onClick={handleCloseDetails}
                className="w-full rounded-lg bg-slate-200 px-6 py-3 font-medium text-slate-700 hover:bg-slate-300"
              >
                Close
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

export default UserManagement;

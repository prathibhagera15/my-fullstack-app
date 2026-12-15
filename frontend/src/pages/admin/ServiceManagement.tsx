import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import request from "../../utils/request";
import {
  getServices,
  getCategories,
  createService,
  updateService,
  deleteService,
} from "../../constants.tsx/apiEndpoints";

// Service data structure
interface Service {
  _id: string;
  name: string;
  description: string;
  categoryId: {
    _id: string;
    name: string;
  };
  image: string;
  price: number;
  duration: number;
  isActive: boolean;
}

interface Category {
  _id: string;
  name: string;
}

interface ServiceFormData {
  name: string;
  description: string;
  categoryId: string;
  image: string;
  price: string;
  duration: string;
}

const initialFormData: ServiceFormData = {
  name: "",
  description: "",
  categoryId: "",
  image: "",
  price: "",
  duration: "",
};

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

// Read the backend error message if there is one, otherwise use our own message.
const getErrorMessage = (err: unknown, fallback: string) => {
  if (axios.isAxiosError(err)) {
    return err.response?.data?.message || fallback;
  }
  return fallback;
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
  plus: <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />,
  clock: (
    <path d="M12 2a10 10 0 100 20 10 10 0 000-20zm.5 5v5.2l4.3 2.5-.8 1.3-5-3V7h1.5z" />
  ),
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

// Sidebar menu items. "path" is empty for modules that are not built yet.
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

function ServiceManagement() {
  const navigate = useNavigate();
  const user = getStoredUser();

  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [categories, setCategories] = useState<Category[]>([]);

  const [formData, setFormData] = useState<ServiceFormData>(initialFormData);

  // Stores the ID of the service being edited. null means we are adding a new one.
  const [editingId, setEditingId] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);

  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");

  // Shows errors from actions outside the form (for example, delete)
  const [actionError, setActionError] = useState("");

  // Controls the sidebar drawer on mobile and tablet.
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Search text and category filter (they filter the list on the page only).
  const [searchText, setSearchText] = useState("");
  const [filterCategory, setFilterCategory] = useState("");

  // Logout Admin and clear the session.
  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    navigate("/");
  };

  // Update form values when admin enters data
  const handleChange = (
    event: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // GET API: Fetch services when the page loads
  useEffect(() => {
    let isMounted = true;

    request(getServices(), {
      method: "GET",
    })
      .then((response) => {
        if (isMounted) {
          setServices(response.services || []);
        }
      })
      .catch((err) => {
        console.error("Failed to fetch services:", err);

        if (isMounted) {
          setError(
            getErrorMessage(err, "Unable to load services. Please try again."),
          );
        }
      })
      .finally(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // GET API: Fetch categories for the dropdown
  useEffect(() => {
    let isMounted = true;

    request(getCategories(), {
      method: "GET",
    })
      .then((response) => {
        if (isMounted) {
          setCategories(response.categories || []);
        }
      })
      .catch((err) => {
        console.error("Failed to fetch categories:", err);

        if (isMounted) {
          setFormError("Unable to load categories.");
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Refresh services after create, update or delete
  const fetchServices = async () => {
    try {
      const response = await request(getServices(), {
        method: "GET",
      });

      setServices(response.services || []);
    } catch (err) {
      console.error("Failed to refresh services:", err);
      setError("Changes saved, but unable to refresh the list.");
    }
  };

  // Open an empty form for adding a new service
  const handleAddService = () => {
    setEditingId(null);
    setFormData(initialFormData);
    setFormError("");
    setFormSuccess("");
    setActionError("");
    setShowForm(true);
  };

  // Open the form filled with the selected service's details
  const handleEditService = (service: Service) => {
    setEditingId(service._id);

    setFormData({
      name: service.name,
      description: service.description,
      // The backend sends the category as an object, but the dropdown needs only its ID
      categoryId: service.categoryId?._id || "",
      image: service.image,
      // Inputs work with strings, so convert the numbers back
      price: String(service.price),
      duration: String(service.duration),
    });

    setFormError("");
    setFormSuccess("");
    setActionError("");
    setShowForm(true);
  };

  // POST API: Create a new service
  // PUT API: Update an existing service
  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setSaving(true);
    setFormError("");
    setFormSuccess("");
    setActionError("");

    try {
      // Price and duration are strings in the form, but the backend needs numbers
      const payload = {
        ...formData,
        price: Number(formData.price),
        duration: Number(formData.duration),
      };

      if (editingId) {
        // Editing: send the changes to the PUT API
        const response = await request(updateService(editingId), {
          method: "PUT",
          data: payload,
        });

        setFormSuccess(response.message || "Service updated successfully!");
      } else {
        // Adding: send the new service to the POST API
        const response = await request(createService(), {
          method: "POST",
          data: payload,
        });

        setFormSuccess(response.message || "Service created successfully!");
      }

      // Clear and close the form
      setFormData(initialFormData);
      setEditingId(null);
      setShowForm(false);

      // Refresh the service cards
      await fetchServices();
    } catch (err) {
      console.error("Failed to save service:", err);
      setFormError(
        getErrorMessage(
          err,
          editingId
            ? "Unable to update service. Please check your details."
            : "Unable to create service. Please check your details.",
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  // DELETE API: Remove a service after the admin confirms
  const handleDeleteService = async (id: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this service?",
    );

    if (!confirmed) return;

    setActionError("");
    setFormSuccess("");

    try {
      await request(deleteService(id), {
        method: "DELETE",
      });

      setFormSuccess("Service deleted successfully.");

      // Refresh the service cards
      await fetchServices();
    } catch (err) {
      console.error("Failed to delete service:", err);
      setActionError(getErrorMessage(err, "Unable to delete service."));
    }
  };

  // Close the form and clear its values
  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData(initialFormData);
    setFormError("");
  };

  // First letter of the admin name for the avatar.
  const displayName = user.name || "Admin";
  const initial = displayName.charAt(0).toUpperCase();

  // Apply the search text and category filter to the service list.
  const visibleServices = services.filter((service) => {
    const matchesSearch = `${service.name} ${service.description} ${
      service.categoryId?.name || ""
    }`
      .toLowerCase()
      .includes(searchText.trim().toLowerCase());

    const matchesCategory =
      filterCategory === "" || service.categoryId?._id === filterCategory;

    return matchesSearch && matchesCategory;
  });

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
            const isActive = item.path === "/admin/services";
            const isComingSoon = item.path === "";

            return (
              <button
                key={item.label}
                disabled={isComingSoon}
                onClick={() => {
                  navigate(item.path);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-orange-500 text-white shadow-sm"
                    : "text-blue-100 hover:bg-white/10"
                } ${isComingSoon ? "cursor-not-allowed opacity-50 hover:bg-transparent" : ""}`}
              >
                <Icon name={item.icon} />

                <span className="flex-1 text-left">{item.label}</span>

                {isComingSoon && (
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold uppercase">
                    Soon
                  </span>
                )}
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
              <h1 className="text-lg font-bold text-slate-800">Services</h1>
              <p className="hidden text-xs text-slate-500 sm:block">
                Dashboard / Services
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
          {/* Page Title, Count and Add Button */}
          <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-500 text-white">
                <Icon name="services" className="h-6 w-6" />
              </div>

              <div>
                <h2 className="text-2xl font-bold text-slate-800">
                  Service Management
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Manage all home services offered through GharApp.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-5">
              <div className="text-right">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Active Services
                </p>
                <p className="text-2xl font-bold text-slate-800">
                  {services.length}
                </p>
              </div>

              <button
                onClick={handleAddService}
                className="flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-3 font-semibold text-white shadow-sm hover:bg-orange-600"
              >
                <Icon name="plus" className="h-4 w-4" />
                Add Service
              </button>
            </div>
          </section>

          {/* Success Message (shown on the page because the form closes after saving) */}
          {formSuccess && (
            <div
              role="status"
              className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700"
            >
              {formSuccess}
            </div>
          )}

          {/* Action Error Message (for example, delete failed) */}
          {actionError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
            >
              {actionError}
            </div>
          )}

          {/* Service List */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div>
                <h3 className="text-lg font-bold text-slate-800">
                  All Services
                </h3>

                <p className="text-sm text-slate-500">
                  Showing {visibleServices.length} of {services.length}
                </p>
              </div>

              <div className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto">
                {/* Category Filter */}
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  aria-label="Filter by category"
                  className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:bg-white"
                >
                  <option value="">All Categories</option>

                  {categories.map((category) => (
                    <option key={category._id} value={category._id}>
                      {category.name}
                    </option>
                  ))}
                </select>

                {/* Search */}
                <div className="relative w-full sm:w-72">
                  <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
                    <Icon name="search" className="h-4 w-4" />
                  </span>

                  <input
                    type="search"
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    placeholder="Search services..."
                    aria-label="Search services"
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-4 text-sm outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Loading */}
            {loading && (
              <p className="py-10 text-center text-slate-500">
                Loading services...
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
            {!loading && !error && services.length === 0 && (
              <div className="py-12 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                  <Icon name="services" className="h-7 w-7" />
                </div>

                <h4 className="mt-4 text-lg font-semibold text-slate-700">
                  No services available
                </h4>

                <p className="mt-2 text-sm text-slate-500">
                  Add your first service to get started.
                </p>
              </div>
            )}

            {/* No search results */}
            {!loading &&
              !error &&
              services.length > 0 &&
              visibleServices.length === 0 && (
                <p className="py-10 text-center text-slate-500">
                  No services match your search.
                </p>
              )}

            {/* Service Cards */}
            {!loading && !error && visibleServices.length > 0 && (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {visibleServices.map((service) => (
                  <div
                    key={service._id}
                    className="group overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:border-orange-300 hover:shadow-lg"
                  >
                    {/* Service Image */}
                    <div className="relative h-44 bg-slate-100">
                      <img
                        src={service.image}
                        alt={service.name}
                        className="h-full w-full object-cover"
                        onError={(event) => {
                          event.currentTarget.style.display = "none";
                        }}
                      />

                      <span className="absolute left-3 top-3 rounded-full bg-green-600 px-3 py-1 text-xs font-medium text-white shadow-sm">
                        Active
                      </span>
                    </div>

                    {/* Service Details */}
                    <div className="p-4">
                      <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                        {service.categoryId?.name || "Unknown"}
                      </span>

                      <h4 className="mt-2 text-lg font-bold text-slate-800">
                        {service.name}
                      </h4>

                      <p className="mt-2 line-clamp-2 min-h-10 text-sm text-slate-500">
                        {service.description}
                      </p>

                      {/* Price and Duration */}
                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                        <div>
                          <p className="text-xs text-slate-500">
                            Starting Price
                          </p>

                          <p className="text-xl font-bold text-[#172554]">
                            ₹{service.price}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700">
                          <Icon name="clock" className="h-4 w-4" />
                          {service.duration} min
                        </div>
                      </div>

                      {/* Edit and Delete Actions */}
                      <div className="mt-5 flex gap-3">
                        <button
                          onClick={() => handleEditService(service)}
                          className="flex-1 rounded-lg bg-blue-50 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100"
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => handleDeleteService(service._id)}
                          className="flex-1 rounded-lg bg-red-50 py-2 text-sm font-medium text-red-600 hover:bg-red-100"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </main>
      </div>

      {/* Add / Edit Service Popup */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-4 sm:items-center"
          onClick={handleCancel}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="service-form-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl"
          >
            {/* Popup Header */}
            <div className="flex items-center justify-between rounded-t-2xl bg-[#172554] px-6 py-4 text-white">
              <h3 id="service-form-title" className="text-lg font-bold">
                {editingId ? "Edit Service" : "Add New Service"}
              </h3>

              <button
                type="button"
                onClick={handleCancel}
                className="rounded-lg p-1 text-blue-200 hover:bg-white/10"
                aria-label="Close form"
              >
                <Icon name="close" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6">
              {/* Error Message */}
              {formError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
                >
                  {formError}
                </div>
              )}

              {/* Service Name */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Service Name *
                </label>

                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Enter service name"
                  required
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-blue-500"
                />
              </div>

              {/* Category Dropdown */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Select Category *
                </label>

                <select
                  name="categoryId"
                  value={formData.categoryId}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-blue-500"
                >
                  <option value="">Select Category</option>

                  {categories.map((category) => (
                    <option key={category._id} value={category._id}>
                      {category.name}
                    </option>
                  ))}
                </select>

                {categories.length === 0 && (
                  <p className="mt-1 text-sm text-red-500">
                    No active categories available.
                  </p>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Description *
                </label>

                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Enter service description"
                  rows={3}
                  required
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-blue-500"
                />
              </div>

              {/* Image URL */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Service Image URL *
                </label>

                <input
                  type="url"
                  name="image"
                  value={formData.image}
                  onChange={handleChange}
                  placeholder="Enter image URL"
                  required
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-blue-500"
                />

                {/* Image Preview */}
                {formData.image && (
                  <div className="mt-3">
                    <img
                      src={formData.image}
                      alt="Service preview"
                      className="h-32 w-40 rounded-lg object-cover"
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Price and Duration */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Price (₹) *
                  </label>

                  <input
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleChange}
                    placeholder="Enter price"
                    min="0"
                    required
                    className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Duration (Minutes) *
                  </label>

                  <input
                    type="number"
                    name="duration"
                    value={formData.duration}
                    onChange={handleChange}
                    placeholder="Enter duration"
                    min="1"
                    required
                    className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Form Buttons */}
              <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="rounded-lg border border-gray-300 px-6 py-2.5 font-semibold text-gray-700 hover:bg-gray-100"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || categories.length === 0}
                  className="rounded-lg bg-[#172554] px-6 py-2.5 font-semibold text-white hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Service"
                      : "Save Service"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ServiceManagement;

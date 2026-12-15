import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import request from "../utils/request";
import { getCategories, getServices } from "../constants.tsx/apiEndpoints";

// Category returned by the backend.
interface Category {
  _id: string;
  name: string;
  description: string;
  image: string;
  isActive: boolean;
}

// Service returned by the backend.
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

// Turn minutes into a friendly label, for example 90 -> "1 hr 30 min".
const formatDuration = (minutes: number) => {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} hr` : `${hours} hr ${rest} min`;
};

// Small inline icons (no extra dependency needed).
const icons = {
  search: (
    <path d="M15.5 14h-.8l-.3-.3A6.5 6.5 0 109.5 16a6.5 6.5 0 004.2-1.6l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0a4.5 4.5 0 110-9 4.5 4.5 0 010 9z" />
  ),
  bell: (
    <path d="M12 22a2 2 0 002-2h-4a2 2 0 002 2zm6-6V11c0-3.1-1.6-5.6-4.5-6.3V4a1.5 1.5 0 00-3 0v.7C7.6 5.4 6 7.9 6 11v5l-2 2v1h16v-1l-2-2z" />
  ),
  location: (
    <path d="M12 2a7 7 0 00-7 7c0 5.3 7 13 7 13s7-7.7 7-13a7 7 0 00-7-7zm0 9.5a2.5 2.5 0 110-5 2.5 2.5 0 010 5z" />
  ),
  user: (
    <path d="M16 11a4 4 0 10-8 0 4 4 0 008 0zM4 20c0-3.3 3.6-6 8-6s8 2.7 8 6v1H4v-1z" />
  ),
  logout: (
    <path d="M10 17l1.4-1.4-2.6-2.6H20v-2H8.8l2.6-2.6L10 7l-5 5 5 5zM4 5h8V3H4a2 2 0 00-2 2v14a2 2 0 002 2h8v-2H4V5z" />
  ),
  menu: <path d="M3 6h18v2H3V6zm0 5h18v2H3v-2zm0 5h18v2H3v-2z" />,
  close: (
    <path d="M18.3 5.7L12 12l6.3 6.3-1.4 1.4L10.6 13.4 4.3 19.7 2.9 18.3 9.2 12 2.9 5.7 4.3 4.3l6.3 6.3 6.3-6.3 1.4 1.4z" />
  ),
  chevron: <path d="M7 10l5 5 5-5z" />,
  clock: (
    <path d="M12 2a10 10 0 100 20 10 10 0 000-20zm.5 5v5.2l4.3 2.5-.8 1.3-5-3V7h1.5z" />
  ),
  shield: (
    <path d="M12 1L3 5v6c0 5.5 3.8 10.7 9 12 5.2-1.3 9-6.5 9-12V5l-9-4zm-1 15l-4-4 1.4-1.4L11 13.2l5.6-5.6L18 9l-7 7z" />
  ),
  calendar: (
    <path d="M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V6a2 2 0 00-2-2zm0 16H5V10h14v10z" />
  ),
  grid: (
    <path d="M4 4h6v6H4V4zm10 0h6v6h-6V4zM4 14h6v6H4v-6zm10 3a3 3 0 106 0 3 3 0 00-6 0z" />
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

// Cities shown in the location selector.
const cities = ["Hyderabad", "Bengaluru", "Chennai", "Mumbai", "Delhi", "Pune"];

// Sorting choices for the service list.
const sortOptions = [
  { label: "Recommended", value: "recommended" },
  { label: "Price: Low to High", value: "price-asc" },
  { label: "Price: High to Low", value: "price-desc" },
  { label: "Duration: Shortest first", value: "duration-asc" },
  { label: "Name: A to Z", value: "name-asc" },
];

const Services = () => {
  const navigate = useNavigate();
  const user = getStoredUser();

  // The dashboard can open this page with ?category=<id> or ?search=<text>.
  const [searchParams] = useSearchParams();

  // Data from the backend.
  const [categories, setCategories] = useState<Category[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingServices, setLoadingServices] = useState(true);
  const [categoryError, setCategoryError] = useState("");
  const [serviceError, setServiceError] = useState("");

  // Search, category filter ("" means all) and sorting.
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get("category") || "",
  );
  const [sortBy, setSortBy] = useState("recommended");

  // Header menus.
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [city, setCity] = useState(cities[0]);

  const customerName = user.name || "Customer";
  const initial = customerName.charAt(0).toUpperCase();

  // GET API: Fetch categories when the page loads.
  useEffect(() => {
    let isMounted = true;

    request(getCategories(), { method: "GET" })
      .then((response: { categories?: Category[] }) => {
        if (isMounted) {
          setCategories(response.categories || []);
        }
      })
      .catch((err: unknown) => {
        console.error("Failed to fetch categories:", err);

        if (isMounted) {
          setCategoryError("Unable to load categories right now.");
        }
      })
      .finally(() => {
        if (isMounted) {
          setLoadingCategories(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // GET API: Fetch services when the page loads.
  useEffect(() => {
    let isMounted = true;

    request(getServices(), { method: "GET" })
      .then((response: { services?: Service[] }) => {
        if (isMounted) {
          setServices(response.services || []);
        }
      })
      .catch((err: unknown) => {
        console.error("Failed to fetch services:", err);

        if (isMounted) {
          setServiceError("Unable to load services right now.");
        }
      })
      .finally(() => {
        if (isMounted) {
          setLoadingServices(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // How many services each category has (shown on the filter chips).
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};

    services.forEach((service) => {
      const id = service.categoryId?._id;
      if (id) counts[id] = (counts[id] || 0) + 1;
    });

    return counts;
  }, [services]);

  // Apply the search text, category filter and sorting.
  const filteredServices = useMemo(() => {
    const text = search.trim().toLowerCase();

    const result = services.filter((service) => {
      const matchesSearch = `${service.name} ${service.description} ${
        service.categoryId?.name || ""
      }`
        .toLowerCase()
        .includes(text);

      const matchesCategory =
        selectedCategory === "" || service.categoryId?._id === selectedCategory;

      return matchesSearch && matchesCategory;
    });

    // Sort a copy so the original list is not changed.
    const sorted = [...result];

    if (sortBy === "price-asc") sorted.sort((a, b) => a.price - b.price);
    if (sortBy === "price-desc") sorted.sort((a, b) => b.price - a.price);
    if (sortBy === "duration-asc")
      sorted.sort((a, b) => a.duration - b.duration);
    if (sortBy === "name-asc") {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    }

    return sorted;
  }, [services, search, selectedCategory, sortBy]);

  const hasFilters = search.trim() !== "" || selectedCategory !== "";

  // Reset the search and category filter.
  const handleClearFilters = () => {
    setSearch("");
    setSelectedCategory("");
  };

  // Logout the customer and clear the session.
  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    navigate("/");
  };

  const closeMenus = () => {
    setProfileOpen(false);
    setNotificationsOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-700">
      {/* Transparent layer that closes the open dropdowns when clicked */}
      {(profileOpen || notificationsOpen) && (
        <div className="fixed inset-0 z-40" onClick={closeMenus} />
      )}

      {/* Header */}
      <header className="sticky top-0 z-50 bg-[#172554] text-white shadow-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          {/* Brand */}
          <button
            onClick={() => navigate("/dashboard")}
            className="flex items-center gap-3"
            aria-label="GharApp home"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500 text-lg font-bold">
              G
            </div>

            <span className="text-xl font-bold">
              Ghar<span className="text-orange-400">App</span>
            </span>
          </button>

          {/* Navigation (desktop) */}
          <nav className="hidden items-center gap-1 lg:flex">
            <button
              onClick={() => navigate("/dashboard")}
              className="rounded-lg px-4 py-2 text-sm font-medium text-blue-100 hover:bg-white/10"
            >
              Home
            </button>
            <button
              onClick={() => navigate("/services")}
              className="rounded-lg bg-white/10 px-4 py-2 text-sm font-semibold text-orange-300"
            >
              Services
            </button>
            <button
              onClick={() => navigate("/bookings")}
              className="rounded-lg px-4 py-2 text-sm font-medium text-blue-100 hover:bg-white/10"
            >
              My Bookings
            </button>
            <button
              onClick={() => navigate("/profile")}
              className="rounded-lg px-4 py-2 text-sm font-medium text-blue-100 hover:bg-white/10"
            >
              My Profile
            </button>
          </nav>

          {/* Right side: location, notifications, profile */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Location selector */}
            <div className="relative hidden items-center sm:flex">
              <span className="pointer-events-none absolute left-3 text-orange-400">
                <Icon name="location" className="h-4 w-4" />
              </span>

              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                aria-label="Select your city"
                className="cursor-pointer appearance-none rounded-lg border border-white/20 bg-white/5 py-2 pl-9 pr-4 text-sm font-medium text-white outline-none hover:bg-white/10 focus:border-orange-400"
              >
                {cities.map((name) => (
                  <option key={name} value={name} className="text-slate-800">
                    {name}
                  </option>
                ))}
              </select>
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotificationsOpen(!notificationsOpen);
                  setProfileOpen(false);
                }}
                className="relative rounded-lg p-2 text-blue-100 hover:bg-white/10"
                aria-label="Notifications"
              >
                <Icon name="bell" />
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-5 text-center shadow-xl">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                    <Icon name="bell" className="h-6 w-6" />
                  </div>

                  <p className="mt-3 text-sm font-semibold text-slate-800">
                    You're all caught up
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    New updates about your bookings will appear here.
                  </p>
                </div>
              )}
            </div>

            {/* Profile dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setProfileOpen(!profileOpen);
                  setNotificationsOpen(false);
                }}
                className="flex items-center gap-2 rounded-full bg-white/10 py-1 pl-1 pr-3 hover:bg-white/20"
                aria-label="Open profile menu"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-500 text-sm font-bold">
                  {initial}
                </span>

                <span className="hidden max-w-28 truncate text-sm font-medium sm:block">
                  {customerName}
                </span>

                <Icon name="chevron" className="h-4 w-4" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-700 shadow-xl">
                  <div className="border-b border-slate-100 px-4 py-3">
                    <p className="text-sm font-semibold text-slate-800">
                      {customerName}
                    </p>
                    <p className="text-xs text-slate-500">Customer</p>
                  </div>

                  <button
                    onClick={() => navigate("/profile")}
                    className="flex w-full items-center gap-3 px-4 py-2.5 text-sm hover:bg-slate-50"
                  >
                    <Icon name="user" className="h-4 w-4 text-slate-500" />
                    My Profile
                  </button>

                  <button
                    onClick={() => navigate("/bookings")}
                    className="flex w-full items-center gap-3 px-4 py-2.5 text-sm hover:bg-slate-50"
                  >
                    <Icon name="calendar" className="h-4 w-4 text-slate-500" />
                    My Bookings
                  </button>

                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 border-t border-slate-100 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
                  >
                    <Icon name="logout" className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              )}
            </div>

            {/* Mobile menu button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="rounded-lg p-2 text-blue-100 hover:bg-white/10 lg:hidden"
              aria-label="Toggle menu"
            >
              <Icon name={mobileMenuOpen ? "close" : "menu"} />
            </button>
          </div>
        </div>

        {/* Navigation (mobile) */}
        {mobileMenuOpen && (
          <nav className="space-y-1 border-t border-white/10 px-4 py-3 lg:hidden">
            <button
              onClick={() => navigate("/dashboard")}
              className="block w-full rounded-lg px-4 py-2.5 text-left text-sm font-medium text-blue-100 hover:bg-white/10"
            >
              Home
            </button>
            <button
              onClick={() => navigate("/services")}
              className="block w-full rounded-lg bg-white/10 px-4 py-2.5 text-left text-sm font-semibold text-orange-300"
            >
              Services
            </button>
            <button
              onClick={() => navigate("/bookings")}
              className="block w-full rounded-lg px-4 py-2.5 text-left text-sm font-medium text-blue-100 hover:bg-white/10"
            >
              My Bookings
            </button>
            <button
              onClick={() => navigate("/profile")}
              className="block w-full rounded-lg px-4 py-2.5 text-left text-sm font-medium text-blue-100 hover:bg-white/10"
            >
              My Profile
            </button>
          </nav>
        )}
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {/* Page banner */}
        <section className="relative overflow-hidden rounded-3xl bg-[#172554] px-6 py-8 text-white shadow-lg sm:px-12 sm:py-10">
          {/* Decorative circles */}
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-orange-500/20" />
          <div className="absolute -bottom-24 right-40 h-52 w-52 rounded-full bg-white/5" />

          <div className="relative">
            <p className="text-sm text-blue-200">
              <button
                onClick={() => navigate("/dashboard")}
                className="hover:text-orange-300"
              >
                Home
              </button>{" "}
              / <span className="text-orange-300">Services</span>
            </p>

            <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
              All Home Services
            </h1>

            <p className="mt-2 max-w-xl text-sm text-blue-100 sm:text-base">
              Browse trusted professionals for every household need and book in
              a few taps.
            </p>

            {/* Search */}
            <div className="mt-6 flex max-w-2xl items-center rounded-2xl bg-white p-2 shadow-xl">
              <span className="pl-3 text-slate-400">
                <Icon name="search" />
              </span>

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search for plumbing, cleaning, cooking services..."
                aria-label="Search services"
                className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm text-slate-800 outline-none sm:text-base"
              />

              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                  aria-label="Clear search"
                >
                  <Icon name="close" className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Filters and sorting */}
        <section className="mt-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-bold text-[#172554]">
                {loadingServices
                  ? "Loading services..."
                  : `${filteredServices.length} ${
                      filteredServices.length === 1 ? "service" : "services"
                    } available`}
              </h2>

              {hasFilters && !loadingServices && (
                <button
                  onClick={handleClearFilters}
                  className="mt-1 text-sm font-semibold text-orange-600 hover:text-orange-700"
                >
                  Clear filters
                </button>
              )}
            </div>

            {/* Sort */}
            <div className="flex items-center gap-2">
              <label
                htmlFor="sort-services"
                className="text-sm font-medium text-slate-500"
              >
                Sort by
              </label>

              <select
                id="sort-services"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500"
              >
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Category filter chips */}
          <div className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
            <button
              onClick={() => setSelectedCategory("")}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${
                selectedCategory === ""
                  ? "bg-[#172554] text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-600 hover:border-orange-400"
              }`}
            >
              All ({services.length})
            </button>

            {categories.map((category) => (
              <button
                key={category._id}
                onClick={() => setSelectedCategory(category._id)}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${
                  selectedCategory === category._id
                    ? "bg-[#172554] text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-orange-400"
                }`}
              >
                {category.name} ({categoryCounts[category._id] || 0})
              </button>
            ))}

            {loadingCategories && (
              <div className="h-9 w-28 shrink-0 animate-pulse rounded-full bg-slate-200" />
            )}
          </div>

          {/* Category error (the services below can still be used) */}
          {!loadingCategories && categoryError && (
            <p className="mt-2 text-sm text-red-600">{categoryError}</p>
          )}
        </section>

        {/* Service list */}
        <section className="mb-10 mt-6">
          {/* Loading */}
          {loadingServices && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
                <div
                  key={item}
                  className="h-80 animate-pulse rounded-2xl bg-slate-200"
                />
              ))}
            </div>
          )}

          {/* Error */}
          {!loadingServices && serviceError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
            >
              {serviceError}
            </div>
          )}

          {/* No services at all */}
          {!loadingServices && !serviceError && services.length === 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
              <p className="font-semibold text-slate-700">
                No services available yet
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Please check back soon.
              </p>
            </div>
          )}

          {/* No search results */}
          {!loadingServices &&
            !serviceError &&
            services.length > 0 &&
            filteredServices.length === 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
                <p className="font-semibold text-slate-700">
                  No services found
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Try another search or choose a different category.
                </p>

                <button
                  onClick={handleClearFilters}
                  className="mt-5 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600"
                >
                  Clear Filters
                </button>
              </div>
            )}

          {/* Service cards */}
          {!loadingServices && !serviceError && filteredServices.length > 0 && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {filteredServices.map((service) => (
                <div
                  key={service._id}
                  onClick={() => navigate(`/services/${service._id}`)}
                  className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:border-orange-300 hover:shadow-lg"
                >
                  <div className="relative h-44 bg-slate-100">
                    <div className="absolute inset-0 flex items-center justify-center text-slate-300">
                      <Icon name="grid" className="h-10 w-10" />
                    </div>

                    <img
                      src={service.image}
                      alt={service.name}
                      className="relative h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />

                    <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-[#172554] shadow-sm">
                      {service.categoryId?.name || "Service"}
                    </span>
                  </div>

                  <div className="p-5">
                    <h3 className="font-bold text-[#172554]">{service.name}</h3>

                    <p className="mt-2 line-clamp-2 min-h-10 text-sm text-slate-500">
                      {service.description}
                    </p>

                    <div className="mt-3 flex items-center gap-3 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <Icon name="clock" className="h-4 w-4" />
                        {formatDuration(service.duration)}
                      </span>

                      <span className="flex items-center gap-1 text-green-600">
                        <Icon name="shield" className="h-4 w-4" />
                        Verified
                      </span>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                      <div>
                        <p className="text-xs text-slate-500">Starting at</p>
                        <p className="text-xl font-bold text-[#172554]">
                          ₹{service.price}
                        </p>
                      </div>

                      <button
                        onClick={() => navigate(`/services/${service._id}`)}
                        className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600"
                      >
                        Book Now
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-[#172554] text-blue-100">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          {/* About */}
          <div className="lg:col-span-2">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500 text-lg font-bold text-white">
                G
              </div>

              <span className="text-xl font-bold text-white">
                Ghar<span className="text-orange-400">App</span>
              </span>
            </div>

            <p className="mt-4 max-w-md text-sm text-blue-200">
              About GharApp: we connect you with trusted professionals for
              everyday home services, from plumbing and cleaning to cooking and
              repairs.
            </p>
          </div>

          {/* Links */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white">
              Support
            </h4>

            <ul className="mt-4 space-y-2 text-sm">
              <li>
                <a href="#" className="hover:text-orange-300">
                  Contact
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-orange-300">
                  Help Centre
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-orange-300">
                  Terms and Conditions
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-orange-300">
                  Privacy Policy
                </a>
              </li>
            </ul>
          </div>

          {/* Social */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white">
              Follow Us
            </h4>

            <ul className="mt-4 space-y-2 text-sm">
              <li>
                <a href="#" className="hover:text-orange-300">
                  Facebook
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-orange-300">
                  Instagram
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-orange-300">
                  X (Twitter)
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-orange-300">
                  LinkedIn
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 py-5 text-center text-xs text-blue-300">
          © {new Date().getFullYear()} GharApp. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

export default Services;

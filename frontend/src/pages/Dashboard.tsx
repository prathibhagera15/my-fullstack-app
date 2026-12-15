/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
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
  home: <path d="M12 3l9 8h-3v9h-5v-6H11v6H6v-9H3l9-8z" />,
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
  tag: (
    <path d="M21.4 11.6l-9-9A2 2 0 0011 2H4a2 2 0 00-2 2v7c0 .5.2 1 .6 1.4l9 9a2 2 0 002.8 0l7-7a2 2 0 000-2.8zM6.5 8A1.5 1.5 0 116.5 5a1.5 1.5 0 010 3z" />
  ),
  calendar: (
    <path d="M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V6a2 2 0 00-2-2zm0 16H5V10h14v10z" />
  ),
  copy: (
    <path d="M16 1H4a2 2 0 00-2 2v14h2V3h12V1zm3 4H8a2 2 0 00-2 2v14a2 2 0 002 2h11a2 2 0 002-2V7a2 2 0 00-2-2zm0 16H8V7h11v14z" />
  ),
  arrow: <path d="M5 12h12.2l-4.6-4.6L14 6l7 7-7 7-1.4-1.4 4.6-4.6H5v-2z" />,
  support: (
    <path d="M12 1a9 9 0 00-9 9v7a3 3 0 003 3h3v-8H5v-2a7 7 0 0114 0v2h-4v8h4v1h-7v2h7a2 2 0 002-2V10a9 9 0 00-9-9z" />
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

// Trust points shown under the hero search.
const trustPoints: { label: string; icon: keyof typeof icons }[] = [
  { label: "Verified professionals", icon: "shield" },
  { label: "Transparent pricing", icon: "tag" },
  { label: "On-time service", icon: "clock" },
];

// "Why GharApp" cards.
const whyChooseUs: {
  title: string;
  text: string;
  icon: keyof typeof icons;
}[] = [
  {
    title: "Trusted Experts",
    text: "Every professional is verified before they join GharApp.",
    icon: "shield",
  },
  {
    title: "Upfront Pricing",
    text: "See the starting price before you book. No surprises.",
    icon: "tag",
  },
  {
    title: "Easy Scheduling",
    text: "Pick a time that suits you and we take care of the rest.",
    icon: "calendar",
  },
  {
    title: "Help When You Need It",
    text: "Our support team is one tap away for any question.",
    icon: "support",
  },
];

const COUPON_CODE = "WELCOME20";

const Dashboard = () => {
  const navigate = useNavigate();
  const user = getStoredUser();

  // Data from the backend.
  const [categories, setCategories] = useState<Category[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingServices, setLoadingServices] = useState(true);
  const [categoryError, setCategoryError] = useState("");
  const [serviceError, setServiceError] = useState("");

  // Search and category filter. "" means all categories.
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");

  // Header menus.
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [city, setCity] = useState(cities[0]);

  // Shows "Copied!" after the coupon code is copied.
  const [copied, setCopied] = useState(false);

  const customerName = user.name || "Customer";
  const initial = customerName.charAt(0).toUpperCase();

  // GET API: Fetch categories when the page loads.
  useEffect(() => {
    let isMounted = true;

    request(getCategories(), { method: "GET" })
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .then((response: { categories: any }) => {
        if (isMounted) {
          setCategories(response.categories || []);
        }
      })
      .catch((err: any) => {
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
      .then((response: { services: any }) => {
        if (isMounted) {
          setServices(response.services || []);
        }
      })
      .catch((err: any) => {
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

  // Apply the search text and category filter to the services.
  const filteredServices = useMemo(() => {
    const text = search.trim().toLowerCase();

    return services.filter((service) => {
      const matchesSearch = `${service.name} ${service.description} ${
        service.categoryId?.name || ""
      }`
        .toLowerCase()
        .includes(text);

      const matchesCategory =
        selectedCategory === "" || service.categoryId?._id === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [services, search, selectedCategory]);

  // Show only the first 8 on the dashboard. "View all" opens the services page.
  const visibleServices = filteredServices.slice(0, 8);

  const scrollToServices = () => {
    document.getElementById("popular-services")?.scrollIntoView({
      behavior: "smooth",
    });
  };

  // Clicking a category card filters the services below.
  const handleCategoryClick = (categoryId: string) => {
    setSelectedCategory(categoryId);
    setSearch("");
    scrollToServices();
  };

  // Pressing Enter in the hero search jumps to the results.
  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSelectedCategory("");
    scrollToServices();
  };

  // Copy the coupon code so the customer can paste it at checkout.
  const handleCopyCoupon = async () => {
    try {
      await navigator.clipboard.writeText(COUPON_CODE);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy coupon:", err);
    }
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
              className="rounded-lg bg-white/10 px-4 py-2 text-sm font-semibold text-orange-300"
            >
              Home
            </button>
            <button
              onClick={() => navigate("/services")}
              className="rounded-lg px-4 py-2 text-sm font-medium text-blue-100 hover:bg-white/10"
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
              className="block w-full rounded-lg bg-white/10 px-4 py-2.5 text-left text-sm font-semibold text-orange-300"
            >
              Home
            </button>
            <button
              onClick={() => navigate("/services")}
              className="block w-full rounded-lg px-4 py-2.5 text-left text-sm font-medium text-blue-100 hover:bg-white/10"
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
        {/* Hero / Welcome */}
        <section className="relative overflow-hidden rounded-3xl bg-[#172554] px-6 py-10 text-white shadow-lg sm:px-12 sm:py-14">
          {/* Decorative circles */}
          <div className="absolute -right-16 -top-16 h-72 w-72 rounded-full bg-orange-500/20" />
          <div className="absolute -bottom-24 right-40 h-60 w-60 rounded-full bg-white/5" />

          <div className="relative max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-widest text-orange-300">
              Your home, our care
            </p>

            <h1 className="mt-3 text-3xl font-bold sm:text-5xl">
              Welcome back, {customerName}!
            </h1>

            <p className="mt-4 text-base text-blue-100 sm:text-lg">
              What service do you need today?
            </p>

            {/* Search */}
            <form onSubmit={handleSearchSubmit} className="mt-8">
              <div className="flex items-center rounded-2xl bg-white p-2 shadow-xl">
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

                <button
                  type="submit"
                  className="rounded-xl bg-orange-500 px-5 py-3 text-sm font-semibold text-white hover:bg-orange-600 sm:px-7"
                >
                  Search
                </button>
              </div>
            </form>

            {/* Trust points */}
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
              {trustPoints.map((point) => (
                <div
                  key={point.label}
                  className="flex items-center gap-2 text-sm text-blue-100"
                >
                  <Icon name={point.icon} className="h-4 w-4 text-green-400" />
                  {point.label}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Categories */}
        <section className="mt-14">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-[#172554]">
                Service Categories
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Find the right service for your home
              </p>
            </div>

            <button
              onClick={() => navigate("/services")}
              className="flex items-center gap-1 text-sm font-semibold text-orange-600 hover:text-orange-700"
            >
              View All
              <Icon name="arrow" className="h-4 w-4" />
            </button>
          </div>

          {/* Loading */}
          {loadingCategories && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-52 animate-pulse rounded-2xl bg-slate-200"
                />
              ))}
            </div>
          )}

          {/* Error */}
          {!loadingCategories && categoryError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
            >
              {categoryError}
            </div>
          )}

          {/* Empty */}
          {!loadingCategories && !categoryError && categories.length === 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
              <p className="font-semibold text-slate-700">
                No categories available yet
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Please check back soon.
              </p>
            </div>
          )}

          {/* Category cards */}
          {!loadingCategories && !categoryError && categories.length > 0 && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {categories.map((category) => (
                <button
                  key={category._id}
                  onClick={() => handleCategoryClick(category._id)}
                  className="group overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition hover:-translate-y-1 hover:border-orange-300 hover:shadow-lg"
                >
                  <div className="relative h-28 bg-slate-100 sm:h-32">
                    <div className="absolute inset-0 flex items-center justify-center text-slate-300">
                      <Icon name="grid" className="h-10 w-10" />
                    </div>

                    <img
                      src={category.image}
                      alt={category.name}
                      className="relative h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  </div>

                  <div className="p-4">
                    <h3 className="font-semibold text-[#172554]">
                      {category.name}
                    </h3>

                    <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                      {category.description}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Popular Services */}
        <section id="popular-services" className="mt-14 scroll-mt-24">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-[#172554]">
                Popular Services
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Our most booked household services
              </p>
            </div>

            <button
              onClick={() => navigate("/services")}
              className="flex items-center gap-1 text-sm font-semibold text-orange-600 hover:text-orange-700"
            >
              View All
              <Icon name="arrow" className="h-4 w-4" />
            </button>
          </div>

          {/* Category filter chips */}
          <div className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
            <button
              onClick={() => setSelectedCategory("")}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${
                selectedCategory === ""
                  ? "bg-[#172554] text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-600 hover:border-orange-400"
              }`}
            >
              All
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
                {category.name}
              </button>
            ))}
          </div>

          {/* Loading */}
          {loadingServices && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((item) => (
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
              </div>
            )}

          {/* Service cards */}
          {!loadingServices && !serviceError && visibleServices.length > 0 && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {visibleServices.map((service) => (
                <div
                  key={service._id}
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

        {/* Offers */}
        <section className="relative mt-14 overflow-hidden rounded-3xl bg-orange-500 px-6 py-8 text-white shadow-lg sm:px-10">
          <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10" />
          <div className="absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-white/10" />

          <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-widest text-orange-100">
                Special offer
              </p>

              <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
                Get 20% OFF on your first booking!
              </h2>

              <p className="mt-2 text-orange-50">
                Use the coupon code below at checkout.
              </p>
            </div>

            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
              <div className="flex items-center justify-between gap-3 rounded-xl border-2 border-dashed border-white/70 bg-white/10 px-4 py-3">
                <span className="text-lg font-bold tracking-widest">
                  {COUPON_CODE}
                </span>

                <button
                  onClick={handleCopyCoupon}
                  className="flex items-center gap-1 rounded-lg bg-white/20 px-3 py-1.5 text-xs font-semibold hover:bg-white/30"
                  aria-label="Copy coupon code"
                >
                  <Icon name="copy" className="h-4 w-4" />
                  {copied ? "Copied!" : "Copy"}
                </button>
              </div>

              <button
                onClick={() => navigate("/services")}
                className="whitespace-nowrap rounded-xl bg-white px-6 py-3 font-bold text-orange-600 shadow-sm transition hover:bg-orange-50"
              >
                Apply Offer
              </button>
            </div>
          </div>
        </section>

        {/* Why GharApp */}
        <section className="mt-14">
          <div className="mb-6 text-center">
            <h2 className="text-2xl font-bold text-[#172554]">
              Why choose GharApp?
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Home services made simple, safe and reliable
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {whyChooseUs.map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                  <Icon name={item.icon} className="h-6 w-6" />
                </div>

                <h3 className="mt-4 font-semibold text-[#172554]">
                  {item.title}
                </h3>

                <p className="mt-2 text-sm text-slate-500">{item.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Upcoming Bookings */}
        <section className="mb-10 mt-14">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-[#172554]">
                Upcoming Bookings
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Track your scheduled services
              </p>
            </div>

            <button
              onClick={() => navigate("/bookings")}
              className="flex items-center gap-1 text-sm font-semibold text-orange-600 hover:text-orange-700"
            >
              View All
              <Icon name="arrow" className="h-4 w-4" />
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-orange-50 text-orange-500">
              <Icon name="calendar" className="h-8 w-8" />
            </div>

            <h3 className="mt-4 text-lg font-semibold text-[#172554]">
              No upcoming bookings
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Your booked services will appear here.
            </p>

            <button
              onClick={() => navigate("/services")}
              className="mt-6 rounded-lg bg-orange-500 px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-orange-600"
            >
              Book Your First Service
            </button>
          </div>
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

export default Dashboard;

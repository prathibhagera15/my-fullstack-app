import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getServiceById, getServices } from "../../constants.tsx/apiEndpoints";
import request from "../../utils/request";

// Category as the backend may send it (populated object or just the ID).
interface CategoryRef {
  _id: string;
  name: string;
}

// Service returned by the backend.
interface Service {
  _id: string;
  name: string;
  description: string;
  categoryId: CategoryRef | string;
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

// The category may be a populated object or a plain ID string.
const getCategoryId = (service: Service) =>
  typeof service.categoryId === "string"
    ? service.categoryId
    : service.categoryId?._id || "";

const getCategoryName = (service: Service) =>
  typeof service.categoryId === "string"
    ? "Service"
    : service.categoryId?.name || "Service";

// Turn minutes into a friendly label, for example 90 -> "1 hr 30 min".
const formatDuration = (minutes: number) => {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} hr` : `${hours} hr ${rest} min`;
};

// Small inline icons (no extra dependency needed).
const icons = {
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
  grid: (
    <path d="M4 4h6v6H4V4zm10 0h6v6h-6V4zM4 14h6v6H4v-6zm10 3a3 3 0 106 0 3 3 0 00-6 0z" />
  ),
  arrow: <path d="M5 12h12.2l-4.6-4.6L14 6l7 7-7 7-1.4-1.4 4.6-4.6H5v-2z" />,
  back: <path d="M19 11H7.8l4.6-4.6L11 5l-7 7 7 7 1.4-1.4L7.8 13H19v-2z" />,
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

// Reassurance points shown on the page.
const trustPoints: { title: string; text: string; icon: keyof typeof icons }[] =
  [
    {
      title: "Verified professionals",
      text: "Every professional is verified before they join GharApp.",
      icon: "shield",
    },
    {
      title: "Transparent pricing",
      text: "See the starting price before you book. No surprises.",
      icon: "tag",
    },
    {
      title: "Easy scheduling",
      text: "Pick a time that suits you and we take care of the rest.",
      icon: "calendar",
    },
  ];

const ServiceDetailsContent = ({ id }: { id?: string }) => {
  const navigate = useNavigate();
  const user = getStoredUser();

  // Service data from the backend.
  const [service, setService] = useState<Service | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Other services in the same category.
  const [relatedServices, setRelatedServices] = useState<Service[]>([]);

  // Message shown after clicking Book Now (booking is built in a later phase).
  const [bookingNotice, setBookingNotice] = useState(false);

  // Header menus.
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [city, setCity] = useState(cities[0]);

  const customerName = user.name || "Customer";
  const initial = customerName.charAt(0).toUpperCase();

  // GET BY ID API: Fetch the selected service.
  // GET BY ID API: Fetch the selected service when the page opens.
  useEffect(() => {
    if (!id) return;

    let isMounted = true;

    const fetchServiceDetails = async () => {
      try {
        const response = await request(getServiceById(id), {
          method: "GET",
        });

        // Works whether the backend returns { service: {...} } or the service directly.
        if (isMounted) {
          setService(response.service || response);
        }
      } catch (err) {
        console.error("Failed to fetch service:", err);

        if (isMounted) {
          setError("We couldn't find this service. It may have been removed.");
        }
      } finally {
        // Stop loading after the API request completes.
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    window.scrollTo({ top: 0 });
    fetchServiceDetails();

    // Prevent state updates after the component is unmounted.
    return () => {
      isMounted = false;
    };
  }, [id]);

  // GET API: Fetch related services after the main service has loaded.
  useEffect(() => {
    if (!service) return;

    let isMounted = true;

    const fetchRelatedServices = async () => {
      try {
        const response = await request(getServices(), {
          method: "GET",
        });

        const categoryId = getCategoryId(service);

        const related = (response.services || [])
          .filter(
            (item: Service) =>
              item._id !== service._id && getCategoryId(item) === categoryId,
          )
          .slice(0, 4);

        if (isMounted) {
          setRelatedServices(related);
        }
      } catch (err) {
        // Related services are optional, so a failure is only logged.
        console.error("Failed to fetch related services:", err);
      }
    };

    fetchRelatedServices();

    return () => {
      isMounted = false;
    };
  }, [service]);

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
        {/* Breadcrumb and back button */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-500">
            <button
              onClick={() => navigate("/dashboard")}
              className="hover:text-orange-600"
            >
              Home
            </button>{" "}
            /{" "}
            <button
              onClick={() => navigate("/services")}
              className="hover:text-orange-600"
            >
              Services
            </button>{" "}
            /{" "}
            <span className="font-medium text-[#172554]">
              {service?.name || "Details"}
            </span>
          </p>

          <button
            onClick={() => navigate("/services")}
            className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            <Icon name="back" className="h-4 w-4" />
            Back to Services
          </button>
        </div>

        {/* Loading */}
        {loading && (
          <div className="grid gap-8 lg:grid-cols-3">
            <div className="h-96 animate-pulse rounded-3xl bg-slate-200 lg:col-span-2" />
            <div className="h-96 animate-pulse rounded-3xl bg-slate-200" />
          </div>
        )}

        {/* Error / not found */}
        {!loading && error && (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Icon name="grid" className="h-8 w-8" />
            </div>

            <h2 className="mt-4 text-lg font-semibold text-[#172554]">
              Service not found
            </h2>

            <p role="alert" className="mt-2 text-sm text-slate-500">
              {error}
            </p>

            <button
              onClick={() => navigate("/services")}
              className="mt-6 rounded-lg bg-orange-500 px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-orange-600"
            >
              Browse All Services
            </button>
          </div>
        )}

        {/* Service details */}
        {!loading && !error && service && (
          <div className="grid gap-8 lg:grid-cols-3">
            {/* Left: image and description */}
            <div className="space-y-6 lg:col-span-2">
              <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                <div className="relative h-64 bg-slate-100 sm:h-96">
                  <div className="absolute inset-0 flex items-center justify-center text-slate-300">
                    <Icon name="grid" className="h-16 w-16" />
                  </div>

                  <img
                    src={service.image}
                    alt={service.name}
                    className="relative h-full w-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />

                  <span className="absolute left-4 top-4 rounded-full bg-white/95 px-4 py-1.5 text-sm font-semibold text-[#172554] shadow-sm">
                    {getCategoryName(service)}
                  </span>
                </div>

                <div className="p-6 sm:p-8">
                  <h1 className="text-2xl font-bold text-[#172554] sm:text-3xl">
                    {service.name}
                  </h1>

                  <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-slate-500">
                    <span className="flex items-center gap-1.5">
                      <Icon name="clock" className="h-4 w-4" />
                      {formatDuration(service.duration)}
                    </span>

                    <span className="flex items-center gap-1.5 text-green-600">
                      <Icon name="shield" className="h-4 w-4" />
                      Verified professionals
                    </span>
                  </div>

                  <h2 className="mt-8 text-lg font-bold text-[#172554]">
                    About this service
                  </h2>

                  <p className="mt-2 whitespace-pre-line text-slate-600">
                    {service.description}
                  </p>
                </div>
              </div>

              {/* Trust points */}
              <div className="grid gap-4 sm:grid-cols-3">
                {trustPoints.map((point) => (
                  <div
                    key={point.title}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                      <Icon name={point.icon} />
                    </div>

                    <h3 className="mt-3 text-sm font-semibold text-[#172554]">
                      {point.title}
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">{point.text}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: booking card */}
            <aside className="lg:col-span-1">
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-24">
                <p className="text-sm text-slate-500">Starting at</p>

                <p className="mt-1 text-4xl font-bold text-[#172554]">
                  ₹{service.price}
                </p>

                <div className="mt-5 space-y-3 border-t border-slate-100 pt-5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Duration</span>
                    <span className="font-semibold text-slate-800">
                      {formatDuration(service.duration)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Category</span>
                    <span className="font-semibold text-slate-800">
                      {getCategoryName(service)}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => setBookingNotice(true)}
                  className="mt-6 w-full rounded-xl bg-orange-500 px-6 py-3.5 font-semibold text-white shadow-sm transition hover:bg-orange-600"
                >
                  Book Now
                </button>

                {bookingNotice && (
                  <div
                    role="status"
                    className="mt-4 rounded-lg border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-700"
                  >
                    Online booking is coming soon. We'll let you know as soon as
                    you can schedule this service.
                  </div>
                )}

                <p className="mt-4 text-center text-xs text-slate-500">
                  Final price is confirmed before your booking.
                </p>
              </div>
            </aside>
          </div>
        )}

        {/* Related services */}
        {!loading && !error && service && relatedServices.length > 0 && (
          <section className="mb-10 mt-14">
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-[#172554]">
                  More in {getCategoryName(service)}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Other services you might like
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

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {relatedServices.map((item) => (
                <div
                  key={item._id}
                  onClick={() => navigate(`/services/${item._id}`)}
                  className="group cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:border-orange-300 hover:shadow-lg"
                >
                  <div className="relative h-44 bg-slate-100">
                    <div className="absolute inset-0 flex items-center justify-center text-slate-300">
                      <Icon name="grid" className="h-10 w-10" />
                    </div>

                    <img
                      src={item.image}
                      alt={item.name}
                      className="relative h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  </div>

                  <div className="p-5">
                    <h3 className="font-bold text-[#172554]">{item.name}</h3>

                    <p className="mt-2 line-clamp-2 min-h-10 text-sm text-slate-500">
                      {item.description}
                    </p>

                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                      <div>
                        <p className="text-xs text-slate-500">Starting at</p>
                        <p className="text-xl font-bold text-[#172554]">
                          ₹{item.price}
                        </p>
                      </div>

                      <button
                        onClick={() => navigate(`/services/${item._id}`)}
                        className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600"
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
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

// Remounts the page when the URL id changes (for example, clicking a related service),
// so all state starts fresh without resetting it inside an effect.
const ServiceDetails = () => {
  const { id } = useParams<{ id: string }>();

  return <ServiceDetailsContent key={id} id={id} />;
};

export default ServiceDetails;

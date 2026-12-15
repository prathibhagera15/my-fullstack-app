import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

import request from "../../utils/request";
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../../constants.tsx/apiEndpoints";

// Define the structure of a category returned by the backend.
interface Category {
  _id: string;
  name: string;
  description: string;
  image: string;
  isActive: boolean;
  createdAt?: string;
}

// Define the form fields.
interface CategoryForm {
  name: string;
  description: string;
  image: string;
}

const initialForm: CategoryForm = {
  name: "",
  description: "",
  image: "",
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

function CategoryManagement() {
  const navigate = useNavigate();
  const user = getStoredUser();

  // Store categories received from MongoDB.
  const [categories, setCategories] = useState<Category[]>([]);

  // Store form values.
  const [formData, setFormData] = useState<CategoryForm>(initialForm);

  // Store the ID of the category being edited.
  const [editingId, setEditingId] = useState<string | null>(null);

  // Control the Add/Edit form visibility.
  const [showForm, setShowForm] = useState(false);

  // Manage loading and error messages.
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Controls the sidebar drawer on mobile and tablet.
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Text typed in the search box (filters the list on the page only).
  const [searchText, setSearchText] = useState("");

  // Logout Admin and clear the session.
  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    navigate("/");
  };

  // GET API: Fetch all active categories.
  const fetchCategories = async () => {
    try {
      // Call the backend GET API.
      const response = await request(getCategories(), {
        method: "GET",
      });

      // Update categories after receiving the API response.
      setCategories(response.categories || []);
      setError("");
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        setError(
          error.response?.data?.message || "Unable to fetch categories.",
        );
      } else {
        setError("Something went wrong while fetching categories.");
      }
    } finally {
      // Stop loading after the API request completes.
      setLoading(false);
    }
  };

  // Fetch categories when the page opens.
  useEffect(() => {
    let isMounted = true;

    const loadCategories = async () => {
      try {
        const response = await request(getCategories(), {
          method: "GET",
        });

        // Update state only if the component is still mounted.
        if (isMounted) {
          setCategories(response.categories || []);
        }
      } catch (error: unknown) {
        if (isMounted) {
          if (axios.isAxiosError(error)) {
            setError(
              error.response?.data?.message || "Unable to fetch categories.",
            );
          } else {
            setError("Something went wrong while fetching categories.");
          }
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadCategories();

    // Prevent state updates after the component is unmounted.
    return () => {
      isMounted = false;
    };
  }, []);

  // Update form values whenever the user types.
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Open an empty form for creating a category.
  const handleAddCategory = () => {
    setEditingId(null);
    setFormData(initialForm);
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  // Open the form with existing category details.
  const handleEditCategory = (category: Category) => {
    setEditingId(category._id);

    setFormData({
      name: category.name,
      description: category.description,
      image: category.image,
    });

    setError("");
    setSuccess("");
    setShowForm(true);
  };

  // POST API: Create category.
  // PUT API: Update an existing category.
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    try {
      setSaving(true);

      if (editingId) {
        await request(updateCategory(editingId), {
          method: "PUT",
          data: formData,
        });

        setSuccess("Category updated successfully.");
      } else {
        await request(createCategory(), {
          method: "POST",
          data: formData,
        });

        setSuccess("Category created successfully.");
      }

      // Close form and reset its values.
      setShowForm(false);
      setFormData(initialForm);
      setEditingId(null);

      // Refresh categories from MongoDB.
      await fetchCategories();
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        setError(error.response?.data?.message || "Unable to save category.");
      } else {
        setError("Something went wrong while saving category.");
      }
    } finally {
      setSaving(false);
    }
  };

  // DELETE API: Deactivate category.
  const handleDeleteCategory = async (id: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to deactivate this category?",
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await request(deleteCategory(id), {
        method: "DELETE",
      });

      setSuccess("Category deactivated successfully.");

      // Refresh the active categories list.
      await fetchCategories();
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        setError(
          error.response?.data?.message || "Unable to deactivate category.",
        );
      } else {
        setError("Something went wrong while deleting category.");
      }
    }
  };

  // Close form and clear its values.
  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData(initialForm);
    setError("");
  };

  // First letter of the admin name for the avatar.
  const displayName = user.name || "Admin";
  const initial = displayName.charAt(0).toUpperCase();

  // Apply the search text to the category list.
  const visibleCategories = categories.filter((category) =>
    `${category.name} ${category.description}`
      .toLowerCase()
      .includes(searchText.trim().toLowerCase()),
  );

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
            const isActive = item.path === "/admin/categories";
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
              <h1 className="text-lg font-bold text-slate-800">Categories</h1>
              <p className="hidden text-xs text-slate-500 sm:block">
                Dashboard / Categories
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
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#172554] text-white">
                <Icon name="categories" className="h-6 w-6" />
              </div>

              <div>
                <h2 className="text-2xl font-bold text-slate-800">
                  Category Management
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Create and manage home service categories.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-5">
              <div className="text-right">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Total
                </p>
                <p className="text-2xl font-bold text-slate-800">
                  {categories.length}
                </p>
              </div>

              <button
                onClick={handleAddCategory}
                className="flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-3 font-semibold text-white shadow-sm hover:bg-orange-600"
              >
                <Icon name="plus" className="h-4 w-4" />
                Add Category
              </button>
            </div>
          </section>

          {/* Success Message */}
          {success && (
            <div
              role="status"
              className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700"
            >
              {success}
            </div>
          )}

          {/* Error Message (shown here only when the form is closed) */}
          {error && !showForm && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
            >
              {error}
            </div>
          )}

          {/* Category List */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-lg font-bold text-slate-800">
                  All Categories
                </h3>

                <p className="text-sm text-slate-500">
                  Showing {visibleCategories.length} of {categories.length}
                </p>
              </div>

              {/* Search */}
              <div className="relative w-full sm:w-72">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
                  <Icon name="search" className="h-4 w-4" />
                </span>

                <input
                  type="search"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Search categories..."
                  aria-label="Search categories"
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-4 text-sm outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>
            </div>

            {loading ? (
              <p className="py-10 text-center text-slate-500">
                Loading categories...
              </p>
            ) : categories.length === 0 ? (
              <div className="py-12 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                  <Icon name="categories" className="h-7 w-7" />
                </div>

                <h4 className="mt-4 text-lg font-semibold text-slate-700">
                  No categories found
                </h4>

                <p className="mt-2 text-sm text-slate-500">
                  Click Add Category to create your first category.
                </p>
              </div>
            ) : visibleCategories.length === 0 ? (
              <p className="py-10 text-center text-slate-500">
                No categories match your search.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {visibleCategories.map((category) => (
                  <div
                    key={category._id}
                    className="group overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:border-orange-300 hover:shadow-lg"
                  >
                    {/* Category Image */}
                    <div className="relative h-44 bg-slate-100">
                      <img
                        src={category.image}
                        alt={category.name}
                        className="h-full w-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />

                      <span className="absolute left-3 top-3 rounded-full bg-green-600 px-3 py-1 text-xs font-medium text-white shadow-sm">
                        Active
                      </span>
                    </div>

                    {/* Category Details */}
                    <div className="p-4">
                      <h4 className="text-lg font-bold text-slate-800">
                        {category.name}
                      </h4>

                      <p className="mt-2 line-clamp-2 min-h-10 text-sm text-slate-500">
                        {category.description}
                      </p>

                      {/* Edit and Delete Actions */}
                      <div className="mt-5 flex gap-3 border-t border-slate-100 pt-4">
                        <button
                          onClick={() => handleEditCategory(category)}
                          className="flex-1 bg-blue-50 text-blue-700 hover:bg-blue-100 py-2 rounded-lg text-sm font-medium"
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => handleDeleteCategory(category._id)}
                          className="flex-1 bg-red-50 text-red-600 hover:bg-red-100 py-2 rounded-lg text-sm font-medium"
                        >
                          Deactivate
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

      {/* Add / Edit Category Popup */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4"
          onClick={handleCancel}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="category-form-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl"
          >
            {/* Popup Header */}
            <div className="flex items-center justify-between rounded-t-2xl bg-[#172554] px-6 py-4 text-white">
              <h3 id="category-form-title" className="text-lg font-bold">
                {editingId ? "Edit Category" : "Add New Category"}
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

            <form onSubmit={handleSubmit} className="space-y-4 p-6">
              {/* Error Message (shown inside the popup while it is open) */}
              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
                >
                  {error}
                </div>
              )}

              {/* Category Name */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Category Name
                </label>

                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Enter category name"
                  required
                  className="w-full border border-slate-300 rounded-lg px-4 py-3 outline-none focus:border-blue-500"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Description
                </label>

                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Enter category description"
                  rows={3}
                  required
                  className="w-full border border-slate-300 rounded-lg px-4 py-3 outline-none focus:border-blue-500 resize-none"
                />
              </div>

              {/* Image URL */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Category Image URL
                </label>

                <input
                  type="url"
                  name="image"
                  value={formData.image}
                  onChange={handleChange}
                  placeholder="Enter image URL"
                  required
                  className="w-full border border-slate-300 rounded-lg px-4 py-3 outline-none focus:border-blue-500"
                />
              </div>

              {/* Image Preview */}
              {formData.image && (
                <div>
                  <p className="text-sm text-slate-600 mb-2">Image Preview</p>

                  <img
                    src={formData.image}
                    alt="Category preview"
                    className="w-32 h-24 object-cover rounded-lg border"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                </div>
              )}

              {/* Form Buttons */}
              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-6 py-3 rounded-lg font-medium"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="bg-[#172554] hover:bg-blue-900 text-white px-6 py-3 rounded-lg font-medium disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Category"
                      : "Save Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default CategoryManagement;

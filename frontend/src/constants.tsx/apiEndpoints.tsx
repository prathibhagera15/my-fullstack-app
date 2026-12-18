// const BASE_URL = "http://localhost:5000/api";

const BASE_URL = "https://my-fullstack-app-backend-4hn3.onrender.com/api";

// Authentication APIs
export const login = () => `${BASE_URL}/auth/login`;
export const getUsers = () => `${BASE_URL}/users`;
export const getUserById = (id: string) => `${BASE_URL}/users/${id}`;
export const registerUser = () => `${BASE_URL}/users`;

// Category APIs
export const getCategories = () => `${BASE_URL}/categories`;

export const getCategoryById = (id: string) => `${BASE_URL}/categories/${id}`;

export const createCategory = () => `${BASE_URL}/categories`;

export const updateCategory = (id: string) => `${BASE_URL}/categories/${id}`;

export const deleteCategory = (id: string) => `${BASE_URL}/categories/${id}`;

// Service APIs
export const getServices = () => `${BASE_URL}/services`;

export const getServiceById = (id: string) => `${BASE_URL}/services/${id}`;

export const createService = () => `${BASE_URL}/services`;

export const updateService = (id: string) => `${BASE_URL}/services/${id}`;

export const deleteService = (id: string) => `${BASE_URL}/services/${id}`;

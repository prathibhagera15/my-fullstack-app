import axios from "axios";

// Base URL of your existing Express backend.
const API_URL = "http://localhost:5000/api/users";

// Fetch all users from MongoDB through the backend.
export const getUsers = async () => {
  const response = await axios.get(API_URL);
  return response.data.users;
};

// Create a new user.
export const createUser = async (userData) => {
  const response = await axios.post(API_URL, userData);
  return response.data;
};

// Update an existing user using their MongoDB ID.
export const updateUser = async (id, userData) => {
  const response = await axios.put(`${API_URL}/${id}`, userData);
  return response.data;
};

// Delete a user using their MongoDB ID.
export const deleteUser = async (id) => {
  const response = await axios.delete(`${API_URL}/${id}`);
  return response.data;
};

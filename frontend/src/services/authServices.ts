import axios from "axios";

const API_URL = `${import.meta.env.VITE_API_URL}/api/auth/login`;

export const loginUser = async (email: string, password: string) => {
  const response = await axios.post(API_URL, {
    email,
    password,
  });

  return response.data;
};

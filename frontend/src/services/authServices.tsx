import axios from "axios";
import { API_ENDPOINTS } from "../constants.tsx/apiEndpoints";

export const loginUser = async (email: string, password: string) => {
  const response = await axios.post(API_ENDPOINTS.LOGIN, {
    email,
    password,
  });

  return response.data;
};

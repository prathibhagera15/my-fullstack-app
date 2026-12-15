import axios, { type AxiosRequestConfig } from "axios";

const request = async (url: string, config: AxiosRequestConfig = {}) => {
  // Get the JWT token saved after login.
  const token = sessionStorage.getItem("token");

  // Attach the token automatically when available.
  const response = await axios({
    url,
    ...config,
    headers: {
      ...config.headers,
      ...(token && {
        Authorization: `Bearer ${token}`,
      }),
    },
  });

  // Return only the API response data.
  return response.data;
};

export default request;

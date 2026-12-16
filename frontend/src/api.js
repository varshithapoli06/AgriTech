import axios from "axios";

export const api = axios.create({
  baseURL: "/api",
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("agritech-token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use((response) => {
  if (
    !response.headers["content-type"]?.includes(
      "application/json"
    )
  ) {
    throw new Error("Invalid response from backend server.");
  }

  return response;
});

export const errorText = (error) => {
  if (error.response?.data?.message) {
    return error.response.data.message;
  }

  if (
    error.code === "ERR_NETWORK" ||
    error.code === "ECONNABORTED" ||
    [500, 502, 503, 504].includes(error.response?.status)
  ) {
    return "Unable to connect to the server. Make sure the backend is running on port 5001.";
  }

  return error.message || "Something went wrong.";
};
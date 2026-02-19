import axios from "axios";

const api = axios.create();

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 500) {
      window.location.href = "/error";
    }

    return Promise.reject(error);
  },
);

export default api;

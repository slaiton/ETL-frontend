import axios from "axios";

declare module "axios" {
  export interface AxiosRequestConfig {
    suppressErrorNotification?: boolean;
  }
}

const API_URL = import.meta.env.VITE_API_BASE_URL;

export const axiosClient = axios.create({
  baseURL: API_URL,
});

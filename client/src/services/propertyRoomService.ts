
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api/v1",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export interface Property {
  _id?: string;
  id?: string;
  name: string;
  address: string;
  description?: string;
  images: string[];
  isActive: boolean;
}

export interface Room {
  _id?: string;
  id?: string;
  propertyId: string;
  name: string;
  area: number;
  rentPrice: number;
  electricityUnitPrice: number;
  waterUnitPrice: number;
  serviceFee: number;
  description?: string;
  images: string[];
  status: "AVAILABLE" | "OCCUPIED";
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export const propertyService = {
  async getAll() {
    const res = await api.get<ApiResponse<Property[]>>("/properties");
    return res.data.data;
  },

  async getById(id: string) {
    const res = await api.get<ApiResponse<Property>>(`/properties/${id}`);
    return res.data.data;
  },

  async create(data: Omit<Property, "id" | "_id" | "isActive">) {
    const res = await api.post<ApiResponse<Property>>("/properties", data);
    return res.data.data;
  },

  async update(id: string, data: Partial<Property>) {
    const res = await api.put<ApiResponse<Property>>(
      `/properties/${id}`,
      data
    );
    return res.data.data;
  },

  async remove(id: string) {
    await api.delete(`/properties/${id}`);
  },
};

export const roomService = {
  async getAll(params?: {
    propertyId?: string;
    status?: "AVAILABLE" | "OCCUPIED";
  }) {
    const res = await api.get<ApiResponse<Room[]>>("/rooms", { params });
    return res.data.data;
  },

  async getById(id: string) {
    const res = await api.get<ApiResponse<Room>>(`/rooms/${id}`);
    return res.data.data;
  },

  async create(data: Omit<Room, "id" | "_id" | "status">) {
    const res = await api.post<ApiResponse<Room>>("/rooms", data);
    return res.data.data;
  },

  async update(id: string, data: Partial<Room>) {
    const { status, ...allowedData } = data;

    const res = await api.put<ApiResponse<Room>>(
      `/rooms/${id}`,
      allowedData
    );

    return res.data.data;
  },

  async remove(id: string) {
    await api.delete(`/rooms/${id}`);
  },
};


import { apiClient } from "./apiClient";
import type { PaginationMeta } from "../types/api";

export interface Property {
  _id?: string;
  id?: string;
  name: string;
  address: string;
  description?: string;
  images: string[];
  isActive: boolean;
}

export interface PropertyRef {
  _id?: string;
  id?: string;
  name: string;
  address: string;
}

export interface Room {
  _id?: string;
  id?: string;
  propertyId: string | PropertyRef;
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
  meta?: PaginationMeta;
}

export interface UploadedImage {
  url: string;
  publicId: string;
}

export const propertyService = {
  async getAll(params?: {
    page?: number;
    limit?: number;
    search?: string;
    isActive?: boolean;
  }) {
    const res = await apiClient.get<ApiResponse<Property[]>>("/properties", { params });
    return res.data.data;
  },

  async getPage(params?: {
    page?: number;
    limit?: number;
    search?: string;
    isActive?: boolean;
  }) {
    const res = await apiClient.get<ApiResponse<Property[]>>("/properties", { params });
    return {
      items: res.data.data,
      meta: res.data.meta,
    };
  },

  async getById(id: string) {
    const res = await apiClient.get<ApiResponse<Property>>(`/properties/${id}`);
    return res.data.data;
  },

  async create(data: Omit<Property, "id" | "_id" | "isActive">) {
    const res = await apiClient.post<ApiResponse<Property>>("/properties", data);
    return res.data.data;
  },

  async update(
    id: string,
    data: Partial<Pick<Property, "name" | "address" | "description" | "images">>
  ) {
    const res = await apiClient.put<ApiResponse<Property>>(
      `/properties/${id}`,
      data
    );
    return res.data.data;
  },

  async remove(id: string) {
    await apiClient.delete(`/properties/${id}`);
  },

  async uploadImage(file: File) {
    const formData = new FormData();
    formData.append("image", file);
    const res = await apiClient.post<ApiResponse<UploadedImage>>(
      "/properties/images/upload",
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    );
    return res.data.data;
  },
};

export const roomService = {
  async getAll(params?: {
    propertyId?: string;
    status?: "AVAILABLE" | "OCCUPIED";
    page?: number;
    limit?: number;
  }) {
    const res = await apiClient.get<ApiResponse<Room[]>>("/rooms", { params });
    return res.data.data;
  },

  async getPage(params?: {
    propertyId?: string;
    status?: "AVAILABLE" | "OCCUPIED";
    page?: number;
    limit?: number;
  }) {
    const res = await apiClient.get<ApiResponse<Room[]>>("/rooms", { params });
    return {
      items: res.data.data,
      meta: res.data.meta,
    };
  },

  async getById(id: string) {
    const res = await apiClient.get<ApiResponse<Room>>(`/rooms/${id}`);
    return res.data.data;
  },

  async create(
    data: Omit<Room, "id" | "_id" | "propertyId" | "status"> & {
      propertyId: string;
    }
  ) {
    const res = await apiClient.post<ApiResponse<Room>>("/rooms", data);
    return res.data.data;
  },

  async update(
    id: string,
    data: Partial<Omit<Room, "id" | "_id" | "propertyId" | "status">> & {
      propertyId?: string;
    }
  ) {
    const res = await apiClient.put<ApiResponse<Room>>(
      `/rooms/${id}`,
      data
    );

    return res.data.data;
  },

  async remove(id: string) {
    await apiClient.delete(`/rooms/${id}`);
  },

  async uploadImage(file: File) {
    const formData = new FormData();
    formData.append("image", file);
    const res = await apiClient.post<ApiResponse<UploadedImage>>(
      "/rooms/images/upload",
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    );
    return res.data.data;
  },
};

export interface PublicRoom
  extends Omit<
    Room,
    | "propertyId"
    | "status"
    | "images"
    | "electricityUnitPrice"
    | "waterUnitPrice"
  > {
  propertyId: PropertyRef;
  status: "AVAILABLE";
  images: string[];
}

export const publicRoomService = {
  async getAll(params?: {
    minPrice?: number;
    maxPrice?: number;
    minArea?: number;
    propertyId?: string;
    page?: number;
    limit?: number;
  }) {
    const res = await apiClient.get<ApiResponse<PublicRoom[]>>(
      "/public/rooms",
      { params }
    );
    return res.data.data;
  },

  async getPage(params?: {
    minPrice?: number;
    maxPrice?: number;
    minArea?: number;
    propertyId?: string;
    page?: number;
    limit?: number;
  }) {
    const res = await apiClient.get<ApiResponse<PublicRoom[]>>(
      "/public/rooms",
      { params }
    );
    return {
      items: res.data.data,
      meta: res.data.meta,
    };
  },

  async getById(id: string) {
    const res = await apiClient.get<ApiResponse<PublicRoom>>(
      `/public/rooms/${id}`
    );
    return res.data.data;
  },
};

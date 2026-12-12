import { apiClient } from './apiClient';
import type { ApiSuccessResponse, UploadedImage } from '../types/api';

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
  status: 'AVAILABLE' | 'OCCUPIED';
}

export const roomService = {
  async getAll(params?: {
    propertyId?: string;
    status?: 'AVAILABLE' | 'OCCUPIED';
    page?: number;
    limit?: number;
  }) {
    const res = await apiClient.get<ApiSuccessResponse<Room[]>>('/rooms', { params });
    return res.data.data;
  },

  async getPage(params?: {
    propertyId?: string;
    status?: 'AVAILABLE' | 'OCCUPIED';
    page?: number;
    limit?: number;
  }) {
    const res = await apiClient.get<ApiSuccessResponse<Room[]>>('/rooms', { params });
    return { items: res.data.data, meta: res.data.meta };
  },

  async getById(id: string) {
    const res = await apiClient.get<ApiSuccessResponse<Room>>(`/rooms/${id}`);
    return res.data.data;
  },

  async create(
    data: Omit<Room, 'id' | '_id' | 'propertyId' | 'status'> & { propertyId: string }
  ) {
    const res = await apiClient.post<ApiSuccessResponse<Room>>('/rooms', data);
    return res.data.data;
  },

  async update(
    id: string,
    data: Partial<Omit<Room, 'id' | '_id' | 'propertyId' | 'status'>> & { propertyId?: string }
  ) {
    const res = await apiClient.put<ApiSuccessResponse<Room>>(`/rooms/${id}`, data);
    return res.data.data;
  },

  async remove(id: string) {
    await apiClient.delete(`/rooms/${id}`);
  },

  async uploadImages(files: File[]) {
    const formData = new FormData();
    files.forEach((file) => formData.append('images', file));
    const res = await apiClient.post<ApiSuccessResponse<UploadedImage[]>>('/rooms/images/upload', formData);
    return res.data.data;
  },

  async cleanupImages(publicIds: string[]) {
    await apiClient.post('/rooms/images/cleanup', { publicIds });
  },
};

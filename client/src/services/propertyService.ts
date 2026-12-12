import { apiClient } from './apiClient';
import type { ApiSuccessResponse, UploadedImage } from '../types/api';

export interface Property {
  _id?: string;
  id?: string;
  name: string;
  address: string;
  description?: string;
  images: string[];
  isActive: boolean;
}

export const propertyService = {
  async getAll(params?: {
    page?: number;
    limit?: number;
    search?: string;
    isActive?: boolean;
  }) {
    const res = await apiClient.get<ApiSuccessResponse<Property[]>>('/properties', { params });
    return res.data.data;
  },

  async getPage(params?: {
    page?: number;
    limit?: number;
    search?: string;
    isActive?: boolean;
  }) {
    const res = await apiClient.get<ApiSuccessResponse<Property[]>>('/properties', { params });
    return { items: res.data.data, meta: res.data.meta };
  },

  async getById(id: string) {
    const res = await apiClient.get<ApiSuccessResponse<Property>>(`/properties/${id}`);
    return res.data.data;
  },

  async create(data: Omit<Property, 'id' | '_id' | 'isActive'>) {
    const res = await apiClient.post<ApiSuccessResponse<Property>>('/properties', data);
    return res.data.data;
  },

  async update(id: string, data: Partial<Pick<Property, 'name' | 'address' | 'description' | 'images'>>) {
    const res = await apiClient.put<ApiSuccessResponse<Property>>(`/properties/${id}`, data);
    return res.data.data;
  },

  async remove(id: string) {
    await apiClient.delete(`/properties/${id}`);
  },

  async uploadImages(files: File[]) {
    const formData = new FormData();
    files.forEach((file) => formData.append('images', file));
    const res = await apiClient.post<ApiSuccessResponse<UploadedImage[]>>(
      '/properties/images/upload',
      formData
    );
    return res.data.data;
  },

  async cleanupImages(publicIds: string[]) {
    await apiClient.post('/properties/images/cleanup', { publicIds });
  },
};

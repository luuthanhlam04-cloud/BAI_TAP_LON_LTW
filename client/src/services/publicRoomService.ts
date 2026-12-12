import { apiClient } from './apiClient';
import type { ApiSuccessResponse } from '../types/api';
import type { PropertyRef, Room } from './roomService';

export interface PublicRoom extends Omit<
  Room,
  'propertyId' | 'status' | 'images' | 'electricityUnitPrice' | 'waterUnitPrice'
> {
  propertyId: PropertyRef;
  status: 'AVAILABLE';
  images: string[];
}

export const publicRoomService = {
  async getPage(params?: {
    minPrice?: number;
    maxPrice?: number;
    minArea?: number;
    propertyId?: string;
    page?: number;
    limit?: number;
  }) {
    const res = await apiClient.get<ApiSuccessResponse<PublicRoom[]>>('/public/rooms', { params });
    return { items: res.data.data, meta: res.data.meta };
  },

  async getById(id: string) {
    const res = await apiClient.get<ApiSuccessResponse<PublicRoom>>(`/public/rooms/${id}`);
    return res.data.data;
  },
};

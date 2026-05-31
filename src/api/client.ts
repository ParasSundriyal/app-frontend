import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import type { ChatbotApiResponse } from '../chatbot/types/dhamSarthi';

const STORAGE_KEY = 'char-dham-user';

function getExpoHostIp(): string | null {
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    return hostUri.split(':')[0] ?? null;
  }

  const debuggerHost = (Constants.manifest2 as any)?.extra?.expoGo?.debuggerHost;
  if (typeof debuggerHost === 'string') {
    return debuggerHost.split(':')[0] ?? null;
  }

  return null;
}

function normalizeApiBase(url: string): string {
  let base = url.trim().replace(/\/+$/, '');
  if (!base.endsWith('/api')) {
    base = `${base}/api`;
  }
  return base;
}

function buildApiBaseUrl(): string {
  const configuredUrl =
    process.env.EXPO_PUBLIC_API_URL ||
    (Constants.expoConfig?.extra as { apiBaseUrl?: string })?.apiBaseUrl;

  if (configuredUrl) {
    return normalizeApiBase(configuredUrl);
  }

  const hostIp = getExpoHostIp();
  if (hostIp) {
    return `http://${hostIp}:5000/api`;
  }

  return 'http://10.0.2.2:5000/api';
}

const API_BASE_URL = buildApiBaseUrl();

if (__DEV__) {
  console.log('[API] base URL:', API_BASE_URL);
}

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

interface AuthUser {
  id?: string;
  _id?: string;
  name: string;
  email: string;
  phone?: string;
  role: 'user' | 'group' | 'admin';
  photo?: string;
  aadhar?: string;
  /** Smart Chardham pilgrim registration number (e.g. CY-UK-2026-000001) */
  pilgrimId?: string;
  registrationCompleted?: boolean;
  homeState?: string;
  healthConditions?: string[];
  fitnessLevel?: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export async function getAuthToken(): Promise<string | null> {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    if (!saved) return null;
    const data = JSON.parse(saved);
    return data.token ?? null;
  } catch {
    return null;
  }
}

async function apiRequest(
  endpoint: string,
  options: RequestInit & { method?: HttpMethod } = {},
): Promise<Response> {
  const token = await getAuthToken();

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(options.headers ?? {}),
  };

  if (token) {
    (headers as any).Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch (e: any) {
    const hint =
      API_BASE_URL.includes('192.168.') || API_BASE_URL.startsWith('http://')
        ? ' Use the same Wi‑Fi as your PC, start the backend (npm run dev), and rebuild the app if you changed the API URL.'
        : '';
    throw new Error(
      `Cannot reach server at ${API_BASE_URL}.${hint} (${e?.message || 'network error'})`,
    );
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({
      message: 'An error occurred',
    }));

    const msg =
      error.errors && Array.isArray(error.errors)
        ? error.errors.map((e: any) => e.msg || e.message).join(', ')
        : error.message || `HTTP ${response.status}`;

    const err = new Error(msg) as Error & { status?: number; body?: unknown };
    err.status = response.status;
    err.body = error;
    throw err;
  }

  return response;
}

export const api = {
  auth: {
    async login(
      email: string,
      password: string,
      role?: 'user' | 'group' | 'admin',
    ): Promise<AuthResponse> {
      const res = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, role }),
      });
      return res.json();
    },

    async register(data: {
      name: string;
      email: string;
      password: string;
      phone: string;
      role?: 'user' | 'group' | 'admin';
      aadhar?: string;
      dateOfBirth?: string;
      address?: any;
    }): Promise<AuthResponse> {
      const res = await apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      return res.json();
    },

    async getProfile(): Promise<{ user: AuthUser }> {
      const res = await apiRequest('/auth/me');
      return res.json();
    },
  },

  location: {
    async ping(data: {
      latitude: number;
      longitude: number;
      accuracyMeters?: number;
      source?: 'login' | 'register' | 'interval' | 'foreground' | 'session' | 'unknown';
    }) {
      const res = await apiRequest('/location/ping', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      return res.json();
    },

    async updateActiveLocation(body: { lat: number; lng: number }) {
      const res = await apiRequest('/location/update', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      return res.json();
    },
  },

  parking: {
    async getAreas() {
      const res = await apiRequest('/parking/areas');
      return res.json();
    },

    async getSlots(
      areaId: string,
      filters?: { status?: string; size?: string },
    ) {
      const params = new URLSearchParams();
      if (filters?.status) params.append('status', filters.status);
      if (filters?.size) params.append('size', filters.size);
      const query = params.toString();
      const endpoint = `/parking/areas/${areaId}/slots${
        query ? `?${query}` : ''
      }`;
      const res = await apiRequest(endpoint);
      return res.json();
    },

    async bookSlot(data: {
      areaId: string;
      slotId: string;
      vehicleNumber: string;
      entryTime?: string;
      exitTime?: string;
      memberId?: string;
    }) {
      const res = await apiRequest('/parking/book', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      return res.json();
    },

    async myBookings() {
      const res = await apiRequest('/parking/my-bookings');
      return res.json();
    },

    /** Admin scans pilgrim QR at parking entry */
    async scanBooking(bookingId: string) {
      const res = await apiRequest(`/parking/scan/${bookingId}`, {
        method: 'POST',
      });
      return res.json();
    },

    // Admin: create area
    async createArea(data: {
      name: string;
      location: string;
      coordinates: { lat: number; lng: number };
      totalSlots: number;
    }) {
      const res = await apiRequest('/parking/admin/areas', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      return res.json();
    },

    async updateArea(
      areaId: string,
      data: {
        name?: string;
        location?: string;
        coordinates?: { lat: number; lng: number };
      },
    ) {
      const res = await apiRequest(`/parking/admin/areas/${areaId}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
      return res.json();
    },

    async deleteArea(areaId: string) {
      const res = await apiRequest(`/parking/admin/areas/${areaId}`, {
        method: 'DELETE',
      });
      return res.json();
    },

    async addSlots(
      areaId: string,
      slots: Array<{
        slotNumber: string;
        size: 'Standard' | 'Large';
        pricePerDay: number;
        location: string;
        status?: string;
      }>,
    ) {
      const res = await apiRequest(
        `/parking/admin/areas/${areaId}/slots`,
        {
          method: 'POST',
          body: JSON.stringify({ slots }),
        },
      );
      return res.json();
    },

    async updateSlot(
      areaId: string,
      slotId: string,
      data: {
        slotNumber?: string;
        size?: 'Standard' | 'Large';
        pricePerDay?: number;
        location?: string;
        status?: string;
      },
    ) {
      const res = await apiRequest(
        `/parking/admin/areas/${areaId}/slots/${slotId}`,
        {
          method: 'PUT',
          body: JSON.stringify(data),
        },
      );
      return res.json();
    },

    async deleteSlot(areaId: string, slotId: string) {
      const res = await apiRequest(
        `/parking/admin/areas/${areaId}/slots/${slotId}`,
        { method: 'DELETE' },
      );
      return res.json();
    },
  },

  hotels: {
    async getAll(filters?: {
      location?: string;
      minPrice?: number;
      maxPrice?: number;
      rating?: number;
      available?: boolean;
    }) {
      const queryParams = new URLSearchParams();
      if (filters?.location) queryParams.append('location', filters.location);
      if (filters?.minPrice)
        queryParams.append('minPrice', String(filters.minPrice));
      if (filters?.maxPrice)
        queryParams.append('maxPrice', String(filters.maxPrice));
      if (filters?.rating)
        queryParams.append('rating', String(filters.rating));
      if (filters?.available) queryParams.append('available', 'true');

      const query = queryParams.toString();
      const endpoint = `/hotels${query ? `?${query}` : ''}`;
      const res = await apiRequest(endpoint);
      return res.json();
    },

    async book(data: {
      hotelId: string;
      checkIn: string;
      checkOut: string;
      guests: number;
      rooms: number;
      memberId?: string;
    }) {
      const res = await apiRequest('/hotels/book', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      return res.json();
    },
  },

  taxis: {
    async getAll(filters?: {
      location?: string;
      vehicleType?: string;
      minSeats?: number;
      maxPrice?: number;
    }) {
      const queryParams = new URLSearchParams();
      if (filters?.location) queryParams.append('location', filters.location);
      if (filters?.vehicleType)
        queryParams.append('vehicleType', filters.vehicleType);
      if (filters?.minSeats)
        queryParams.append('minSeats', String(filters.minSeats));
      if (filters?.maxPrice)
        queryParams.append('maxPrice', String(filters.maxPrice));

      const query = queryParams.toString();
      const endpoint = `/taxis${query ? `?${query}` : ''}`;
      const res = await apiRequest(endpoint);
      return res.json();
    },

    async book(data: {
      taxiId: string;
      pickupLocation: string;
      dropoffLocation: string;
      pickupTime: string;
      distance: number;
      memberId?: string;
    }) {
      const res = await apiRequest('/taxis/book', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      return res.json();
    },
  },

  bookings: {
    async getAll(filters?: { type?: string; status?: string }) {
      const queryParams = new URLSearchParams();
      if (filters?.type) queryParams.append('type', filters.type);
      if (filters?.status) queryParams.append('status', filters.status);

      const query = queryParams.toString();
      const endpoint = `/bookings${query ? `?${query}` : ''}`;
      const res = await apiRequest(endpoint);
      return res.json();
    },
  },

  hourlyPasses: {
    async getSlots(checkpointId: string, date?: string) {
      const query = date ? `?date=${date}` : '';
      const res = await apiRequest(
        `/hourly-passes/checkpoints/${checkpointId}/slots${query}`,
      );
      return res.json();
    },

    async book(data: {
      checkpointId: string;
      date: string;
      hour: number;
      vehicleOwnerName: string;
      vehicleOwnerPhone: string;
      vehicleNumber: string;
      numberOfPeople?: number;
      memberId?: string;
    }) {
      const res = await apiRequest('/hourly-passes/book', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      return res.json();
    },

    async getMyPasses(filters?: { status?: string; checkpointId?: string }) {
      const queryParams = new URLSearchParams();
      if (filters?.status) queryParams.append('status', filters.status);
      if (filters?.checkpointId)
        queryParams.append('checkpointId', filters.checkpointId);

      const query = queryParams.toString();
      const endpoint = `/hourly-passes/my-passes${query ? `?${query}` : ''}`;
      const res = await apiRequest(endpoint);
      return res.json();
    },

    // Admin: scan pass (verify and mark as used)
    async scanPass(passId: string) {
      const res = await apiRequest(`/hourly-passes/scan/${passId}`, {
        method: 'POST',
      });
      return res.json();
    },

    // Admin: get all passes with filters and pagination
    async getAllPasses(filters?: {
      status?: string;
      checkpointId?: string;
      startDate?: string;
      endDate?: string;
      vehicleNumber?: string;
      page?: number;
      limit?: number;
    }) {
      const queryParams = new URLSearchParams();
      if (filters?.status) queryParams.append('status', filters.status);
      if (filters?.checkpointId)
        queryParams.append('checkpointId', filters.checkpointId);
      if (filters?.startDate)
        queryParams.append('startDate', filters.startDate);
      if (filters?.endDate) queryParams.append('endDate', filters.endDate);
      if (filters?.vehicleNumber)
        queryParams.append('vehicleNumber', filters.vehicleNumber);
      if (filters?.page != null)
        queryParams.append('page', String(filters.page));
      if (filters?.limit != null)
        queryParams.append('limit', String(filters.limit));
      const query = queryParams.toString();
      const endpoint = `/hourly-passes/admin/all-passes${query ? `?${query}` : ''}`;
      const res = await apiRequest(endpoint);
      return res.json();
    },

    // Admin: get slot configs for a checkpoint and date
    async getSlotConfigs(checkpointId: string, date: string) {
      const res = await apiRequest(
        `/hourly-passes/admin/slots?checkpointId=${encodeURIComponent(checkpointId)}&date=${encodeURIComponent(date)}`,
      );
      return res.json();
    },

    // Admin: set slot capacity/price/active
    async setSlotCapacity(data: {
      checkpointId: string;
      date: string;
      hour: number;
      capacity: number;
      price?: number;
      isActive?: boolean;
    }) {
      const res = await apiRequest('/hourly-passes/admin/slots', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      return res.json();
    },
  },

  checkpoints: {
    async getAll() {
      const res = await apiRequest('/checkpoints');
      return res.json();
    },
  },

  groups: {
    async getMyGroup() {
      const res = await apiRequest('/groups/my-group');
      return res.json();
    },

    async create(data: { name: string; description?: string }) {
      const res = await apiRequest('/groups', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      return res.json();
    },

    async addMember(data: {
      name: string;
      email: string;
      phone: string;
      aadhar?: string;
      dateOfBirth?: string;
      address?: any;
    }) {
      const res = await apiRequest('/groups/add-member', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      return res.json();
    },

    async removeMember(memberId: string) {
      const res = await apiRequest(`/groups/remove-member/${memberId}`, {
        method: 'DELETE',
      });
      return res.json();
    },

    async getMemberBookings(filters?: { type?: string; status?: string }) {
      const params = new URLSearchParams();
      if (filters?.type) params.append('type', filters.type);
      if (filters?.status) params.append('status', filters.status);
      const query = params.toString();
      const endpoint = `/groups/member-bookings${query ? `?${query}` : ''}`;
      const res = await apiRequest(endpoint);
      return res.json();
    },
  },

  admin: {
    async getStats() {
      const res = await apiRequest('/admin/stats');
      return res.json();
    },

    async getUsers(filters?: {
      role?: string;
      isActive?: boolean;
      search?: string;
      page?: number;
      limit?: number;
    }) {
      const params = new URLSearchParams();
      if (filters?.role) params.append('role', filters.role);
      if (filters?.isActive !== undefined)
        params.append('isActive', String(filters.isActive));
      if (filters?.search) params.append('search', filters.search);
      if (filters?.page) params.append('page', String(filters.page));
      if (filters?.limit) params.append('limit', String(filters.limit));
      const query = params.toString();
      const res = await apiRequest(`/admin/users${query ? `?${query}` : ''}`);
      return res.json();
    },

    async updateUserStatus(userId: string, isActive: boolean) {
      const res = await apiRequest(`/admin/users/${userId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ isActive }),
      });
      return res.json();
    },

    async getBookings(filters?: {
      type?: string;
      status?: string;
      startDate?: string;
      endDate?: string;
      page?: number;
      limit?: number;
    }) {
      const params = new URLSearchParams();
      if (filters?.type) params.append('type', filters.type);
      if (filters?.status) params.append('status', filters.status);
      if (filters?.startDate) params.append('startDate', filters.startDate);
      if (filters?.endDate) params.append('endDate', filters.endDate);
      if (filters?.page) params.append('page', String(filters.page));
      if (filters?.limit) params.append('limit', String(filters.limit));
      const query = params.toString();
      const res = await apiRequest(
        `/admin/bookings${query ? `?${query}` : ''}`,
      );
      return res.json();
    },

    async getActivities(limit?: number) {
      const query = limit ? `?limit=${limit}` : '';
      const res = await apiRequest(`/admin/activities${query}`);
      return res.json();
    },
  },

  chatbot: {
    async ask(message: string, userId?: string): Promise<ChatbotApiResponse> {
      const res = await apiRequest('/chatbot', {
        method: 'POST',
        body: JSON.stringify({ message, userId }),
      });
      return res.json();
    },
  },

  registration: {
    async completeProfile(data: Record<string, unknown>) {
      const res = await apiRequest('/registration/profile', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      return res.json();
    },
  },

  passes: {
    async create(data: { dham: string; visitDate: string }) {
      const res = await apiRequest('/passes', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      return res.json();
    },
    async myPasses() {
      const res = await apiRequest('/passes/my-passes');
      return res.json();
    },
    async quota(dham: string, date?: string) {
      const q = date ? `?date=${encodeURIComponent(date)}` : '';
      const res = await apiRequest(`/passes/quota/${encodeURIComponent(dham)}${q}`);
      return res.json();
    },
  },

  itinerary: {
    async generate(payload: Record<string, unknown>) {
      const res = await apiRequest('/itinerary/generate', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res.json();
    },
    async mine() {
      const res = await apiRequest('/itinerary/mine');
      return res.json();
    },
    async dhamStatus() {
      const res = await apiRequest('/itinerary/dham-status');
      return res.json();
    },
    async nearby(dhamName: string) {
      const res = await apiRequest(
        `/itinerary/nearby/${encodeURIComponent(dhamName)}`,
      );
      return res.json();
    },
    async regenerate(shuffleSeed?: number) {
      const res = await apiRequest('/itinerary/regenerate', {
        method: 'POST',
        body: JSON.stringify(
          shuffleSeed != null ? { shuffleSeed } : {},
        ),
      });
      return res.json();
    },
  },

  dashboard: {
    async live() {
      const res = await apiRequest('/dashboard/live');
      return res.json();
    },
  },
};

/** Map GET /auth/me document to the shape we persist locally (no password / hash). */
export function authUserFromMeDoc(u: Record<string, unknown>): AuthUser {
  const idRaw = u._id ?? u.id;
  const id = idRaw != null ? String(idRaw) : undefined;
  return {
    _id: u._id as string | undefined,
    id,
    name: u.name as string,
    email: u.email as string,
    phone: u.phone as string | undefined,
    role: u.role as AuthUser['role'],
    photo: u.photo as string | undefined,
    aadhar: u.aadhar as string | undefined,
    pilgrimId: u.pilgrimId as string | undefined,
    registrationCompleted: !!u.registrationCompleted,
    homeState: u.homeState as string | undefined,
    healthConditions: u.healthConditions as string[] | undefined,
    fitnessLevel: u.fitnessLevel as string | undefined,
  };
}

export async function saveAuthData(data: AuthResponse) {
  const normalized = authUserFromMeDoc({
    ...data.user,
    _id: data.user._id ?? data.user.id,
    id: data.user.id ?? data.user._id,
  });
  await AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      ...normalized,
      id: normalized.id ?? normalized._id,
      token: data.token,
    }),
  );
}

/** Refetch profile from API and update local session (pilgrim ID, registration flag, etc.). */
export async function refreshAuthProfile(): Promise<AuthUser | null> {
  const saved = await loadSavedUser();
  if (!saved?.token) return null;
  const { user: u } = await api.auth.getProfile();
  const normalized = authUserFromMeDoc(u as Record<string, unknown>);
  await saveAuthData({ token: saved.token, user: normalized });
  return normalized;
}

export async function clearAuthData() {
  await AsyncStorage.removeItem(STORAGE_KEY);
}

export async function loadSavedUser(): Promise<AuthUser & { token?: string } | null> {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    if (!saved) return null;
    return JSON.parse(saved);
  } catch {
    return null;
  }
}


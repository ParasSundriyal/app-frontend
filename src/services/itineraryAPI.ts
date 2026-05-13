import { api } from '../api/client';

export type ItineraryMode = 'single' | 'all4';
export type VehicleType = 'none' | 'bike' | 'car' | 'suv' | 'bus';

export type GenerateItineraryPayload = {
  mode: ItineraryMode;
  selectedDhams: string[];
  groupSize: number;
  startDate: string;
  budget: number;
  pace: 'relaxed' | 'moderate' | 'express';
  accommodation: 'budget' | 'midrange' | 'premium';
  travelMode: 'road' | 'helicopter' | 'mixed';
  sideTrips: boolean;
  diet: 'vegetarian' | 'sattvic' | 'any';
  kedarnathTravel?: 'trek' | 'pony' | 'helicopter' | 'auto';
  vehicleType: VehicleType;
};

export type DhamStatusResponse = Record<
  string,
  { isOpen: boolean; openingDate: string; closingDate: string; daysUntilOpen: number }
>;

export const itineraryAPI = {
  generate: (payload: GenerateItineraryPayload) => api.itinerary.generate(payload as Record<string, unknown>),
  mine: () => api.itinerary.mine(),
  dhamStatus: () => api.itinerary.dhamStatus() as Promise<DhamStatusResponse>,
  nearby: (dhamName: string) => api.itinerary.nearby(dhamName),
};

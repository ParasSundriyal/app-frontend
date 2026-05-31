import { api } from '../api/client';

export type BudgetTier = 'budget' | 'moderate' | 'premium';
export type TravelMode = 'road' | 'helicopter' | 'trek' | 'mixed';
export type InterestTag =
  | 'spiritual'
  | 'trekking'
  | 'nature'
  | 'photography'
  | 'history';
export type SpecialNeed =
  | 'seniors'
  | 'children'
  | 'medical'
  | 'wheelchair';

/** Dynamic API-driven planner payload */
export type GenerateItineraryPayload = {
  selectedDhams: string[];
  startDate: string;
  numberOfDays: number;
  travelMode: TravelMode;
  budgetTier: BudgetTier;
  groupSize: number;
  specialNeeds: SpecialNeed[];
  interests: InterestTag[];
  shuffleSeed?: number;
  /** Legacy fields (optional, mapped on server) */
  mode?: 'single' | 'all4';
  vehicleType?: 'none' | 'bike' | 'car' | 'suv' | 'bus';
  diet?: 'vegetarian' | 'sattvic' | 'any';
};

export type DhamStatusResponse = Record<
  string,
  { isOpen: boolean; openingDate: string; closingDate: string; daysUntilOpen: number }
>;

export const itineraryAPI = {
  generate: (payload: GenerateItineraryPayload) =>
    api.itinerary.generate(payload as Record<string, unknown>),
  regenerate: (shuffleSeed?: number) => api.itinerary.regenerate(shuffleSeed),
  mine: () => api.itinerary.mine(),
  dhamStatus: () => api.itinerary.dhamStatus() as Promise<DhamStatusResponse>,
  nearby: (dhamName: string) => api.itinerary.nearby(dhamName),
};

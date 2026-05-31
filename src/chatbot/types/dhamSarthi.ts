export type DhamSarthiIntent =
  | 'weather'
  | 'route'
  | 'darshan'
  | 'temple_info'
  | 'crowd_status'
  | 'hotel_search'
  | 'medical_help'
  | 'emergency'
  | 'packing_checklist'
  | 'travel_plan'
  | 'nearby_places'
  | 'safety_alert'
  | 'general_chat';

export type DhamSarthiIcon =
  | 'weather'
  | 'route'
  | 'temple'
  | 'hotel'
  | 'hospital'
  | 'emergency'
  | 'bag'
  | 'map'
  | 'crowd'
  | 'info'
  | 'alert';

export type DhamSarthiPriority = 'normal' | 'important' | 'critical';

export type DhamSarthiResponse = {
  intent: DhamSarthiIntent;
  title: string;
  summary: string;
  icon: DhamSarthiIcon;
  priority: DhamSarthiPriority;
  data: Record<string, unknown>;
  actions: string[];
};

export type ChatbotApiResponse = {
  reply: string;
  intent: string;
  source?: string;
  structured?: DhamSarthiResponse;
};

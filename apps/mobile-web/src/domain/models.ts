export type UserRole = 'carrier' | 'caregiver';

export interface LopdpConsent {
  share_realtime_location: boolean;
  share_biometrics_and_kawsay: boolean;
  emergency_ecu911_escalation: boolean;
  sms_fallback_enabled: boolean;
  is_active: boolean;
}

export interface Carrier {
  unique_id: string; // e.g. RKY-7429
  full_name: string;
  device_mac: string;
}

export interface Caregiver {
  unique_id: string; // e.g. FAM-3018
  full_name: string;
  relationship: string;
}

export type GeofenceRiskLevel = 'safe' | 'caution' | 'dangerous';
export type WatchdogStatus = 'online' | 'warning' | 'signal_lost';
export type AlertSeverity = 'info' | 'warning' | 'critical';

export interface GeofenceZone {
  zone_id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
  risk_level: GeofenceRiskLevel;
}

export interface TelemetryReading {
  heart_rate_bpm: number;
  spo2_percent: number;
  battery_percent: number;
  latitude: number;
  longitude: number;
  location_label: string;
  recorded_at?: string | null;
}

export interface HeartbeatWatchdog {
  status: WatchdogStatus;
  seconds_since_beat: number;
  battery_percent: number;
  sms_fallback_sent: boolean;
  sms_fallback_message?: string | null;
  last_location: {
    latitude: number;
    longitude: number;
    label: string;
  };
}

export interface SafetyAlert {
  alert_id: string;
  alert_type: string;
  severity: AlertSeverity;
  title: string;
  description: string;
  requires_countdown_seconds: number;
  created_at: string;
}

export type EmotionState = 'Tranquila' | 'Con energía' | 'Cansada' | 'Quiero hablar';

export interface KawsayBaseline {
  sleep_mean_hours: number;
  hr_mean_bpm: number;
  cosine_similarity: number;
  status: 'stable' | 'mild_shift' | 'significant_deviation' | string;
  headline: string;
  recommendation: string;
  suggested_channel: string;
}

export interface BadgeMedal {
  badge_id: string;
  title: string;
  description: string;
  emoji: string;
  unlocked: boolean;
}

export interface GamificationProfile {
  calm_points: number;
  weekly_goal: number;
  streak_days: number;
  chest_unlocked: boolean;
  chest_opened: boolean;
  badges: BadgeMedal[];
}

export type CareRequestType = 'need_to_talk' | 'accompany_route';
export type CareRequestStatus = 'pending' | 'accepted' | 'in_call' | 'completed';

export interface CareRequest {
  request_id: string;
  carrier_id: string;
  caregiver_id: string;
  request_type: CareRequestType;
  title: string;
  message: string;
  latitude: number;
  longitude: number;
  location_label: string;
  status: CareRequestStatus;
  created_at: string;
}

export interface AffectionTouch {
  touch_id: string;
  from_caregiver_id: string;
  to_carrier_id: string;
  message: string;
  vibration_pattern: string;
  created_at: string;
}

export interface TimelineEvent {
  event_id: string;
  category: string;
  title: string;
  detail: string;
  severity: string;
  created_at: string;
}

export interface KayraSyncSnapshot {
  carrier: Carrier;
  caregiver: Caregiver;
  consent: LopdpConsent;
  telemetry: TelemetryReading;
  watchdog: HeartbeatWatchdog;
  geofences: GeofenceZone[];
  latest_emotion: EmotionState;
  kawsay: KawsayBaseline;
  gamification: GamificationProfile;
  care_requests: CareRequest[];
  alerts: SafetyAlert[];
  timeline: TimelineEvent[];
}

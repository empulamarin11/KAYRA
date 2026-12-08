import {
  CareRequestStatus,
  CareRequestType,
  EmotionState,
  KayraSyncSnapshot,
  LopdpConsent,
  UserRole,
} from '@/domain/models';

export interface QueuedAction {
  id?: number;
  endpoint: string;
  method: 'POST' | 'PUT' | 'PATCH';
  body: string;
  createdAt: string;
}

export interface OfflineStoragePort {
  init(): Promise<void>;
  enqueueAction(action: Omit<QueuedAction, 'id' | 'createdAt'>): Promise<void>;
  listQueuedActions(): Promise<QueuedAction[]>;
  removeAction(id: number): Promise<void>;
  saveSnapshotCache(uniqueId: string, snapshot: KayraSyncSnapshot): Promise<void>;
  loadSnapshotCache(uniqueId: string): Promise<KayraSyncSnapshot | null>;
}

export interface KayraRemotePort {
  getBaseUrl(): string;
  healthCheck(): Promise<boolean>;
  demoLogin(uniqueId: string): Promise<any>;
  registerUser(payload: {
    full_name: string;
    role: UserRole;
    phone_number: string;
    age: number;
    relationship: string;
    device_mac: string;
    pair_with_id?: string;
    share_realtime_location: boolean;
    share_biometrics_and_kawsay: boolean;
  }): Promise<any>;
  getSnapshot(uniqueId: string): Promise<KayraSyncSnapshot>;
  sendEmotionCheckIn(carrierId: string, emotion: EmotionState, note?: string): Promise<any>;
  completeBreathing(carrierId: string): Promise<any>;
  openWeeklyChest(carrierId: string): Promise<any>;
  sendCareRequest(
    carrierId: string,
    requestType: CareRequestType,
    latitude?: number,
    longitude?: number,
    locationLabel?: string
  ): Promise<any>;
  updateCareRequestStatus(requestId: string, status: CareRequestStatus): Promise<any>;
  sendAffectionTouch(fromCaregiverId: string, toCarrierId: string, message?: string): Promise<any>;
  updateConsent(subjectId: string, consent: Partial<LopdpConsent>): Promise<any>;
  linkIds(carrierId: string, caregiverId: string): Promise<any>;
  ingestTelemetry(payload: {
    carrier_id: string;
    heart_rate_bpm: number;
    spo2_percent: number;
    accel_magnitude_g: number;
    fall_detected: boolean;
    panic_button_pressed: boolean;
    battery_percent: number;
    latitude: number;
    longitude: number;
    location_label: string;
  }): Promise<any>;
  simulateWatchdogLost(carrierId: string): Promise<any>;
  restoreWatchdog(carrierId: string): Promise<any>;
  simulate48hDeviation(carrierId: string): Promise<any>;
}

import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { KayraRemotePort } from '@/application/ports';
import {
  CareRequestStatus,
  CareRequestType,
  EmotionState,
  KayraSyncSnapshot,
  LopdpConsent,
  UserRole,
} from '@/domain/models';

function resolveBackendBaseUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_KAYRA_API_URL;
  if (envUrl) return envUrl.replace(/\/$/, '');

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const host = window.location.hostname || '127.0.0.1';
    return `http://${host}:8000`;
  }

  // For Expo Go on physical device, infer Metro debugger host IP
  const hostUri =
    Constants.expoConfig?.hostUri ||
    (Constants as any).manifest2?.extra?.expoGo?.debuggerHost ||
    '';
  if (hostUri) {
    const ip = hostUri.split(':')[0];
    if (ip) return `http://${ip}:8000`;
  }

  return Platform.OS === 'android' ? 'http://10.0.2.2:8000' : 'http://127.0.0.1:8000';
}

export class KayraHttpClient implements KayraRemotePort {
  private baseUrl: string;

  constructor(baseUrl?: string) {
    this.baseUrl = baseUrl || resolveBackendBaseUrl();
  }

  getBaseUrl(): string {
    return this.baseUrl;
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3200);
    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {}),
        },
        signal: controller.signal,
      });
      if (!response.ok) {
        const text = await response.text();
        throw new Error(`HTTP ${response.status}: ${text}`);
      }
      return (await response.json()) as T;
    } finally {
      clearTimeout(timer);
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      const res = await this.request<{ status: string }>('/health');
      return res.status === 'ok';
    } catch {
      return false;
    }
  }

  demoLogin(uniqueId: string) {
    return this.request('/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify({ unique_id: uniqueId }),
    });
  }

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
  }): Promise<{ unique_id: string; role: UserRole; full_name: string }> {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  getSnapshot(uniqueId: string): Promise<KayraSyncSnapshot> {
    return this.request<KayraSyncSnapshot>(`/sync/snapshot/${uniqueId}`);
  }

  sendEmotionCheckIn(carrierId: string, emotion: EmotionState, note = '') {
    return this.request('/wellness/checkin', {
      method: 'POST',
      body: JSON.stringify({ carrier_id: carrierId, emotion, note }),
    });
  }

  completeBreathing(carrierId: string) {
    return this.request(`/gamification/${carrierId}/breathing-complete`, {
      method: 'POST',
    });
  }

  openWeeklyChest(carrierId: string) {
    return this.request(`/gamification/${carrierId}/open-chest`, {
      method: 'POST',
    });
  }

  sendCareRequest(
    carrierId: string,
    requestType: CareRequestType,
    latitude?: number,
    longitude?: number,
    locationLabel?: string
  ): Promise<import('@/domain/models').CareRequest> {
    return this.request('/sync/care-requests', {
      method: 'POST',
      body: JSON.stringify({
        carrier_id: carrierId,
        request_type: requestType,
        latitude,
        longitude,
        location_label: locationLabel,
      }),
    });
  }

  updateCareRequestStatus(requestId: string, status: CareRequestStatus) {
    return this.request(`/sync/care-requests/${requestId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  sendAffectionTouch(
    fromCaregiverId: string,
    toCarrierId: string,
    message = 'Toque de cariño 💚 Estoy contigo'
  ) {
    return this.request('/sync/affection-touch', {
      method: 'POST',
      body: JSON.stringify({
        from_caregiver_id: fromCaregiverId,
        to_carrier_id: toCarrierId,
        message,
      }),
    });
  }

  updateConsent(subjectId: string, consent: Partial<LopdpConsent>) {
    return this.request(`/auth/consent/${subjectId}`, {
      method: 'PUT',
      body: JSON.stringify(consent),
    });
  }

  linkIds(
    carrierId: string,
    caregiverId: string
  ): Promise<{ carrier_id: string; carrier_name: string; caregiver_id: string; linked: boolean }> {
    return this.request('/auth/link', {
      method: 'POST',
      body: JSON.stringify({ carrier_id: carrierId, caregiver_id: caregiverId }),
    });
  }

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
  }) {
    return this.request('/telemetry/ingest', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  simulateWatchdogLost(carrierId: string) {
    return this.request(`/telemetry/watchdog/${carrierId}/simulate-lost`, {
      method: 'POST',
    });
  }

  restoreWatchdog(carrierId: string) {
    return this.request(`/telemetry/watchdog/${carrierId}/restore`, {
      method: 'POST',
    });
  }

  simulate48hDeviation(carrierId: string): Promise<{
    baseline: { sleep_mean_hours: number; hr_mean_bpm: number };
    deviation: {
      cosine_similarity: number;
      status: string;
      headline: string;
      recommendation: string;
      suggested_channel: string;
    };
  }> {
    return this.request(`/wellness/simulate-48h-deviation/${carrierId}`, {
      method: 'POST',
    });
  }
}

export class KayraWebSocketClient {
  private ws: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private activeId: string | null = null;
  private stopped = false;

  constructor(
    private baseUrl: string,
    private onEvent: (event: { type: string; payload?: any }) => void,
    private onStatusChange: (connected: boolean) => void
  ) {}

  connect(uniqueId: string) {
    this.stopped = false;
    if (this.activeId === uniqueId && this.ws && this.ws.readyState === WebSocket.OPEN) {
      return;
    }
    this.disconnect(false);
    this.activeId = uniqueId;
    this.openSocket();
  }

  private openSocket() {
    if (this.stopped || !this.activeId) return;
    const wsUrl = this.baseUrl.replace(/^http/, 'ws') + `/ws/${this.activeId}`;
    try {
      const socket = new WebSocket(wsUrl);
      this.ws = socket;

      socket.onopen = () => {
        this.onStatusChange(true);
        if (this.pingTimer) clearInterval(this.pingTimer);
        this.pingTimer = setInterval(() => {
          if (socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({ type: 'ping' }));
          }
        }, 25000);
      };

      socket.onmessage = (evt) => {
        try {
          const parsed = JSON.parse(evt.data);
          this.onEvent(parsed);
        } catch {
          // ignore malformed messages
        }
      };

      socket.onerror = () => {
        this.onStatusChange(false);
      };

      socket.onclose = () => {
        this.onStatusChange(false);
        if (this.pingTimer) {
          clearInterval(this.pingTimer);
          this.pingTimer = null;
        }
        if (!this.stopped) {
          this.reconnectTimer = setTimeout(() => this.openSocket(), 4500);
        }
      };
    } catch {
      this.onStatusChange(false);
      if (!this.stopped) {
        this.reconnectTimer = setTimeout(() => this.openSocket(), 4500);
      }
    }
  }

  disconnect(stopPermanently = true) {
    if (stopPermanently) {
      this.stopped = true;
      this.activeId = null;
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
  }
}

export const kayraApi = new KayraHttpClient();

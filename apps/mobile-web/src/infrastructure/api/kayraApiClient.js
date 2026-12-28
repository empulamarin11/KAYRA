import Constants from 'expo-constants';
import { Platform } from 'react-native';

function resolveBackendBaseUrl() {
    const envUrl = process.env.EXPO_PUBLIC_KAYRA_API_URL;
    if (envUrl)
        return envUrl.replace(/\/$/, '');
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
        const host = window.location.hostname || '127.0.0.1';
        return `http://${host}:8000`;
    }
    const hostCandidates = [
        Constants.expoConfig?.hostUri,
        Constants.manifest2?.extra?.expoGo?.debuggerHost,
        Constants.manifest?.debuggerHost,
    ];
    for (const candidate of hostCandidates) {
        if (typeof candidate !== 'string' || !candidate.trim()) continue;
        const normalized = candidate.trim().replace(/^[a-z][a-z0-9+.-]*:\/\//i, '').split('/')[0];
        const ipv6Host = normalized.match(/^\[([^\]]+)\]/)?.[1];
        const host = ipv6Host || normalized.split(':')[0];
        if (host) return `http://${ipv6Host ? `[${host}]` : host}:8000`;
    }
    return Platform.OS === 'android' ? 'http://10.0.2.2:8000' : 'http://127.0.0.1:8000';
}

export class KayraHttpClient {
    baseUrl;
    constructor(baseUrl) {
        this.baseUrl = baseUrl || resolveBackendBaseUrl();
    }
    getBaseUrl() {
        return this.baseUrl;
    }
    async request(path, options = {}) {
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
            return (await response.json());
        }
        finally {
            clearTimeout(timer);
        }
    }
    async healthCheck() {
        try {
            const res = await this.request('/health');
            return res.status === 'ok';
        }
        catch {
            return false;
        }
    }
    demoLogin(uniqueId) {
        return this.request('/auth/demo-login', {
            method: 'POST',
            body: JSON.stringify({ unique_id: uniqueId }),
        });
    }
    registerUser(payload) {
        return this.request('/auth/register', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    }
    checkUsername(username) {
        return this.request(`/auth/username-check?username=${encodeURIComponent(username)}`);
    }
    async registerAccountV2(payload) {
        const res = await fetch(`${this.baseUrl}/auth/register-account`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            const err = new Error(data?.detail?.message || data?.detail || `HTTP ${res.status}`);
            err.status = res.status;
            err.suggestions = data?.detail?.suggestions || [];
            throw err;
        }
        return data;
    }
    async loginAccountV2(username, password) {
        const res = await fetch(`${this.baseUrl}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            throw new Error(data?.detail || `HTTP ${res.status}`);
        }
        return data;
    }
    getSnapshot(uniqueId) {
        return this.request(`/sync/snapshot/${uniqueId}`);
    }
    sendEmotionCheckIn(carrierId, emotion, note = '') {
        return this.request('/wellness/checkin', {
            method: 'POST',
            body: JSON.stringify({ carrier_id: carrierId, emotion, note }),
        });
    }
    completeBreathing(carrierId) {
        return this.request(`/gamification/${carrierId}/breathing-complete`, {
            method: 'POST',
        });
    }
    openWeeklyChest(carrierId) {
        return this.request(`/gamification/${carrierId}/open-chest`, {
            method: 'POST',
        });
    }
    sendCareRequest(carrierId, requestType, latitude, longitude, locationLabel) {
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
    updateCareRequestStatus(requestId, status) {
        return this.request(`/sync/care-requests/${requestId}`, {
            method: 'PATCH',
            body: JSON.stringify({ status }),
        });
    }
    sendAffectionTouch(fromCaregiverId, toCarrierId, message = 'Toque de cariño 💚 Estoy contigo') {
        return this.request('/sync/affection-touch', {
            method: 'POST',
            body: JSON.stringify({
                from_caregiver_id: fromCaregiverId,
                to_carrier_id: toCarrierId,
                message,
            }),
        });
    }
    updateConsent(subjectId, consent) {
        return this.request(`/auth/consent/${subjectId}`, {
            method: 'PUT',
            body: JSON.stringify(consent),
        });
    }
    linkIds(carrierId, caregiverId) {
        return this.request('/auth/link', {
            method: 'POST',
            body: JSON.stringify({ carrier_id: carrierId, caregiver_id: caregiverId }),
        });
    }
    ingestTelemetry(payload) {
        return this.request('/telemetry/ingest', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    }
    simulateWatchdogLost(carrierId) {
        return this.request(`/telemetry/watchdog/${carrierId}/simulate-lost`, {
            method: 'POST',
        });
    }
    restoreWatchdog(carrierId) {
        return this.request(`/telemetry/watchdog/${carrierId}/restore`, {
            method: 'POST',
        });
    }
    simulate48hDeviation(carrierId) {
        return this.request(`/wellness/simulate-48h-deviation/${carrierId}`, {
            method: 'POST',
        });
    }
}

export class KayraWebSocketClient {
    baseUrl;
    onEvent;
    onStatusChange;
    ws = null;
    reconnectTimer = null;
    pingTimer = null;
    activeId = null;
    stopped = false;
    constructor(baseUrl, onEvent, onStatusChange) {
        this.baseUrl = baseUrl;
        this.onEvent = onEvent;
        this.onStatusChange = onStatusChange;
    }
    connect(uniqueId) {
        this.stopped = false;
        if (this.activeId === uniqueId && this.ws && this.ws.readyState === WebSocket.OPEN) {
            return;
        }
        this.disconnect(false);
        this.activeId = uniqueId;
        this.openSocket();
    }
    openSocket() {
        if (this.stopped || !this.activeId)
            return;
        const wsUrl = this.baseUrl.replace(/^http/, 'ws') + `/ws/${this.activeId}`;
        try {
            const socket = new WebSocket(wsUrl);
            this.ws = socket;
            socket.onopen = () => {
                this.onStatusChange(true);
                if (this.pingTimer)
                    clearInterval(this.pingTimer);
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
                }
                catch {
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
        }
        catch {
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
            }
            catch {
                // ignore
            }
            this.ws = null;
        }
    }
}

export const kayraApi = new KayraHttpClient();
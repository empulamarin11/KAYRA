import { create } from 'zustand';
import { aplicarPuntosPositivosCalma, crearDesviacionKawsayOffline48h, evaluarRiesgoGeocerca, } from '../../domain/rules.js';
import { kayraApi, KayraWebSocketClient } from '../api/kayraApiClient.js';
import { offlineStorage } from './offlineQueue';
export function createSeededSnapshot() {
    const now = new Date().toISOString();
    return {
        carrier: {
            unique_id: 'RKY-7429',
            full_name: 'Camila',
            device_mac: 'C3:9A:4B:74:29:01',
        },
        caregiver: {
            unique_id: 'FAM-3018',
            full_name: 'Mamá Elena',
            relationship: 'Madre',
        },
        consent: {
            share_realtime_location: true,
            share_biometrics_and_kawsay: true,
            emergency_ecu911_escalation: true,
            sms_fallback_enabled: true,
            is_active: true,
        },
        telemetry: {
            heart_rate_bpm: 78,
            spo2_percent: 98.2,
            battery_percent: 92,
            latitude: -0.1807,
            longitude: -78.4678,
            location_label: 'Parque La Carolina · Zona Segura',
            recorded_at: now,
        },
        watchdog: {
            status: 'online',
            seconds_since_beat: 12,
            battery_percent: 92,
            sms_fallback_sent: false,
            sms_fallback_message: null,
            last_location: {
                latitude: -0.1807,
                longitude: -78.4678,
                label: 'Parque La Carolina · Zona Segura',
            },
        },
        geofences: [
            {
                zone_id: 'ZONE-SAFE-CAMPUS',
                name: 'Campus & Parque La Carolina',
                latitude: -0.1807,
                longitude: -78.4678,
                radius_meters: 650,
                risk_level: 'safe',
            },
            {
                zone_id: 'ZONE-SAFE-HOME',
                name: 'Casa Familiar · Sector Norte',
                latitude: -0.1725,
                longitude: -78.481,
                radius_meters: 400,
                risk_level: 'safe',
            },
            {
                zone_id: 'ZONE-DANGER-01',
                name: 'Corredor Av. Occidental · Precaución',
                latitude: -0.1888,
                longitude: -78.4925,
                radius_meters: 450,
                risk_level: 'dangerous',
            },
        ],
        latest_emotion: 'Tranquila',
        kawsay: {
            sleep_mean_hours: 7.4,
            hr_mean_bpm: 74,
            cosine_similarity: 0.9997,
            status: 'stable',
            headline: 'Ritmo personal KAWSAY en equilibrio',
            recommendation: 'Sueño promedio 7.4h y pulso en reposo 74 lpm estables.',
            suggested_channel: 'none',
        },
        gamification: {
            calm_points: 260,
            weekly_goal: 300,
            streak_days: 6,
            chest_unlocked: false,
            chest_opened: false,
            badges: [
                {
                    badge_id: 'first_step',
                    title: 'Cuidado Constante',
                    description: '6 días seguidos cuidando tu bienestar.',
                    emoji: '🔥',
                    unlocked: true,
                },
                {
                    badge_id: 'breath_master',
                    title: 'Maestro del Respiro',
                    description: 'Completa una sesión guiada Inhala 4s · Exhala 6s.',
                    emoji: '🌬️',
                    unlocked: false,
                },
                {
                    badge_id: 'family_bond',
                    title: 'Vínculo Activo',
                    description: 'Comparte tu estado diario con Mamá Elena.',
                    emoji: '💚',
                    unlocked: true,
                },
            ],
        },
        care_requests: [],
        alerts: [],
        timeline: [
            {
                event_id: 'EVT-LOCAL-1',
                category: 'safety',
                title: 'Pulsera RIKUY conectada',
                detail: 'Latido Watchdog 60s activo en Zona Segura (92% batería).',
                severity: 'positive',
                created_at: now,
            },
            {
                event_id: 'EVT-LOCAL-2',
                category: 'wellness',
                title: 'Check-in emocional: Tranquila',
                detail: 'Camila registró su estado matutino (+20 Puntos de Calma).',
                severity: 'positive',
                created_at: now,
            },
        ],
    };
}
let wsClient = null;
function pushTimeline(snapshot, event) {
    const newEvent = {
        event_id: `EVT-${Date.now().toString(36).toUpperCase()}`,
        created_at: new Date().toISOString(),
        ...event,
    };
    return [newEvent, ...snapshot.timeline].slice(0, 30);
}
export const useKayraStore = create((set, get) => ({
    activeRole: 'carrier',
    activeUserId: 'RKY-7429',
    isAuthenticated: false,
    backendOnline: false,
    wsConnected: false,
    pendingOfflineCount: 0,
    snapshot: createSeededSnapshot(),
    banner: null,
    lastAffectionTouch: null,
    fallModalVisible: false,
    fallCountdownSeconds: 25,
    activeCallRequest: null,
    stealthModeVisible: false,
    simulatorDrawerOpen: false,
    setBanner: (banner) => set({ banner }),
    setSimulatorDrawerOpen: (open) => set({ simulatorDrawerOpen: open }),
    setStealthModeVisible: (visible) => set({ stealthModeVisible: visible }),
    setFallModal: (visible, seconds = 25) => set({ fallModalVisible: visible, fallCountdownSeconds: seconds }),
    setActiveCallRequest: (req) => set({ activeCallRequest: req }),
    loginDemo: async (uniqueId) => {
        const role = uniqueId.startsWith('FAM-') ? 'caregiver' : 'carrier';
        set({ activeRole: role, activeUserId: uniqueId, isAuthenticated: true });
        // Snapshot and seeded state do not depend on database hydration.
        void offlineStorage.init().catch(() => undefined);
        // Keep login responsive; the seeded/cached snapshot stays visible during network sync.
        void get().refreshSnapshot(uniqueId).catch(() => undefined);
        // Connect WebSocket with automatic reconnect
        if (!wsClient) {
            wsClient = new KayraWebSocketClient(kayraApi.getBaseUrl(), (evt) => {
                const state = get();
                if (evt.type === 'affection_touch') {
                    set({
                        lastAffectionTouch: evt.payload,
                        banner: {
                            id: `b-${Date.now()}`,
                            tone: 'emerald',
                            title: 'Toque de cariño recibido 💚',
                            message: 'Mamá Elena activó una vibración suave en tu pulsera.',
                        },
                    });
                }
                else if (evt.type === 'care_request_created') {
                    state.refreshSnapshot(state.activeUserId);
                    if (state.activeRole === 'caregiver') {
                        set({
                            banner: {
                                id: `b-${Date.now()}`,
                                tone: evt.payload?.request_type === 'need_to_talk' ? 'coral' : 'teal',
                                title: evt.payload?.title || 'Nueva solicitud recibida',
                                message: evt.payload?.message || '',
                            },
                            activeCallRequest: evt.payload?.request_type === 'need_to_talk' ? evt.payload : state.activeCallRequest,
                        });
                    }
                }
                else if (evt.type === 'telemetry_update' && evt.payload?.alerts?.length > 0) {
                    state.refreshSnapshot(state.activeUserId);
                    const fallAlert = evt.payload.alerts.find((a) => a.alert_type === 'fall_detected');
                    if (fallAlert) {
                        set({ fallModalVisible: true, fallCountdownSeconds: 25 });
                    }
                }
                else if (evt.type === 'emotion_checkin' ||
                    evt.type === 'gamification_update' ||
                    evt.type === 'watchdog_alert' ||
                    evt.type === 'watchdog_restored' ||
                    evt.type === 'kawsay_deviation_alert') {
                    state.refreshSnapshot(state.activeUserId);
                }
            }, (connected) => set({ wsConnected: connected }));
        }
        wsClient.connect(uniqueId);
        return role;
    },
    registerAccount: async (payload) => {
        try {
            const res = await kayraApi.registerUser(payload);
            await get().loginDemo(res.unique_id);
            set({
                backendOnline: true,
                banner: {
                    id: `b-${Date.now()}`,
                    tone: 'emerald',
                    title: `¡Bienvenida/o! +100 Puntos de Calma ✨`,
                    message: `Tu ID único es ${res.unique_id} con consentimiento LOPDP activo.`,
                },
            });
            return { unique_id: res.unique_id, role: res.role };
        }
        catch {
            const prefix = payload.role === 'carrier' ? 'RKY' : 'FAM';
            const localId = `${prefix}-${Math.floor(1000 + Math.random() * 8999)}`;
            const snap = createSeededSnapshot();
            if (payload.role === 'carrier') {
                snap.carrier = {
                    unique_id: localId,
                    full_name: payload.full_name,
                    device_mac: payload.device_mac,
                };
            }
            else {
                snap.caregiver = {
                    unique_id: localId,
                    full_name: payload.full_name,
                    relationship: payload.relationship,
                };
            }
            snap.gamification.calm_points = 100;
            snap.gamification.chest_unlocked = false;
            set({
                activeRole: payload.role,
                activeUserId: localId,
                isAuthenticated: true,
                backendOnline: false,
                snapshot: snap,
                banner: {
                    id: `b-${Date.now()}`,
                    tone: 'emerald',
                    title: `¡Cuenta creada en modo local! +100 pts ✨`,
                    message: `ID asignado: ${localId} · Consentimiento LOPDP activo.`,
                },
            });
            return { unique_id: localId, role: payload.role };
        }
    },
    switchRoleView: async (targetRole) => {
        const { snapshot } = get();
        const targetId = targetRole === 'carrier'
            ? snapshot.carrier.unique_id || 'RKY-7429'
            : snapshot.caregiver.unique_id || 'FAM-3018';
        set({ activeRole: targetRole, activeUserId: targetId, isAuthenticated: true });
        if (wsClient)
            wsClient.connect(targetId);
        await get().refreshSnapshot(targetId);
    },
    refreshSnapshot: async (uniqueId) => {
        const target = uniqueId || get().activeUserId;
        try {
            const fresh = await kayraApi.getSnapshot(target);
            set({ snapshot: fresh, backendOnline: true });
            void offlineStorage.saveSnapshotCache(fresh.carrier.unique_id, fresh).catch(() => undefined);
            void get().flushOfflineQueue().catch(() => undefined);
        }
        catch {
            // Preserve the synchronously seeded state; cache recovery is a background best effort.
            set({ backendOnline: false });
            void offlineStorage.loadSnapshotCache(target)
                .then((cached) => { if (cached) set({ snapshot: cached }); })
                .catch(() => undefined);
        }
    },
    flushOfflineQueue: async () => {
        const queued = await offlineStorage.listQueuedActions();
        set({ pendingOfflineCount: queued.length });
        if (queued.length === 0)
            return;
        const ok = await kayraApi.healthCheck();
        if (!ok)
            return;
        for (const item of queued) {
            try {
                await fetch(`${kayraApi.getBaseUrl()}${item.endpoint}`, {
                    method: item.method,
                    headers: { 'Content-Type': 'application/json' },
                    body: item.body,
                });
                if (item.id != null) {
                    await offlineStorage.removeAction(item.id);
                }
            }
            catch {
                break;
            }
        }
        const remaining = await offlineStorage.listQueuedActions();
        set({ pendingOfflineCount: remaining.length });
    },
    submitEmotionCheckIn: async (emotion) => {
        const { snapshot } = get();
        const carrierId = snapshot.carrier.unique_id;
        // Optimistic local update
        const { updated, chestJustUnlocked } = aplicarPuntosPositivosCalma(snapshot.gamification, 20);
        const nextSnap = {
            ...snapshot,
            latest_emotion: emotion,
            gamification: updated,
            timeline: pushTimeline(snapshot, {
                category: 'wellness',
                title: `Check-in emocional: ${emotion}`,
                detail: `${snapshot.carrier.full_name} compartió su estado (+20 pts).`,
                severity: emotion === 'Quiero hablar' ? 'warning' : 'positive',
            }),
        };
        set({
            snapshot: nextSnap,
            banner: {
                id: `b-${Date.now()}`,
                tone: chestJustUnlocked ? 'amber' : 'emerald',
                title: chestJustUnlocked
                    ? '🎉 ¡Cofre Semanal desbloqueado (+20 pts)!'
                    : `+20 Puntos de Calma ✨`,
                message: `Tu estado "${emotion}" fue enviado a ${snapshot.caregiver.full_name}.`,
            },
        });
        await offlineStorage.saveSnapshotCache(carrierId, nextSnap);
        try {
            await kayraApi.sendEmotionCheckIn(carrierId, emotion);
            set({ backendOnline: true });
        }
        catch {
            await offlineStorage.enqueueAction({
                endpoint: '/wellness/checkin',
                method: 'POST',
                body: JSON.stringify({ carrier_id: carrierId, emotion, note: '' }),
            });
            const q = await offlineStorage.listQueuedActions();
            set({ backendOnline: false, pendingOfflineCount: q.length });
        }
    },
    completeBreathingSession: async () => {
        const { snapshot } = get();
        const carrierId = snapshot.carrier.unique_id;
        const { updated, chestJustUnlocked } = aplicarPuntosPositivosCalma(snapshot.gamification, 40, 'breath_master');
        const nextSnap = {
            ...snapshot,
            gamification: updated,
            timeline: pushTimeline(snapshot, {
                category: 'gamification',
                title: 'Respiración guiada completada (+40 pts)',
                detail: 'Insignia "Maestro del Respiro" iluminada.',
                severity: 'positive',
            }),
        };
        set({
            snapshot: nextSnap,
            banner: {
                id: `b-${Date.now()}`,
                tone: chestJustUnlocked ? 'amber' : 'emerald',
                title: chestJustUnlocked
                    ? '🎉 ¡300 pts alcanzados · Cofre Semanal listo!'
                    : '🌬️ +40 Puntos de Calma · Maestro del Respiro',
                message: 'Excelente ciclo Inhala 4s · Exhala 6s.',
            },
        });
        await offlineStorage.saveSnapshotCache(carrierId, nextSnap);
        try {
            await kayraApi.completeBreathing(carrierId);
            set({ backendOnline: true });
        }
        catch {
            await offlineStorage.enqueueAction({
                endpoint: `/gamification/${carrierId}/breathing-complete`,
                method: 'POST',
                body: '{}',
            });
            const q = await offlineStorage.listQueuedActions();
            set({ backendOnline: false, pendingOfflineCount: q.length });
        }
    },
    openWeeklyChest: async () => {
        const { snapshot } = get();
        if (!snapshot.gamification.chest_unlocked)
            return;
        const carrierId = snapshot.carrier.unique_id;
        const nextSnap = {
            ...snapshot,
            gamification: { ...snapshot.gamification, chest_opened: true },
        };
        set({
            snapshot: nextSnap,
            banner: {
                id: `b-${Date.now()}`,
                tone: 'amber',
                title: '🎉 ¡Cofre Semanal Abierto!',
                message: 'Desbloqueaste tu recompensa de cuidado positivo en familia.',
            },
        });
        await offlineStorage.saveSnapshotCache(carrierId, nextSnap);
        try {
            await kayraApi.openWeeklyChest(carrierId);
        }
        catch {
            await offlineStorage.enqueueAction({
                endpoint: `/gamification/${carrierId}/open-chest`,
                method: 'POST',
                body: '{}',
            });
        }
    },
    sendCareRequest: async (requestType, note = '') => {
        const { snapshot } = get();
        const carrierId = snapshot.carrier.unique_id;
        const isTalk = requestType === 'need_to_talk';
        const caregiverLabel = snapshot.caregiver.full_name || 'tu acompañante';
        const newReq = {
            request_id: `REQ-${Date.now().toString(36).toUpperCase()}`,
            carrier_id: carrierId,
            caregiver_id: snapshot.caregiver.unique_id,
            request_type: requestType,
            title: isTalk ? `Quiero hablar con ${caregiverLabel}` : `Acompáñame en la ruta · ${caregiverLabel}`,
            message: isTalk
                ? `${snapshot.carrier.full_name} quiere conversar contigo y compartió su ubicación.`
                : `${snapshot.carrier.full_name} compartió su recorrido en ${snapshot.telemetry.location_label}.`,
            note: note || undefined,
            latitude: snapshot.telemetry.latitude,
            longitude: snapshot.telemetry.longitude,
            location_label: snapshot.telemetry.location_label,
            status: 'pending',
            created_at: new Date().toISOString(),
        };
        const nextSnap = {
            ...snapshot,
            care_requests: [newReq, ...snapshot.care_requests],
            timeline: pushTimeline(snapshot, {
                category: 'communication',
                title: newReq.title,
                detail: newReq.message,
                severity: isTalk ? 'warning' : 'info',
            }),
        };
        set({
            snapshot: nextSnap,
            banner: {
                id: `b-${Date.now()}`,
                tone: isTalk ? 'coral' : 'teal',
                title: isTalk ? `💬 Aviso enviado a ${caregiverLabel}` : `📍 Recorrido compartido con ${caregiverLabel}`,
                message: isTalk
                    ? `${caregiverLabel} ya puede ver que quieres hablar y tu ubicación actual.`
                    : `Compartiendo tu ruta en ${snapshot.telemetry.location_label}.`,
            },
        });
        await offlineStorage.saveSnapshotCache(carrierId, nextSnap);
        try {
            const saved = await kayraApi.sendCareRequest(
                carrierId,
                requestType,
                snapshot.telemetry.latitude,
                snapshot.telemetry.longitude,
                snapshot.telemetry.location_label,
                note || undefined
            );
            set((s) => ({
                backendOnline: true,
                snapshot: {
                    ...s.snapshot,
                    care_requests: [saved, ...s.snapshot.care_requests.filter((r) => r.request_id !== newReq.request_id)],
                },
            }));
        }
        catch {
            await offlineStorage.enqueueAction({
                endpoint: '/sync/care-requests',
                method: 'POST',
                body: JSON.stringify({
                    carrier_id: carrierId,
                    request_type: requestType,
                    latitude: snapshot.telemetry.latitude,
                    longitude: snapshot.telemetry.longitude,
                    location_label: snapshot.telemetry.location_label,
                    ...(note ? { note } : {}),
                }),
            });
            const q = await offlineStorage.listQueuedActions();
            set({ backendOnline: false, pendingOfflineCount: q.length });
        }
    },
    acceptCareRequest: async (request, status) => {
        const { snapshot } = get();
        const updatedReqs = snapshot.care_requests.map((r) => r.request_id === request.request_id ? { ...r, status } : r);
        set({
            snapshot: { ...snapshot, care_requests: updatedReqs },
            activeCallRequest: status === 'in_call' ? { ...request, status } : null,
        });
        try {
            await kayraApi.updateCareRequestStatus(request.request_id, status);
        }
        catch {
            // handled offline
        }
    },
    sendAffectionTouch: async () => {
        const { snapshot } = get();
        const touch = {
            touch_id: `TCH-${Date.now().toString(36).toUpperCase()}`,
            from_caregiver_id: snapshot.caregiver.unique_id,
            to_carrier_id: snapshot.carrier.unique_id,
            message: 'Toque de cariño 💚 Estoy contigo',
            vibration_pattern: 'gentle_double_pulse',
            created_at: new Date().toISOString(),
        };
        const nextSnap = {
            ...snapshot,
            timeline: pushTimeline(snapshot, {
                category: 'communication',
                title: 'Toque de cariño enviado 💚',
                detail: `Vibración suave activada en la pulsera ${snapshot.carrier.unique_id}.`,
                severity: 'positive',
            }),
        };
        set({
            snapshot: nextSnap,
            lastAffectionTouch: touch,
            banner: {
                id: `b-${Date.now()}`,
                tone: 'emerald',
                title: '💚 Toque de cariño enviado',
                message: `La pulsera de ${snapshot.carrier.full_name} vibró suavemente.`,
            },
        });
        await offlineStorage.saveSnapshotCache(snapshot.carrier.unique_id, nextSnap);
        try {
            await kayraApi.sendAffectionTouch(snapshot.caregiver.unique_id, snapshot.carrier.unique_id);
            set({ backendOnline: true });
        }
        catch {
            await offlineStorage.enqueueAction({
                endpoint: '/sync/affection-touch',
                method: 'POST',
                body: JSON.stringify({
                    from_caregiver_id: snapshot.caregiver.unique_id,
                    to_carrier_id: snapshot.carrier.unique_id,
                }),
            });
        }
    },
    updateConsent: async (patch) => {
        const { snapshot } = get();
        const updatedConsent = {
            ...snapshot.consent,
            ...patch,
        };
        updatedConsent.is_active =
            updatedConsent.share_realtime_location || updatedConsent.share_biometrics_and_kawsay;
        const nextSnap = { ...snapshot, consent: updatedConsent };
        set({
            snapshot: nextSnap,
            banner: {
                id: `b-${Date.now()}`,
                tone: updatedConsent.is_active ? 'teal' : 'amber',
                title: 'Preferencias LOPDP actualizadas',
                message: updatedConsent.is_active
                    ? 'Tu consentimiento informado sigue activo y bajo tu control.'
                    : 'Compartición pausada. Puedes reactivarla en cualquier momento.',
            },
        });
        await offlineStorage.saveSnapshotCache(snapshot.carrier.unique_id, nextSnap);
        try {
            await kayraApi.updateConsent(snapshot.carrier.unique_id, patch);
        }
        catch {
            await offlineStorage.enqueueAction({
                endpoint: `/auth/consent/${snapshot.carrier.unique_id}`,
                method: 'PUT',
                body: JSON.stringify(patch),
            });
        }
    },
    linkDeviceIds: async (carrierId, caregiverId) => {
        try {
            const res = await kayraApi.linkIds(carrierId.trim().toUpperCase(), caregiverId.trim().toUpperCase());
            await get().refreshSnapshot();
            return {
                ok: true,
                message: `Vinculado ${res.carrier_id} (${res.carrier_name}) con ${res.caregiver_id}.`,
            };
        }
        catch (err) {
            const cleanCarrier = carrierId.trim().toUpperCase();
            const cleanCaregiver = caregiverId.trim().toUpperCase();
            if (!/^RKY-\d{4}$/.test(cleanCarrier) || !/^FAM-\d{4}$/.test(cleanCaregiver)) {
                return {
                    ok: false,
                    message: 'Formato inválido. Usa RKY-XXXX para portador y FAM-XXXX para familiar.',
                };
            }
            set((s) => ({
                snapshot: {
                    ...s.snapshot,
                    carrier: { ...s.snapshot.carrier, unique_id: cleanCarrier },
                    caregiver: { ...s.snapshot.caregiver, unique_id: cleanCaregiver },
                },
            }));
            return {
                ok: true,
                message: `Vinculación local registrada entre ${cleanCarrier} y ${cleanCaregiver}.`,
            };
        }
    },
    simulateFallDetection: async () => {
        const { snapshot } = get();
        const nextSnap = {
            ...snapshot,
            telemetry: { ...snapshot.telemetry, heart_rate_bpm: 118 },
            alerts: [
                {
                    alert_id: `ALT-${Date.now()}`,
                    alert_type: 'fall_detected',
                    severity: 'critical',
                    title: 'Posible caída detectada (MPU-6050)',
                    description: 'Impacto de 3.2G registrado. Cuenta regresiva de 25s iniciada.',
                    requires_countdown_seconds: 25,
                    created_at: new Date().toISOString(),
                },
                ...snapshot.alerts,
            ],
            timeline: pushTimeline(snapshot, {
                category: 'safety',
                title: 'Caída detectada MPU-6050 (3.2G)',
                detail: 'Modal de emergencia Coral activado con cuenta regresiva de 25s.',
                severity: 'critical',
            }),
        };
        set({
            snapshot: nextSnap,
            fallModalVisible: true,
            fallCountdownSeconds: 25,
            simulatorDrawerOpen: false,
        });
        try {
            await kayraApi.ingestTelemetry({
                carrier_id: snapshot.carrier.unique_id,
                heart_rate_bpm: 118,
                spo2_percent: 97.4,
                accel_magnitude_g: 3.2,
                fall_detected: true,
                panic_button_pressed: false,
                battery_percent: snapshot.telemetry.battery_percent,
                latitude: snapshot.telemetry.latitude,
                longitude: snapshot.telemetry.longitude,
                location_label: snapshot.telemetry.location_label,
            });
        }
        catch {
            // local simulation already applied
        }
    },
    simulateDangerZoneEntry: async () => {
        const { snapshot } = get();
        const dangerLat = -0.1888;
        const dangerLon = -78.4925;
        const riskInfo = evaluarRiesgoGeocerca(dangerLat, dangerLon, snapshot.geofences);
        const nextSnap = {
            ...snapshot,
            telemetry: {
                ...snapshot.telemetry,
                heart_rate_bpm: 98,
                latitude: dangerLat,
                longitude: dangerLon,
                location_label: 'Corredor Av. Occidental · Precaución',
            },
            watchdog: {
                ...snapshot.watchdog,
                last_location: {
                    latitude: dangerLat,
                    longitude: dangerLon,
                    label: 'Corredor Av. Occidental · Precaución',
                },
            },
            timeline: pushTimeline(snapshot, {
                category: 'safety',
                title: `Ingreso a sector de precaución (${riskInfo.zoneName})`,
                detail: 'Pulso elevado a 98 lpm · Frecuencia de monitoreo reforzada.',
                severity: 'warning',
            }),
        };
        set({
            snapshot: nextSnap,
            simulatorDrawerOpen: false,
            banner: {
                id: `b-${Date.now()}`,
                tone: 'amber',
                title: '⚠️ Sector de precaución detectado',
                message: 'Ubicación movida a Av. Occidental. Monitoreo reforzado activo.',
            },
        });
        try {
            await kayraApi.ingestTelemetry({
                carrier_id: snapshot.carrier.unique_id,
                heart_rate_bpm: 98,
                spo2_percent: 98.0,
                accel_magnitude_g: 1.15,
                fall_detected: false,
                panic_button_pressed: false,
                battery_percent: snapshot.telemetry.battery_percent,
                latitude: dangerLat,
                longitude: dangerLon,
                location_label: 'Corredor Av. Occidental · Precaución',
            });
        }
        catch {
            // offline simulation
        }
    },
    simulateWatchdogSignalLost: async () => {
        const { snapshot } = get();
        const loc = snapshot.telemetry.location_label;
        const smsMsg = `[KAYRA SMS Respaldo] Sin señal de ${snapshot.carrier.unique_id} > 60s. Última ubicación: ${loc}. Bat: ${snapshot.telemetry.battery_percent}%.`;
        const nextSnap = {
            ...snapshot,
            watchdog: {
                ...snapshot.watchdog,
                status: 'signal_lost',
                seconds_since_beat: 75,
                sms_fallback_sent: true,
                sms_fallback_message: smsMsg,
            },
            timeline: pushTimeline(snapshot, {
                category: 'watchdog',
                title: 'Watchdog 60s: Señal interrumpida',
                detail: smsMsg,
                severity: 'warning',
            }),
        };
        set({
            snapshot: nextSnap,
            simulatorDrawerOpen: false,
            banner: {
                id: `b-${Date.now()}`,
                tone: 'amber',
                title: '🟡 Watchdog 60s sin señal · Respaldo SMS activo',
                message: `Última ubicación guardada: ${loc}`,
            },
        });
        try {
            await kayraApi.simulateWatchdogLost(snapshot.carrier.unique_id);
        }
        catch {
            // offline simulation
        }
    },
    restoreWatchdogSignal: async () => {
        const { snapshot } = get();
        const safeLat = -0.1807;
        const safeLon = -78.4678;
        const nextSnap = {
            ...snapshot,
            telemetry: {
                ...snapshot.telemetry,
                heart_rate_bpm: 78,
                latitude: safeLat,
                longitude: safeLon,
                location_label: 'Parque La Carolina · Zona Segura',
            },
            watchdog: {
                ...snapshot.watchdog,
                status: 'online',
                seconds_since_beat: 4,
                sms_fallback_sent: false,
                sms_fallback_message: null,
                last_location: {
                    latitude: safeLat,
                    longitude: safeLon,
                    label: 'Parque La Carolina · Zona Segura',
                },
            },
        };
        set({
            snapshot: nextSnap,
            banner: {
                id: `b-${Date.now()}`,
                tone: 'emerald',
                title: '🟢 Señal RIKUY restablecida',
                message: 'Latido Watchdog 60s funcionando con normalidad.',
            },
        });
        try {
            await kayraApi.restoreWatchdog(snapshot.carrier.unique_id);
        }
        catch {
            // offline
        }
    },
    simulateKawsay48hDeviation: async () => {
        const { snapshot } = get();
        const dev = crearDesviacionKawsayOffline48h();
        const nextSnap = {
            ...snapshot,
            kawsay: dev,
            timeline: pushTimeline(snapshot, {
                category: 'wellness',
                title: dev.headline,
                detail: dev.recommendation,
                severity: 'warning',
            }),
        };
        set({
            snapshot: nextSnap,
            simulatorDrawerOpen: false,
            banner: {
                id: `b-${Date.now()}`,
                tone: 'amber',
                title: 'Desviación KAWSAY 48h detectada',
                message: 'Similitud coseno 0.784 · Se recomienda Línea 171 (Op. 6).',
            },
        });
        try {
            const res = await kayraApi.simulate48hDeviation(snapshot.carrier.unique_id);
            set((s) => ({
                snapshot: {
                    ...s.snapshot,
                    kawsay: {
                        sleep_mean_hours: res.baseline.sleep_mean_hours,
                        hr_mean_bpm: res.baseline.hr_mean_bpm,
                        cosine_similarity: res.deviation.cosine_similarity,
                        status: res.deviation.status,
                        headline: res.deviation.headline,
                        recommendation: res.deviation.recommendation,
                        suggested_channel: res.deviation.suggested_channel,
                    },
                },
            }));
        }
        catch {
            // offline deviation already set
        }
    },
    resetDemoState: () => {
        set({
            snapshot: createSeededSnapshot(),
            fallModalVisible: false,
            activeCallRequest: null,
            stealthModeVisible: false,
            simulatorDrawerOpen: false,
            banner: {
                id: `b-${Date.now()}`,
                tone: 'teal',
                title: 'Estado demo reiniciado',
                message: 'Camila (RKY-7429) y Mamá Elena (FAM-3018) en Zona Segura.',
            },
        });
    },
}));

/** Estado Zustand expuesto como fachada estable de solo consumo para los módulos del equipo. */
export const useKayraState = (selector) => useKayraStore(selector);
export const kayraStoreActions = Object.freeze({
    loginDemo: (...args) => useKayraStore.getState().loginDemo(...args),
    registerAccount: (...args) => useKayraStore.getState().registerAccount(...args),
    switchRoleView: (...args) => useKayraStore.getState().switchRoleView(...args),
    refreshSnapshot: (...args) => useKayraStore.getState().refreshSnapshot(...args),
    submitEmotionCheckIn: (...args) => useKayraStore.getState().submitEmotionCheckIn(...args),
    completeBreathingSession: (...args) => useKayraStore.getState().completeBreathingSession(...args),
    openWeeklyChest: (...args) => useKayraStore.getState().openWeeklyChest(...args),
    sendCareRequest: (...args) => useKayraStore.getState().sendCareRequest(...args),
    acceptCareRequest: (...args) => useKayraStore.getState().acceptCareRequest(...args),
    sendAffectionTouch: (...args) => useKayraStore.getState().sendAffectionTouch(...args),
    updateConsent: (...args) => useKayraStore.getState().updateConsent(...args),
    linkDeviceIds: (...args) => useKayraStore.getState().linkDeviceIds(...args),
    flushOfflineQueue: (...args) => useKayraStore.getState().flushOfflineQueue(...args),
    setBanner: (...args) => useKayraStore.getState().setBanner(...args),
    setSimulatorDrawerOpen: (...args) => useKayraStore.getState().setSimulatorDrawerOpen(...args),
    setStealthModeVisible: (...args) => useKayraStore.getState().setStealthModeVisible(...args),
    setFallModal: (...args) => useKayraStore.getState().setFallModal(...args),
    setActiveCallRequest: (...args) => useKayraStore.getState().setActiveCallRequest(...args),
    simulateFallDetection: (...args) => useKayraStore.getState().simulateFallDetection(...args),
    simulateDangerZoneEntry: (...args) => useKayraStore.getState().simulateDangerZoneEntry(...args),
    simulateWatchdogSignalLost: (...args) => useKayraStore.getState().simulateWatchdogSignalLost(...args),
    restoreWatchdogSignal: (...args) => useKayraStore.getState().restoreWatchdogSignal(...args),
    simulateKawsay48hDeviation: (...args) => useKayraStore.getState().simulateKawsay48hDeviation(...args),
    resetDemoState: () => useKayraStore.getState().resetDemoState(),
});

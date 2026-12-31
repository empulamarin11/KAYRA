import React, { useCallback, useEffect, useMemo, useState } from 'react';
import QRCode from 'react-native-qrcode-svg';
import {
    ActivityIndicator,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    TextInput,
    View,
} from 'react-native';
import {
    Bell,
    Camera,
    Copy,
    Pencil,
    PhoneCall,
    QrCode,
    RefreshCw,
    Settings,
    UserPlus,
    Users,
} from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { kayraUseCases } from '../../../application/kayraUseCases.js';
import { TEMA_VISUAL_POR_DEFECTO } from '../../../domain/identity/valueObjects.js';
import { useKayraStore } from '../../../infrastructure/storage/useKayraStore.js';
import { colors, radii, spacing } from '../../../infrastructure/theme/tokens.js';
import { Typography } from '../../components/atoms/Typography.jsx';
import { InterruptorKayra } from '../../components/atoms/InterruptorKayra.jsx';
import { FondoTemaPersonal } from '../../components/organisms/FondoTemaPersonal.jsx';
import { SelectorTemaFondo } from '../../components/organisms/SelectorTemaFondo.jsx';
import { useIdentity } from '../../hooks/useIdentity.js';

let CameraView = null;
let useCameraPermissions = null;
try {
    // Carga opcional para no romper si expo-camera no está instalado
    // eslint-disable-next-line global-require
    const expoCamera = require('expo-camera');
    CameraView = expoCamera.CameraView;
    useCameraPermissions = expoCamera.useCameraPermissions;
} catch {
    CameraView = null;
    useCameraPermissions = null;
}

const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000').replace(/\/+$/, '');

async function apiRequest(path, { method = 'GET', userId, body } = {}) {
    const res = await fetch(`${API_BASE_URL}${path}`, {
        method,
        headers: {
            'Content-Type': 'application/json',
            ...(userId ? { 'X-User-Id': userId } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        throw new Error(data?.detail || data?.message || `Error ${res.status}`);
    }
    return data;
}

function extractLinkCodeFromQr(rawValue) {
    if (!rawValue) return '';
    const trimmed = String(rawValue).trim();
    const prefix = 'KAYRA-LINK:';
    const upper = trimmed.toUpperCase();
    if (upper.startsWith(prefix)) {
        return trimmed.slice(prefix.length).trim().toUpperCase();
    }
    return upper;
}

function CardSurface({ children, style }) {
    return (
        <View
            style={[
                {
                    borderRadius: radii.card || 16,
                    padding: spacing.lg,
                    backgroundColor: colors.white || '#FFFFFF',
                },
                style,
            ]}
        >
            {children}
        </View>
    );
}

function ActionButton({ label, onPress, icon, variant = 'primary', disabled = false, style }) {
    const isPrimary = variant === 'primary';
    return (
        <Pressable
            onPress={onPress}
            disabled={disabled}
            style={({ pressed }) => [
                {
                    minHeight: 46,
                    borderRadius: 14,
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.sm,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    backgroundColor: isPrimary ? colors.primaryTeal : 'transparent',
                    borderWidth: isPrimary ? 0 : 1,
                    borderColor: isPrimary ? 'transparent' : (colors.primaryTeal || '#0F766E'),
                    opacity: disabled ? 0.55 : pressed ? 0.88 : 1,
                },
                style,
            ]}
        >
            {icon}
            <Typography
                variant="bodyBold"
                color={isPrimary ? (colors.white || '#FFFFFF') : (colors.primaryTeal || '#0F766E')}
            >
                {label}
            </Typography>
        </Pressable>
    );
}

export const CarrierIdentityScreen = ({
                                          onSwitchMode,
                                          onOpenNotifications,
                                          onEditProfile,
                                          onOpenSettings,
                                      }) => {
    const router = useRouter();
    const currentUser = useKayraStore((s) => s.currentUser);
    const activeUserId = useKayraStore((s) => s.activeUserId || s.currentUser?.id);
    const setBanner = useKayraStore((s) => s.setBanner);
    const switchRoleView = useKayraStore((s) => s.switchRoleView);

    const identity = useIdentity ? useIdentity() : null;
    const temaActual = identity?.visualTheme || TEMA_VISUAL_POR_DEFECTO;

    const [loading, setLoading] = useState(true);
    const [profile, setProfile] = useState(null);
    const [links, setLinks] = useState([]);
    const [mode, setMode] = useState('carrier'); // 'carrier' | 'caregiver'
    const [shareRealtimeLocation, setShareRealtimeLocation] = useState(true);
    const [shareBiometricsAndKawsay, setShareBiometricsAndKawsay] = useState(true);

    // Modales
    const [showQrModal, setShowQrModal] = useState(false);
    const [showLinkModal, setShowLinkModal] = useState(false);
    const [showLinksModal, setShowLinksModal] = useState(false);
    const [showEditProfileModal, setShowEditProfileModal] = useState(false);
    const [scannerOpen, setScannerOpen] = useState(false);

    // Permiso de cámara opcional
    const cameraPermissionHook = useCameraPermissions ? useCameraPermissions() : [null, null];
    const [cameraPermission, requestCameraPermission] = cameraPermissionHook;

    // Formulario de edición de perfil
    const [firstNameInput, setFirstNameInput] = useState('');
    const [lastNameInput, setLastNameInput] = useState('');
    const [savingProfile, setSavingProfile] = useState(false);

    // Formulario de vinculación directa
    const [targetCode, setTargetCode] = useState('');
    const [submittingLink, setSubmittingLink] = useState(false);

    const loadIdentityData = useCallback(async () => {
        if (!activeUserId) {
            setLoading(false);
            return;
        }
        setLoading(true);
        try {
            const [meData, linksData] = await Promise.all([
                apiRequest('/api/linking/me', { userId: activeUserId }),
                apiRequest('/api/linking/links', { userId: activeUserId }),
            ]);
            setProfile(meData);
            setFirstNameInput(meData?.first_name || '');
            setLastNameInput(meData?.last_name || '');
            setLinks(Array.isArray(linksData?.links) ? linksData.links : []);
            if (typeof meData?.share_realtime_location === 'boolean') {
                setShareRealtimeLocation(meData.share_realtime_location);
            }
            if (typeof meData?.share_biometrics_and_kawsay === 'boolean') {
                setShareBiometricsAndKawsay(meData.share_biometrics_and_kawsay);
            }
        } catch (err) {
            setBanner({
                id: `link-err-${Date.now()}`,
                tone: 'coral',
                title: 'No se pudo cargar Mi ID',
                message: err?.message || 'Revisa la conexión con el backend.',
            });
        } finally {
            setLoading(false);
        }
    }, [activeUserId, setBanner]);

    useEffect(() => {
        loadIdentityData();
    }, [loadIdentityData]);

    const canUseCaregiverMode = useMemo(
        () => links.some((item) => item.status === 'ACTIVE' && item.role === 'caregiver'),
        [links]
    );

    const fullName = useMemo(() => {
        const first = profile?.first_name ?? currentUser?.first_name ?? '';
        const last = profile?.last_name ?? currentUser?.last_name ?? '';
        return `${first} ${last}`.trim() || 'Usuario KAYRA';
    }, [profile, currentUser]);

    const initials = useMemo(() => {
        const parts = fullName.split(' ').filter(Boolean);
        return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || 'K';
    }, [fullName]);

    const linkCode = profile?.link_code ?? currentUser?.link_code ?? '';
    const unreadCount = Number(profile?.unread_notifications ?? 0);

    const handleCopyCode = async () => {
        if (!linkCode) return;
        if (Clipboard?.setStringAsync) {
            await Clipboard.setStringAsync(linkCode);
        } else if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(linkCode);
        }
        setBanner({
            id: `copy-${Date.now()}`,
            tone: 'teal',
            title: 'Código copiado',
            message: `Comparte ${linkCode} o muestra tu QR para que se vinculen contigo.`,
        });
    };

    const handleOpenEditProfile = () => {
        if (onEditProfile) {
            onEditProfile();
            return;
        }
        setFirstNameInput(profile?.first_name || currentUser?.first_name || '');
        setLastNameInput(profile?.last_name || currentUser?.last_name || '');
        setShowEditProfileModal(true);
    };

    const handleSaveProfile = async () => {
        if (!activeUserId) return;
        setSavingProfile(true);
        try {
            await apiRequest('/api/linking/me', {
                method: 'PATCH',
                userId: activeUserId,
                body: {
                    first_name: firstNameInput.trim(),
                    last_name: lastNameInput.trim(),
                },
            });
            setShowEditProfileModal(false);
            setBanner({
                id: `prof-ok-${Date.now()}`,
                tone: 'teal',
                title: 'Perfil actualizado',
                message: 'Tus datos se guardaron en la base de datos.',
            });
            await loadIdentityData();
        } catch (err) {
            setBanner({
                id: `prof-err-${Date.now()}`,
                tone: 'coral',
                title: 'No se pudo guardar',
                message: err?.message || 'Revisa el endpoint PATCH /api/linking/me.',
            });
        } finally {
            setSavingProfile(false);
        }
    };

    const handleToggleMode = async () => {
        if (!canUseCaregiverMode) return;
        const nextMode = mode === 'carrier' ? 'caregiver' : 'carrier';
        setMode(nextMode);
        onSwitchMode?.(nextMode);
        if (switchRoleView) {
            await switchRoleView(nextMode);
        }
        if (nextMode === 'caregiver') {
            router.replace('/(caregiver)');
        }
    };

    const handleToggleQrScanner = async () => {
        if (scannerOpen) {
            setScannerOpen(false);
            return;
        }
        if (Platform.OS === 'web' || !CameraView || !requestCameraPermission) {
            setBanner({
                id: `qr-web-${Date.now()}`,
                tone: 'teal',
                title: 'Escáner en móvil',
                message: 'En web pega el código manualmente; en Expo Go puedes usar la cámara.',
            });
            return;
        }
        if (!cameraPermission?.granted) {
            const res = await requestCameraPermission();
            if (!res?.granted) {
                setBanner({
                    id: `qr-perm-${Date.now()}`,
                    tone: 'coral',
                    title: 'Permiso denegado',
                    message: 'Activa el permiso de cámara para escanear el QR.',
                });
                return;
            }
        }
        setScannerOpen(true);
    };

    const handleBarcodeScanned = ({ data }) => {
        const parsedCode = extractLinkCodeFromQr(data);
        if (!parsedCode) return;
        setTargetCode(parsedCode);
        setScannerOpen(false);
        setBanner({
            id: `qr-ok-${Date.now()}`,
            tone: 'teal',
            title: 'QR detectado',
            message: `Código ${parsedCode} listo para vincular.`,
        });
    };

    const handleDirectConnect = async () => {
        const normalized = targetCode.trim().toUpperCase();
        if (!normalized || !activeUserId) return;
        setSubmittingLink(true);
        try {
            const data = await apiRequest('/api/linking/connect', {
                method: 'POST',
                userId: activeUserId,
                body: {
                    target_link_code: normalized,
                },
            });
            setTargetCode('');
            setScannerOpen(false);
            setShowLinkModal(false);
            setBanner({
                id: `link-ok-${Date.now()}`,
                tone: 'teal',
                title: 'Vinculación activa',
                message: `Ahora eres cuidadora de ${data?.peer_name || normalized}.`,
            });
            await loadIdentityData();
        } catch (err) {
            setBanner({
                id: `link-err-${Date.now()}`,
                tone: 'coral',
                title: 'No se pudo vincular',
                message: err?.message || 'Verifica el código de vinculación.',
            });
        } finally {
            setSubmittingLink(false);
        }
    };

    if (loading && !profile) {
        return (
            <View style={styles.centerState}>
                <ActivityIndicator color={colors.primaryTeal} />
            </View>
        );
    }

    return (
        <View style={styles.screenWrap}>
            {FondoTemaPersonal ? <FondoTemaPersonal theme={temaActual} /> : null}
            <ScrollView contentContainerStyle={styles.root} showsVerticalScrollIndicator={false}>
                {/* Cabecera: avatar + nombre + Editar perfil + campana + engranaje */}
                <View style={styles.headerRow}>
                    <View style={styles.userRow}>
                        <View style={styles.avatar}>
                            <Typography variant="h2" color={colors.primaryTeal}>
                                {initials}
                            </Typography>
                        </View>
                        <View style={styles.userInfo}>
                            <Typography variant="h2" color={colors.nightSlate}>
                                {fullName}
                            </Typography>
                            <Pressable style={styles.editProfileRow} onPress={handleOpenEditProfile}>
                                <Typography variant="caption" color={colors.mutedText}>
                                    Editar perfil
                                </Typography>
                                <Pencil size={13} color={colors.mutedText} />
                            </Pressable>
                        </View>
                    </View>

                    <View style={styles.headerActions}>
                        <Pressable
                            style={styles.iconCircleBtn}
                            onPress={() => (onOpenNotifications ? onOpenNotifications() : setShowLinksModal(true))}
                        >
                            <Bell size={18} color={colors.nightSlate} />
                            {unreadCount > 0 && (
                                <View style={styles.badge}>
                                    <Typography variant="caption" color={colors.white}>
                                        {unreadCount}
                                    </Typography>
                                </View>
                            )}
                        </Pressable>

                        <Pressable
                            style={styles.iconCircleBtn}
                            onPress={() => (onOpenSettings ? onOpenSettings() : handleOpenEditProfile())}
                            accessibilityLabel="Configuraciones"
                        >
                            <Settings size={18} color={colors.nightSlate} />
                        </Pressable>
                    </View>
                </View>

                {/* Selector de modo: solo visible si existe vínculo activo como cuidador/a */}
                {canUseCaregiverMode && (
                    <Pressable style={styles.modePill} onPress={handleToggleMode}>
                        <RefreshCw size={15} color={colors.nightSlate} />
                        <Typography variant="caption" color={colors.nightSlate}>
                            {mode === 'caregiver' ? 'Modo: Cuidadora / Paciente' : 'Modo: Paciente / Cuidadora'}
                        </Typography>
                    </Pressable>
                )}

                {/* Tarjeta principal de código + acciones */}
                <CardSurface style={styles.card}>
                    <View style={styles.codeTopRow}>
                        <View style={styles.codeBlock}>
                            <Typography variant="caption" color={colors.mutedText}>
                                CÓDIGO ÚNICO DE VINCULACIÓN
                            </Typography>
                            <View style={styles.codeValueRow}>
                                <Typography variant="h1" color={colors.nightSlate}>
                                    {linkCode || 'SIN-CODIGO'}
                                </Typography>
                                <Pressable onPress={handleCopyCode} hitSlop={8}>
                                    <Copy size={18} color={colors.primaryTeal} />
                                </Pressable>
                            </View>
                        </View>

                        <Pressable style={styles.qrBox} onPress={() => setShowQrModal(true)}>
                            <QrCode size={24} color={colors.primaryTeal} />
                            <Typography variant="caption" color={colors.primaryTeal}>
                                Ver QR
                            </Typography>
                        </Pressable>
                    </View>

                    <ActionButton
                        label="Vincular con alguien"
                        variant="primary"
                        icon={<UserPlus size={18} color={colors.white} />}
                        onPress={() => {
                            setScannerOpen(false);
                            setShowLinkModal(true);
                        }}
                    />

                    <ActionButton
                        label={`Ver con quién estás vinculado (${links.length})`}
                        variant="outline"
                        icon={<Users size={18} color={colors.primaryTeal} />}
                        style={styles.linkedOutlineBtn}
                        onPress={() => setShowLinksModal(true)}
                    />
                </CardSurface>

                {/* Privacidad y tema visual (aporte de compañero) */}
                <CardSurface style={styles.card}>
                    <Typography variant="h2" color={colors.nightSlate}>
                        Privacidad y tema
                    </Typography>
                    <View style={styles.privacyRow}>
                        <Typography variant="body" color={colors.nightSlate} style={styles.flex}>
                            Compartir ubicación en tiempo real
                        </Typography>
                        <InterruptorKayra
                            value={shareRealtimeLocation}
                            onValueChange={setShareRealtimeLocation}
                        />
                    </View>
                    <View style={styles.privacyRow}>
                        <Typography variant="body" color={colors.nightSlate} style={styles.flex}>
                            Compartir biometría y Kawsay
                        </Typography>
                        <InterruptorKayra
                            value={shareBiometricsAndKawsay}
                            onValueChange={setShareBiometricsAndKawsay}
                        />
                    </View>
                    {SelectorTemaFondo ? (
                        <SelectorTemaFondo
                            value={temaActual}
                            onChange={(nextTheme) => identity?.setVisualTheme?.(nextTheme)}
                        />
                    ) : null}
                </CardSurface>

                {/* Botón grande redondo ECU 911 */}
                <View style={styles.emergencyWrap}>
                    <Pressable
                        style={({ pressed }) => [styles.ecuRoundBtn, pressed && styles.ecuPressed]}
                        onPress={kayraUseCases.callEcu911}
                        accessibilityRole="button"
                        accessibilityLabel="ECU 911"
                    >
                        <PhoneCall size={30} color={colors.white} />
                        <Typography variant="bodyBold" color={colors.white}>
                            ECU 911
                        </Typography>
                    </Pressable>
                </View>

                {/* Modal: Ver QR */}
                <Modal
                    visible={showQrModal}
                    transparent
                    animationType="fade"
                    onRequestClose={() => setShowQrModal(false)}
                >
                    <View style={styles.modalBackdrop}>
                        <CardSurface style={styles.modalCard}>
                            <Typography variant="h2" color={colors.nightSlate}>
                                Tu QR de vinculación
                            </Typography>
                            <Typography variant="caption" color={colors.mutedText}>
                                {`KAYRA-LINK:${linkCode}`}
                            </Typography>
                            <View style={styles.qrPlaceholder}>
                                {linkCode ? (
                                    <QRCode
                                        value={`KAYRA-LINK:${linkCode}`}
                                        size={180}
                                        color={colors.nightSlate}
                                        backgroundColor={colors.white}
                                    />
                                ) : (
                                    <QrCode size={120} color={colors.nightSlate} />
                                )}
                                <Typography variant="caption" color={colors.mutedText}>
                                    Muestra este código a quien te cuidará
                                </Typography>
                            </View>
                            <ActionButton label="Cerrar" variant="outline" onPress={() => setShowQrModal(false)} />
                        </CardSurface>
                    </View>
                </Modal>

                {/* Modal: Vincular con alguien (QR o código directo) */}
                <Modal
                    visible={showLinkModal}
                    transparent
                    animationType="fade"
                    onRequestClose={() => {
                        setScannerOpen(false);
                        setShowLinkModal(false);
                    }}
                >
                    <View style={styles.modalBackdrop}>
                        <CardSurface style={styles.modalCard}>
                            <Typography variant="h2" color={colors.nightSlate}>
                                Vincular con alguien
                            </Typography>

                            <ActionButton
                                label={scannerOpen ? 'Cerrar cámara QR' : 'Escanear QR'}
                                variant="outline"
                                icon={<Camera size={18} color={colors.primaryTeal} />}
                                onPress={handleToggleQrScanner}
                            />

                            {scannerOpen && CameraView && (
                                <View style={styles.scannerBox}>
                                    <CameraView
                                        style={styles.scannerCamera}
                                        facing="back"
                                        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                                        onBarcodeScanned={handleBarcodeScanned}
                                    />
                                </View>
                            )}

                            <TextInput
                                value={targetCode}
                                onChangeText={setTargetCode}
                                placeholder="O ingresa el código (Ej. KRY-8964)"
                                autoCapitalize="characters"
                                style={styles.input}
                            />

                            <ActionButton
                                label={submittingLink ? 'Vinculando...' : 'Vincular ahora'}
                                variant="primary"
                                disabled={submittingLink || !targetCode.trim()}
                                onPress={handleDirectConnect}
                            />
                            <ActionButton
                                label="Cancelar"
                                variant="outline"
                                onPress={() => {
                                    setScannerOpen(false);
                                    setShowLinkModal(false);
                                }}
                            />
                        </CardSurface>
                    </View>
                </Modal>

                {/* Modal: Vínculos confirmados en care_links */}
                <Modal
                    visible={showLinksModal}
                    transparent
                    animationType="fade"
                    onRequestClose={() => setShowLinksModal(false)}
                >
                    <View style={styles.modalBackdrop}>
                        <CardSurface style={styles.modalCard}>
                            <Typography variant="h2" color={colors.nightSlate}>
                                Vínculos activos
                            </Typography>
                            {links.length === 0 ? (
                                <Typography variant="caption" color={colors.mutedText}>
                                    Aún no tienes vínculos activos.
                                </Typography>
                            ) : (
                                links.map((item) => (
                                    <View key={item.id} style={styles.linkItem}>
                                        <Typography variant="body" color={colors.nightSlate}>
                                            {item.peer_name} ({item.peer_link_code})
                                        </Typography>
                                        <Typography variant="caption" color={colors.mutedText}>
                                            Tu rol: {item.role === 'caregiver' ? 'Cuidador/a' : 'Paciente'} · Desde:{' '}
                                            {item.accepted_at ? new Date(item.accepted_at).toLocaleDateString() : '—'}
                                        </Typography>
                                    </View>
                                ))
                            )}
                            <ActionButton label="Cerrar" variant="outline" onPress={() => setShowLinksModal(false)} />
                        </CardSurface>
                    </View>
                </Modal>

                {/* Modal: Editar perfil */}
                <Modal
                    visible={showEditProfileModal}
                    transparent
                    animationType="fade"
                    onRequestClose={() => setShowEditProfileModal(false)}
                >
                    <View style={styles.modalBackdrop}>
                        <CardSurface style={styles.modalCard}>
                            <Typography variant="h2" color={colors.nightSlate}>
                                Editar perfil
                            </Typography>
                            <TextInput
                                value={firstNameInput}
                                onChangeText={setFirstNameInput}
                                placeholder="Nombres"
                                style={styles.input}
                            />
                            <TextInput
                                value={lastNameInput}
                                onChangeText={setLastNameInput}
                                placeholder="Apellidos"
                                style={styles.input}
                            />
                            <ActionButton
                                label={savingProfile ? 'Guardando...' : 'Guardar cambios'}
                                variant="primary"
                                disabled={savingProfile}
                                onPress={handleSaveProfile}
                            />
                            <ActionButton
                                label="Cancelar"
                                variant="outline"
                                onPress={() => setShowEditProfileModal(false)}
                            />
                        </CardSurface>
                    </View>
                </Modal>
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    screenWrap: {
        flex: 1,
    },
    flex: {
        flex: 1,
    },
    root: {
        gap: spacing.md,
        paddingBottom: spacing.xl,
    },
    centerState: {
        padding: spacing.xl,
        alignItems: 'center',
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.sm,
    },
    userRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        flex: 1,
    },
    userInfo: {
        gap: 2,
        flex: 1,
    },
    editProfileRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    avatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#E5F0EC',
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
    },
    iconCircleBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#EBF3F0',
        alignItems: 'center',
        justifyContent: 'center',
    },
    badge: {
        position: 'absolute',
        top: -4,
        right: -4,
        minWidth: 18,
        height: 18,
        borderRadius: 9,
        paddingHorizontal: 4,
        backgroundColor: colors.empathyCoral || '#D92D43',
        alignItems: 'center',
        justifyContent: 'center',
    },
    modePill: {
        alignSelf: 'center',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: '#DCE5E2',
        backgroundColor: colors.white,
    },
    card: {
        gap: spacing.md,
        backgroundColor: '#EAF3F0',
    },
    privacyRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.sm,
    },
    codeTopRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: spacing.sm,
    },
    codeBlock: {
        flex: 1,
        gap: 4,
    },
    codeValueRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    qrBox: {
        width: 66,
        height: 66,
        borderRadius: radii.card || 12,
        backgroundColor: '#D6E8E2',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
    },
    linkedOutlineBtn: {
        backgroundColor: '#F3F8F6',
        borderColor: '#BFD3CC',
    },
    scannerBox: {
        height: 210,
        borderRadius: radii.card || 12,
        overflow: 'hidden',
        backgroundColor: '#000',
    },
    scannerCamera: {
        flex: 1,
    },
    emergencyWrap: {
        alignItems: 'center',
        marginTop: spacing.md,
    },
    ecuRoundBtn: {
        width: 112,
        height: 112,
        borderRadius: 56,
        backgroundColor: colors.empathyCoral || '#D92D43',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        shadowColor: '#000',
        shadowOpacity: 0.16,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 4 },
        elevation: 4,
    },
    ecuPressed: {
        opacity: 0.88,
        transform: [{ scale: 0.97 }],
    },
    modalBackdrop: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.45)',
        justifyContent: 'center',
        padding: spacing.lg,
    },
    modalCard: {
        gap: spacing.md,
        backgroundColor: colors.white,
    },
    qrPlaceholder: {
        alignItems: 'center',
        justifyContent: 'center',
        padding: spacing.lg,
        gap: spacing.sm,
    },
    input: {
        borderWidth: 1,
        borderColor: '#C8D5D0',
        borderRadius: radii.card || 10,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        color: colors.nightSlate,
    },
    linkItem: {
        paddingVertical: spacing.xs,
        borderBottomWidth: 1,
        borderBottomColor: '#E5ECE9',
    },
});
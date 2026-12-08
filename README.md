# KAYRA — Protección & Bienestar Familiar

> *"Cuidamos la vida, adentro y afuera"*

![React Native](https://img.shields.io/badge/React%20Native-0.88.1-61DAFB?style=for-the-badge&logo=react&logoColor=0B2926)
![Expo SDK](https://img.shields.io/badge/Expo%20SDK-~58.1.1-000020?style=for-the-badge&logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-~6.0.3-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Python%203.13-0F766E?style=for-the-badge&logo=fastapi&logoColor=white)
![Arquitectura](https://img.shields.io/badge/Arquitectura-Hexagonal%20%2B%20DDD-10B981?style=for-the-badge)
![Tests](https://img.shields.io/badge/Pytest-Passing-10B981?style=for-the-badge&logo=pytest&logoColor=white)

---

## 1. Resumen Ejecutivo y Funcionalidades

**KAYRA** es un ecosistema integral de acompañamiento familiar que une dos dimensiones complementarias en una experiencia unificada para **Expo Go (iOS/Android)**, **Web** y un **backend Python asíncrono**:

### 🛡️ Rikuy — Protección Física y Continuidad en Exteriores
- **Geocercas por distancia Haversine:** Evaluación continua entre Zonas Seguras (verde) y Sectores de Precaución/Peligrosos (ámbar) sobre un mapa vectorial interactivo (`InteractiveGeoMap` en `react-native-svg`, compatible sin claves externas en Expo Go y Web).
- **Watchdog de 60 segundos (`HeartbeatWatchdog`):** Monitoreo de latido continuo; si la señal se interrumpe por más de 60 s, se activa la barra ámbar con la última ubicación guardada y respaldo automático de mensaje SMS.
- **Detección de caídas (`> 2.6G`) y botón físico:** Procesamiento de lecturas del sensor **MPU-6050** y pulsador en la cápsula **ESP32-C3**, disparando un modal Coral con cuenta regresiva de **25 segundos** y escalamiento directo a **ECU 911**.
- **Modo Silencioso Discreto (`StealthCalculatorOverlay`):** Camufla la aplicación como una calculadora funcional estándar. Mantener presionado `=` durante **3 segundos** regresa a la vista de Ruta; ingresar `911` + `=` envía una solicitud prioritaria silenciosa.

### 🌱 Kawsay — Bienestar Conductual y Emocional Preventivo
- **Check-in emocional diario:** Selección rápida (*Tranquila*, *Con energía*, *Cansada*, *Quiero hablar*) que sincroniza al instante con el familiar cuidador y otorga **`+20 Puntos de Calma`**.
- **Línea base móvil de 7 días (`KawsayBaseline`):** Cálculo estadístico en backend con **NumPy** (Z-score + similitud coseno sobre sueño, pulso en reposo y movilidad). Ante desviaciones sostenidas (p. ej. 48 h de insomnio + aislamiento), sugiere acompañamiento afectivo y derivación a la **Línea 171 · Opción 6 (Apoyo Psicológico MSP Ecuador)**.
- **Gamificación positiva sin penalizaciones (`CalmPoints` & `WeeklyChest`):** Racha diaria, sesión interactiva de respiración guiada (**Inhala 4s · Exhala 6s**, `+40 pts` e insignia *Maestro del Respiro*) y apertura del **Cofre Semanal** al alcanzar **300 pts**.

---

## 2. Arquitectura y Metodología

### 🧭 Domain-Driven Design (DDD) — 5 Contextos Delimitados

Tanto el backend (`backend-python/app/domain/`) como la aplicación cliente (`apps/mobile-web/src/domain/`) implementan el Lenguaje Ubicuo (`Carrier`, `Caregiver`, `HeartbeatWatchdog`, `KawsayBaseline`, `AffectionTouch`, `CalmPoints`, `WeeklyChest`, `LopdpConsent`) organizado en 5 Contextos Delimitados:

1. **`identity`:** Registro en 3 pasos, acceso demo, roles (`carrier` / `caregiver`), identificadores únicos (`RKY-XXXX`, `FAM-XXXX`) y consentimiento revocable `LopdpConsent`.
2. **`safety` (RIKUY):** Ingesta de telemetría IoT (`MAX30102`, `MPU-6050`, botón físico), evaluación de geocercas Haversine, `HeartbeatWatchdog` de 60 s y alertas con cuenta regresiva.
3. **`wellness` (KAWSAY):** Construcción de línea base de 7 días con NumPy, detección de desviación (Z-score + similitud coseno), check-ins emocionales y derivación a Línea 171 (Op. 6).
4. **`gamification`:** Acumulación positiva de `CalmPoints`, racha de cuidado, medallas (`BadgeMedal`) y desbloqueo/apertura del `WeeklyChest` al llegar a 300 pts.
5. **`communication`:** Sincronización bidireccional en tiempo real vía WebSocket/REST entre `RKY-7429` y `FAM-3018` (*"Mamá, necesito hablar"*, *"Mamá, voy por acá · Acompáñeme"* y *"Toque de cariño"* con vibración háptica).

### ⬡ Arquitectura Hexagonal (Puertos y Adaptadores)

El backend desacopla completamente las reglas de dominio de la base de datos SQLite actual para permitir migrar a PostgreSQL (`pgvector` + `PostGIS`) sustituyendo únicamente el adaptador de repositorio, mientras el frontend opera online contra FastAPI y con respaldo offline automático:

| Capa | Puerto real en el código | Adaptador actual implementado | Arquitectura objetivo / Hardware |
| :--- | :--- | :--- | :--- |
| **Backend (`identity`)** | `IdentityRepositoryPort` | `SqliteIdentityRepository` (`kayra.db` vía `aiosqlite`) | PostgreSQL (`asyncpg`) |
| **Backend (`safety`)** | `SafetyRepositoryPort` | `SqliteSafetyRepository` (geocercas Haversine + Watchdog) | PostgreSQL + PostGIS |
| **Backend (`wellness`)** | `WellnessRepositoryPort` | `SqliteWellnessRepository` + `WellnessDomainService` (`NumPy`) | PostgreSQL + `pgvector` |
| **Backend (`gamification`)** | `GamificationRepositoryPort` | `SqliteGamificationRepository` | PostgreSQL |
| **Backend (`communication`)** | `CommunicationRepositoryPort` | `SqliteCommunicationRepository` | PostgreSQL |
| **Backend (`realtime`)** | `RealtimePublisherPort` | `ConnectionManager` (`ws_manager.py`, FastAPI WebSockets `/ws/{unique_id}`) | Redis Pub/Sub + WebSockets |
| **Frontend (`api`)** | `KayraRemotePort` | `KayraHttpClient` + `KayraWebSocketClient` (con fallback local en `useKayraStore.ts`) | FastAPI + WebSockets en producción |
| **Frontend (`storage`)** | `OfflineStoragePort` | `ExpoSqliteOfflineStorage` (`expo-sqlite` en móvil) / `WebOfflineStorage` (`localStorage` en Web) | Sync bidireccional automático al reconectar |
| **Firmware IoT** | HTTP/WS `/telemetry/ingest` & `/ws/{id}` | Simulador integrado (`IoTSimulatorDrawer`) + Sketch `kayra_capsule.ino` | Cápsula física **ESP32-C3 + MAX30102 + MPU-6050** |

### 🎨 Atomic Design y Diseño Adaptativo

Definido en `apps/mobile-web/src/infrastructure/theme/tokens.ts`:

- **Paleta Semántica (Semáforo de Cuidado):**
  - `primaryTeal`: `#0F766E` (Marca, confianza, acciones principales)
  - `vitalEmerald`: `#10B981` (Zonas seguras, estado en orden, progreso)
  - `warmAmber`: `#F59E0B` (Alertas tempranas, Watchdog sin señal, puntos y cofres)
  - `empathyCoral`: `#E11D48` (Urgencia *"Necesito hablar"*, caída detectada, ECU 911)
- **Tipografía:** `Plus Jakarta Sans` (títulos y KPIs), `Inter` (cuerpo y botones) y `JetBrains Mono` (códigos `RKY-7429`, `FAM-3018` y telemetría).
- **44 Componentes UI organizados por jerarquía Atomic Design:**
  - `atoms/` (**12 componentes**): `KayraLogo` (SVG vectorial oficial), `Typography`, `Button` (altura mínima `48px`), `BadgePill`, `StatusDot`, `CardSurface`, `InputField`, `ToggleSwitch`, `IconWrapper`, `ProgressBar`, `AvatarCircle`, `Divider`.
  - `molecules/` (**12 componentes**): `HeaderGreeting`, `IdSyncBadge`, `BiometricStatCard`, `EmotionOptionButton`, `WatchdogStatusBar`, `StreakPointsCounter`, `SafetyActionButton`, `BadgeMedalItem`, `AlertBanner`, `ConsentCheckboxRow`, `RoleSwitchPill`, `BottomTabItem`.
  - `organisms/` (**15 componentes**): `BottomNavigationBar`, `ResponsiveSidebarNav`, `InteractiveGeoMap`, `EmotionCheckInPanel`, `DirectCareActionsPanel`, `BreathingGameCircle`, `WeeklyRewardChest`, `BehavioralBaselineCard`, `ActiveRequestCard`, `DevicePairingCard`, `EmergencyCountdownModal`, `StealthCalculatorOverlay`, `ActiveCallPanel`, `EventTimelineList`, `IoTSimulatorDrawer`.
  - `templates/` (**5 plantillas**): `AuthOnboardingTemplate`, `CarrierMobileTemplate`, `CaregiverMonitorTemplate`, `EmergencyOverlayTemplate`, `StealthModeTemplate`.
- **Breakpoints responsivos (`useWindowDimensions`):**
  - `< 600px` (**`9:16` Celular**): 1 columna y `BottomNavigationBar` fija.
  - `600px - 1024px` (**`1:1` Tablet / Tótem**): 2 columnas y `ResponsiveSidebarNav`.
  - `> 1024px` (**`16:9` Escritorio / Web**): Rejilla adaptativa hasta `1180px` y `ResponsiveSidebarNav`.

---

## 3. Estructura Real del Repositorio

```text
KAYRA/
├── README.md
├── backend-python/                      # Backend FastAPI + SQLAlchemy Async + SQLite + NumPy
│   ├── requirements.txt                 # Dependencias Python (fastapi, uvicorn, sqlalchemy[asyncio], aiosqlite, numpy, pytest)
│   ├── kayra.db                         # Base de datos SQLite generada e inicializada con datos demo
│   ├── app/
│   │   ├── main.py                      # Entrypoint FastAPI, CORS, lifespan (init_db + seed) y /health
│   │   ├── domain/                      # Entidades puras y servicios DDD (identity, safety, wellness, gamification, communication)
│   │   ├── application/
│   │   │   ├── ports/                   # Puertos abstractos (repositories.py, realtime.py)
│   │   │   └── use_cases/               # Casos de uso por contexto delimitado
│   │   ├── infrastructure/
│   │   │   ├── persistence/             # database.py, models.py, sqlite_repositories.py y seed.py
│   │   │   └── realtime/                # ws_manager.py (ConnectionManager WebSocket por ID)
│   │   └── interfaces/api/              # Routers FastAPI (/auth, /telemetry, /sync, /wellness, /gamification, /ws)
│   └── tests/
│       └── test_kayra_backend.py        # Prueba integral de endpoints, seed, NumPy y Watchdog
│
├── apps/
│   └── mobile-web/                      # App React Native + Expo SDK ~58.1.1 + TypeScript + Expo Router
│       ├── package.json                 # Scripts reales: start, android, ios, web
│       ├── app.json                     # Configuración Expo (scheme: kayra, metro web bundler)
│       ├── tsconfig.json                # TypeScript estricto con alias @/* -> ./src/*
│       ├── app/                         # Rutas Expo Router
│       │   ├── _layout.tsx              # Carga de fuentes y overlays globales (Emergencia, Modo Silencioso, Simulador)
│       │   ├── index.tsx                # Bienvenida
│       │   ├── (auth)/                  # login.tsx, register.tsx
│       │   ├── (carrier)/               # _layout.tsx, index.tsx (Hoy), route.tsx (Ruta), kawsay.tsx (Kawsay), identity.tsx (Mi ID)
│       │   └── (caregiver)/             # _layout.tsx, index.tsx (En Vivo), requests.tsx (Solicitudes), link.tsx (Vincular ID)
│       └── src/
│           ├── domain/                  # models.ts y rules.ts (Haversine, reglas KAWSAY y gamificación)
│           ├── application/             # ports.ts y kayraUseCases.ts (llamadas ECU 911 / Línea 171)
│           ├── infrastructure/
│           │   ├── api/                 # kayraApiClient.ts (HTTP + WebSocket con reconexión automática)
│           │   ├── storage/             # offlineQueue.ts (expo-sqlite), offlineQueue.web.ts (localStorage) y useKayraStore.ts (Zustand)
│           │   └── theme/               # tokens.ts (Colores, tipografía, radios y breakpoints)
│           └── presentation/
│               ├── components/          # atoms/, molecules/, organisms/, templates/
│               └── screens/             # auth/, carrier/, caregiver/
│
└── firmware-esp32/
    └── kayra_capsule/
        └── kayra_capsule.ino            # Firmware Arduino C++ para ESP32-C3 + MAX30102 + MPU-6050 + Botón + Vibrador
```

---

## 4. Instalación, Ejecución y Pruebas

### A. Backend Python (`backend-python/`)

> **Requisitos:** Python 3.11+ (probado con Python 3.13.5). El entorno virtual `backend-python/venv` ya viene configurado en este workspace.

```powershell
# 1. Ir al directorio del backend
cd backend-python

# 2. (Si creas el entorno desde cero) crear venv e instalar dependencias
python -m venv venv
.\venv\Scripts\pip.exe install -r requirements.txt

# 3. Ejecutar pruebas automáticas (seed, NumPy KAWSAY, caída MPU-6050, Watchdog y sync)
.\venv\Scripts\python.exe -m pytest -v tests\test_kayra_backend.py

# 4. Iniciar servidor FastAPI + WebSockets en puerto 8000
.\venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8000 --reload
```

### B. Frontend Mobile & Web (`apps/mobile-web/`)

Scripts reales verificados en `apps/mobile-web/package.json`: `"start"`, `"android"`, `"ios"`, `"web"`.

```powershell
# 1. Ir al directorio del frontend
cd apps\mobile-web

# 2. Instalar dependencias Node/Expo
npm install

# 3. Verificar tipos TypeScript en modo estricto
npx tsc --noEmit

# 4. Iniciar servidor de desarrollo Expo
npx expo start
```

Dentro de la consola interactiva de `npx expo start` puedes presionar:
- **`w`** (o ejecutar `npm run web` / `npx expo start --web`): abre la versión Web responsiva (`16:9` / `1:1`).
- **`a`** (o ejecutar `npm run android`): abre en emulador Android o escanea el código QR con **Expo Go**.
- **`i`** (o ejecutar `npm run ios`): abre en simulador iOS (macOS) o escanea el QR con **Expo Go**.

> **Nota de resiliencia offline:** Si el backend Python no está encendido, la app detecta la desconexión automáticamente y continúa funcionando en modo local (`Zustand` + `expo-sqlite` en móvil / `localStorage` en Web) encolando las acciones para sincronizar cuando el servidor esté disponible.

---

## 5. Guía de Demostración en Vivo (Flujos A y B)

1. **Ingreso con perfiles demo:** En la pantalla `Iniciar Sesión` (`app/(auth)/login.tsx`) selecciona:
   - **Camila (Portadora · `ID: RKY-7429`)** para acceder al **Flujo A** (`Hoy`, `Ruta`, `Kawsay`, `Mi ID`).
   - **Mamá Elena (Familiar / Cuidadora · `ID: FAM-3018`)** para acceder al **Flujo B** (`En Vivo`, `Solicitudes`, `Vincular ID`).
2. **Cambio de rol en vivo:** Usa el botón **`Cambiar vista de rol ⇄`** en la cabecera móvil o barra lateral para alternar entre Camila y Mamá Elena manteniendo el estado sincronizado.
3. **Check-in y Comunicación en tiempo real:** En `Hoy` (Camila), elige una emoción (`+20 pts`) o pulsa **"📞 Mamá, necesito hablar"** / **"📍 Mamá, voy por acá · Acompáñeme"**; cambia a Mamá Elena para ver el estado actualizado en `En Vivo` y la tarjeta prioritaria en `Solicitudes`, o envía un **"Toque de cariño"** para activar la vibración simulada en la pulsera.
4. **Simulador IoT ESP32 (`⚡ Simulador IoT ESP32` en la cabecera):**
   - **Caída detectada (`MPU-6050`):** Dispara el modal Coral con cuenta regresiva de **25 segundos** y opciones para cancelar (*Estoy bien*) o escalar a **ECU 911**.
   - **Entrada a sector peligroso:** Mueve la ubicación al *Corredor Av. Occidental* y actualiza la geocerca a precaución.
   - **Watchdog 60s sin señal + Respaldo SMS:** También disponible directamente desde el botón **"Simular sin señal"** en `En Vivo` (Mamá Elena); activa la barra ámbar con la última ubicación guardada y mensaje SMS de respaldo.
   - **Desviación KAWSAY 48h:** Calcula con NumPy insomnio + aislamiento y habilita la recomendación hacia **Línea 171 · Opción 6**.
5. **Modo Silencioso Discreto:** En la pestaña `Ruta` (Camila), presiona **"Activar Modo Silencioso Discreto"** para mostrar la calculadora funcional. Mantén presionada la tecla **`=` durante 3 segundos** para regresar a `Ruta`.
6. **Respiración 4s/6s y Cofre Semanal:** En `Kawsay` (Camila inicia con `260 pts` y racha de `6 días`), completa la sesión guiada **Inhala 4s · Exhala 6s** (`+40 pts`) para alcanzar **`300 / 300 pts`**, iluminar la insignia *"Maestro del Respiro"* y desbloquear/abrir el **Cofre Semanal**.

---

## 6. Privacidad (LOPDP), Alcance del Prototipo y Créditos

### 🔒 Privacidad y Consentimiento Revocable (LOPDP Ecuador)
- En cumplimiento con la **Ley Orgánica de Protección de Datos Personales (LOPDP)** del Ecuador, el consentimiento se gestiona mediante la entidad `LopdpConsent`.
- Desde el Paso 3 del registro y desde la pestaña `Mi ID` (`CarrierIdentityScreen`), la persona portadora puede activar o revocar de forma granular y en cualquier momento:
  1. Compartir ubicación en ruta y geocercas en tiempo real.
  2. Compartir pulso y análisis conductual preventivo `KAWSAY`.

### 🧪 Alcance del Prototipo vs. Hardware Real
- **Lógica funcional real:** Reglas DDD en Python y TypeScript, cálculo de línea base de 7 días con NumPy (Z-score + similitud coseno), distancia Haversine, persistencia asíncrona SQLite (`kayra.db`), comunicación WebSocket en tiempo real y cola offline.
- **Componentes simulados para demostración sin hardware:** Las lecturas del sensor físico ESP32-C3 (`MAX30102` / `MPU-6050`), el envío real de SMS de respaldo y las llamadas telefónicas en entorno Web se simulan mediante el panel `IoTSimulatorDrawer` y acciones de interfaz, manteniendo listo el sketch C++ en `firmware-esp32/kayra_capsule/kayra_capsule.ino` para conexión con hardware físico.

### 🔀 Flujo de Trabajo (Conventional Commits)
Se recomienda utilizar prefijos estándar: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`.

### 👥 Créditos — Grupo 6 · Universidad Central del Ecuador

| Rol / Área | Responsabilidad en el Ecosistema KAYRA | Equipo |
| :--- | :--- | :--- |
| **Arquitectura, Backend & IoT** | Arquitectura Hexagonal + DDD, FastAPI, NumPy KAWSAY, WebSockets y firmware ESP32-C3 | Grupo 6 — Universidad Central del Ecuador |
| **Frontend Mobile & Web** | Expo Router, Atomic Design (`atoms` a `templates`), mapa SVG y responsividad `9:16` / `1:1` / `16:9` | Grupo 6 — Universidad Central del Ecuador |
| **Privacidad & Experiencia de Cuidado** | Flujos RIKUY/KAWSAY, consentimiento LOPDP y validación funcional | Grupo 6 — Universidad Central del Ecuador |

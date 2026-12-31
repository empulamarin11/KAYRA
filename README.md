# KAYRA — Protección & Bienestar Familiar

> *"Cuidamos la vida, adentro y afuera"*

![React Native](https://img.shields.io/badge/React%20Native-0.88.2-61DAFB?style=for-the-badge&logo=react&logoColor=0B2926)
![Expo SDK](https://img.shields.io/badge/Expo%20SDK-~58.1.2-000020?style=for-the-badge&logo=expo&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-Puro%20(.js%20%2F%20.jsx)-F7DF1E?style=for-the-badge&logo=javascript&logoColor=0B2926)
![FastAPI](https://img.shields.io/badge/FastAPI-Python%203.13-0F766E?style=for-the-badge&logo=fastapi&logoColor=white)
![Arquitectura](https://img.shields.io/badge/Arquitectura-Hexagonal%20%2B%20DDD-10B981?style=for-the-badge)
![Tests](https://img.shields.io/badge/Pytest-Passing-10B981?style=for-the-badge&logo=pytest&logoColor=white)

---

## 1. Resumen Ejecutivo y Funcionalidades

**KAYRA** es un ecosistema integral de acompañamiento familiar que une dos dimensiones complementarias en una experiencia unificada para **Expo Go (iOS/Android)**, **Web** y un **backend Python asíncrono**:

### 🛡️ Rikuy — Protección Física y Continuidad en Exteriores
- **Geocercas por distancia Haversine:** Evaluación continua entre Zonas Seguras (verde) y Sectores de Precaución/Peligrosos (ámbar) sobre un mapa vectorial interactivo (`InteractiveGeoMap` en `react-native-svg`, compatible sin claves externas en Expo Go y Web).
- **Watchdog de 60 segundos (`WatchdogContinuidad`):** Monitoreo de latido continuo; si la señal se interrumpe por más de 60 s, se activa la barra ámbar con la última ubicación guardada y un mensaje de respaldo simulado (sin envío SMS real ni integración con operadora).
- **Detección de caídas (`> 2.6G`) y botón físico:** Procesamiento de lecturas del sensor **MPU-6050** y pulsador en la cápsula **ESP32-C3**, disparando un modal Coral con cuenta regresiva de **25 segundos** y escalamiento directo a **ECU 911**.
- **Modo Silencioso Discreto (`StealthCalculatorOverlay`):** Camufla la aplicación como una calculadora funcional estándar. Mantener presionado `=` durante **3 segundos** regresa a la vista de Ruta; ingresar `911` + `=` envía una solicitud prioritaria silenciosa.

### 🌱 Kawsay — Bienestar Conductual y Emocional Preventivo
- **Check-in emocional diario:** Selección rápida (*Tranquila*, *Con energía*, *Cansada*, *Quiero hablar*) que sincroniza al instante con el familiar cuidador y otorga **`+20 Puntos de Calma`**.
- **Línea base móvil de 7 días (`LineaBase7Dias`):** Cálculo estadístico en backend con **NumPy** (Z-score + similitud coseno sobre sueño, pulso en reposo y movilidad). Ante desviaciones sostenidas (p. ej. 48 h de insomnio + aislamiento), sugiere acompañamiento afectivo y derivación a la **Línea 171 · Opción 6 (Apoyo Psicológico MSP Ecuador)**.
- **Gamificación positiva sin penalizaciones (`PerfilBienestar` y `CofreSemanal`):** Racha diaria, sesión interactiva de respiración guiada (**Inhala 4s · Exhala 6s**, `+40 pts` e insignia *Maestro del Respiro*) y apertura del **Cofre Semanal** al alcanzar **300 pts**.

---

## 2. Arquitectura y Metodología

### 🧭 Diseño Estratégico DDD — 5 Contextos Delimitados

El cliente (`apps/mobile-web/src/domain/`, JavaScript puro) y el backend (`backend-python/app/domain/`, Python) comparten un Lenguaje Ubicuo en español. Los límites de contexto son:

1. **`identity` — Soporte:** Portadora, Cuidadora, vinculación familiar y consentimiento revocable por finalidad.
2. **`safety` / Rikuy — Core:** cápsula IoT, telemetría biométrica, geocercas, watchdog, continuidad y alertas.
3. **`communication` — Core:** solicitudes de cuidado y comunicación afectiva multimodal.
4. **`wellness` / Kawsay — Core:** línea base, estado emocional, rutinas de calma y recompensas. La gamificación pertenece a este contexto; no es un sexto contexto delimitado.
5. **`assistant` — Soporte:** accesibilidad y comandos de AsistenteOkeyKayra.

**Subdominios:** Core (`safety`, `communication`, `wellness`); Soporte (`identity`, `assistant`); Genérico (persistencia, red, WebSocket, Expo, sistemas operativos y proveedores/hardware externos).

**Mapa de contextos y ACL:** `assistant` consume capacidades de `safety` y `communication` como cliente de sus contratos; los eventos de dominio, WebSocket y telemetría forman el Published Language. La Capa Anticorrupción traduce contratos heredados FastAPI/JSON y tramas del ESP32-C3/MAX30102/MPU-6050 a modelos del dominio. Los endpoints existentes se mantienen compatibles. El detalle del Context Map está en [`docs/DDD_ARQUITECTURA.md`](docs/DDD_ARQUITECTURA.md).

#### Lenguaje Ubicuo compartido

| Términos oficiales | Contexto |
| :--- | :--- |
| `Portadora`, `Cuidadora`, `VinculoFamiliar`, `ConsentimientoLOPDP` | `identity` |
| `CapsulaIoT`, `TelemetriaBiometrica`, `Geocerca`, `WatchdogContinuidad` | `safety` / Rikuy |
| `NotaVoz`, `VideoCorto`, `TranscripcionAccesible`, `GestoAfectivo` | `communication` |
| `RutinaRespiracion`, `CofreSemanal`, `CuponBienestar` | `wellness` / Kawsay |
| `AsistenteOkeyKayra` | `assistant` |

#### Diseño Táctico DDD

- **Value Objects:** fábricas con validación e inmutabilidad (`Object.freeze` en JavaScript; valores inmutables equivalentes en Python).
- **Entidades y agregados:** ciclo de vida explícito; `VinculoFamiliar`, `CapsulaIoT` y `PerfilBienestar` protegen las invariantes del dominio.
- **Eventos de Dominio:** estructuras inmutables para vinculación, alertas Watchdog, gestos, mensajes multimodales, rutinas y cupones.
- **Servicios de Dominio:** reglas puras como `EvaluadorWatchdog`, `CalculadorCalma` y `AsistenteOkeyKayra`.
- **Repositorios y Casos de Uso:** contratos desacoplados por contexto; adaptadores concretos en `infrastructure/api/` y `infrastructure/storage/`, con coordinación en `application/<contexto>/`.

### ⬡ Arquitectura Hexagonal (Puertos y Adaptadores)

El backend desacopla completamente las reglas de dominio de la base de datos SQLite actual para permitir migrar a PostgreSQL (`pgvector` + `PostGIS`) sustituyendo únicamente el adaptador de repositorio, mientras el frontend opera online contra FastAPI y con respaldo offline automático:

| Capa | Puerto real en el código | Adaptador actual implementado | Arquitectura objetivo / Hardware |
| :--- | :--- | :--- | :--- |
| **Backend (`identity`)** | `IdentityRepositoryPort` | `SqliteIdentityRepository` (`kayra.db` vía `aiosqlite`) | PostgreSQL (`asyncpg`) |
| **Backend (`safety`)** | `SafetyRepositoryPort` | `SqliteSafetyRepository` (geocercas Haversine + Watchdog) | PostgreSQL + PostGIS |
| **Backend (`wellness` / Kawsay)** | `WellnessRepositoryPort` + `GamificationRepositoryPort` heredado | `SqliteWellnessRepository` + `SqliteGamificationRepository` (submodelo de wellness) + `WellnessDomainService` (`NumPy`) | PostgreSQL + `pgvector` |
| **Backend (`communication`)** | `CommunicationRepositoryPort` | `SqliteCommunicationRepository` | PostgreSQL |
| **Backend (`assistant`)** | Contratos de accesibilidad y comandos | Dominio + router `/assistant` con adaptadores en memoria, aún sin registrar en `main.py` | Registro coordinado en `main.py` + persistencia |
| **Backend (`realtime`)** | `RealtimePublisherPort` | `ConnectionManager` (`ws_manager.py`, FastAPI WebSockets `/ws/{unique_id}`) | Redis Pub/Sub + WebSockets |
| **Frontend (`api`)** | Contratos de repositorio por contexto | `KayraHttpClient` + `KayraWebSocketClient` y adaptadores en `infrastructure/api/` | FastAPI + WebSockets en producción |
| **Frontend (`storage`)** | Contratos desacoplados en `domain/<contexto>/repositories.js` | `offlineQueue.js` (SQLite con fallback en memoria) / `offlineQueue.web.js` (`localStorage` en Web), coordinados por `useKayraStore.js` | Sincronización offline al reconectar |
| **Firmware IoT** | HTTP/WS `/telemetry/ingest` & `/ws/{id}` | Simulador integrado (`IoTSimulatorDrawer`) + Sketch `kayra_capsule.ino` | Cápsula física **ESP32-C3 + MAX30102 + MPU-6050** |

### 🎨 Atomic Design y Diseño Adaptativo

Definido en `apps/mobile-web/src/infrastructure/theme/tokens.js`:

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
├── docs/
│   └── DDD_ARQUITECTURA.md              # Glosario, Context Map, subdominios y diseño táctico
├── backend-python/                      # Backend FastAPI + SQLAlchemy Async + SQLite + NumPy
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py                      # Entrypoint FastAPI, CORS, lifespan y /health (routers: auth, telemetry, sync, wellness, gamification, ws)
│   │   ├── domain/
│   │   │   ├── identity/                # lenguaje.py, entidades y contratos
│   │   │   ├── safety/                  # lenguaje.py, telemetría y Watchdog Rikuy
│   │   │   ├── communication/           # lenguaje.py, solicitudes y mensajes
│   │   │   ├── wellness/                # lenguaje.py, Kawsay y recompensas
│   │   │   │   └── gamification/        # Submodelo de compatibilidad dentro de wellness
│   │   │   ├── assistant/               # Accesibilidad y comandos (router aún no registrado en main.py)
│   │   │   └── shared/                  # Eventos de dominio publicados
│   │   ├── application/
│   │   │   ├── ports/                   # repositories.py y realtime.py
│   │   │   └── use_cases/               # Casos de uso
│   │   ├── infrastructure/
│   │   │   ├── acl.py                   # Traducción de contratos de hardware/transporte
│   │   │   ├── persistence/             # SQLite, modelos, repositorios y seed
│   │   │   └── realtime/                # WebSocket por identificador
│   │   └── interfaces/api/              # Routers FastAPI existentes (incluye assistant_router.py aislado)
│   └── tests/
│       ├── test_assistant_experience.py
│       ├── test_geofence_api.py
│       ├── test_kayra_backend.py
│       ├── test_safety_experience.py
│       └── test_support_api.py
│
├── apps/
│   └── mobile-web/                      # React Native + Expo SDK 58 + Expo Router; JavaScript puro
│       ├── package.json                 # Scripts: start, android, ios, web
│       ├── app.json                     # typedRoutes: false
│       ├── app/                         # Rutas Expo Router en .jsx
│       │   ├── _layout.jsx
│       │   ├── index.jsx                # WelcomeScreen, renderizado inicial directo
│       │   ├── (auth)/                  # login.jsx, register.jsx
│       │   ├── (carrier)/               # Hoy, Ruta, Kawsay, Mi ID, assistant y layout
│       │   └── (caregiver)/             # En Vivo, solicitudes, vinculación, assistant y layout
│       └── src/
│           ├── domain/                  # rules.js y contextos con entidades, VOs y repositorios
│           │   ├── identity/            # entidades, fábricas, VOs y contratos
│           │   ├── safety/              # Rikuy, telemetría, geocercas y servicios
│           │   ├── communication/       # solicitudes y mensajes multimodales
│           │   ├── wellness/            # Kawsay, calma y recompensas
│           │   ├── assistant/           # accesibilidad y comandos
│           │   └── shared/domainEvents.js
│           ├── application/             # Casos de uso por contexto
│           ├── infrastructure/
│           │   ├── api/                 # kayraApiClient.js y repositorios HTTP
│           │   ├── storage/             # offlineQueue.js, offlineQueue.web.js y useKayraStore.js
│           │   └── theme/tokens.js       # Colores, tipografía, radios y breakpoints
│           └── presentation/
│               ├── components/          # atoms/, molecules/, organisms/, templates/ (.jsx)
│               └── screens/             # auth/, carrier/, caregiver/ (.jsx)
│
└── firmware-esp32/
    └── kayra_capsule/
        └── kayra_capsule.ino            # Arduino C++: ESP32-C3, MAX30102, MPU-6050, botón y vibrador
```


---

## 4. Instalación, Ejecución y Pruebas

### A. Clonar el repositorio

```bash
git clone https://github.com/empulamarin11/KAYRA.git
cd KAYRA
```

### B. Backend Python (`backend-python/`)

> **Requisitos:** Python 3.11 o superior. Ejecuta el backend en una terminal independiente; escucha en todas las interfaces para que un celular en la misma red Wi-Fi pueda conectarse.

```bash
cd backend-python
python -m venv .venv-local
```

Activa el entorno virtual y luego instala las dependencias:

```powershell
# Windows PowerShell
.\.venv-local\Scripts\Activate.ps1
pip install -r requirements.txt
```

```bash
# macOS / Linux
source .venv-local/bin/activate
pip install -r requirements.txt
```

> **Entorno seguro:** No actives ni commitees `backend-python/.venv`; usa `backend-python/.venv-local` (o `backend-python/venv`) para evitar arrastrar entornos locales a Git. No uses `git add .`; agrega archivos explícitos.

Inicia FastAPI y WebSockets en el puerto `8000`:

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Para ejecutar las pruebas seguras desde `backend-python/` (no modifican `kayra.db` porque usan dominios puros o bases SQLite temporales):

```bash
python -m pytest -v tests/test_assistant_experience.py tests/test_safety_experience.py tests/test_geofence_api.py tests/test_support_api.py
```

> `tests/test_kayra_backend.py` usa el engine y la base `kayra.db`; ejecútala solo con respaldo o aislamiento si no quieres modificar tu base local de demo.

### C. Frontend Mobile & Web (`apps/mobile-web/`)

El frontend usa **JavaScript puro (`.js` / `.jsx`)**, React Native y Expo Router; `typedRoutes` está desactivado. Inicia en otra terminal desde la raíz del repositorio:

```bash
cd apps/mobile-web
npm install
npx expo start -c
```

- Presiona **`w`** para abrir la app Web.
- Escanea el QR con **Expo Go** para abrirla en un celular; el celular y el equipo que ejecuta FastAPI deben estar en la misma red.
- También puedes usar `npm run android` o `npm run ios` para abrir un emulador/simulador disponible.

> **Nota de resiliencia offline:** Si el backend no responde, la app conserva el estado inicial, continúa en modo local y usa SQLite con fallback en memoria en móvil o `localStorage` en Web. Las acciones pendientes se encolan para sincronizar al reconectar.

### D. Firmware IoT

El sketch C++ de la cápsula se encuentra en `firmware-esp32/kayra_capsule/kayra_capsule.ino`.

---

## 5. Guía de Demostración en Vivo (Flujos A y B)

1. **Ingreso con perfiles demo:** En la pantalla `Iniciar Sesión` (`app/(auth)/login.jsx`) selecciona:
   - **Camila (Portadora · `ID: RKY-7429`)** para acceder al **Flujo A** (`Hoy`, `Ruta`, `Kawsay`, `Mi ID`).
   - **Mamá Elena (Familiar / Cuidadora · `ID: FAM-3018`)** para acceder al **Flujo B** (`En Vivo`, `Solicitudes`, `Vincular ID`).
2. **Cambio de rol en vivo:** Usa el botón **`Cambiar vista de rol ⇄`** en la cabecera móvil o barra lateral para alternar entre Camila y Mamá Elena manteniendo el estado sincronizado.
3. **Check-in y Comunicación en tiempo real:** En `Hoy` (Camila), elige una emoción (`+20 pts`) o pulsa **"📞 Mamá, necesito hablar"** / **"📍 Mamá, voy por acá · Acompáñeme"**; cambia a Mamá Elena para ver el estado actualizado en `En Vivo` y la tarjeta prioritaria en `Solicitudes`, o envía un **"Toque de cariño"** para activar la vibración simulada en la pulsera.
4. **Simulador IoT ESP32 (`⚡ Simulador IoT ESP32` en la cabecera):**
   - **Caída detectada (`MPU-6050`):** Dispara el modal Coral con cuenta regresiva de **25 segundos** y opciones para cancelar (*Estoy bien*) o escalar a **ECU 911**.
   - **Entrada a sector peligroso:** Mueve la ubicación al *Corredor Av. Occidental* y actualiza la geocerca a precaución.
   - **Watchdog 60s sin señal + mensaje de respaldo:** También disponible directamente desde el botón **"Simular sin señal"** en `En Vivo` (Mamá Elena); activa la barra ámbar con la última ubicación guardada y un mensaje de respaldo simulado (sin envío SMS real).
   - **Desviación KAWSAY 48h:** Calcula con NumPy insomnio + aislamiento y habilita la recomendación hacia **Línea 171 · Opción 6**.
5. **Modo Silencioso Discreto:** En la pestaña `Ruta` (Camila), presiona **"Activar Modo Silencioso Discreto"** para mostrar la calculadora funcional. Mantén presionada la tecla **`=` durante 3 segundos** para regresar a `Ruta`.
6. **Respiración 4s/6s y Cofre Semanal:** En `Kawsay` (Camila inicia con `260 pts` y racha de `6 días`), completa la sesión guiada **Inhala 4s · Exhala 6s** (`+40 pts`) para alcanzar **`300 / 300 pts`**, iluminar la insignia *"Maestro del Respiro"* y desbloquear/abrir el **Cofre Semanal**.

### Estado actual y alcance real del asistente Okey KAYRA

- **Integración backend pendiente:** `backend-python/app/main.py` registra hoy `auth`, `telemetry`, `sync`, `wellness`, `gamification` y `ws`. El router `/assistant` (`backend-python/app/interfaces/api/assistant_router.py`) existe y está probado de forma aislada, pero **no está registrado en `main.py`**; sus adaptadores de auditoría y registro de avisos son en memoria y falta persistencia. Mientras siga así, las llamadas del cliente a `/assistant/commands`, `/assistant/quick-alert` y `/assistant/guides/*` reciben HTTP 404 y se activa el respaldo local.
- **Qué es real hoy:**
  - Catálogo cerrado de comandos por rol interpretado en el dominio y guías paso a paso locales.
  - Respaldo local del comando/aviso en `offlineQueue` (SQLite con fallback en memoria en nativo; `localStorage` en Web) y registro `assistant:last-carrier-activity` para que `/(caregiver)/assistant` muestre el último aviso en el mismo dispositivo/navegador.
  - Confirmación honesta en pantalla: `Guardado en este dispositivo` (`origen: 'local_pendiente'`, `confirmadoPorServidor: false`, estado `pendiente_sincronizacion`) vs. `Aviso enviado` (`origen: 'remoto'`, `confirmadoPorServidor: true`, solo con HTTP 2xx). HTTP `403`/`422` se respetan como rechazo y no se disfrazan como éxito local.
  - **Dictado por voz:** `SpeechRecognition` / `webkitSpeechRecognition` solo en navegador web compatible (Chrome/Edge con permiso de micrófono). En nativo o sin soporte cae a dictado por teclado con auto-envío tras `1.6 s` de silencio.
  - **"Leer en voz alta":** usa `AccessibilityInfo.announceForAccessibility` (lector de pantalla del sistema), no un TTS de audio independiente.
- **Qué NO es real / no prometer:**
  - No hay envío SMS real ni integración con operadora; las llamadas telefónicas son simuladas en la interfaz.
  - No hay entrega entre dispositivos distintos mientras `/assistant` no esté registrado en `main.py` y los adaptadores sigan en memoria.
  - No hay notas de voz grabadas, video ni TTS de audio propio en Okey KAYRA.
- **Comandos reales por rol (catálogo cerrado):**

  | Rol | Comandos permitidos |
  | :--- | :--- |
  | **Portadora** | `VOLVER_A_CASA`, `NECESITO_CALMA`, `AVISAR_CIRCULO`, `MODO_SILENCIOSO`, `ENVIAR_ABRAZO` |
  | **Cuidadora** | `VER_UBICACION`, `ENVIAR_ABRAZO`, `REVISAR_SOLICITUDES`, `SOLICITAR_LLAMADA` |

  `ENVIAR_ABRAZO` está permitido tanto para **Portadora** como para **Cuidadora**. En la UI de Portadora, *Avisar a mamá* corresponde a `AVISAR_CIRCULO` y *Enviar abrazo* a `ENVIAR_ABRAZO`; en Cuidadora, *Avisar a Camila* corresponde a `SOLICITAR_LLAMADA` y *Enviar abrazo* a `ENVIAR_ABRAZO`.

### Guía rápida de demo — Okey KAYRA (Camila y Mamá Elena)

1. Abre la app Web (`cd apps/mobile-web`, `npx expo start -c`, tecla `w`). Para dictado por micrófono usa Chrome o Edge; si no hay micrófono disponible, dicta con el teclado.
2. Inicia sesión con los perfiles demo:
   - **Camila — Portadora (`RKY-7429`):** rutas `/(carrier)` (Hoy), `/(carrier)/route` (Ruta), `/(carrier)/kawsay` (Kawsay), `/(carrier)/identity` (Mi ID) y `/(carrier)/assistant` (Okey KAYRA). El lanzador del encabezado o el botón *Asistente* abren `/(carrier)/assistant`.
   - **Mamá Elena — Cuidadora (`FAM-3018`):** rutas `/(caregiver)` (En Vivo), `/(caregiver)/requests` (Solicitudes), `/(caregiver)/link` (Vincular ID) y `/(caregiver)/assistant` (Okey KAYRA). El lanzador del encabezado abre `/(caregiver)/assistant`.
3. **Flujo Portadora:** en `/(carrier)/assistant` toca el orbe y di o selecciona *Avisar a mamá* (`AVISAR_CIRCULO`) o *Enviar abrazo* (`ENVIAR_ABRAZO`). Sin `/assistant` registrado verás **`Guardado en este dispositivo`** con *"Pendiente de sincronizar con el servidor. Aún no se ha enviado a Mamá Elena."*; solo con respuesta HTTP 2xx del backend verás **`Aviso enviado`** / confirmación de abrazo. *Leer en voz alta* se anuncia por el lector de pantalla del sistema.
4. **Flujo Cuidadora:** en `/(caregiver)/assistant`, la tarjeta de último aviso muestra el registro local de Camila con la etiqueta **`Registro local de este dispositivo`** si quedó pendiente. *Enviar abrazo* también está permitido para Cuidadora; *Avisar a Camila* usa `SOLICITAR_LLAMADA` y es una acción simulada de interfaz.
5. **Criterio de demo honesta:** no presentar `Guardado en este dispositivo` como mensaje entregado ni prometer recepción en otro dispositivo hasta que exista el PR coordinado que registre `/assistant` en `main.py` y lo respalde con persistencia.

> **Nota breve de entorno seguro:** no activar ni commitear `backend-python/.venv` (usar `venv` o `.venv-local`), no usar `git add .` y ejecutar solo las pruebas seguras indicadas en la sección 4.B para no modificar `kayra.db`.

---

## 6. Privacidad (LOPDP), Alcance del Prototipo y Créditos

### 🔒 Privacidad y Consentimiento Revocable (LOPDP Ecuador)
- En cumplimiento con la **Ley Orgánica de Protección de Datos Personales (LOPDP)** del Ecuador, el consentimiento se gestiona mediante la entidad `ConsentimientoLOPDP`.
- Desde el Paso 3 del registro y desde la pestaña `Mi ID` (`CarrierIdentityScreen`), la persona portadora puede activar o revocar de forma granular y en cualquier momento:
  1. Compartir ubicación en ruta y geocercas en tiempo real.
  2. Compartir pulso y análisis conductual preventivo `KAWSAY`.

### 🧪 Alcance del Prototipo vs. Hardware Real
- **Lógica funcional real:** Reglas DDD en JavaScript puro y Python, cálculo de línea base de 7 días con NumPy (Z-score + similitud coseno), distancia Haversine, persistencia asíncrona SQLite (`kayra.db`), comunicación WebSocket en tiempo real y cola offline.
- **Componentes simulados para demostración sin hardware:** Las lecturas del sensor físico ESP32-C3 (`MAX30102` / `MPU-6050`), el mensaje de respaldo del Watchdog (no existe envío SMS real ni integración con operadora) y las llamadas telefónicas en entorno Web se simulan mediante el panel `IoTSimulatorDrawer` y acciones de interfaz, manteniendo listo el sketch C++ en `firmware-esp32/kayra_capsule/kayra_capsule.ino` para conexión con hardware físico.

### 🔀 Flujo de Trabajo (Conventional Commits)
Se recomienda utilizar prefijos estándar: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`.

### 👥 Créditos — Grupo 6 · Universidad Central del Ecuador

| Rol / Área | Responsabilidad en el Ecosistema KAYRA | Equipo |
| :--- | :--- | :--- |
| **Arquitectura, Backend & IoT** | Arquitectura Hexagonal + DDD, FastAPI, NumPy KAWSAY, WebSockets y firmware ESP32-C3 | Grupo 6 — Universidad Central del Ecuador |
| **Frontend Mobile & Web** | Expo Router, Atomic Design (`atoms` a `templates`), mapa SVG y responsividad `9:16` / `1:1` / `16:9` | Grupo 6 — Universidad Central del Ecuador |
| **Privacidad & Experiencia de Cuidado** | Flujos RIKUY/KAWSAY, consentimiento LOPDP y validación funcional | Grupo 6 — Universidad Central del Ecuador |

---

## 7. Trabajo en Equipo — 5 Integrantes en Paralelo

Cada integrante actualiza `main` y crea una rama de trabajo propia; los cambios vuelven a `main` mediante Pull Request:

```bash
git switch main
git pull --ff-only origin main
git switch -c feat/integranteX-descripcion
# Implementar y probar el módulo asignado
git add ruta/archivo1 ruta/archivo2
git commit -m "feat: describe el cambio"
git push -u origin feat/integranteX-descripcion
```

**Reglas obligatorias de integración:**

- El frontend se desarrolla únicamente en JavaScript puro: `.js` para lógica y `.jsx` para UI.
- Usar importaciones relativas; no introducir el alias `@/`.
- Respetar los cinco Contextos Delimitados y el Lenguaje Ubicuo documentados arriba y en [`docs/DDD_ARQUITECTURA.md`](docs/DDD_ARQUITECTURA.md).
- No editar los archivos base congelados: `apps/mobile-web/src/infrastructure/theme/tokens.js`, `apps/mobile-web/src/infrastructure/storage/useKayraStore.js` y `backend-python/app/main.py`. Solicitar cambios a integración mediante una propuesta de contrato o Pull Request coordinado.
- No trabajar directamente sobre `main`; mantener los cambios de cada módulo aislados y validar los imports antes de integrar.

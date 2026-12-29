# 🪪 KAYRA · Identidad, Onboarding, Temas e Integración final

> **Integrante 1:** Kevin Amaguaña (`Kevin13201j`)
> **Rama de trabajo:** `features_kevin` → `main`
> **Proyecto:** KAYRA, cuidado familiar con pulsera RIKUY y bienestar KAWSAY
> **Stack:** Expo SDK 58 · React Native 0.88 · Expo Router · Zustand · `react-native-svg` | FastAPI · SQLAlchemy async · SQLite
> **Arquitectura:** Hexagonal + DDD, JavaScript puro (`.js` / `.jsx`) con imports relativos, y Python en el backend.

---

## 📑 Índice
1. [Resumen de mi parte](#1-resumen-de-mi-parte)
2. [Arquitectura](#2-arquitectura)
3. [Pantallas: Figma vs. app](#3-pantallas-figma-vs-app)
4. [Frontend por capas](#4-frontend-por-capas)
5. [Backend de identidad](#5-backend-de-identidad)
6. [Integración final](#6-integración-final)
7. [Decisiones de diseño](#7-decisiones-de-diseño)
8. [Pruebas](#8-pruebas)
9. [Cómo ejecutarlo](#9-cómo-ejecutarlo)
10. [Problemas encontrados y soluciones](#10-problemas-encontrados-y-soluciones)
11. [Historial de commits y PR](#11-historial-de-commits-y-pr)

---

## 1. Resumen de mi parte

| Área | Qué incluye | Estado |
|---|---|:---:|
| **Dominio de identidad** | Objetos de valor, consentimiento LOPDP por finalidad, vínculo familiar y eventos | ✅ |
| **Casos de uso** | Registrar persona, iniciar sesión demo, vincular familiar, gestionar consentimiento, cambiar tema | ✅ |
| **Infraestructura** | ACL, adaptador REST, unidad de trabajo, proveedor demo sin conexión, adaptador de temas | ✅ |
| **Bienvenida** | Figma 01 · 01B · 01C (carrusel de 3 tarjetas) | ✅ |
| **Acceso** | Figma 02 · Iniciar sesión | ✅ |
| **Registro** | Figma 03 Perfil · 04/04B Vincular pulsera · 05 Tu privacidad | ✅ |
| **Mi ID** | Figma A4 Mi ID y privacidad + 4 temas de fondo | ✅ |
| **Backend** | `/identity/preferences`, `/identity/circle` y corrección LOPDP | ✅ |
| **Integración final** | Routers, tablas y watchdog registrados en `main.py` y `database.py` | ✅ |

---

## 2. Arquitectura

Las pantallas nunca llaman al servidor directamente: pasan por un hook, que usa un caso de uso, que habla con un adaptador.

```mermaid
flowchart LR
    subgraph Presentación
        P1[WelcomeScreen] --> H[useIdentity]
        P2[LoginScreen] --> H
        P3[RegisterFlowScreen] --> S[(useKayraStore)]
        P4[CarrierIdentityScreen] --> H
    end
    subgraph Aplicación
        H --> UC1[IniciarSesionDemo]
        H --> UC2[RegistrarPersona]
        H --> UC3[VincularFamiliar]
        H --> UC4[GestionarConsentimiento]
        H --> UC5[CambiarTemaVisual]
    end
    subgraph Dominio
        UC1 & UC2 & UC3 & UC4 & UC5 --> D[ConsentimientoLOPDP · VinculoFamiliar · Objetos de valor · Eventos]
    end
    subgraph Infraestructura
        UC1 & UC2 & UC3 & UC4 & UC5 --> ACL[identityAcl]
        ACL --> API[IdentityApiAdapter / RestIdentityUnitOfWork]
        ACL --> DEMO[DemoIdentityProvider · sin conexión]
        UC5 --> TEMA[IdentityThemeAdapter · copia local]
    end
    API -->|HTTP| BE[(FastAPI /auth · /identity · /sync)]
    TEMA -->|HTTP| BE
```

**Backend (mismo patrón):**

```mermaid
flowchart LR
    R[identity_router.py] --> UC[identity_preferences_use_cases.py]
    UC --> DOM[domain/identity/preferencias.py]
    UC --> PORT{{Puertos}}
    PORT --> SQL[identity_preferences_sqlite.py]
    SQL --> DB[(SQLite · identity_preferences)]
```

---

## 3. Pantallas: Figma vs. app

### 3.1 Bienvenida (01) e Iniciar sesión (02)

<table>
<tr>
<th align="center">01 · Bienvenida (app)</th>
<th align="center">02 · Iniciar sesión (app)</th>
</tr>
<tr>
<td align="center"><img src="img/kevin/app-01-bienvenida.jpg" width="260"></td>
<td align="center"><img src="img/kevin/app-02-login.jpg" width="260"></td>
</tr>
</table>

- **Bienvenida:** carrusel de 3 tarjetas con ilustraciones exportadas a 2x, tarjetas traseras inclinadas, contador "1 de 3", flechas y doble halo. Botón principal con degradado `#0F766E → #115E59`.
- **Login:** fondo degradado menta y crema con trama de ondas, campo **ID de KAYRA**, huella digital ("próximamente") y **entrada rápida** con Camila (RKY-7429) y Mamá Elena (FAM-3018).

### 3.2 Registro en 3 pasos (03 → 04 → 04B → 05)

<table>
<tr>
<th></th>
<th align="center">03 · Perfil</th>
<th align="center">04 · Vincular pulsera</th>
<th align="center">04B · Pulsera vinculada</th>
<th align="center">05 · Tu privacidad</th>
</tr>
<tr>
<td><b>Figma</b></td>
<td><img src="img/kevin/figma-03-perfil.jpg" width="180"></td>
<td><img src="img/kevin/figma-04-pulsera.jpg" width="180"></td>
<td><img src="img/kevin/figma-04b-vinculada.jpg" width="180"></td>
<td><img src="img/kevin/figma-05-privacidad.jpg" width="180"></td>
</tr>
<tr>
<td><b>App</b></td>
<td><img src="img/kevin/app-03-perfil.jpg" width="180"></td>
<td><img src="img/kevin/app-04-pulsera.jpg" width="180"></td>
<td><img src="img/kevin/app-04b-vinculada.jpg" width="180"></td>
<td><img src="img/kevin/app-05-privacidad.jpg" width="180"></td>
</tr>
</table>

| Paso | Qué hace |
|---|---|
| **03** | Nombre (validado con `errorNombre` de Jordan), rol *Familiar / Cuidador* o *Portador de pulsera* y código institucional opcional |
| **04** | Ilustración SVG de la cápsula y el texto "Pulsera detectada". **Probar vibración** sacude la cápsula |
| **04B** | "Pulsera vinculada", ✓ "Cápsula vinculada y vibrando", "¡Vibración confirmada!" y botón **Siguiente** |
| **05** | Interruptores LOPDP (**apagados por defecto**), "Control revocable" fijo y regalo **+100 Puntos de Calma** |

Al final se llama a `registerAccount` y la app entra a la vista del rol elegido:

<p align="center"><img src="img/kevin/app-registro-final.jpg" width="240"></p>

### 3.3 A4 · Mi ID y privacidad (Portadora)

<table>
<tr>
<th align="center">Figma A4</th>
<th align="center">App A4</th>
</tr>
<tr>
<td align="center"><img src="img/kevin/figma-a4-mi-id.jpg" width="260"></td>
<td align="center"><img src="img/kevin/app-a4-mi-id.jpg" width="260"></td>
</tr>
</table>

Incluye el ID de pulsera en grande con el familiar vinculado, **Copiar ID para familiar** (portapapeles y aviso), los permisos *Compartir ubicación en ruta* y *Compartir estado emocional*, **Estilo de fondo personal** y el botón **Llamar al 911** con degradado rojo.

#### Los 4 temas de fondo

<table>
<tr>
<th align="center">Calma Andina</th>
<th align="center">Atardecer Cálido</th>
<th align="center">Bosque Sereno</th>
<th align="center">Cielo Estelar</th>
</tr>
<tr>
<td><img src="img/kevin/app-a4-calma-andina.jpg" width="180"></td>
<td><img src="img/kevin/app-a4-atardecer-calido.jpg" width="180"></td>
<td><img src="img/kevin/app-a4-bosque-sereno.jpg" width="180"></td>
<td><img src="img/kevin/app-a4-cielo-estelar.jpg" width="180"></td>
</tr>
<tr>
<td align="center"><code>#F0FDF9 → #D9F5E9</code></td>
<td align="center"><code>#FFF7ED → #FCE6DE</code></td>
<td align="center"><code>#F2F8F3 → #E2EFE4</code></td>
<td align="center"><code>#EFF6FF → #DEE9F9</code></td>
</tr>
</table>

El fondo cambia **al instante** al tocar un círculo. El tema se guarda con `CambiarTemaVisual` en el servidor y, si no hay conexión, queda una copia local.

---

## 4. Frontend por capas

<details>
<summary><b>📂 Ver todos los archivos (apps/mobile-web/src)</b></summary>

```
domain/identity/
├── valueObjects.js        # ID RKY/FAM, rol, finalidades LOPDP, TEMAS_VISUALES (Object.freeze)
├── entities.js            # ConsentimientoLOPDP por finalidad + agregado VinculoFamiliar
├── events.js              # ConsentimientoActualizado/Revocado, TemaVisualActualizado, VinculoFamiliarCreado
└── factories.js           # Creación de personas y vínculos válidos

application/
├── ports/identityPorts.js # IdentityRepository, ConsentRepository, IdentityProvider, UnitOfWork, EventPublisher
└── identity/
    ├── registrarPersona.js
    ├── iniciarSesionDemo.js
    ├── vincularFamiliar.js       # Unidad de trabajo + eventos después del commit
    ├── gestionarConsentimiento.js
    └── cambiarTemaVisual.js

infrastructure/
├── acl/identityAcl.js            # carrier↔Portadora, caregiver↔Cuidadora, share_*↔finalidades
├── api/IdentityApiAdapter.js
├── api/RestIdentityUnitOfWork.js # Escrituras en buffer + compensación
├── api/DemoIdentityProvider.js   # Camila RKY-7429 y Mamá Elena FAM-3018 sin conexión
├── api/IdentityThemeAdapter.js   # Tema en servidor + copia local
├── events/identityEventBus.js
└── composition/identityComposition.js

presentation/
├── hooks/useIdentity.js
├── screens/auth/WelcomeScreen.jsx · LoginScreen.jsx · RegisterFlowScreen.jsx
├── screens/carrier/CarrierIdentityScreen.jsx
└── components/
    ├── atoms/      BotonDegradado · BotonClaro · InterruptorKayra · TramaOndas
    ├── molecules/  EncabezadoPasos
    ├── organisms/  WelcomeCarousel · FondoAcceso · CapsulaIlustracion · FondoTemaPersonal · SelectorTemaFondo
    └── templates/  AuthOnboardingTemplate
```
</details>

### Regla LOPDP en el dominio
`ConsentimientoLOPDP` maneja 5 finalidades (**ubicación, emoción, biometría, multimedia y escalamiento**) con 3 estados: `otorgado`, `revocado` y `no_otorgado`. **Nunca se infiere un permiso**: lo que no se otorgó de forma expresa queda en `no_otorgado`.

### ACL (traducción al contrato REST)
| Dominio (español) | REST (backend) |
|---|---|
| Portadora / Cuidadora | `carrier` / `caregiver` |
| ubicacion | `share_realtime_location` |
| biometria + emocion | `share_biometrics_and_kawsay` (`true` solo si ambas están otorgadas) |
| escalamiento | `emergency_ecu911_escalation` |

---

## 5. Backend de identidad

| Capa | Archivo | Responsabilidad |
|---|---|---|
| Dominio | `app/domain/identity/preferencias.py` | `TEMAS_VISUALES`, validación de ID (`RKY-0000`/`FAM-0000`) y de tema, `PreferenciaVisual` |
| Aplicación | `app/application/use_cases/identity_preferences_use_cases.py` | Puertos + `GestionarPreferenciasVisuales` y `ConsultarCirculoFamiliar` |
| Infraestructura | `app/infrastructure/persistence/identity_preferences_sqlite.py` | Tabla `identity_preferences` y adaptadores SQLite |
| Interfaz | `app/interfaces/api/identity_router.py` | Rutas `/identity` |

<p align="center"><img src="img/kevin/backend-docs-identity.jpg" width="720"></p>

### Rutas
| Método | Ruta | Descripción | Códigos |
|---|---|---|---|
| `GET` | `/identity/preferences/{id}` | Tema actual (por defecto "Calma Andina") | 200 · 404 · 422 |
| `PUT` | `/identity/preferences/{id}` | Guarda el tema. Acepta `tema` o `theme` | 200 · 404 · 422 |
| `GET` | `/identity/circle/{id}` | Portadora + familiar vinculado | 200 · 404 · 422 |

**Ejemplos**

```http
PUT /identity/preferences/RKY-7429
Content-Type: application/json

{ "tema": "Bosque Sereno" }
```
```json
{
  "unique_id": "RKY-7429",
  "theme": "Bosque Sereno",
  "tema": "Bosque Sereno",
  "available_themes": ["Calma Andina", "Atardecer Cálido", "Bosque Sereno", "Cielo Estelar"]
}
```

```http
GET /identity/circle/RKY-7429
```
```json
{
  "carrier_id": "RKY-7429",
  "caregiver_id": "FAM-3018",
  "carrier": { "unique_id": "RKY-7429", "full_name": "Camila" },
  "caregiver": { "unique_id": "FAM-3018", "full_name": "Mamá Elena", "relationship": "Madre" },
  "linked_carrier_ids": ["RKY-7429"]
}
```

### Correcciones en el backend
- **LOPDP:** sin un consentimiento registrado, `/sync/snapshot` devuelve todos los permisos en `false` (antes los daba por otorgados). `RegisterRequest` y el caso de uso de registro también dejan los permisos apagados si no llegan de forma expresa.
- **`POST /sync/care-requests`:** se restauró la llamada a `send_care_request`, incluido `note`. Un merge anterior la había dejado rota y respondía con error 500.

---

## 6. Integración final

Los compañeros dejaron sus routers listos con la nota *"el Integrante 1 lo registra en main.py"*. Ahora quedan registrados:

| Router | Prefijo | Dueño |
|---|---|---|
| `identity_router` | `/identity` | Kevin (Integrante 1) |
| `assistant_router` | `/assistant` | Erick (Okey KAYRA) |
| `safety_experience_router` | `/rikuy` | RIKUY · Safety |
| `geofence_router` | `/safety/geofences` | Geocercas |
| `support_router` | `/support/contacts` | Círculo de cuidado |

Además:
- **`lifespan`** arranca `vigilar_continuidad()` (watchdog RIKUY) y lo detiene al cerrar el servidor.
- **`database.py`** registra todas las tablas (`models`, `safety_experience_models`, `support_contacts_sqlite` e `identity_preferences_sqlite`) antes de `create_all`, sin depender del orden de los imports.

---

## 7. Decisiones de diseño

| # | Decisión | Motivo |
|---|---|---|
| 1 | Los interruptores LOPDP del registro (05) **empiezan apagados**, aunque el Figma los muestre encendidos | La LOPDP exige una decisión expresa |
| 2 | El campo del login es **ID de KAYRA** y no "Correo o teléfono" | El backend inicia sesión por ID |
| 3 | El **código institucional** se muestra, pero no se envía | El backend aún no lo recibe |
| 4 | **Pulsera y vibración simuladas** en 04/04B | No hay una pulsera física en la demo |
| 5 | La app **espera las fuentes** y la Bienvenida **vuelve a medir sus textos** a los 250 ms | Android cortaba la última palabra en la primera pantalla |
| 6 | El tema cambia **al instante** y se guarda en segundo plano | La pantalla no espera al servidor |
| 7 | `PUT /identity/preferences` acepta **`tema` y `theme`** | Mi adaptador envía `tema` y la ACL del asistente envía `theme` |

---

## 8. Pruebas

```bash
cd backend-python
python -m pytest -q
# 81 passed
```

| Archivo | Pruebas | Qué verifica |
|---|:---:|---|
| `tests/test_identity_api.py` | 9 | Tema por defecto, guardar con `tema` o `theme`, tema inválido (422), ID desconocido (404) o mal formado (422), círculo desde la portadora y desde la cuidadora, reglas del dominio |
| `tests/test_consentimiento_lopdp.py` | 2 | Snapshot sin registro y registro sin permisos: todo en `false` |

**Pruebas manuales en el celular (Expo Go):** registro completo, error de nombre vacío, prueba de vibración, login con las cuentas demo, cambio entre los 4 temas, copiar ID y cambio de vista de rol.

---

## 9. Cómo ejecutarlo

**Backend**
```bash
cd backend-python
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
# Documentación: http://localhost:8000/docs
```

**App**
```bash
cd apps/mobile-web
npm ci
npx expo start -c
```

**Recorrido sugerido**
1. **Comenzar ahora** → registro 03 → 04 → 04B → 05 → vista del rol.
2. **Ya tengo cuenta** → *Entrar como Camila* → pestaña **Mi ID** → probar los 4 temas.

> ⚠️ Usar `npm ci` (no `npm install`) para no modificar `package-lock.json`. **Nunca** agregar `kayra.db` a un commit.

---

## 10. Problemas encontrados y soluciones

| Problema | Solución |
|---|---|
| El carrusel se cortaba en Android (anchos en % dentro de un `ScrollView` horizontal) | Medidas fijas calculadas con `useWindowDimensions` |
| Android cortaba la última palabra en la Bienvenida | Esperar las fuentes y volver a medir los textos a los 250 ms |
| El emulador mostraba pantallas viejas | `npx expo start -c` y borrar los datos de Expo Go |
| Conflictos con el PR #19 (mismos archivos de login y registro) | Merge de `main` conservando la versión según Figma |
| `/sync/care-requests` respondía con error 500 | Se restauró la llamada al caso de uso |
| El snapshot daba los permisos por otorgados | Por defecto `false` (LOPDP) |
| VS Code activaba un `.venv` con un Python de otra computadora | `deactivate` y elegir el intérprete propio |

---

## 11. Historial de commits y PR

| PR | Contenido |
|---|---|
| #4, #7, #8, #9, #13 | Dominio, puertos, casos de uso, infraestructura, hook y Bienvenida 01/01B/01C |
| #20 | Login 02 y registro 03–05, conflictos con el #19 resueltos y corrección de textos en Android |
| Final | A4 Mi ID y privacidad, backend `/identity`, corrección LOPDP, arreglo de `care-requests`, integración de routers y este README |

Todo el trabajo se hizo en **commits pequeños, cada uno con su push**, en la rama `features_kevin`. Erick (`empulamarin11`) revisó y fusionó cada PR.

---

<p align="center"><i>KAYRA · Cuidar sin vigilar 💚</i></p>

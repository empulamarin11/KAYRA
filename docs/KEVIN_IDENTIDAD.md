# Integrante 1 · Identidad, Onboarding, Temas e Integración final

**Responsable:** Kevin Amaguaña (`Kevin13201j`) · Rama de trabajo: `features_kevin`
**Proyecto:** KAYRA · app Expo/React Native (`apps/mobile-web`) + backend FastAPI (`backend-python`)
**Arquitectura:** Hexagonal + DDD, JavaScript puro (`.js`/`.jsx`) con imports relativos, y Python en el backend.

---

## 1. Alcance asignado

| Área | Pantallas de Figma | Estado |
|---|---|---|
| Bienvenida | 01 · 01B · 01C (carrusel de 3 tarjetas) | ✅ |
| Acceso | 02 · Iniciar sesión | ✅ |
| Registro | 03 Perfil y respaldo · 04/04B Vincular pulsera · 05 Tu privacidad | ✅ |
| Mi ID | A4 Mi ID y privacidad + variantes Atardecer Cálido, Bosque Sereno y Cielo Estelar | ✅ |
| Backend de identidad | `/identity/preferences`, `/identity/circle`, consentimiento LOPDP | ✅ |
| Integración final | Registro de routers, tablas y watchdog en `main.py` y `database.py` | ✅ |

---

## 2. Frontend (`apps/mobile-web/src`)

### 2.1 Dominio · `domain/identity/`
- `valueObjects.js`: objetos de valor congelados (`Object.freeze`): ID de vínculo (`RKY-0000` / `FAM-0000`), rol, finalidades LOPDP y `TEMAS_VISUALES`.
- `entities.js`: entidad `ConsentimientoLOPDP` por finalidad (ubicación, emoción, biometría, multimedia, escalamiento), con estados `otorgado`, `revocado` y `no_otorgado`. **Nunca se infiere un permiso.** Agregado `VinculoFamiliar` con `crear()` y `extraerEventos()`.
- `events.js`: `ConsentimientoActualizado`, `ConsentimientoRevocado`, `TemaVisualActualizado` y `VinculoFamiliarCreado`.
- `factories.js`: creación de personas y vínculos válidos.

### 2.2 Aplicación · `application/`
- Puertos (`ports/identityPorts.js`): `IdentityRepositoryPort`, `ConsentRepositoryPort`, `IdentityProviderPort`, `UnitOfWorkPort` e `IdentityEventPublisherPort`.
- Casos de uso (`identity/`): `RegistrarPersona`, `IniciarSesionDemo`, `VincularFamiliar` (unidad de trabajo, con los eventos publicados después del commit), `GestionarConsentimiento` y `CambiarTemaVisual`.

### 2.3 Infraestructura · `infrastructure/`
- `acl/identityAcl.js`: capa anticorrupción entre el lenguaje del dominio y el contrato REST (`carrier` ↔ Portadora, `caregiver` ↔ Cuidadora, `share_*` ↔ finalidades LOPDP).
- `api/IdentityApiAdapter.js`, `api/RestIdentityUnitOfWork.js` (escrituras en buffer con compensación), `api/DemoIdentityProvider.js` (respaldo sin conexión con Camila RKY-7429 y Mamá Elena FAM-3018) y `api/IdentityThemeAdapter.js` (tema con copia local si el servidor no responde).
- `events/identityEventBus.js` y `composition/identityComposition.js`.

### 2.4 Presentación · `presentation/`
- Hook `hooks/useIdentity.js`: es la única entrada de las pantallas a los casos de uso (pantalla → hook → caso de uso → adaptador).
- Pantallas:
  - `screens/auth/WelcomeScreen.jsx`: 01/01B/01C.
  - `screens/auth/LoginScreen.jsx`: 02, con las validaciones de `validacionesAcceso.js` (de Jordan) y el acceso rápido demo.
  - `screens/auth/RegisterFlowScreen.jsx`: registro en 3 pasos 03 → 04/04B → 05.
  - `screens/carrier/CarrierIdentityScreen.jsx`: A4 Mi ID y privacidad, con cambio de tema.
- Componentes reutilizables:
  - Átomos: `BotonDegradado`, `BotonClaro`, `InterruptorKayra`, `TramaOndas`.
  - Moléculas: `EncabezadoPasos`.
  - Organismos: `WelcomeCarousel`, `FondoAcceso`, `CapsulaIlustracion`, `FondoTemaPersonal`, `SelectorTemaFondo`.
  - Plantillas: `AuthOnboardingTemplate`.
- Assets: `assets/onboarding/` (3 ilustraciones de bienvenida exportadas a 2x y la atmósfera de amanecer).

---

## 3. Backend (`backend-python/app`)

| Capa | Archivo | Qué hace |
|---|---|---|
| Dominio | `domain/identity/preferencias.py` | `TEMAS_VISUALES`, validación del ID y del tema, `PreferenciaVisual` |
| Aplicación | `application/use_cases/identity_preferences_use_cases.py` | Puertos y casos de uso `GestionarPreferenciasVisuales` y `ConsultarCirculoFamiliar` |
| Infraestructura | `infrastructure/persistence/identity_preferences_sqlite.py` | Tabla `identity_preferences` y adaptadores SQLite |
| Interfaz | `interfaces/api/identity_router.py` | Rutas REST `/identity` |

### Rutas nuevas
| Método | Ruta | Respuesta |
|---|---|---|
| GET | `/identity/preferences/{id}` | `{unique_id, theme, tema, available_themes}`. Por defecto devuelve "Calma Andina" |
| PUT | `/identity/preferences/{id}` | Acepta `{"tema": …}` o `{"theme": …}`. Responde 422 si el tema no es válido y 404 si el ID no existe |
| GET | `/identity/circle/{id}` | `{carrier_id, caregiver_id, carrier, caregiver, linked_carrier_ids}` |

### Correcciones
- **LOPDP:** sin un consentimiento registrado, `/sync/snapshot` devuelve todos los permisos en `false`. Antes los daba por otorgados. El registro también deja los permisos apagados si no llegan de forma expresa.
- **`/sync/care-requests`:** se restauró la llamada a `send_care_request`, que un merge anterior había dejado rota (error 500).

### Integración final
- `main.py` registra `identity_router`, `assistant_router` (Okey KAYRA), `safety_experience_router` (RIKUY), `geofence_router` y `support_router` (círculo de cuidado). También arranca y detiene el watchdog `vigilar_continuidad` en el `lifespan`.
- `database.py` registra todas las tablas antes de `create_all`, sin depender del orden de los imports.

---

## 4. Decisiones de diseño

1. Los interruptores LOPDP del registro (pantalla 05) **empiezan apagados**, aunque el Figma los muestre encendidos, porque la ley exige una decisión expresa. "Control revocable" es un aviso fijo.
2. El campo de acceso de la pantalla 02 es el **ID de KAYRA** y no "Correo o teléfono", porque el backend inicia sesión por ID.
3. El **código institucional** de la pantalla 03 se muestra, pero todavía no se envía: el backend aún no lo recibe.
4. La **pulsera y la prueba de vibración** (04/04B) son simuladas.
5. **Android y fuentes:** la raíz espera a que carguen Inter y Plus Jakarta, y la Bienvenida vuelve a medir sus textos 250 ms después de montarse para que Android no corte la última palabra.

---

## 5. Cómo probarlo

**Backend** (dentro de `backend-python`):
```bash
python -m pip install -r requirements.txt
python -m pytest -q            # 81 pruebas
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```
La documentación queda en `http://localhost:8000/docs`.

**App** (dentro de `apps/mobile-web`):
```bash
npm ci
npx expo start -c
```
Recorrido sugerido:
1. Bienvenida → "Comenzar ahora" → registro de 3 pasos.
2. Login con "Entrar como Camila" → pestaña **Mi ID** → cambiar entre los 4 temas.

> No usar `npm install`, para no modificar `package-lock.json`. Nunca agregar `kayra.db` a un commit.

---

## 6. Pull requests
- PR #4, #7, #8, #9 y #13: dominio, aplicación, infraestructura, hook y Bienvenida.
- PR #20: login 02 y registro 03–05, con los conflictos con el PR #19 resueltos.
- PR final: pantalla A4, backend de identidad, corrección LOPDP e integración de routers.

# Arquitectura DDD de KAYRA

## Propósito y límites

KAYRA se organiza en cinco Contextos Delimitados, con un Lenguaje Ubicuo compartido por `apps/mobile-web/src/domain/` (JavaScript) y `backend-python/app/domain/` (Python). Los contextos son límites de modelo y propiedad de datos; los nombres de transporte JSON existentes se conservan en la API mediante ACL para no romper FastAPI.

## Glosario oficial del Lenguaje Ubicuo

| Término | Definición y reglas | Contexto |
|---|---|---|
| **Portadora** | Persona que porta la cápsula/pulsera Rikuy y controla su consentimiento. Identificador `RKY-XXXX`. | identity |
| **Cuidadora** | Persona de confianza vinculada a la Portadora. Identificador `FAM-XXXX`. | identity |
| **IdentificadorVinculo** | Identidad validada de Portadora o Cuidadora (`RKY-` / `FAM-` + cuatro dígitos). | identity |
| **VinculoFamiliar** | Agregado que relaciona Portadora, Cuidadora y ConsentimientoLOPDP; protege el acceso compartido. | identity |
| **ConsentimientoLOPDP** | Autorización revocable, activa y por finalidad para compartir ubicación y/o emoción conforme a la LOPDP de Ecuador. | identity |
| **TemaVisual** | Preferencia de presentación: Calma Andina, Atardecer Cálido, Bosque Sereno o Cielo Estelar. | identity |
| **CapsulaIoT** | Raíz del agregado Rikuy que recibe telemetría y valida los latidos de continuidad. | safety / Rikuy |
| **CoordenadaGPS** | Latitud, longitud y etiqueta opcional validadas por rango geográfico. | safety / Rikuy |
| **TelemetriaBiometrica** | Lectura validada de pulso, SpO₂, batería y CoordenadaGPS con instante de registro. | safety / Rikuy |
| **Geocerca** | Zona con centro, radio y nivel de riesgo usada para evaluar el desplazamiento. | safety / Rikuy |
| **WatchdogContinuidad** | Regla de supervisión del latido. El umbral inicial del producto es 60 segundos; superarlo activa alerta y las políticas de respaldo aplicables. | safety / Rikuy |
| **ModoSilencioso** | Modo discreto de presentación/interacción. No desactiva la continuidad ni las alertas de seguridad. | safety / Rikuy |
| **CirculoCuidado** | Conjunto de Cuidadoras autorizadas dentro del consentimiento vigente de la Portadora. | safety / Rikuy |
| **NotaVoz** | Mensaje de audio con identidad, referencia multimedia y duración. | communication |
| **VideoCorto** | Mensaje de video de duración acotada (máximo 60 segundos en las fábricas actuales). | communication |
| **TranscripcionAccesible** | Texto asociado a voz o video, con idioma y descripción útil para tecnologías de asistencia. | communication |
| **GestoAfectivo** | Señal no verbal del catálogo cerrado `ABRAZO`, `BESO` o `TOQUE_CALMA`. | communication |
| **SolicitudCuidado** | Solicitud de acompañamiento o contacto iniciada por una Portadora y atendida por una Cuidadora. | communication |
| **PerfilBienestar** | Raíz que administra puntos de calma, racha, línea base personal y recompensas. | wellness / Kawsay |
| **LineaBase7Dias** | Resumen personal que requiere siete muestras y permite observar cambios, no diagnosticar. | wellness / Kawsay |
| **EstadoEmocional** | Check-in expresado por la Portadora (`Tranquila`, `Con energía`, `Cansada`, `Quiero hablar`). | wellness / Kawsay |
| **RutinaRespiracion** | Ejercicio guiado de respiración que puede completar y premiar el PerfilBienestar. | wellness / Kawsay |
| **CofreSemanal** | Recompensa desbloqueable al alcanzar la meta semanal de puntos de calma. | wellness / Kawsay |
| **InsigniaCalma** | Reconocimiento no punitivo de una actividad de bienestar. | wellness / Kawsay |
| **CuponBienestar** | Recompensa canjeable por puntos de calma disponibles. | wellness / Kawsay |
| **AsistenteOkeyKayra** | Servicio de accesibilidad que interpreta intenciones permitidas y solicita acciones a los contextos propietarios. | assistant |
| **ComandoAccesible** | Intención reconocida y parámetros validados, independiente del canal de entrada. | assistant |

### Términos heredados y compatibilidad

La API y el modelo persistente actuales aún exponen nombres históricos (`Carrier`, `Caregiver`, `GeoCoordinate`, `GamificationProfile`, entre otros) y campos JSON en inglés. Son vocabulario de transporte/compatibilidad, no nombres para código nuevo de dominio. Los endpoints y esquemas FastAPI se mantienen mientras se migra cada adaptador al vocabulario español.

## Clasificación de subdominios

- **Core:** `safety / Rikuy`, `communication` y `wellness / Kawsay`. Son las capacidades diferenciadoras de seguridad, cuidado afectivo y bienestar.
- **Soporte:** `identity` (vínculos y consentimiento) y `assistant` (accesibilidad transversal, con nombre de producto AsistenteOkeyKayra).
- **Genérico:** autenticación/proveedores externos, almacenamiento, conectividad, WebSocket, sistema operativo móvil, Expo y firmware/sensores. Se integran mediante adaptadores, no se modelan como un sexto contexto de dominio.

## Mapa de Contextos (Context Map)

```text
                  ┌────────────────────────┐
                  │ identity (Soporte)     │
                  │ vínculo + consentimiento│
                  └───────────┬────────────┘
                              │ publica autorización por finalidad
                              ▼
┌──────────────────────┐  Published Language   ┌──────────────────────┐
│ safety / Rikuy (Core)│ ────────────────────► │ communication (Core) │
│ cápsula/telemetría   │ ◄──────────────────── │ solicitud/gesto      │
└───────────┬──────────┘   eventos de dominio   └──────────┬───────────┘
            │ Customer-Supplier                            │ Customer-Supplier
            └───────────────────┬───────────────────────────┘
                                ▼
                     ┌────────────────────────┐
                     │ assistant (Soporte)    │
                     │ Okey Kayra / accesibilidad│
                     └────────────────────────┘

             wellness / Kawsay (Core) publica eventos
              de calma hacia el PerfilBienestar y assistant
```

- **Customer-Supplier:** AsistenteOkeyKayra (cliente) consume capacidades y resultados de `safety / Rikuy` y `communication` (proveedores). El asistente no modifica sus invariantes ni accede directamente a sus repositorios; orquesta casos de uso públicos.
- **Published Language:** eventos de dominio y mensajes WebSocket tienen nombres/versionado estables. Telemetría y eventos de seguridad se serializan a un contrato publicado, documentado por el backend y consumido por `KayraWebSocketClient`; el formato externo se traduce a términos de dominio en el adaptador.
- **Anti-Corruption Layer (ACL):** el adaptador de `safety` traduce tramas del ESP32-C3, MAX30102, MPU-6050 y coordenadas a TelemetriaBiometrica/CoordenadaGPS. Otra ACL convierte los contratos históricos FastAPI/JSON a agregados de dominio. En mobile-web no se acopla el dominio a APIs de sensores Expo; un adaptador de plataforma debe traducir cualquier sensor Expo antes de entrar al dominio.
- **Consentimiento:** identity es autoridad para el consentimiento. Ningún consumidor puede compartir ubicación o emoción sin que el VinculoFamiliar compruebe permiso vigente por finalidad.
- **Eventos principales:** `VinculoFamiliarCreado`, `AlertaWatchdogActivada`, `GestoAfectivoEnviado`, `MensajeMultimodalCompartido`, `RutinaCalmaCompletada` y `CuponBienestarCanjeado`.

## Diseño táctico y contratos

- Los Value Objects JavaScript se crean mediante fábricas validadas y se congelan; en Python son `dataclass(frozen=True)` o enums validados.
- Las entidades tienen identidad y ciclo de vida; las raíces de agregado son `VinculoFamiliar`, `CapsulaIoT` y `PerfilBienestar`.
- Los servicios de dominio puros (`EvaluadorWatchdog`, `CalculadorCalma`, `AsistenteOkeyKayra`) no acceden a red, almacenamiento ni UI.
- Cada contexto define contratos de repositorio en `domain/<contexto>/repositories.js` y casos de uso en `application/<contexto>/`. Adaptadores de API y almacenamiento residen en `infrastructure/`.
- El backend mantiene los endpoints FastAPI existentes y sus puertos de aplicación; el modelo táctico español se introduce como núcleo aditivo detrás de ACL y se conecta gradualmente.

## Estado de implementación del contexto `assistant`

### Catálogo actual de comandos permitidos por rol

El agregado `AsistenteOkeyKayra` valida el catálogo cerrado por rol tanto en Python (`backend-python/app/domain/assistant/lenguaje.py`) como en JavaScript (`apps/mobile-web/src/domain/assistant/valueObjects.js`):

| Rol | Comandos permitidos |
|---|---|
| **Portadora** | `VOLVER_A_CASA`, `NECESITO_CALMA`, `AVISAR_CIRCULO`, `MODO_SILENCIOSO`, `ENVIAR_ABRAZO` |
| **Cuidadora** | `VER_UBICACION`, `ENVIAR_ABRAZO`, `REVISAR_SOLICITUDES`, `SOLICITAR_LLAMADA` |

`ENVIAR_ABRAZO` está permitido explícitamente para **Portadora y Cuidadora**. Cualquier intención fuera del catálogo devuelve `comando_desconocido`; un comando existente asignado al otro rol devuelve `rol_sin_permiso`.

### Contrato honesto de entrega en el cliente

`apps/mobile-web/src/infrastructure/api/AssistantApiAdapter.js` distingue la entrega real de la confirmación local para `interpretarComando`, `registrarAvisoRapido` y la actividad persistida en `assistant:last-carrier-activity`:

- **HTTP 2xx:** `origen: 'remoto'`, `confirmadoPorServidor: true`, `estado: 'registrado'`.
- **Fallo de red, timeout, HTTP 5xx o HTTP 404/405/408:** respaldo local con `origen: 'local_pendiente'`, `confirmadoPorServidor: false`, `estado: 'pendiente_sincronizacion'`. Si ni la cola local (`offlineQueue`) puede conservar el aviso, se informa `estado: 'no_registrado'`.
- **HTTP 403/422:** se respeta el rechazo del servidor y no se disfraza como éxito local.

La presentación (`useAssistantExperience` y `AsistenteOkeyKayraScreen`) expone `origen`, `confirmadoPorServidor` y el estado de entrega: con `local_pendiente` muestra `Guardado en este dispositivo` y `Pendiente de sincronizar con el servidor. Aún no se ha enviado a <destinatario>.`; solo con `remoto` (2xx) muestra `Aviso enviado` / confirmación de abrazo. En B1, la tarjeta de último aviso etiqueta el registro local como `Registro local de este dispositivo`.

### Integración en runtime pendiente

- El router `/assistant` (`backend-python/app/interfaces/api/assistant_router.py`) y sus adaptadores en memoria de auditoría/registro de avisos están implementados y cubiertos por pruebas aisladas, pero **no están registrados en `backend-python/app/main.py`** ni tienen persistencia en SQLite.
- `main.py` registra actualmente `auth`, `telemetry`, `sync`, `wellness`, `gamification` y `ws`. El registro de `/assistant` requiere un PR coordinado con integración (y persistencia de los adaptadores) para no romper los archivos base congelados del equipo.
- Mientras no se registre esa ruta, el cliente recibe HTTP 404 y debe permanecer en estado local honesto (`local_pendiente` / `pendiente_sincronizacion`); no hay entrega entre dispositivos distintos.

### Alcance explícito

- **Sin SMS externo real:** el aviso rápido solo registra la intención en el círculo/cola local; no existe integración con operadora, SMS, WhatsApp ni llamadas telefónicas reales.
- **Dictado web-only:** `SpeechRecognition` / `webkitSpeechRecognition` funciona solo en navegadores web compatibles (Chrome/Edge); en nativo o sin soporte cae a dictado por teclado con auto-envío tras `1.6 s` de silencio.
- **Lectura por accesibilidad:** `Leer en voz alta` usa `AccessibilityInfo.announceForAccessibility` (lector de pantalla del sistema), no un motor TTS de audio independiente.
- **Sin notas de voz ni video en el asistente:** los conceptos `NotaVoz`/`VideoCorto` pertenecen al contexto `communication`; Okey KAYRA no graba audio ni video.

## Paralelismo del equipo (5 integrantes)

1. **Identity:** Portadora, Cuidadora, vinculación y ConsentimientoLOPDP.
2. **Safety / Rikuy:** CapsulaIoT, telemetría, geocercas, watchdog y simulador.
3. **Communication:** SolicitudCuidado, NotaVoz, VideoCorto, transcripción y gestos.
4. **Wellness / Kawsay:** perfil, línea base, respiración y recompensas.
5. **Assistant + integración:** accesibilidad, WebSocket/Published Language y ACL.

Los contratos de dominio, casos de uso, fachada `kayraStoreActions` y componentes existentes se consumen desde cada módulo. El store es propiedad de integración; las ramas de cada integrante deben añadir adaptadores o casos de uso, no modificar internamente el store ni crear barriles `index.js` compartidos.

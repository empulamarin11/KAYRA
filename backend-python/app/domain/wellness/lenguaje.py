"""Modelo táctico en Lenguaje Ubicuo del contexto wellness / Kawsay."""
from dataclasses import dataclass, field
from datetime import datetime, timezone
from types import MappingProxyType


@dataclass(frozen=True)
class EstadoEmocional:
    valor: str

    def __post_init__(self) -> None:
        if self.valor not in {"Tranquila", "Con energía", "Cansada", "Quiero hablar"}:
            raise ValueError("EstadoEmocional no reconocido.")


@dataclass(frozen=True)
class LineaBase7Dias:
    muestras: tuple[dict, ...]
    sueno_promedio: float
    pulso_promedio: float
    similitud: float

    def __post_init__(self) -> None:
        if len(self.muestras) != 7 or not 0 <= self.similitud <= 1:
            raise ValueError("LineaBase7Dias requiere siete muestras y similitud entre cero y uno.")
        object.__setattr__(self, "muestras", tuple(MappingProxyType(dict(muestra)) for muestra in self.muestras))


@dataclass(frozen=True)
class InsigniaCalma:
    identificador: str
    nombre: str
    descripcion: str = ""
    desbloqueada: bool = False


@dataclass
class RutinaRespiracion:
    identificador: str
    nombre: str = "Inhala 4 · Exhala 6"
    completada: bool = False


@dataclass
class CofreSemanal:
    identificador: str
    meta_puntos: int = 300
    desbloqueado: bool = False
    abierto: bool = False

    def actualizar_desbloqueo(self, puntos_calma: int) -> bool:
        self.desbloqueado = self.desbloqueado or puntos_calma >= self.meta_puntos
        return self.desbloqueado


@dataclass
class CuponBienestar:
    identificador: str
    descripcion: str
    costo_puntos: int
    canjeado: bool = False

    def canjear(self, puntos: int) -> int:
        if self.canjeado or puntos < self.costo_puntos:
            raise ValueError("CuponBienestar no disponible para canje.")
        self.canjeado = True
        return puntos - self.costo_puntos


@dataclass
class PerfilBienestar:
    """Raíz que administra Puntos de Calma, racha y recompensas."""
    portadora_id: str
    puntos_calma: int = 0
    racha: int = 0
    cofre: CofreSemanal = field(default_factory=lambda: CofreSemanal("cofre-semanal"))
    cupones: list[CuponBienestar] = field(default_factory=list)
    actualizado_en: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    ultimo_dia_calma: str | None = None

    def registrar_dia_calma(self, dia: str | None = None) -> int:
        from datetime import date

        fecha = date.fromisoformat(dia) if dia else datetime.now(timezone.utc).date()
        anterior = date.fromisoformat(self.ultimo_dia_calma) if self.ultimo_dia_calma else None
        self.racha = self.racha + 1 if anterior and (fecha - anterior).days == 1 else (self.racha if anterior == fecha else 1)
        self.ultimo_dia_calma = fecha.isoformat()
        return self.racha

    def sumar_puntos_calma(self, puntos: int) -> None:
        if puntos < 0:
            raise ValueError("Los Puntos de Calma solo pueden incrementarse.")
        self.puntos_calma += puntos
        self.cofre.actualizar_desbloqueo(self.puntos_calma)
        self.actualizado_en = datetime.now(timezone.utc)

    def canjear_cupon(self, identificador: str) -> None:
        cupon = next((item for item in self.cupones if item.identificador == identificador), None)
        if cupon is None:
            raise ValueError("CuponBienestar inexistente.")
        self.puntos_calma = cupon.canjear(self.puntos_calma)


def crear_estado_emocional(valor: str) -> EstadoEmocional:
    return EstadoEmocional(valor)


def crear_linea_base_7_dias(muestras: tuple[dict, ...], sueno_promedio: float, pulso_promedio: float, similitud: float) -> LineaBase7Dias:
    return LineaBase7Dias(tuple(muestras), sueno_promedio, pulso_promedio, similitud)


def crear_insignia_calma(identificador: str, nombre: str, descripcion: str = "") -> InsigniaCalma:
    if not identificador or not nombre:
        raise ValueError("InsigniaCalma requiere identidad y nombre.")
    return InsigniaCalma(identificador, nombre, descripcion)


def crear_perfil_bienestar(portadora_id: str) -> PerfilBienestar:
    if not portadora_id:
        raise ValueError("PerfilBienestar requiere identidad de Portadora.")
    return PerfilBienestar(portadora_id)


def crear_cupon_bienestar(identificador: str, descripcion: str, costo_puntos: int) -> CuponBienestar:
    if not identificador or costo_puntos <= 0:
        raise ValueError("CuponBienestar requiere identidad y costo positivo.")
    return CuponBienestar(identificador, descripcion, costo_puntos)


def crear_rutina_respiracion(identificador: str, nombre: str = "Inhala 4 · Exhala 6") -> RutinaRespiracion:
    if not identificador:
        raise ValueError("RutinaRespiracion requiere identidad.")
    return RutinaRespiracion(identificador, nombre)


def crear_cofre_semanal(identificador: str, meta_puntos: int = 300) -> CofreSemanal:
    if not identificador or meta_puntos <= 0:
        raise ValueError("CofreSemanal requiere identidad y meta positiva.")
    return CofreSemanal(identificador, meta_puntos)

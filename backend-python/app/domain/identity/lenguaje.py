"""Modelo táctico en Lenguaje Ubicuo del contexto identity."""
from dataclasses import dataclass, field
from datetime import datetime, timezone
import re


@dataclass(frozen=True)
class IdentificadorVinculo:
    valor: str

    def __post_init__(self) -> None:
        valor = self.valor.strip().upper()
        if not re.fullmatch(r"(?:RKY|FAM)-\d{4}", valor):
            raise ValueError("IdentificadorVinculo debe cumplir RKY-XXXX o FAM-XXXX.")
        object.__setattr__(self, "valor", valor)


@dataclass(frozen=True)
class TemaVisual:
    nombre: str

    def __post_init__(self) -> None:
        if self.nombre not in {"Calma Andina", "Atardecer Cálido", "Bosque Sereno", "Cielo Estelar"}:
            raise ValueError("TemaVisual no reconocido.")


@dataclass
class ConsentimientoLOPDP:
    identificador: str
    comparte_ubicacion: bool
    comparte_emocion: bool
    activo: bool = True
    revocado_en: datetime | None = None

    def permite_compartir(self, dato: str) -> bool:
        return self.activo and ((dato == "ubicacion" and self.comparte_ubicacion) or (dato == "emocion" and self.comparte_emocion))

    def revocar(self) -> None:
        self.activo = False
        self.revocado_en = datetime.now(timezone.utc)


@dataclass(frozen=True)
class Portadora:
    identificador: IdentificadorVinculo
    nombre: str
    tema_visual: TemaVisual = field(default_factory=lambda: TemaVisual("Calma Andina"))


@dataclass(frozen=True)
class Cuidadora:
    identificador: IdentificadorVinculo
    nombre: str
    relacion: str


@dataclass
class VinculoFamiliar:
    """Raíz que impide compartir datos si no hay consentimiento activo por finalidad."""
    identificador: IdentificadorVinculo
    portadora: Portadora
    cuidadora: Cuidadora
    consentimiento: ConsentimientoLOPDP
    creado_en: datetime = field(default_factory=lambda: datetime.now(timezone.utc))

    def compartir(self, dato: str, valor: object) -> tuple[IdentificadorVinculo, str, object]:
        if not self.consentimiento.permite_compartir(dato):
            raise PermissionError(f"ConsentimientoLOPDP inactivo para compartir {dato}.")
        return self.cuidadora.identificador, dato, valor


def crear_portadora(identificador: str, nombre: str, tema_visual: str = "Calma Andina") -> Portadora:
    if not nombre.strip():
        raise ValueError("Portadora requiere nombre.")
    return Portadora(IdentificadorVinculo(identificador), nombre.strip(), TemaVisual(tema_visual))


def crear_cuidadora(identificador: str, nombre: str, relacion: str) -> Cuidadora:
    if not nombre.strip():
        raise ValueError("Cuidadora requiere nombre.")
    return Cuidadora(IdentificadorVinculo(identificador), nombre.strip(), relacion)


def crear_vinculo_familiar(identificador: str, portadora: Portadora, cuidadora: Cuidadora, consentimiento: ConsentimientoLOPDP) -> VinculoFamiliar:
    if not consentimiento.activo:
        raise ValueError("VinculoFamiliar requiere ConsentimientoLOPDP activo.")
    return VinculoFamiliar(IdentificadorVinculo(identificador), portadora, cuidadora, consentimiento)

"""Esquemas Pydantic del adaptador HTTP; los nombres ingleses conservan compatibilidad."""

# Esta capa valida la forma del JSON; la ACL, no Pydantic, aplica traducción semántica al dominio.
from pydantic import BaseModel, Field


class AssistantCommandRequest(BaseModel):
    """Entrada HTTP que conserva role/unique_id y los IDs de los contratos actuales."""

    role: str | None = None
    rol: str | None = None
    unique_id: str | None = None
    carrier_id: str | None = None
    caregiver_id: str | None = None
    intencion: str
    parametros: dict[str, object] = Field(default_factory=dict)


class AssistantQuickAlertRequest(BaseModel):
    """Entrada HTTP de aviso que reutiliza carrier_id/caregiver_id/message."""

    carrier_id: str
    caregiver_id: str | None = None
    message: str = Field(min_length=1, max_length=500)

"""Pruebas del dominio y del adaptador HTTP aislado del Asistente Okey Kayra."""

# La aplicación FastAPI de prueba incluye solo el router y no inicializa SQLAlchemy ni kayra.db.
from dataclasses import FrozenInstanceError

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.domain.assistant.lenguaje import (
    AsistenteOkeyKayra,
    ComandoAccesibleInterpretado,
    ComandoRechazado,
    IntencionAsistente,
    ParametroComando,
    PasoGuiaAccesible,
    RespuestaAccesible,
    RolAsistente,
)
from app.interfaces.api.assistant_router import router as assistant_router


@pytest.fixture
def cliente_http() -> TestClient:
    """Compone en memoria solo el router assistant, sin main.py ni base de datos."""
    aplicacion_prueba = FastAPI()
    aplicacion_prueba.include_router(assistant_router)
    return TestClient(aplicacion_prueba)


def test_value_objects_son_inmutables_y_validan_sus_invariantes() -> None:
    """Comprueba la inmutabilidad de VOs y las validaciones de los pasos accesibles."""
    parametro = ParametroComando("destino", {"zona": "casa"})
    intencion = IntencionAsistente(" volver_a_casa ", (parametro,))
    respuesta = RespuestaAccesible("Acción reconocida.", True, "VOLVER_A_CASA")
    paso = PasoGuiaAccesible(1, "Inicio", "Escucha la instrucción.")

    assert intencion.nombre == "VOLVER_A_CASA"
    assert parametro.valor == (("zona", "casa"),)
    assert respuesta.reconocida is True
    assert paso.numero == 1
    with pytest.raises(FrozenInstanceError):
        parametro.nombre = "otro"
    with pytest.raises(ValueError):
        PasoGuiaAccesible(0, "", "")


def test_dominio_acepta_comandos_validos_de_portadora_y_cuidadora() -> None:
    """Verifica que cada rol interpreta los comandos cerrados que tiene permitidos."""
    casos = (
        (RolAsistente.PORTADORA, "VOLVER_A_CASA"),
        (RolAsistente.PORTADORA, "NECESITO_CALMA"),
        (RolAsistente.PORTADORA, "AVISAR_CIRCULO"),
        (RolAsistente.PORTADORA, "MODO_SILENCIOSO"),
        (RolAsistente.PORTADORA, "ENVIAR_ABRAZO"),
        (RolAsistente.PORTADORA, "ENVIAR_BESO"),
        (RolAsistente.CUIDADORA, "VER_UBICACION"),
        (RolAsistente.CUIDADORA, "ENVIAR_ABRAZO"),
        (RolAsistente.CUIDADORA, "ENVIAR_BESO"),
        (RolAsistente.CUIDADORA, "REVISAR_SOLICITUDES"),
        (RolAsistente.CUIDADORA, "SOLICITAR_LLAMADA"),
    )
    for rol, nombre in casos:
        evento, respuesta = AsistenteOkeyKayra(rol).interpretar(IntencionAsistente(nombre))
        assert isinstance(evento, ComandoAccesibleInterpretado)
        assert respuesta.reconocida is True
        assert respuesta.accion == nombre


def test_dominio_rechaza_comandos_desconocidos_y_roles_sin_permiso() -> None:
    """Asegura que el agregado distinga comando desconocido de permiso denegado."""
    agregado = AsistenteOkeyKayra(RolAsistente.PORTADORA)
    evento_desconocido, respuesta_desconocida = agregado.interpretar(
        IntencionAsistente("COMANDO_ALEATORIO")
    )
    evento_sin_permiso, respuesta_sin_permiso = agregado.interpretar(
        IntencionAsistente("VER_UBICACION")
    )

    assert isinstance(evento_desconocido, ComandoRechazado)
    assert evento_desconocido.motivo == "comando_desconocido"
    assert respuesta_desconocida.reconocida is False
    assert isinstance(evento_sin_permiso, ComandoRechazado)
    assert evento_sin_permiso.motivo == "rol_sin_permiso"
    assert respuesta_sin_permiso.reconocida is False
    assert not hasattr(evento_sin_permiso, "unique_id")
    assert not hasattr(evento_sin_permiso, "parametros")


def test_guia_de_dominio_contiene_pasos_para_ambos_roles() -> None:
    """Comprueba que cada guía devuelve Value Objects numerados en orden."""
    guia_portadora = AsistenteOkeyKayra.obtener_guia(RolAsistente.PORTADORA)
    guia_cuidadora = AsistenteOkeyKayra.obtener_guia(RolAsistente.CUIDADORA)

    assert [paso.numero for paso in guia_portadora] == [1, 2, 3]
    assert [paso.numero for paso in guia_cuidadora] == [1, 2, 3]
    assert all(isinstance(paso, PasoGuiaAccesible) for paso in guia_portadora + guia_cuidadora)


def test_http_interpreta_comandos_validos_de_ambos_roles(cliente_http: TestClient) -> None:
    """Verifica transporte inglés heredado y traducción a roles españoles de dominio."""
    respuesta_portadora = cliente_http.post(
        "/assistant/commands",
        json={"role": "carrier", "unique_id": "RKY-7429", "intencion": "VOLVER_A_CASA"},
    )
    respuesta_cuidadora = cliente_http.post(
        "/assistant/commands",
        json={"role": "caregiver", "unique_id": "FAM-3018", "intencion": "ENVIAR_ABRAZO"},
    )

    assert respuesta_portadora.status_code == 200
    assert respuesta_portadora.json()["recognized"] is True
    assert respuesta_portadora.json()["role"] == "carrier"
    assert respuesta_portadora.json()["unique_id"] == "RKY-7429"
    assert respuesta_cuidadora.status_code == 200
    assert respuesta_cuidadora.json()["recognized"] is True
    assert respuesta_cuidadora.json()["role"] == "caregiver"


def test_http_rechaza_comando_invalido_y_rol_sin_permiso(cliente_http: TestClient) -> None:
    """Comprueba que las reglas de dominio se traducen a estados HTTP adecuados."""
    comando_invalido = cliente_http.post(
        "/assistant/commands",
        json={"role": "carrier", "unique_id": "RKY-7429", "intencion": "OTRO_COMANDO"},
    )
    rol_sin_permiso = cliente_http.post(
        "/assistant/commands",
        json={"role": "caregiver", "unique_id": "FAM-3018", "intencion": "VOLVER_A_CASA"},
    )

    assert comando_invalido.status_code == 422
    assert comando_invalido.json()["detail"]["event"]["reason"] == "comando_desconocido"
    assert rol_sin_permiso.status_code == 403
    assert rol_sin_permiso.json()["detail"]["event"]["reason"] == "rol_sin_permiso"


def test_http_obtiene_guias_por_rol(cliente_http: TestClient) -> None:
    """Valida rutas con rol español y alias inglés de transporte."""
    guia_portadora = cliente_http.get("/assistant/guides/Portadora")
    guia_cuidadora = cliente_http.get("/assistant/guides/caregiver")

    assert guia_portadora.status_code == 200
    assert guia_portadora.json()["role"] == "carrier"
    assert len(guia_portadora.json()["steps"]) == 3
    assert guia_cuidadora.status_code == 200
    assert guia_cuidadora.json()["role"] == "caregiver"
    assert guia_cuidadora.json()["steps"][0]["step"] == 1


def test_http_registra_aviso_rapido_en_el_circulo_sin_simular_sms(
    cliente_http: TestClient,
) -> None:
    """Verifica nombres carrier_id/caregiver_id y el alcance explícito del registro."""
    respuesta = cliente_http.post(
        "/assistant/quick-alert",
        json={
            "carrier_id": "RKY-7429",
            "caregiver_id": "FAM-3018",
            "message": "Necesito apoyo, por favor.",
        },
    )

    assert respuesta.status_code == 200
    assert respuesta.json()["registered"] is True
    assert respuesta.json()["carrier_id"] == "RKY-7429"
    assert respuesta.json()["caregiver_id"] == "FAM-3018"
    assert "red de apoyo del círculo" in respuesta.json()["message"]
    assert "No se ha enviado SMS" in respuesta.json()["message"]

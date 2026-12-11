import { AsistenteOkeyKayra } from '../../domain/assistant/services';
import { crearComandoAccesible } from '../../domain/assistant/valueObjects';

export const ejecutarInterpretarComando = (entrada, capacidades) => AsistenteOkeyKayra.interpretar(crearComandoAccesible(entrada), capacidades);

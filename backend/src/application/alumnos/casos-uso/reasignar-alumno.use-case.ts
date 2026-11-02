import { ErrorDominioAlumno } from '../../../domain/alumnos/errores-alumno';
import {
  VistaAlumnoAdministrativa,
  VistaRegistroReasignacion,
} from '../../../domain/alumnos/repositorio-alumno.interface';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { GeneradorIdentidad } from '../../identidad/contratos/generador-identidad.interface';
import { RelojSistema } from '../../identidad/contratos/reloj-sistema.interface';
import { UnidadDeTrabajo } from '../../identidad/contratos/unidad-de-trabajo.interface';

export interface ComandoReasignarAlumno {
  administradorId: string;
  alumnoId: string;
  nuevoProfesorId: string;
}

export interface ResultadoReasignarAlumno {
  alumno: VistaAlumnoAdministrativa;
  registro: VistaRegistroReasignacion;
}

/**
 * Caso de uso HU-13 (MCA-13.2, MCA-13.3, MCA-13.4, MCA-13.5, MR-01, MR-03, MR-17, MR-18):
 * Transfiere un alumno activo o inactivo a otro profesor activo.
 *
 * Garantías:
 * - Solo el administrador activo puede ejecutar la transferencia.
 * - Bloquea el registro del alumno y las cuentas implicadas en orden estable de ID (`SELECT ... FOR UPDATE`)
 *   dentro de la transacción para serializar transferencias frente a desactivaciones o ediciones concurrentes (DOC-03-DOM §9).
 * - Valida que el profesor destino exista, tenga rol PROFESOR, se encuentre ACTIVA y sea distinto al responsable actual.
 * - Conserva el estado de la cuenta del alumno (ACTIVA o INACTIVA) y su identidad.
 * - Persiste el cambio de responsable y el `RegistroReasignacion` en la misma transacción; si falla el registro,
 *   revierte toda la operación.
 */
export class ReasignarAlumnoUseCase {
  constructor(
    private readonly unidadDeTrabajo: UnidadDeTrabajo,
    private readonly generadorIdentidad: GeneradorIdentidad,
    private readonly reloj: RelojSistema,
  ) {}

  public async ejecutar(comando: ComandoReasignarAlumno): Promise<ResultadoReasignarAlumno> {
    const destinoLimpio =
      typeof comando.nuevoProfesorId === 'string' ? comando.nuevoProfesorId.trim() : '';

    if (!destinoLimpio) {
      throw new ErrorDominioAlumno(
        'DESTINO_REASIGNACION_INVALIDO',
        'Debe seleccionar un profesor de destino activo y válido.',
      );
    }

    return this.unidadDeTrabajo.ejecutarEnTransaccion(async (ctx) => {
      // 1. Verificar actor administrador
      const actor = await ctx.repositorioCuenta.buscarPorId(comando.administradorId);
      if (!actor || !actor.estaActiva()) {
        throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
      }
      if (actor.rol !== RolCuenta.ADMINISTRADOR) {
        throw new ErrorDominioIdentidad(
          'ACCESO_PROHIBIDO',
          'Solo el administrador puede reasignar el profesor responsable de un alumno.',
        );
      }

      // 2. Cargar alumno inicialmente para conocer su cuenta y su responsable actual
      const alumnoInicial = await ctx.repositorioAlumno.buscarPorId(comando.alumnoId);
      if (!alumnoInicial) {
        throw new ErrorDominioAlumno('ALUMNO_NO_ENCONTRADO', 'El alumno indicado no existe.');
      }

      // 3. Bloquear cuentas implicadas en orden lexicográfico estable de ID y luego bloquear el alumno (DOC-03-DOM §9)
      const cuentasParaBloquear = [
        actor.id,
        alumnoInicial.cuentaId,
        alumnoInicial.profesorResponsableId,
        destinoLimpio,
      ];
      await ctx.bloquearCuentasEnOrden(cuentasParaBloquear);
      await ctx.bloquearAlumno(comando.alumnoId);

      // 4. Recargar estado fresco tras adquirir los bloqueos
      const alumno = await ctx.repositorioAlumno.buscarPorId(comando.alumnoId);
      if (!alumno) {
        throw new ErrorDominioAlumno('ALUMNO_NO_ENCONTRADO', 'El alumno indicado no existe.');
      }

      const cuentaAlumno = await ctx.repositorioCuenta.buscarPorId(alumno.cuentaId);
      if (!cuentaAlumno || cuentaAlumno.rol !== RolCuenta.ALUMNO) {
        throw new ErrorDominioAlumno('ALUMNO_NO_ENCONTRADO', 'La cuenta del alumno no existe.');
      }

      const cuentaOrigen = await ctx.repositorioCuenta.buscarPorId(alumno.profesorResponsableId);
      if (!cuentaOrigen) {
        throw new ErrorDominioAlumno(
          'PROFESOR_RESPONSABLE_INVALIDO',
          'No se encontró la cuenta del profesor responsable de origen.',
        );
      }

      // Si el destino es igual al responsable actual, rechazar con código específico (MCA-13.2)
      if (destinoLimpio === alumno.profesorResponsableId) {
        throw new ErrorDominioAlumno(
          'REASIGNACION_MISMO_PROFESOR',
          'El profesor de destino debe ser distinto al profesor responsable actual.',
        );
      }

      const cuentaDestino = await ctx.repositorioCuenta.buscarPorId(destinoLimpio);
      if (
        !cuentaDestino ||
        cuentaDestino.rol !== RolCuenta.PROFESOR ||
        !cuentaDestino.estaActiva()
      ) {
        throw new ErrorDominioAlumno(
          'DESTINO_REASIGNACION_INVALIDO',
          'El profesor de destino debe existir y encontrarse con cuenta activa.',
        );
      }

      // 5. Ejecutar regla del dominio y persistir cambio + historial en la misma transacción
      const instante = this.reloj.ahora();
      const registro = alumno.reasignar({
        registroId: this.generadorIdentidad.generarUuid(),
        nuevoProfesorId: cuentaDestino.id,
        administradorId: actor.id,
        instante,
      });

      await ctx.repositorioAlumno.guardarReasignacion(alumno, registro);

      return {
        alumno: {
          id: alumno.id,
          cuentaId: cuentaAlumno.id,
          nombre: cuentaAlumno.nombre,
          correo: cuentaAlumno.correo.valor,
          estado: cuentaAlumno.estado,
          profesorResponsable: {
            id: cuentaDestino.id,
            nombre: cuentaDestino.nombre,
            correo: cuentaDestino.correo.valor,
            estado: cuentaDestino.estado,
          },
        },
        registro: {
          id: registro.id,
          alumnoId: alumno.id,
          alumnoNombre: cuentaAlumno.nombre,
          profesorOrigenId: cuentaOrigen.id,
          profesorOrigenNombre: cuentaOrigen.nombre,
          profesorDestinoId: cuentaDestino.id,
          profesorDestinoNombre: cuentaDestino.nombre,
          administradorId: actor.id,
          administradorNombre: actor.nombre,
          instante: registro.instante.toISOString(),
        },
      };
    });
  }
}

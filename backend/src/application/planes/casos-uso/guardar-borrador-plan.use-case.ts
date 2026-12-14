import { Ejercicio } from '../../../domain/catalogo/ejercicio.entity';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { EntradaConfiguracionEstructura } from '../../../domain/planes/configuracion-estructura.vo';
import { ErrorDominioPlan } from '../../../domain/planes/errores-plan';
import { obtenerFechaLocalArgentina } from '../../../domain/planes/fecha-argentina.util';
import { ModalidadPlan } from '../../../domain/planes/modalidad-plan.enum';
import { EntradaDiaBorrador } from '../../../domain/planes/plan-entrenamiento.entity';
import { VistaDetallePlan } from '../../../domain/planes/repositorio-plan.interface';
import { GeneradorIdentidad } from '../../identidad/contratos/generador-identidad.interface';
import { RelojSistema } from '../../identidad/contratos/reloj-sistema.interface';
import { UnidadDeTrabajo } from '../../identidad/contratos/unidad-de-trabajo.interface';
import { EntradaDiaCrearBorradorDto } from './crear-borrador-plan.use-case';

export interface ComandoGuardarBorradorPlan {
  profesorAutenticadoId: string;
  planId: string;
  revisionEsperada: number;
  modalidad?: ModalidadPlan;
  nombre?: string | null;
  objetivoEntrenamiento?: string | null;
  preparacionFisica?: string | null;
  fechaInicioPropuesta?: string | null;
  semanas?: number | null;
  dias?: EntradaDiaCrearBorradorDto[];
  configuracionEstructuras?: EntradaConfiguracionEstructura[];
}

/**
 * Caso de uso HU-04 (MCA-04.1 a MCA-04.5, MR-01, MR-07, MR-08, MR-17, MR-18):
 * Actualiza un plan en estado BORRADOR verificando permisos actuales del profesor responsable,
 * estado activo del alumno y revisión esperada para evitar sobrescritura desde otra pantalla.
 */
export class GuardarBorradorPlanUseCase {
  constructor(
    private readonly unidadDeTrabajo: UnidadDeTrabajo,
    private readonly generadorIdentidad: GeneradorIdentidad,
    private readonly relojSistema: RelojSistema,
  ) {}

  public async ejecutar(comando: ComandoGuardarBorradorPlan): Promise<VistaDetallePlan> {
    return this.unidadDeTrabajo.ejecutarEnTransaccion(async (ctx) => {
      const planPreliminar = await ctx.repositorioPlan.buscarPorId(comando.planId);
      if (!planPreliminar) {
        throw new ErrorDominioPlan('PLAN_NO_ENCONTRADO', 'El plan solicitado no existe.');
      }

      const alumnoPreliminar = await ctx.repositorioAlumno.buscarPorId(planPreliminar.alumnoId);
      if (!alumnoPreliminar) {
        throw new ErrorDominioPlan('PLAN_NO_ENCONTRADO', 'El alumno titular del plan no existe.');
      }

      // Jerarquía global de bloqueos: alumno -> cuentas -> plan
      await ctx.bloquearAlumno(planPreliminar.alumnoId);
      await ctx.bloquearCuentasEnOrden([comando.profesorAutenticadoId, alumnoPreliminar.cuentaId]);
      await ctx.bloquearPlan(comando.planId);

      const plan = await ctx.repositorioPlan.buscarPorId(comando.planId);
      if (!plan) {
        throw new ErrorDominioPlan('PLAN_NO_ENCONTRADO', 'El plan solicitado no existe.');
      }

      const alumno = await ctx.repositorioAlumno.buscarPorId(plan.alumnoId);
      if (!alumno) {
        throw new ErrorDominioPlan('PLAN_NO_ENCONTRADO', 'El alumno titular del plan no existe.');
      }

      const cuentaProfesor = await ctx.repositorioCuenta.buscarPorId(comando.profesorAutenticadoId);
      if (!cuentaProfesor || !cuentaProfesor.estaActiva()) {
        throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
      }
      if (cuentaProfesor.rol !== RolCuenta.PROFESOR) {
        throw new ErrorDominioIdentidad(
          'ACCESO_PROHIBIDO',
          'Solo un profesor activo puede modificar borradores de planes.',
        );
      }

      if (alumno.profesorResponsableId !== cuentaProfesor.id) {
        throw new ErrorDominioIdentidad(
          'ACCESO_PROHIBIDO',
          'No tenés permiso sobre este plan porque el alumno no se encuentra bajo tu responsabilidad actual.',
        );
      }

      const cuentaAlumno = await ctx.repositorioCuenta.buscarPorId(alumno.cuentaId);
      if (!cuentaAlumno || !cuentaAlumno.estaActiva()) {
        throw new ErrorDominioPlan(
          'ALUMNO_NO_ACTIVO_PARA_PLAN',
          'Solo se pueden modificar borradores de alumnos con cuenta activa (MR-07).',
        );
      }

      let diasDominio: EntradaDiaBorrador[] | undefined = undefined;

      if (comando.dias !== undefined) {
        if (!Array.isArray(comando.dias) || comando.dias.length > 5) {
          throw new ErrorDominioPlan(
            'ESTRUCTURA_PLAN_INVALIDA',
            'Un plan en borrador puede contener entre 0 y 5 días de entrenamiento.',
          );
        }

        const ejerciciosCache = new Map<string, Ejercicio>();
        diasDominio = [];

        for (let i = 0; i < comando.dias.length; i += 1) {
          const diaDto = comando.dias[i];
          const diaId =
            diaDto.id && diaDto.id.trim().length > 0
              ? diaDto.id.trim()
              : this.generadorIdentidad.generarUuid();
          const ocurrenciasDto = diaDto.ocurrencias ?? [];
          const ocurrenciasDominio: EntradaDiaBorrador['ocurrencias'] = [];

          for (let j = 0; j < ocurrenciasDto.length; j += 1) {
            const ocDto = ocurrenciasDto[j];
            const ejercicioId = (ocDto.ejercicioId ?? '').trim();
            if (!ejercicioId) {
              throw new ErrorDominioPlan(
                'DATOS_PLAN_INVALIDOS',
                `Toda ocurrencia del Día ${i + 1} debe indicar un ejercicio del catálogo.`,
              );
            }

            let ejercicio = ejerciciosCache.get(ejercicioId);
            if (!ejercicio) {
              const encontrado = await ctx.repositorioEjercicio.buscarPorId(ejercicioId);
              if (!encontrado) {
                throw new ErrorDominioPlan(
                  'DATOS_PLAN_INVALIDOS',
                  `El ejercicio indicado en el Día ${i + 1} no existe en el catálogo.`,
                );
              }
              ejercicio = encontrado;
              ejerciciosCache.set(ejercicioId, ejercicio);
            }

            const ocId =
              ocDto.id && ocDto.id.trim().length > 0
                ? ocDto.id.trim()
                : this.generadorIdentidad.generarUuid();

            ocurrenciasDominio.push({
              id: ocId,
              ejercicio,
              bloque: ocDto.bloque ?? null,
              datosPrescripcion: {
                cantidadSeries: ocDto.cantidadSeries ?? null,
                repeticionesPrescritas: ocDto.repeticionesPrescritas ?? null,
                segundosPrescritos: ocDto.segundosPrescritos ?? null,
                descansoSegundos: ocDto.descansoSegundos ?? null,
                cargaKg: ocDto.cargaKg ?? null,
              },
            });
          }

          const calentamientoDto = diaDto.calentamiento ?? [];
          const calentamientoDominio: NonNullable<EntradaDiaBorrador['calentamiento']> = [];

          for (let k = 0; k < calentamientoDto.length; k += 1) {
            const calDto = calentamientoDto[k];
            const ejercicioId = (calDto.ejercicioId ?? '').trim();
            if (!ejercicioId) {
              throw new ErrorDominioPlan(
                'DATOS_PLAN_INVALIDOS',
                `Todo ejercicio de calentamiento del Día ${i + 1} debe indicar un ejercicio del catálogo.`,
              );
            }

            let ejercicio = ejerciciosCache.get(ejercicioId);
            if (!ejercicio) {
              const encontrado = await ctx.repositorioEjercicio.buscarPorId(ejercicioId);
              if (!encontrado) {
                throw new ErrorDominioPlan(
                  'DATOS_PLAN_INVALIDOS',
                  `El ejercicio de calentamiento indicado en el Día ${i + 1} no existe en el catálogo.`,
                );
              }
              ejercicio = encontrado;
              ejerciciosCache.set(ejercicioId, ejercicio);
            }

            const calId =
              calDto.id && calDto.id.trim().length > 0
                ? calDto.id.trim()
                : this.generadorIdentidad.generarUuid();

            calentamientoDominio.push({
              id: calId,
              ejercicio,
              notaCalentamiento: calDto.notaCalentamiento ?? null,
              datosPrescripcion: {
                cantidadSeries: calDto.cantidadSeries ?? null,
                repeticionesPrescritas: calDto.repeticionesPrescritas ?? null,
                segundosPrescritos: calDto.segundosPrescritos ?? null,
              },
            });
          }

          diasDominio.push({
            id: diaId,
            ocurrencias: ocurrenciasDominio,
            calentamiento: calentamientoDominio,
          });
        }
      }

      plan.actualizarBorrador({
        revisionEsperada: comando.revisionEsperada,
        modalidad: comando.modalidad,
        nombre: comando.nombre,
        objetivoEntrenamiento: comando.objetivoEntrenamiento,
        preparacionFisica: comando.preparacionFisica,
        fechaInicioPropuesta: comando.fechaInicioPropuesta,
        semanas: comando.semanas,
        dias: diasDominio,
        configuracionEstructuras: comando.configuracionEstructuras,
      });

      await ctx.repositorioPlan.guardar(plan);

      const fechaActualArgentina = obtenerFechaLocalArgentina(this.relojSistema.ahora());
      const vista = await ctx.repositorioPlan.obtenerVistaDetallePorId(
        plan.id,
        fechaActualArgentina,
      );
      if (!vista) {
        throw new ErrorDominioPlan(
          'PLAN_NO_ENCONTRADO',
          'No se pudo recuperar el borrador actualizado.',
        );
      }
      return vista;
    });
  }
}

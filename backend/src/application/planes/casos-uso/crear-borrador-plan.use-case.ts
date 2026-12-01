import { Ejercicio } from '../../../domain/catalogo/ejercicio.entity';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { BloqueEstructura } from '../../../domain/planes/bloque-estructura.enum';
import { EntradaConfiguracionEstructura } from '../../../domain/planes/configuracion-estructura.vo';
import { DatosPrescripcionBorrador } from '../../../domain/planes/datos-prescripcion-borrador.vo';
import { DiaPlan } from '../../../domain/planes/dia-plan.entity';
import { ErrorDominioPlan } from '../../../domain/planes/errores-plan';
import { obtenerFechaLocalArgentina } from '../../../domain/planes/fecha-argentina.util';
import { ModalidadPlan } from '../../../domain/planes/modalidad-plan.enum';
import { OcurrenciaPlan } from '../../../domain/planes/ocurrencia-plan.entity';
import { PlanEntrenamiento } from '../../../domain/planes/plan-entrenamiento.entity';
import { VistaDetallePlan } from '../../../domain/planes/repositorio-plan.interface';
import { SeccionDiaPlan } from '../../../domain/planes/seccion-dia-plan.enum';
import { GeneradorIdentidad } from '../../identidad/contratos/generador-identidad.interface';
import { RelojSistema } from '../../identidad/contratos/reloj-sistema.interface';
import { UnidadDeTrabajo } from '../../identidad/contratos/unidad-de-trabajo.interface';

export interface EntradaOcurrenciaCrearBorradorDto {
  id?: string;
  ejercicioId: string;
  bloque?: BloqueEstructura | null;
  cantidadSeries?: number | null;
  repeticionesPrescritas?: number | null;
  segundosPrescritos?: number | null;
  descansoSegundos?: number | null;
  cargaKg?: number | null;
}

export interface EntradaCalentamientoCrearBorradorDto {
  id?: string;
  ejercicioId: string;
  cantidadSeries?: number | null;
  repeticionesPrescritas?: number | null;
  segundosPrescritos?: number | null;
  notaCalentamiento?: string | null;
}

export interface EntradaDiaCrearBorradorDto {
  id?: string;
  ocurrencias?: EntradaOcurrenciaCrearBorradorDto[];
  calentamiento?: EntradaCalentamientoCrearBorradorDto[];
}

export interface ComandoCrearBorradorPlan {
  profesorAutenticadoId: string;
  alumnoId: string;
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
 * Caso de uso HU-04 (MCA-04.1 a MCA-04.4, MR-01, MR-07, MR-08, MR-17):
 * Crea un nuevo plan en estado BORRADOR asociado a un alumno propio activo del profesor autenticado.
 */
export class CrearBorradorPlanUseCase {
  constructor(
    private readonly unidadDeTrabajo: UnidadDeTrabajo,
    private readonly generadorIdentidad: GeneradorIdentidad,
    private readonly relojSistema: RelojSistema,
  ) {}

  public async ejecutar(comando: ComandoCrearBorradorPlan): Promise<VistaDetallePlan> {
    return this.unidadDeTrabajo.ejecutarEnTransaccion(async (ctx) => {
      await ctx.bloquearAlumno(comando.alumnoId);
      const alumno = await ctx.repositorioAlumno.buscarPorId(comando.alumnoId);
      if (!alumno) {
        throw new ErrorDominioIdentidad('CUENTA_NO_ENCONTRADA', 'El alumno indicado no existe.');
      }

      await ctx.bloquearCuentasEnOrden([comando.profesorAutenticadoId, alumno.cuentaId]);

      const cuentaProfesor = await ctx.repositorioCuenta.buscarPorId(comando.profesorAutenticadoId);
      if (!cuentaProfesor || !cuentaProfesor.estaActiva()) {
        throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
      }
      if (cuentaProfesor.rol !== RolCuenta.PROFESOR) {
        throw new ErrorDominioIdentidad(
          'ACCESO_PROHIBIDO',
          'Solo un profesor activo puede crear planes de entrenamiento.',
        );
      }

      if (alumno.profesorResponsableId !== cuentaProfesor.id) {
        throw new ErrorDominioIdentidad(
          'ACCESO_PROHIBIDO',
          'Solo el profesor responsable actual del alumno puede crear o gestionar sus planes.',
        );
      }

      const cuentaAlumno = await ctx.repositorioCuenta.buscarPorId(alumno.cuentaId);
      if (!cuentaAlumno || !cuentaAlumno.estaActiva()) {
        throw new ErrorDominioPlan(
          'ALUMNO_NO_ACTIVO_PARA_PLAN',
          'Solo se pueden crear o modificar borradores para alumnos con cuenta activa (MR-07).',
        );
      }

      const diasInput = comando.dias ?? [];
      if (!Array.isArray(diasInput) || diasInput.length > 5) {
        throw new ErrorDominioPlan(
          'ESTRUCTURA_PLAN_INVALIDA',
          'Un plan en borrador puede contener entre 0 y 5 días de entrenamiento.',
        );
      }

      const tienePrescripcionIndividual = diasInput.some((d) =>
        (d.ocurrencias ?? []).some((oc) => oc.cantidadSeries != null && !oc.bloque),
      );
      const modalidad =
        comando.modalidad ??
        (tienePrescripcionIndividual ? ModalidadPlan.INDIVIDUAL : ModalidadPlan.CIRCUITO_SEMANAL);

      const ejerciciosCache = new Map<string, Ejercicio>();
      const diasConstruidos: DiaPlan[] = [];

      for (let i = 0; i < diasInput.length; i += 1) {
        const diaDto = diasInput[i];
        const diaId =
          diaDto.id && diaDto.id.trim().length > 0
            ? diaDto.id.trim()
            : this.generadorIdentidad.generarUuid();
        const ocurrenciasDto = diaDto.ocurrencias ?? [];
        const ocurrenciasConstruidas: OcurrenciaPlan[] = [];

        for (let j = 0; j < ocurrenciasDto.length; j += 1) {
          const ocDto = ocurrenciasDto[j];
          const ejercicioId = (ocDto.ejercicioId ?? '').trim();
          if (!ejercicioId) {
            throw new ErrorDominioPlan(
              'DATOS_PLAN_INVALIDOS',
              `Toda ocurrencia del Día ${i + 1} debe referenciar un ejercicio del catálogo.`,
            );
          }

          let ejercicio = ejerciciosCache.get(ejercicioId);
          if (!ejercicio) {
            const encontrado = await ctx.repositorioEjercicio.buscarPorId(ejercicioId);
            if (!encontrado) {
              throw new ErrorDominioPlan(
                'DATOS_PLAN_INVALIDOS',
                `El ejercicio solicitado en el Día ${i + 1} no existe en el catálogo.`,
              );
            }
            ejercicio = encontrado;
            ejerciciosCache.set(ejercicioId, ejercicio);
          }

          if (!ejercicio.activo) {
            throw new ErrorDominioPlan(
              'EJERCICIO_INACTIVO_EN_PLAN',
              `El ejercicio "${ejercicio.nombre}" se encuentra desactivado y no puede incorporarse a un plan.`,
            );
          }

          const datosBorrador = DatosPrescripcionBorrador.crear({
            modalidadReferencia: ejercicio.modalidad,
            admiteCargaReferencia: ejercicio.admiteCarga,
            convencionCargaReferencia: ejercicio.convencionCarga,
            cantidadSeries: ocDto.cantidadSeries ?? null,
            repeticionesPrescritas: ocDto.repeticionesPrescritas ?? null,
            segundosPrescritos: ocDto.segundosPrescritos ?? null,
            descansoSegundos: ocDto.descansoSegundos ?? null,
            cargaKg: ocDto.cargaKg ?? null,
          });

          const ocId =
            ocDto.id && ocDto.id.trim().length > 0
              ? ocDto.id.trim()
              : this.generadorIdentidad.generarUuid();

          let bloque = ocDto.bloque ?? null;
          if (modalidad === ModalidadPlan.CIRCUITO_SEMANAL && !bloque) {
            bloque = BloqueEstructura.E1;
          }

          ocurrenciasConstruidas.push(
            OcurrenciaPlan.crearEnBorrador({
              id: ocId,
              ejercicioId: ejercicio.id,
              orden: j + 1,
              seccion: SeccionDiaPlan.PRINCIPAL,
              bloque,
              datosBorrador,
            }),
          );
        }

        const calentamientoDto = diaDto.calentamiento ?? [];
        const calentamientoConstruido: OcurrenciaPlan[] = [];

        for (let k = 0; k < calentamientoDto.length; k += 1) {
          const calDto = calentamientoDto[k];
          const ejercicioId = (calDto.ejercicioId ?? '').trim();
          if (!ejercicioId) {
            throw new ErrorDominioPlan(
              'DATOS_PLAN_INVALIDOS',
              `Todo ejercicio de calentamiento del Día ${i + 1} debe referenciar un ejercicio del catálogo.`,
            );
          }

          let ejercicio = ejerciciosCache.get(ejercicioId);
          if (!ejercicio) {
            const encontrado = await ctx.repositorioEjercicio.buscarPorId(ejercicioId);
            if (!encontrado) {
              throw new ErrorDominioPlan(
                'DATOS_PLAN_INVALIDOS',
                `El ejercicio de calentamiento solicitado en el Día ${i + 1} no existe en el catálogo.`,
              );
            }
            ejercicio = encontrado;
            ejerciciosCache.set(ejercicioId, ejercicio);
          }

          if (!ejercicio.activo) {
            throw new ErrorDominioPlan(
              'EJERCICIO_INACTIVO_EN_PLAN',
              `El ejercicio "${ejercicio.nombre}" se encuentra desactivado y no puede incorporarse al calentamiento de un plan.`,
            );
          }

          const datosBorradorCal = DatosPrescripcionBorrador.crear({
            modalidadReferencia: ejercicio.modalidad,
            admiteCargaReferencia: ejercicio.admiteCarga,
            convencionCargaReferencia: ejercicio.convencionCarga,
            cantidadSeries: calDto.cantidadSeries ?? null,
            repeticionesPrescritas: calDto.repeticionesPrescritas ?? null,
            segundosPrescritos: calDto.segundosPrescritos ?? null,
            descansoSegundos: null,
            cargaKg: null,
          });

          const calId =
            calDto.id && calDto.id.trim().length > 0
              ? calDto.id.trim()
              : this.generadorIdentidad.generarUuid();

          calentamientoConstruido.push(
            OcurrenciaPlan.crearEnBorrador({
              id: calId,
              ejercicioId: ejercicio.id,
              orden: k + 1,
              seccion: SeccionDiaPlan.CALENTAMIENTO,
              bloque: null,
              notaCalentamiento: calDto.notaCalentamiento ?? null,
              datosBorrador: datosBorradorCal,
            }),
          );
        }

        diasConstruidos.push(
          DiaPlan.crear(diaId, i + 1, ocurrenciasConstruidas, calentamientoConstruido),
        );
      }

      const plan = PlanEntrenamiento.crearBorrador({
        id: this.generadorIdentidad.generarUuid(),
        alumnoId: alumno.id,
        autorId: cuentaProfesor.id,
        modalidad,
        nombre: comando.nombre,
        objetivoEntrenamiento: comando.objetivoEntrenamiento,
        preparacionFisica: comando.preparacionFisica,
        fechaInicioPropuesta: comando.fechaInicioPropuesta,
        semanas: comando.semanas,
        dias: diasConstruidos,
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
          'No se pudo recuperar el borrador recién creado.',
        );
      }
      return vista;
    });
  }
}

import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import {
  ContextoTransaccional,
  UnidadDeTrabajo,
} from '../../../application/identidad/contratos/unidad-de-trabajo.interface';
import { EjercicioOrmEntity } from '../../catalogo/persistencia/ejercicio.orm-entity';
import { RepositorioEjercicioMysql } from '../../catalogo/persistencia/repositorio-ejercicio-mysql';
import { CuentaOrmEntity } from '../../identidad/persistencia/cuenta.orm-entity';
import { RepositorioCuentaMysql } from '../../identidad/persistencia/repositorio-cuenta-mysql';
import { RepositorioSesionAutenticacionMysql } from '../../identidad/persistencia/repositorio-sesion-autenticacion-mysql';
import { SesionAutenticacionOrmEntity } from '../../identidad/persistencia/sesion-autenticacion.orm-entity';
import { DiaPlanOrmEntity } from '../../planes/persistencia/dia-plan.orm-entity';
import { OcurrenciaPlanOrmEntity } from '../../planes/persistencia/ocurrencia-plan.orm-entity';
import { PlanEntrenamientoOrmEntity } from '../../planes/persistencia/plan-entrenamiento.orm-entity';
import { PlanEstructuraConfigOrmEntity } from '../../planes/persistencia/plan-estructura-config.orm-entity';
import { PlanSemanaPrescripcionOrmEntity } from '../../planes/persistencia/plan-semana-prescripcion.orm-entity';
import { RepositorioPlanMysql } from '../../planes/persistencia/repositorio-plan-mysql';
import { EjercicioEnSesionOrmEntity } from '../../sesiones/persistencia/ejercicio-en-sesion.orm-entity';
import { RepositorioSesionEntrenamientoMysql } from '../../sesiones/persistencia/repositorio-sesion-entrenamiento-mysql';
import { SerieRegistradaOrmEntity } from '../../sesiones/persistencia/serie-registrada.orm-entity';
import { SesionEntrenamientoOrmEntity } from '../../sesiones/persistencia/sesion-entrenamiento.orm-entity';
import { MedicionCorporalOrmEntity } from '../../mediciones/persistencia/medicion-corporal.orm-entity';
import { RepositorioMedicionMysql } from '../../mediciones/persistencia/repositorio-medicion-mysql';
import { AlumnoOrmEntity } from './alumno.orm-entity';
import { RegistroReasignacionOrmEntity } from './registro-reasignacion.orm-entity';
import { RepositorioAlumnoMysql } from './repositorio-alumno-mysql';

/**
 * Implementación de UnidadDeTrabajo sobre MySQL con TypeORM.
 * Ejecuta operaciones dentro de una transacción explícita y aplica bloqueos
 * pesimistas (`FOR UPDATE`) en orden determinista de ID para evitar deadlocks y carreras (DOC-03-DOM §9).
 */
@Injectable()
export class UnidadDeTrabajoMysql implements UnidadDeTrabajo {
  constructor(private readonly dataSource: DataSource) {}

  public async ejecutarEnTransaccion<T>(
    operacion: (ctx: ContextoTransaccional) => Promise<T>,
  ): Promise<T> {
    return this.dataSource.transaction('READ COMMITTED', async (manager: EntityManager) => {
      const repoCuenta = new RepositorioCuentaMysql(manager.getRepository(CuentaOrmEntity));
      const repoSesion = new RepositorioSesionAutenticacionMysql(
        manager.getRepository(SesionAutenticacionOrmEntity),
      );
      const repoAlumno = new RepositorioAlumnoMysql(
        manager.getRepository(AlumnoOrmEntity),
        manager.getRepository(RegistroReasignacionOrmEntity),
      );
      const repoEjercicio = new RepositorioEjercicioMysql(
        manager.getRepository(EjercicioOrmEntity),
        manager,
      );
      const repoPlan = new RepositorioPlanMysql(
        manager.getRepository(PlanEntrenamientoOrmEntity),
        manager.getRepository(DiaPlanOrmEntity),
        manager.getRepository(OcurrenciaPlanOrmEntity),
        manager.getRepository(EjercicioOrmEntity),
        manager.getRepository(CuentaOrmEntity),
        manager.getRepository(PlanEstructuraConfigOrmEntity),
        manager.getRepository(PlanSemanaPrescripcionOrmEntity),
        manager,
      );
      const repoSesionEntrenamiento = new RepositorioSesionEntrenamientoMysql(
        manager.getRepository(SesionEntrenamientoOrmEntity),
        manager.getRepository(EjercicioEnSesionOrmEntity),
        manager.getRepository(SerieRegistradaOrmEntity),
        manager,
      );
      const repoMedicion = new RepositorioMedicionMysql(
        manager.getRepository(MedicionCorporalOrmEntity),
        manager,
      );

      const ctx: ContextoTransaccional = {
        repositorioCuenta: repoCuenta,
        repositorioAlumno: repoAlumno,
        repositorioSesion: repoSesion,
        repositorioEjercicio: repoEjercicio,
        repositorioPlan: repoPlan,
        repositorioSesionEntrenamiento: repoSesionEntrenamiento,
        repositorioMedicion: repoMedicion,
        async bloquearCuentasEnOrden(cuentaIds: string[]): Promise<void> {
          const idsUnicosOrdenados = Array.from(
            new Set(cuentaIds.filter((id) => typeof id === 'string' && id.trim().length > 0)),
          ).sort((a, b) => a.localeCompare(b));

          for (const id of idsUnicosOrdenados) {
            await manager.query('SELECT `id` FROM `cuentas` WHERE `id` = ? FOR UPDATE', [id]);
          }
        },
        async bloquearAlumno(alumnoId: string): Promise<void> {
          if (!alumnoId || typeof alumnoId !== 'string') {
            return;
          }
          await manager.query('SELECT `id` FROM `alumnos` WHERE `id` = ? FOR UPDATE', [alumnoId]);
        },
        async bloquearEjerciciosEnOrden(ejercicioIds: string[]): Promise<void> {
          const idsUnicosOrdenados = Array.from(
            new Set(ejercicioIds.filter((id) => typeof id === 'string' && id.trim().length > 0)),
          ).sort((a, b) => a.localeCompare(b));

          for (const id of idsUnicosOrdenados) {
            await manager.query('SELECT `id` FROM `ejercicios` WHERE `id` = ? FOR UPDATE', [id]);
          }
        },
        async bloquearPlan(planId: string): Promise<void> {
          if (!planId || typeof planId !== 'string') {
            return;
          }
          await manager.query('SELECT `id` FROM `planes_entrenamiento` WHERE `id` = ? FOR UPDATE', [
            planId,
          ]);
        },
        async bloquearSesionEntrenamiento(sesionId: string): Promise<void> {
          if (!sesionId || typeof sesionId !== 'string') {
            return;
          }
          await manager.query(
            'SELECT `id` FROM `sesiones_entrenamiento` WHERE `id` = ? FOR UPDATE',
            [sesionId],
          );
        },
      };

      return operacion(ctx);
    });
  }
}

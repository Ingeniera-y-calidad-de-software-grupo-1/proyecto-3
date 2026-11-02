import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Alumno } from '../../../domain/alumnos/alumno.entity';
import { RegistroReasignacion } from '../../../domain/alumnos/registro-reasignacion.entity';
import {
  RepositorioAlumno,
  VistaAlumnoAdministrativa,
  VistaAlumnoProfesor,
  VistaRegistroReasignacion,
} from '../../../domain/alumnos/repositorio-alumno.interface';
import { EstadoCuenta } from '../../../domain/identidad/estado-cuenta.enum';
import { AlumnoOrmEntity } from './alumno.orm-entity';
import { RegistroReasignacionOrmEntity } from './registro-reasignacion.orm-entity';

interface FilaVistaProfesorRaw {
  alumno_id: string;
  cuenta_id: string;
  nombre: string;
  correo_normalizado: string;
  estado: EstadoCuenta;
  profesor_responsable_id: string;
}

interface FilaVistaAdministrativaRaw {
  alumno_id: string;
  cuenta_id: string;
  alumno_nombre: string;
  alumno_correo: string;
  alumno_estado: EstadoCuenta;
  profesor_id: string;
  profesor_nombre: string;
  profesor_correo: string;
  profesor_estado: EstadoCuenta;
}

interface FilaHistorialRaw {
  registro_id: string;
  alumno_id: string;
  alumno_nombre: string;
  origen_id: string;
  origen_nombre: string;
  destino_id: string;
  destino_nombre: string;
  admin_id: string;
  admin_nombre: string;
  instante: Date | string;
}

@Injectable()
export class RepositorioAlumnoMysql implements RepositorioAlumno {
  constructor(
    @InjectRepository(AlumnoOrmEntity)
    private readonly ormAlumnoRepo: Repository<AlumnoOrmEntity>,
    @InjectRepository(RegistroReasignacionOrmEntity)
    private readonly ormRegistroRepo: Repository<RegistroReasignacionOrmEntity>,
  ) {}

  public async buscarPorId(alumnoId: string): Promise<Alumno | null> {
    const fila = await this.ormAlumnoRepo.findOne({ where: { id: alumnoId } });
    return fila ? this.aDominio(fila) : null;
  }

  public async buscarPorCuentaId(cuentaId: string): Promise<Alumno | null> {
    const fila = await this.ormAlumnoRepo.findOne({ where: { cuentaId } });
    return fila ? this.aDominio(fila) : null;
  }

  public async obtenerVistaProfesorPorId(alumnoId: string): Promise<VistaAlumnoProfesor | null> {
    const filas = (await this.ormAlumnoRepo.manager.query(
      `
      SELECT
        a.id AS alumno_id,
        a.cuenta_id AS cuenta_id,
        c.nombre AS nombre,
        c.correo_normalizado AS correo_normalizado,
        c.estado AS estado,
        a.profesor_responsable_id AS profesor_responsable_id
      FROM \`alumnos\` a
      INNER JOIN \`cuentas\` c ON c.id = a.cuenta_id
      WHERE a.id = ?
      LIMIT 1
      `,
      [alumnoId],
    )) as FilaVistaProfesorRaw[];

    if (filas.length === 0) {
      return null;
    }

    return this.mapearFilaProfesor(filas[0]);
  }

  public async listarPorProfesorResponsable(profesorId: string): Promise<VistaAlumnoProfesor[]> {
    const filas = (await this.ormAlumnoRepo.manager.query(
      `
      SELECT
        a.id AS alumno_id,
        a.cuenta_id AS cuenta_id,
        c.nombre AS nombre,
        c.correo_normalizado AS correo_normalizado,
        c.estado AS estado,
        a.profesor_responsable_id AS profesor_responsable_id
      FROM \`alumnos\` a
      INNER JOIN \`cuentas\` c ON c.id = a.cuenta_id
      WHERE a.profesor_responsable_id = ?
      ORDER BY c.nombre ASC, a.id ASC
      `,
      [profesorId],
    )) as FilaVistaProfesorRaw[];

    return filas.map((f) => this.mapearFilaProfesor(f));
  }

  public async listarParaAdministracion(): Promise<VistaAlumnoAdministrativa[]> {
    const filas = (await this.ormAlumnoRepo.manager.query(
      `
      SELECT
        a.id AS alumno_id,
        a.cuenta_id AS cuenta_id,
        ca.nombre AS alumno_nombre,
        ca.correo_normalizado AS alumno_correo,
        ca.estado AS alumno_estado,
        cp.id AS profesor_id,
        cp.nombre AS profesor_nombre,
        cp.correo_normalizado AS profesor_correo,
        cp.estado AS profesor_estado
      FROM \`alumnos\` a
      INNER JOIN \`cuentas\` ca ON ca.id = a.cuenta_id
      INNER JOIN \`cuentas\` cp ON cp.id = a.profesor_responsable_id
      ORDER BY ca.nombre ASC, a.id ASC
      `,
    )) as FilaVistaAdministrativaRaw[];

    return filas.map((f) => ({
      id: f.alumno_id,
      cuentaId: f.cuenta_id,
      nombre: f.alumno_nombre,
      correo: f.alumno_correo,
      estado: f.alumno_estado,
      profesorResponsable: {
        id: f.profesor_id,
        nombre: f.profesor_nombre,
        correo: f.profesor_correo,
        estado: f.profesor_estado,
      },
    }));
  }

  public async contarPorProfesorResponsable(profesorId: string): Promise<number> {
    return this.ormAlumnoRepo.count({
      where: { profesorResponsableId: profesorId },
    });
  }

  public async guardarNuevo(alumno: Alumno): Promise<void> {
    const ahora = new Date();
    const entidad = this.ormAlumnoRepo.create({
      id: alumno.id,
      cuentaId: alumno.cuentaId,
      profesorResponsableId: alumno.profesorResponsableId,
      creadoEn: ahora,
      actualizadoEn: ahora,
    });
    await this.ormAlumnoRepo.insert(entidad);
  }

  public async guardarReasignacion(alumno: Alumno, registro: RegistroReasignacion): Promise<void> {
    await this.ormAlumnoRepo.update(
      { id: alumno.id },
      {
        profesorResponsableId: alumno.profesorResponsableId,
        actualizadoEn: registro.instante,
      },
    );

    const entidadRegistro = this.ormRegistroRepo.create({
      id: registro.id,
      alumnoId: registro.alumnoId,
      profesorOrigenId: registro.origenId,
      profesorDestinoId: registro.destinoId,
      administradorId: registro.administradorId,
      instante: registro.instante,
    });

    await this.ormRegistroRepo.insert(entidadRegistro);
  }

  public async listarHistorialReasignaciones(filtro?: {
    alumnoId?: string;
    limite?: number;
  }): Promise<VistaRegistroReasignacion[]> {
    const limite = filtro?.limite && filtro.limite > 0 ? Math.min(filtro.limite, 100) : 50;
    const parametros: Array<string | number> = [];
    let condicionWhere = '';

    if (filtro?.alumnoId) {
      condicionWhere = 'WHERE r.alumno_id = ?';
      parametros.push(filtro.alumnoId);
    }

    parametros.push(limite);

    const filas = (await this.ormRegistroRepo.manager.query(
      `
      SELECT
        r.id AS registro_id,
        r.alumno_id AS alumno_id,
        ca.nombre AS alumno_nombre,
        r.profesor_origen_id AS origen_id,
        co.nombre AS origen_nombre,
        r.profesor_destino_id AS destino_id,
        cd.nombre AS destino_nombre,
        r.administrador_id AS admin_id,
        cadm.nombre AS admin_nombre,
        r.instante AS instante
      FROM \`registros_reasignacion\` r
      INNER JOIN \`alumnos\` a ON a.id = r.alumno_id
      INNER JOIN \`cuentas\` ca ON ca.id = a.cuenta_id
      INNER JOIN \`cuentas\` co ON co.id = r.profesor_origen_id
      INNER JOIN \`cuentas\` cd ON cd.id = r.profesor_destino_id
      INNER JOIN \`cuentas\` cadm ON cadm.id = r.administrador_id
      ${condicionWhere}
      ORDER BY r.instante DESC, r.id DESC
      LIMIT ?
      `,
      parametros,
    )) as FilaHistorialRaw[];

    return filas.map((f) => ({
      id: f.registro_id,
      alumnoId: f.alumno_id,
      alumnoNombre: f.alumno_nombre,
      profesorOrigenId: f.origen_id,
      profesorOrigenNombre: f.origen_nombre,
      profesorDestinoId: f.destino_id,
      profesorDestinoNombre: f.destino_nombre,
      administradorId: f.admin_id,
      administradorNombre: f.admin_nombre,
      instante:
        f.instante instanceof Date ? f.instante.toISOString() : new Date(f.instante).toISOString(),
    }));
  }

  private aDominio(fila: AlumnoOrmEntity): Alumno {
    return Alumno.reconstruir({
      id: fila.id,
      cuentaId: fila.cuentaId,
      profesorResponsableId: fila.profesorResponsableId,
    });
  }

  private mapearFilaProfesor(f: FilaVistaProfesorRaw): VistaAlumnoProfesor {
    return {
      id: f.alumno_id,
      cuentaId: f.cuenta_id,
      nombre: f.nombre,
      correo: f.correo_normalizado,
      estado: f.estado,
      profesorResponsableId: f.profesor_responsable_id,
    };
  }
}

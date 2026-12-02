import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Repository } from 'typeorm';
import { ConvencionCarga } from '../../../domain/catalogo/convencion-carga.enum';
import { ModalidadEjercicio } from '../../../domain/catalogo/modalidad-ejercicio.enum';
import { ReferenciaVideo } from '../../../domain/catalogo/referencia-video.vo';
import { BloqueEstructura } from '../../../domain/planes/bloque-estructura.enum';
import { CargaKg } from '../../../domain/planes/carga-kg.vo';
import { FichaEjercicio } from '../../../domain/planes/ficha-ejercicio.vo';
import { ModalidadPlan } from '../../../domain/planes/modalidad-plan.enum';
import { Prescripcion } from '../../../domain/planes/prescripcion.vo';
import { CalentamientoEnSesion } from '../../../domain/sesiones/calentamiento-en-sesion.entity';
import { EjercicioEnSesion } from '../../../domain/sesiones/ejercicio-en-sesion.entity';
import { EncuestaWellness } from '../../../domain/sesiones/encuesta-wellness.vo';
import { EstadoSerie } from '../../../domain/sesiones/estado-serie.enum';
import { EstadoSesion } from '../../../domain/sesiones/estado-sesion.enum';
import { Motivo } from '../../../domain/sesiones/motivo.vo';
import { PercepcionEsfuerzo } from '../../../domain/sesiones/percepcion-esfuerzo.enum';
import {
  PaginaHistorialSesiones,
  RepositorioSesionEntrenamiento,
  VistaDetalleSesion,
  VistaResumenSesion,
  construirVistaDetalleSesion,
  construirVistaResumenSesion,
} from '../../../domain/sesiones/repositorio-sesion-entrenamiento.interface';
import { SerieRegistrada } from '../../../domain/sesiones/serie-registrada.entity';
import { SesionEntrenamiento } from '../../../domain/sesiones/sesion-entrenamiento.entity';
import { CalentamientoEnSesionOrmEntity } from './calentamiento-en-sesion.orm-entity';
import { EjercicioEnSesionOrmEntity } from './ejercicio-en-sesion.orm-entity';
import { SerieRegistradaOrmEntity } from './serie-registrada.orm-entity';
import { SesionEntrenamientoOrmEntity } from './sesion-entrenamiento.orm-entity';

@Injectable()
export class RepositorioSesionEntrenamientoMysql implements RepositorioSesionEntrenamiento {
  private readonly repoSesion: Repository<SesionEntrenamientoOrmEntity>;
  private readonly repoEjercicioEnSesion: Repository<EjercicioEnSesionOrmEntity>;
  private readonly repoCalentamientoEnSesion: Repository<CalentamientoEnSesionOrmEntity>;
  private readonly repoSerie: Repository<SerieRegistradaOrmEntity>;

  constructor(
    @InjectRepository(SesionEntrenamientoOrmEntity)
    repoSesionOpcional: Repository<SesionEntrenamientoOrmEntity>,
    @InjectRepository(EjercicioEnSesionOrmEntity)
    repoEjercicioOpcional: Repository<EjercicioEnSesionOrmEntity>,
    @InjectRepository(SerieRegistradaOrmEntity)
    repoSerieOpcional: Repository<SerieRegistradaOrmEntity>,
    manager?: EntityManager,
  ) {
    this.repoSesion = manager
      ? manager.getRepository(SesionEntrenamientoOrmEntity)
      : repoSesionOpcional;
    this.repoEjercicioEnSesion = manager
      ? manager.getRepository(EjercicioEnSesionOrmEntity)
      : repoEjercicioOpcional;
    this.repoCalentamientoEnSesion = manager
      ? manager.getRepository(CalentamientoEnSesionOrmEntity)
      : repoSesionOpcional.manager.getRepository(CalentamientoEnSesionOrmEntity);
    this.repoSerie = manager ? manager.getRepository(SerieRegistradaOrmEntity) : repoSerieOpcional;
  }

  public async guardar(sesion: SesionEntrenamiento): Promise<void> {
    const entidadSesion = this.repoSesion.create({
      id: sesion.id,
      alumnoId: sesion.alumnoId,
      planId: sesion.planId,
      versionPlan: sesion.versionPlan,
      nombrePlan: sesion.nombrePlan,
      diaPlanId: sesion.diaPlanId,
      ordenDia: sesion.ordenDia,
      nombreDia: sesion.nombreDia,
      modalidad: sesion.modalidad,
      semanaSeleccionada: sesion.semanaSeleccionada,
      estado: sesion.estado,
      revision: sesion.revision,
      motivoCancelacion: sesion.motivoCancelacion ? sesion.motivoCancelacion.valor : null,
      wellnessFatiga: sesion.wellness ? sesion.wellness.fatiga.valor : null,
      wellnessCalidadSueno: sesion.wellness ? sesion.wellness.calidadSueno.valor : null,
      wellnessDolorMuscular: sesion.wellness ? sesion.wellness.dolorMuscular.valor : null,
      wellnessNivelEstres: sesion.wellness ? sesion.wellness.nivelEstres.valor : null,
      wellnessEstadoAnimico: sesion.wellness ? sesion.wellness.estadoAnimico.valor : null,
      wellnessPuntajeTotal: sesion.wellness ? sesion.wellness.calcularPuntajeTotal() : null,
      wellnessPromedio: sesion.wellness ? sesion.wellness.calcularPromedio() : null,
      wellnessNivelAlerta: sesion.wellness ? sesion.wellness.determinarNivelAlerta() : null,
      wellnessRegistradaEn: sesion.wellness ? sesion.wellness.registradaEn : null,
      iniciadaEn: sesion.iniciadaEn,
      actualizadaEn: sesion.actualizadaEn,
      cerradaEn: sesion.cerradaEn,
    });

    await this.repoSesion.save(entidadSesion);

    const entidadesEjercicios: EjercicioEnSesionOrmEntity[] = [];
    const entidadesSeries: SerieRegistradaOrmEntity[] = [];

    for (const ej of sesion.ejercicios) {
      const ficha = ej.fichaEjercicio;
      const presc = ej.prescripcion;

      entidadesEjercicios.push(
        this.repoEjercicioEnSesion.create({
          id: ej.id,
          sesionId: sesion.id,
          ocurrenciaPlanId: ej.ocurrenciaPlanId,
          ejercicioId: ej.ejercicioId,
          orden: ej.orden,
          bloque: ej.bloque,
          rirObjetivo: ej.rirObjetivo,
          micropausaSegundos: ej.micropausaSegundos,
          macropausaSegundos: ej.macropausaSegundos,
          fichaNombre: ficha.nombre,
          fichaGrupoMuscular: ficha.grupoMuscular,
          fichaModalidad: ficha.modalidad,
          fichaAdmiteCarga: ficha.admiteCarga,
          fichaConvencionCarga: ficha.convencionCarga,
          fichaIndicaciones: ficha.indicaciones,
          fichaVideoId: ficha.video ? ficha.video.videoId : null,
          cantidadSeries: presc.cantidadSeries,
          repeticionesPrescritas: presc.repeticionesPrescritas,
          segundosPrescritos: presc.segundosPrescritos,
          descansoSegundos: presc.descansoSegundos,
          cargaPrescritaKg: presc.cargaKg !== null ? presc.cargaKg.valor.toFixed(2) : null,
          percepcion: ej.percepcion,
        }),
      );

      for (const s of ej.series) {
        entidadesSeries.push(
          this.repoSerie.create({
            ejercicioEnSesionId: ej.id,
            ordinal: s.ordinal,
            estado: s.estado,
            cumplioObjetivo: s.cumplioObjetivo,
            cargaUtilizadaKg: s.cargaUtilizada !== null ? s.cargaUtilizada.valor.toFixed(2) : null,
            motivoOmision: s.motivoOmision ? s.motivoOmision.valor : null,
          }),
        );
      }
    }

    if (entidadesEjercicios.length > 0) {
      await this.repoEjercicioEnSesion.save(entidadesEjercicios);
    }
    if (entidadesSeries.length > 0) {
      await this.repoSerie.save(entidadesSeries);
    }

    if (sesion.calentamiento.length > 0) {
      const entidadesCalentamiento = sesion.calentamiento.map((cal) => {
        const ficha = cal.fichaEjercicio;
        const presc = cal.prescripcion;
        return this.repoCalentamientoEnSesion.create({
          id: cal.id,
          sesionId: sesion.id,
          ocurrenciaPlanId: cal.ocurrenciaPlanId,
          ejercicioId: cal.ejercicioId,
          orden: cal.orden,
          fichaNombre: ficha.nombre,
          fichaGrupoMuscular: ficha.grupoMuscular,
          fichaModalidad: ficha.modalidad,
          fichaAdmiteCarga: ficha.admiteCarga,
          fichaConvencionCarga: ficha.convencionCarga,
          fichaIndicaciones: ficha.indicaciones,
          fichaVideoId: ficha.video ? ficha.video.videoId : null,
          cantidadSeries: presc.cantidadSeries,
          repeticionesPrescritas: presc.repeticionesPrescritas,
          segundosPrescritos: presc.segundosPrescritos,
          notaCalentamiento: cal.nota,
        });
      });
      await this.repoCalentamientoEnSesion.save(entidadesCalentamiento);
    }
  }

  public async buscarPorId(sesionId: string): Promise<SesionEntrenamiento | null> {
    const filaSesion = await this.repoSesion.findOne({ where: { id: sesionId } });
    if (!filaSesion) {
      return null;
    }

    const MapSesiones = await this.reconstruirSesionesDesdeFilas([filaSesion]);
    return MapSesiones.get(sesionId) ?? null;
  }

  public async buscarEnCursoPorAlumno(alumnoId: string): Promise<SesionEntrenamiento | null> {
    const filaSesion = await this.repoSesion.findOne({
      where: {
        alumnoId,
        estado: EstadoSesion.EN_CURSO,
      },
    });
    if (!filaSesion) {
      return null;
    }

    const MapSesiones = await this.reconstruirSesionesDesdeFilas([filaSesion]);
    return MapSesiones.get(filaSesion.id) ?? null;
  }

  public async obtenerDetallePorId(sesionId: string): Promise<VistaDetalleSesion | null> {
    const sesion = await this.buscarPorId(sesionId);
    if (!sesion) {
      return null;
    }
    return construirVistaDetalleSesion(sesion);
  }

  public async listarPorAlumnoPaginado(params: {
    alumnoId: string;
    pagina: number;
    tamanoPagina: number;
  }): Promise<PaginaHistorialSesiones> {
    const totalItems = await this.repoSesion.count({
      where: { alumnoId: params.alumnoId },
    });

    const totalPaginas = totalItems === 0 ? 0 : Math.ceil(totalItems / params.tamanoPagina);

    if (totalItems === 0) {
      return {
        items: [],
        pagina: params.pagina,
        tamanoPagina: params.tamanoPagina,
        totalItems: 0,
        totalPaginas: 0,
      };
    }

    const filasSesiones = await this.repoSesion.find({
      where: { alumnoId: params.alumnoId },
      order: {
        iniciadaEn: 'DESC',
        id: 'DESC',
      },
      skip: (params.pagina - 1) * params.tamanoPagina,
      take: params.tamanoPagina,
    });

    if (filasSesiones.length === 0) {
      return {
        items: [],
        pagina: params.pagina,
        tamanoPagina: params.tamanoPagina,
        totalItems,
        totalPaginas,
      };
    }

    const sesionesPorId = await this.reconstruirSesionesDesdeFilas(filasSesiones);
    const items = filasSesiones
      .map((f) => sesionesPorId.get(f.id))
      .filter((s): s is SesionEntrenamiento => s !== undefined)
      .map((s) => construirVistaResumenSesion(s));

    return {
      items,
      pagina: params.pagina,
      tamanoPagina: params.tamanoPagina,
      totalItems,
      totalPaginas,
    };
  }

  public async listarTodasFinalizadasPorAlumno(alumnoId: string): Promise<SesionEntrenamiento[]> {
    const filasSesiones = await this.repoSesion.find({
      where: { alumnoId, estado: EstadoSesion.FINALIZADA },
      order: { iniciadaEn: 'ASC' },
    });

    const mapa = await this.reconstruirSesionesDesdeFilas(filasSesiones);
    return filasSesiones
      .map((f) => mapa.get(f.id))
      .filter((s): s is SesionEntrenamiento => s !== undefined);
  }

  public async listarResumenesPorAlumnoYPlan(
    alumnoId: string,
    planId: string,
    semana: number | null,
  ): Promise<VistaResumenSesion[]> {
    const qb = this.repoSesion
      .createQueryBuilder('s')
      .where('s.alumno_id = :alumnoId', { alumnoId })
      .andWhere('s.plan_id = :planId', { planId });

    if (semana === null) {
      qb.andWhere('s.semana_seleccionada IS NULL');
    } else {
      qb.andWhere('s.semana_seleccionada = :semana', { semana });
    }

    qb.orderBy('s.iniciada_en', 'DESC').addOrderBy('s.id', 'DESC');

    const filasSesiones = await qb.getMany();
    if (filasSesiones.length === 0) {
      return [];
    }

    const sesionesPorId = await this.reconstruirSesionesDesdeFilas(filasSesiones);
    return filasSesiones
      .map((f) => sesionesPorId.get(f.id))
      .filter((s): s is SesionEntrenamiento => s !== undefined)
      .map((s) => construirVistaResumenSesion(s));
  }

  private async reconstruirSesionesDesdeFilas(
    filasSesiones: SesionEntrenamientoOrmEntity[],
  ): Promise<Map<string, SesionEntrenamiento>> {
    const resultado = new Map<string, SesionEntrenamiento>();
    if (filasSesiones.length === 0) {
      return resultado;
    }

    const idsSesiones = filasSesiones.map((s) => s.id);
    const filasEjercicios = await this.repoEjercicioEnSesion.find({
      where: { sesionId: In(idsSesiones) },
      order: { orden: 'ASC' },
    });
    const filasCalentamiento = await this.repoCalentamientoEnSesion.find({
      where: { sesionId: In(idsSesiones) },
      order: { orden: 'ASC' },
    });

    const calentamientoPorSesionId = new Map<string, CalentamientoEnSesion[]>();
    for (const filaCal of filasCalentamiento) {
      const admiteCarga = Boolean(filaCal.fichaAdmiteCarga);
      const modalidad = filaCal.fichaModalidad as ModalidadEjercicio;
      const convencion = filaCal.fichaConvencionCarga
        ? (filaCal.fichaConvencionCarga as ConvencionCarga)
        : null;

      const ficha = FichaEjercicio.reconstruir({
        nombre: filaCal.fichaNombre,
        grupoMuscular: filaCal.fichaGrupoMuscular,
        modalidad,
        admiteCarga,
        convencionCarga: convencion,
        indicaciones: filaCal.fichaIndicaciones,
        video: ReferenciaVideo.desdeIdPersistido(filaCal.fichaVideoId),
      });

      const prescripcion = Prescripcion.crear({
        modalidad,
        admiteCarga,
        convencionCarga: convencion,
        cantidadSeries: filaCal.cantidadSeries,
        repeticionesPrescritas: filaCal.repeticionesPrescritas,
        segundosPrescritos: filaCal.segundosPrescritos,
        descansoSegundos: 0,
        cargaKg: null,
      });

      const calDominio = CalentamientoEnSesion.reconstruir({
        id: filaCal.id,
        ocurrenciaPlanId: filaCal.ocurrenciaPlanId,
        ejercicioId: filaCal.ejercicioId,
        orden: filaCal.orden,
        fichaEjercicio: ficha,
        prescripcion,
        nota: filaCal.notaCalentamiento ?? null,
      });

      const listaCal = calentamientoPorSesionId.get(filaCal.sesionId) ?? [];
      listaCal.push(calDominio);
      calentamientoPorSesionId.set(filaCal.sesionId, listaCal);
    }

    const idsEjerciciosEnSesion = filasEjercicios.map((e) => e.id);
    const filasSeries =
      idsEjerciciosEnSesion.length > 0
        ? await this.repoSerie.find({
            where: { ejercicioEnSesionId: In(idsEjerciciosEnSesion) },
            order: { ordinal: 'ASC' },
          })
        : [];

    const seriesPorEjercicioId = new Map<string, SerieRegistradaOrmEntity[]>();
    for (const filaSerie of filasSeries) {
      const lista = seriesPorEjercicioId.get(filaSerie.ejercicioEnSesionId) ?? [];
      lista.push(filaSerie);
      seriesPorEjercicioId.set(filaSerie.ejercicioEnSesionId, lista);
    }

    const ejerciciosPorSesionId = new Map<string, EjercicioEnSesion[]>();
    for (const filaEj of filasEjercicios) {
      const admiteCarga = Boolean(filaEj.fichaAdmiteCarga);
      const modalidad = filaEj.fichaModalidad as ModalidadEjercicio;
      const convencion = filaEj.fichaConvencionCarga
        ? (filaEj.fichaConvencionCarga as ConvencionCarga)
        : null;

      const ficha = FichaEjercicio.reconstruir({
        nombre: filaEj.fichaNombre,
        grupoMuscular: filaEj.fichaGrupoMuscular,
        modalidad,
        admiteCarga,
        convencionCarga: convencion,
        indicaciones: filaEj.fichaIndicaciones,
        video: ReferenciaVideo.desdeIdPersistido(filaEj.fichaVideoId),
      });

      const prescripcion = Prescripcion.crear({
        modalidad,
        admiteCarga,
        convencionCarga: convencion,
        cantidadSeries: filaEj.cantidadSeries,
        repeticionesPrescritas: filaEj.repeticionesPrescritas,
        segundosPrescritos: filaEj.segundosPrescritos,
        descansoSegundos: filaEj.descansoSegundos,
        cargaKg:
          filaEj.cargaPrescritaKg !== null ? CargaKg.crear(Number(filaEj.cargaPrescritaKg)) : null,
      });

      const filasSeriesEj = seriesPorEjercicioId.get(filaEj.id) ?? [];
      const series = filasSeriesEj.map((fs) =>
        SerieRegistrada.reconstruir(
          {
            ordinal: fs.ordinal,
            estado: fs.estado as EstadoSerie,
            cumplioObjetivo:
              fs.cumplioObjetivo === null || fs.cumplioObjetivo === undefined
                ? null
                : Boolean(fs.cumplioObjetivo),
            cargaUtilizada:
              fs.cargaUtilizadaKg !== null ? CargaKg.crear(Number(fs.cargaUtilizadaKg)) : null,
            motivoOmision: fs.motivoOmision ? Motivo.crear(fs.motivoOmision) : null,
          },
          admiteCarga,
        ),
      );

      const ejercicioDominio = EjercicioEnSesion.reconstruir({
        id: filaEj.id,
        ocurrenciaPlanId: filaEj.ocurrenciaPlanId,
        ejercicioId: filaEj.ejercicioId,
        orden: filaEj.orden,
        bloque: (filaEj.bloque as BloqueEstructura | null) ?? null,
        rirObjetivo: filaEj.rirObjetivo ?? null,
        micropausaSegundos: filaEj.micropausaSegundos ?? null,
        macropausaSegundos: filaEj.macropausaSegundos ?? null,
        fichaEjercicio: ficha,
        prescripcion,
        series,
        percepcion: filaEj.percepcion ? (filaEj.percepcion as PercepcionEsfuerzo) : null,
      });

      const listaEj = ejerciciosPorSesionId.get(filaEj.sesionId) ?? [];
      listaEj.push(ejercicioDominio);
      ejerciciosPorSesionId.set(filaEj.sesionId, listaEj);
    }

    for (const filaSesion of filasSesiones) {
      const ejerciciosSesion = ejerciciosPorSesionId.get(filaSesion.id) ?? [];
      if (ejerciciosSesion.length === 0) {
        continue;
      }

      const wellnessDominio =
        filaSesion.wellnessFatiga !== null &&
        filaSesion.wellnessCalidadSueno !== null &&
        filaSesion.wellnessDolorMuscular !== null &&
        filaSesion.wellnessNivelEstres !== null &&
        filaSesion.wellnessEstadoAnimico !== null
          ? EncuestaWellness.reconstituir({
              fatiga: Number(filaSesion.wellnessFatiga),
              calidadSueno: Number(filaSesion.wellnessCalidadSueno),
              dolorMuscular: Number(filaSesion.wellnessDolorMuscular),
              nivelEstres: Number(filaSesion.wellnessNivelEstres),
              estadoAnimico: Number(filaSesion.wellnessEstadoAnimico),
              registradaEn: filaSesion.wellnessRegistradaEn
                ? new Date(filaSesion.wellnessRegistradaEn)
                : new Date(filaSesion.iniciadaEn),
            })
          : null;

      const sesionDominio = SesionEntrenamiento.reconstruir({
        id: filaSesion.id,
        alumnoId: filaSesion.alumnoId,
        planId: filaSesion.planId,
        versionPlan: filaSesion.versionPlan,
        nombrePlan: filaSesion.nombrePlan,
        diaPlanId: filaSesion.diaPlanId,
        ordenDia: filaSesion.ordenDia,
        nombreDia: filaSesion.nombreDia,
        modalidad: (filaSesion.modalidad as ModalidadPlan) ?? ModalidadPlan.INDIVIDUAL,
        semanaSeleccionada: filaSesion.semanaSeleccionada ?? null,
        estado: filaSesion.estado as EstadoSesion,
        revision: filaSesion.revision,
        ejercicios: ejerciciosSesion,
        calentamiento: calentamientoPorSesionId.get(filaSesion.id) ?? [],
        motivoCancelacion: filaSesion.motivoCancelacion
          ? Motivo.crear(filaSesion.motivoCancelacion)
          : null,
        wellness: wellnessDominio,
        iniciadaEn: new Date(filaSesion.iniciadaEn),
        actualizadaEn: new Date(filaSesion.actualizadaEn),
        cerradaEn: filaSesion.cerradaEn ? new Date(filaSesion.cerradaEn) : null,
      });

      resultado.set(filaSesion.id, sesionDominio);
    }

    return resultado;
  }
}

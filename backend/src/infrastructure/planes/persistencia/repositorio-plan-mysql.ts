import { randomUUID } from 'crypto';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Repository } from 'typeorm';
import { ConvencionCarga } from '../../../domain/catalogo/convencion-carga.enum';
import { ModalidadEjercicio } from '../../../domain/catalogo/modalidad-ejercicio.enum';
import { ReferenciaVideo } from '../../../domain/catalogo/referencia-video.vo';
import {
  BloqueEstructura,
  BLOQUES_ESTRUCTURA_VALIDOS,
} from '../../../domain/planes/bloque-estructura.enum';
import { CargaKg } from '../../../domain/planes/carga-kg.vo';
import { CondicionVigenciaPlan } from '../../../domain/planes/condicion-vigencia.enum';
import { ConfiguracionEstructura } from '../../../domain/planes/configuracion-estructura.vo';
import { DatosPrescripcionBorrador } from '../../../domain/planes/datos-prescripcion-borrador.vo';
import { DiaPlan } from '../../../domain/planes/dia-plan.entity';
import { EstadoPlan } from '../../../domain/planes/estado-plan.enum';
import { FichaEjercicio } from '../../../domain/planes/ficha-ejercicio.vo';
import { ModalidadPlan } from '../../../domain/planes/modalidad-plan.enum';
import { OcurrenciaPlan } from '../../../domain/planes/ocurrencia-plan.entity';
import { PlanEntrenamiento } from '../../../domain/planes/plan-entrenamiento.entity';
import { Prescripcion } from '../../../domain/planes/prescripcion.vo';
import {
  RepositorioPlan,
  VistaCalentamientoPlan,
  VistaConfiguracionEstructuraDto,
  VistaDetallePlan,
  VistaDiaPlan,
  VistaOcurrenciaPlan,
  VistaResumenPlan,
} from '../../../domain/planes/repositorio-plan.interface';
import { SeccionDiaPlan } from '../../../domain/planes/seccion-dia-plan.enum';
import { VigenciaPlan } from '../../../domain/planes/vigencia-plan.vo';
import { EjercicioOrmEntity } from '../../catalogo/persistencia/ejercicio.orm-entity';
import { CuentaOrmEntity } from '../../identidad/persistencia/cuenta.orm-entity';
import { CalentamientoDiaPlanOrmEntity } from './calentamiento-dia-plan.orm-entity';
import { DiaPlanOrmEntity } from './dia-plan.orm-entity';
import { OcurrenciaPlanOrmEntity } from './ocurrencia-plan.orm-entity';
import { PlanEntrenamientoOrmEntity } from './plan-entrenamiento.orm-entity';
import { PlanEstructuraConfigOrmEntity } from './plan-estructura-config.orm-entity';
import { PlanSemanaPrescripcionOrmEntity } from './plan-semana-prescripcion.orm-entity';

@Injectable()
export class RepositorioPlanMysql implements RepositorioPlan {
  private readonly repoPlan: Repository<PlanEntrenamientoOrmEntity>;
  private readonly repoDia: Repository<DiaPlanOrmEntity>;
  private readonly repoOcurrencia: Repository<OcurrenciaPlanOrmEntity>;
  private readonly repoCalentamiento: Repository<CalentamientoDiaPlanOrmEntity>;
  private readonly repoEjercicio: Repository<EjercicioOrmEntity>;
  private readonly repoCuenta: Repository<CuentaOrmEntity>;
  private readonly repoEstructuraConfig: Repository<PlanEstructuraConfigOrmEntity>;
  private readonly repoSemanaPrescripcion: Repository<PlanSemanaPrescripcionOrmEntity>;

  constructor(
    @InjectRepository(PlanEntrenamientoOrmEntity)
    repoPlanOpcional: Repository<PlanEntrenamientoOrmEntity>,
    @InjectRepository(DiaPlanOrmEntity)
    repoDiaOpcional: Repository<DiaPlanOrmEntity>,
    @InjectRepository(OcurrenciaPlanOrmEntity)
    repoOcurrenciaOpcional: Repository<OcurrenciaPlanOrmEntity>,
    @InjectRepository(EjercicioOrmEntity)
    repoEjercicioOpcional: Repository<EjercicioOrmEntity>,
    @InjectRepository(CuentaOrmEntity)
    repoCuentaOpcional: Repository<CuentaOrmEntity>,
    @InjectRepository(PlanEstructuraConfigOrmEntity)
    repoEstructuraConfigOpcional?: Repository<PlanEstructuraConfigOrmEntity>,
    @InjectRepository(PlanSemanaPrescripcionOrmEntity)
    repoSemanaPrescripcionOpcional?: Repository<PlanSemanaPrescripcionOrmEntity>,
    manager?: EntityManager,
  ) {
    this.repoPlan = manager ? manager.getRepository(PlanEntrenamientoOrmEntity) : repoPlanOpcional;
    this.repoDia = manager ? manager.getRepository(DiaPlanOrmEntity) : repoDiaOpcional;
    this.repoOcurrencia = manager
      ? manager.getRepository(OcurrenciaPlanOrmEntity)
      : repoOcurrenciaOpcional;
    this.repoCalentamiento = manager
      ? manager.getRepository(CalentamientoDiaPlanOrmEntity)
      : repoDiaOpcional.manager.getRepository(CalentamientoDiaPlanOrmEntity);
    this.repoEjercicio = manager
      ? manager.getRepository(EjercicioOrmEntity)
      : repoEjercicioOpcional;
    this.repoCuenta = manager ? manager.getRepository(CuentaOrmEntity) : repoCuentaOpcional;
    this.repoEstructuraConfig = manager
      ? manager.getRepository(PlanEstructuraConfigOrmEntity)
      : (repoEstructuraConfigOpcional as Repository<PlanEstructuraConfigOrmEntity>);
    this.repoSemanaPrescripcion = manager
      ? manager.getRepository(PlanSemanaPrescripcionOrmEntity)
      : (repoSemanaPrescripcionOpcional as Repository<PlanSemanaPrescripcionOrmEntity>);
  }

  public async guardar(plan: PlanEntrenamiento): Promise<void> {
    const vigencia = plan.vigenciaPublicada;

    const entidadPlan = this.repoPlan.create({
      id: plan.id,
      seriePlanId: plan.seriePlanId,
      versionNumero: plan.versionNumero,
      planBaseId: plan.planBaseId,
      reemplazadoPorPlanId: plan.reemplazadoPorPlanId,
      reemplazadoEn: plan.reemplazadoEn,
      motivoActualizacion: plan.motivoActualizacion,
      alumnoId: plan.alumnoId,
      autorId: plan.autorId,
      estado: plan.estado,
      modalidad: plan.modalidad,
      nombre: plan.nombre,
      objetivoEntrenamiento: plan.objetivoEntrenamiento,
      preparacionFisica: plan.preparacionFisica,
      fechaInicioPropuesta: plan.fechaInicioPropuesta,
      semanas: plan.semanas,
      fechaInicio: vigencia ? vigencia.fechaInicio : null,
      fechaFin: vigencia ? vigencia.fechaFin : null,
      revision: plan.revision,
      publicadoEn: plan.publicadoEn,
    });

    await this.repoPlan.save(entidadPlan);

    // Un plan publicado marcado como reemplazado conserva intactos sus días/ocurrencias/estructuras
    // inmutables (que además pueden estar referenciados por sesiones históricas mediante FK RESTRICT).
    if (plan.estaReemplazado) {
      return;
    }

    // Reemplazar días, ocurrencias y calentamiento del agregado preservando sus identificadores propios
    const diasPrevios = await this.repoDia.find({ where: { planId: plan.id } });
    if (diasPrevios.length > 0) {
      const idsDiasPrevios = diasPrevios.map((d) => d.id);
      await this.repoCalentamiento.delete({ diaPlanId: In(idsDiasPrevios) });
      await this.repoOcurrencia.delete({ diaPlanId: In(idsDiasPrevios) });
      await this.repoDia.delete({ planId: plan.id });
    }

    for (const dia of plan.dias) {
      const entidadDia = this.repoDia.create({
        id: dia.id,
        planId: plan.id,
        orden: dia.orden,
      });
      await this.repoDia.save(entidadDia);

      for (const oc of dia.ocurrencias) {
        const ficha = oc.fichaPublicada;
        const presc = oc.prescripcionPublicada;
        const borrador = oc.datosBorrador;

        const cargaValor = presc
          ? (presc.cargaKg?.valor ?? null)
          : (borrador.cargaKg?.valor ?? null);

        const entidadOc = this.repoOcurrencia.create({
          id: oc.id,
          diaPlanId: dia.id,
          ejercicioId: oc.ejercicioId,
          orden: oc.orden,
          bloque: oc.bloque ?? null,
          modalidadReferencia: ficha ? ficha.modalidad : borrador.modalidadReferencia,
          admiteCargaReferencia: ficha ? ficha.admiteCarga : borrador.admiteCargaReferencia,
          convencionCargaReferencia: ficha
            ? ficha.convencionCarga
            : borrador.convencionCargaReferencia,
          cantidadSeries: presc ? presc.cantidadSeries : borrador.cantidadSeries,
          repeticionesPrescritas: presc
            ? presc.repeticionesPrescritas
            : borrador.repeticionesPrescritas,
          segundosPrescritos: presc ? presc.segundosPrescritos : borrador.segundosPrescritos,
          descansoSegundos: presc ? presc.descansoSegundos : borrador.descansoSegundos,
          cargaKg: cargaValor !== null ? cargaValor.toFixed(2) : null,
          fichaNombre: ficha ? ficha.nombre : null,
          fichaGrupoMuscular: ficha ? ficha.grupoMuscular : null,
          fichaModalidad: ficha ? ficha.modalidad : null,
          fichaAdmiteCarga: ficha ? ficha.admiteCarga : null,
          fichaConvencionCarga: ficha ? ficha.convencionCarga : null,
          fichaIndicaciones: ficha ? ficha.indicaciones : null,
          fichaVideoId: ficha && ficha.video ? ficha.video.videoId : null,
        });

        await this.repoOcurrencia.save(entidadOc);
      }

      for (const cal of dia.calentamiento) {
        const ficha = cal.fichaPublicada;
        const presc = cal.prescripcionPublicada;
        const borrador = cal.datosBorrador;

        const entidadCal = this.repoCalentamiento.create({
          id: cal.id,
          diaPlanId: dia.id,
          ejercicioId: cal.ejercicioId,
          orden: cal.orden,
          modalidadReferencia: ficha ? ficha.modalidad : borrador.modalidadReferencia,
          admiteCargaReferencia: ficha ? ficha.admiteCarga : borrador.admiteCargaReferencia,
          convencionCargaReferencia: ficha
            ? ficha.convencionCarga
            : borrador.convencionCargaReferencia,
          cantidadSeries: presc ? presc.cantidadSeries : borrador.cantidadSeries,
          repeticionesPrescritas: presc
            ? presc.repeticionesPrescritas
            : borrador.repeticionesPrescritas,
          segundosPrescritos: presc ? presc.segundosPrescritos : borrador.segundosPrescritos,
          notaCalentamiento: cal.notaCalentamiento,
          fichaNombre: ficha ? ficha.nombre : null,
          fichaGrupoMuscular: ficha ? ficha.grupoMuscular : null,
          fichaModalidad: ficha ? ficha.modalidad : null,
          fichaAdmiteCarga: ficha ? ficha.admiteCarga : null,
          fichaConvencionCarga: ficha ? ficha.convencionCarga : null,
          fichaIndicaciones: ficha ? ficha.indicaciones : null,
          fichaVideoId: ficha && ficha.video ? ficha.video.videoId : null,
        });

        await this.repoCalentamiento.save(entidadCal);
      }
    }

    // Reemplazar configuraciones de estructura y semanas de prescripción
    await this.repoSemanaPrescripcion.delete({ planId: plan.id });
    await this.repoEstructuraConfig.delete({ planId: plan.id });

    if (plan.modalidad === ModalidadPlan.CIRCUITO_SEMANAL) {
      for (const conf of plan.configuracionEstructuras) {
        const entidadConf = this.repoEstructuraConfig.create({
          id: randomUUID(),
          planId: plan.id,
          estructura: conf.estructura,
          micropausaSegundos: conf.micropausaSegundos,
          macropausaSegundos: conf.macropausaSegundos,
        });
        await this.repoEstructuraConfig.save(entidadConf);

        for (const sem of conf.semanas) {
          const entidadSem = this.repoSemanaPrescripcion.create({
            id: randomUUID(),
            planId: plan.id,
            estructura: conf.estructura,
            semana: sem.semana,
            vueltas: sem.vueltas,
            repeticiones: sem.repeticiones,
            segundos: sem.segundos,
            rirObjetivo: sem.rirObjetivo,
          });
          await this.repoSemanaPrescripcion.save(entidadSem);
        }
      }
    }
  }

  public async buscarPorId(planId: string): Promise<PlanEntrenamiento | null> {
    const filaPlan = await this.repoPlan.findOne({ where: { id: planId } });
    if (!filaPlan) {
      return null;
    }

    return this.reconstruirAgregado(filaPlan);
  }

  public async buscarBorradorActualizacionPorSerie(
    seriePlanId: string,
  ): Promise<PlanEntrenamiento | null> {
    const filaPlan = await this.repoPlan
      .createQueryBuilder('p')
      .where('p.serie_plan_id = :seriePlanId', { seriePlanId })
      .andWhere('p.estado = :estado', { estado: EstadoPlan.BORRADOR })
      .andWhere('p.plan_base_id IS NOT NULL')
      .orderBy('p.creado_en', 'DESC')
      .getOne();
    if (!filaPlan) {
      return null;
    }
    return this.reconstruirAgregado(filaPlan);
  }

  public async buscarVersionVigentePorSerie(
    seriePlanId: string,
  ): Promise<PlanEntrenamiento | null> {
    const filaPlan = await this.repoPlan
      .createQueryBuilder('p')
      .where('p.serie_plan_id = :seriePlanId', { seriePlanId })
      .andWhere('p.estado = :estado', { estado: EstadoPlan.PUBLICADO })
      .andWhere('p.reemplazado_por_plan_id IS NULL')
      .orderBy('p.version_numero', 'DESC')
      .getOne();
    if (!filaPlan) {
      return null;
    }
    return this.reconstruirAgregado(filaPlan);
  }

  public async eliminarBorrador(planId: string): Promise<void> {
    const diasPrevios = await this.repoDia.find({ where: { planId } });
    if (diasPrevios.length > 0) {
      const idsDiasPrevios = diasPrevios.map((d) => d.id);
      await this.repoCalentamiento.delete({ diaPlanId: In(idsDiasPrevios) });
      await this.repoOcurrencia.delete({ diaPlanId: In(idsDiasPrevios) });
      await this.repoDia.delete({ planId });
    }
    if (this.repoSemanaPrescripcion) {
      await this.repoSemanaPrescripcion.delete({ planId });
    }
    if (this.repoEstructuraConfig) {
      await this.repoEstructuraConfig.delete({ planId });
    }
    await this.repoPlan.delete({ id: planId, estado: EstadoPlan.BORRADOR });
  }

  public async listarPublicadosPorAlumno(alumnoId: string): Promise<PlanEntrenamiento[]> {
    const filasPlanes = await this.repoPlan.find({
      where: { alumnoId, estado: EstadoPlan.PUBLICADO },
      order: { fechaInicio: 'DESC', id: 'ASC' },
    });

    const resultado: PlanEntrenamiento[] = [];
    for (const fila of filasPlanes) {
      resultado.push(await this.reconstruirAgregado(fila));
    }
    return resultado;
  }

  public async listarResumenesPorAlumno(
    alumnoId: string,
    opciones: { incluirBorradores: boolean; fechaActualArgentina: string },
  ): Promise<VistaResumenPlan[]> {
    const qb = this.repoPlan.createQueryBuilder('p').where('p.alumno_id = :alumnoId', { alumnoId });

    if (!opciones.incluirBorradores) {
      qb.andWhere('p.estado = :estadoPublicado', { estadoPublicado: EstadoPlan.PUBLICADO });
    }

    qb.orderBy('p.creado_en', 'DESC').addOrderBy('p.id', 'ASC');

    const filasPlanes = await qb.getMany();
    if (filasPlanes.length === 0) {
      return [];
    }

    const idsPlanes = filasPlanes.map((p) => p.id);
    const idsAutores = Array.from(new Set(filasPlanes.map((p) => p.autorId)));

    const cuentasAutores = await this.repoCuenta.find({ where: { id: In(idsAutores) } });
    const autoresPorId = new Map<string, string>();
    for (const c of cuentasAutores) {
      autoresPorId.set(c.id, c.nombre);
    }

    const conteosDiasRaw = await this.repoDia
      .createQueryBuilder('d')
      .select('d.plan_id', 'planId')
      .addSelect('COUNT(d.id)', 'cantidad')
      .where('d.plan_id IN (:...idsPlanes)', { idsPlanes })
      .groupBy('d.plan_id')
      .getRawMany<{ planId: string; cantidad: string }>();

    const conteosPorPlan = new Map<string, number>();
    for (const c of conteosDiasRaw) {
      conteosPorPlan.set(c.planId, Number(c.cantidad));
    }

    return filasPlanes.map((fila) => {
      const estado = fila.estado as EstadoPlan;
      let condicionVigencia: CondicionVigenciaPlan | null = null;
      if (estado === EstadoPlan.PUBLICADO && fila.fechaInicio && fila.semanas) {
        const vig = VigenciaPlan.reconstruir(
          fila.fechaInicio,
          fila.semanas,
          fila.fechaFin ?? undefined,
        );
        condicionVigencia = vig.condicionVigencia(opciones.fechaActualArgentina);
      }

      const esBorradorActualizacion = estado === EstadoPlan.BORRADOR && fila.planBaseId !== null;
      const esVersionAnterior =
        estado === EstadoPlan.PUBLICADO && fila.reemplazadoPorPlanId !== null;
      const esVersionVigente =
        estado === EstadoPlan.PUBLICADO && fila.reemplazadoPorPlanId === null;

      return {
        id: fila.id,
        seriePlanId: fila.seriePlanId ?? fila.id,
        versionNumero: fila.versionNumero ?? 1,
        planBaseId: fila.planBaseId ?? null,
        reemplazadoPorPlanId: fila.reemplazadoPorPlanId ?? null,
        reemplazadoEn: fila.reemplazadoEn ? fila.reemplazadoEn.toISOString() : null,
        motivoActualizacion: fila.motivoActualizacion ?? null,
        esBorradorActualizacion,
        esVersionVigente,
        esVersionAnterior,
        alumnoId: fila.alumnoId,
        autorId: fila.autorId,
        autorNombre: autoresPorId.get(fila.autorId) ?? 'Profesor',
        estado,
        modalidad: (fila.modalidad as ModalidadPlan) ?? ModalidadPlan.INDIVIDUAL,
        nombre: fila.nombre ?? null,
        objetivoEntrenamiento: fila.objetivoEntrenamiento ?? null,
        preparacionFisica: fila.preparacionFisica ?? null,
        fechaInicio:
          estado === EstadoPlan.PUBLICADO
            ? (fila.fechaInicio ?? null)
            : (fila.fechaInicioPropuesta ?? null),
        fechaFin: estado === EstadoPlan.PUBLICADO ? (fila.fechaFin ?? null) : null,
        semanas: fila.semanas ?? null,
        condicionVigencia,
        revision: fila.revision,
        cantidadDias: conteosPorPlan.get(fila.id) ?? 0,
        publicadoEn: fila.publicadoEn ? fila.publicadoEn.toISOString() : null,
      };
    });
  }

  public async obtenerVistaDetallePorId(
    planId: string,
    fechaActualArgentina: string,
  ): Promise<VistaDetallePlan | null> {
    const filaPlan = await this.repoPlan.findOne({ where: { id: planId } });
    if (!filaPlan) {
      return null;
    }

    const autor = await this.repoCuenta.findOne({ where: { id: filaPlan.autorId } });
    const filasDias = await this.repoDia.find({
      where: { planId: filaPlan.id },
      order: { orden: 'ASC' },
    });

    const idsDias = filasDias.map((d) => d.id);
    const filasOcurrencias =
      idsDias.length > 0
        ? await this.repoOcurrencia.find({
            where: { diaPlanId: In(idsDias) },
            order: { orden: 'ASC' },
          })
        : [];
    const filasCalentamiento =
      idsDias.length > 0
        ? await this.repoCalentamiento.find({
            where: { diaPlanId: In(idsDias) },
            order: { orden: 'ASC' },
          })
        : [];

    const idsEjercicios = Array.from(
      new Set([
        ...filasOcurrencias.map((o) => o.ejercicioId),
        ...filasCalentamiento.map((c) => c.ejercicioId),
      ]),
    );
    const filasEjercicios =
      idsEjercicios.length > 0
        ? await this.repoEjercicio.find({ where: { id: In(idsEjercicios) } })
        : [];
    const ejerciciosPorId = new Map<string, EjercicioOrmEntity>();
    for (const ej of filasEjercicios) {
      ejerciciosPorId.set(ej.id, ej);
    }

    const ocurrenciasPorDia = new Map<string, OcurrenciaPlanOrmEntity[]>();
    for (const oc of filasOcurrencias) {
      const lista = ocurrenciasPorDia.get(oc.diaPlanId) ?? [];
      lista.push(oc);
      ocurrenciasPorDia.set(oc.diaPlanId, lista);
    }

    const calentamientoPorDia = new Map<string, CalentamientoDiaPlanOrmEntity[]>();
    for (const cal of filasCalentamiento) {
      const lista = calentamientoPorDia.get(cal.diaPlanId) ?? [];
      lista.push(cal);
      calentamientoPorDia.set(cal.diaPlanId, lista);
    }

    const estado = filaPlan.estado as EstadoPlan;
    const modalidad = (filaPlan.modalidad as ModalidadPlan) ?? ModalidadPlan.INDIVIDUAL;

    const configsOrm =
      modalidad === ModalidadPlan.CIRCUITO_SEMANAL
        ? await this.repoEstructuraConfig.find({ where: { planId: filaPlan.id } })
        : [];
    const semanasOrm =
      modalidad === ModalidadPlan.CIRCUITO_SEMANAL
        ? await this.repoSemanaPrescripcion.find({ where: { planId: filaPlan.id } })
        : [];
    const duracion = filaPlan.semanas ?? 4;

    const diasVista: VistaDiaPlan[] = filasDias.map((dia) => {
      const ocs = (ocurrenciasPorDia.get(dia.id) ?? []).sort((a, b) => a.orden - b.orden);
      const ocurrenciasVista: VistaOcurrenciaPlan[] = ocs.map((oc) => {
        const ejCatalogo = ejerciciosPorId.get(oc.ejercicioId);
        const activoEnCatalogo = ejCatalogo ? Boolean(ejCatalogo.activo) : false;

        // Para planes PUBLICADOS se usa exclusivamente la FichaEjercicio copiada e inmutable (MCA-03.4, MCA-03.5, MCA-05.4, MCA-06.3)
        if (estado === EstadoPlan.PUBLICADO && oc.fichaNombre && oc.fichaModalidad) {
          const refVideo = ReferenciaVideo.desdeIdPersistido(oc.fichaVideoId);
          return {
            id: oc.id,
            ejercicioId: oc.ejercicioId,
            orden: oc.orden,
            bloque: (oc.bloque as BloqueEstructura | null) ?? null,
            nombreEjercicio: oc.fichaNombre,
            grupoMuscular: oc.fichaGrupoMuscular ?? '',
            modalidad: oc.fichaModalidad as ModalidadEjercicio,
            admiteCarga: Boolean(oc.fichaAdmiteCarga),
            convencionCarga: (oc.fichaConvencionCarga as ConvencionCarga | null) ?? null,
            indicaciones: oc.fichaIndicaciones ?? null,
            videoId: refVideo ? refVideo.videoId : null,
            videoUrlEmbed: refVideo ? refVideo.urlEmbed : null,
            videoUrlExterna: refVideo ? refVideo.urlCanonicaWatch : null,
            ejercicioActivoEnCatalogo: activoEnCatalogo,
            cantidadSeries: oc.cantidadSeries ?? null,
            repeticionesPrescritas: oc.repeticionesPrescritas ?? null,
            segundosPrescritos: oc.segundosPrescritos ?? null,
            descansoSegundos: oc.descansoSegundos ?? null,
            cargaKg: oc.cargaKg !== null && oc.cargaKg !== undefined ? Number(oc.cargaKg) : null,
          };
        }

        // Para planes en BORRADOR se muestran los metadatos actuales del catálogo junto con la referencia del borrador
        const refVideoCatalogo = ReferenciaVideo.desdeIdPersistido(ejCatalogo?.videoId ?? null);
        return {
          id: oc.id,
          ejercicioId: oc.ejercicioId,
          orden: oc.orden,
          bloque: (oc.bloque as BloqueEstructura | null) ?? null,
          nombreEjercicio: ejCatalogo?.nombre ?? 'Ejercicio no disponible',
          grupoMuscular: ejCatalogo?.grupoMuscular ?? '',
          modalidad: oc.modalidadReferencia as ModalidadEjercicio,
          admiteCarga: Boolean(oc.admiteCargaReferencia),
          convencionCarga: (oc.convencionCargaReferencia as ConvencionCarga | null) ?? null,
          indicaciones: ejCatalogo?.indicaciones ?? null,
          videoId: refVideoCatalogo ? refVideoCatalogo.videoId : null,
          videoUrlEmbed: refVideoCatalogo ? refVideoCatalogo.urlEmbed : null,
          videoUrlExterna: refVideoCatalogo ? refVideoCatalogo.urlCanonicaWatch : null,
          ejercicioActivoEnCatalogo: activoEnCatalogo,
          cantidadSeries: oc.cantidadSeries ?? null,
          repeticionesPrescritas: oc.repeticionesPrescritas ?? null,
          segundosPrescritos: oc.segundosPrescritos ?? null,
          descansoSegundos: oc.descansoSegundos ?? null,
          cargaKg: oc.cargaKg !== null && oc.cargaKg !== undefined ? Number(oc.cargaKg) : null,
        };
      });

      const cals = (calentamientoPorDia.get(dia.id) ?? []).sort((a, b) => a.orden - b.orden);
      const calentamientoVista: VistaCalentamientoPlan[] = cals.map((cal) => {
        const ejCatalogo = ejerciciosPorId.get(cal.ejercicioId);
        const activoEnCatalogo = ejCatalogo ? Boolean(ejCatalogo.activo) : false;

        if (estado === EstadoPlan.PUBLICADO && cal.fichaNombre && cal.fichaModalidad) {
          const refVideo = ReferenciaVideo.desdeIdPersistido(cal.fichaVideoId);
          return {
            id: cal.id,
            ejercicioId: cal.ejercicioId,
            orden: cal.orden,
            nombreEjercicio: cal.fichaNombre,
            grupoMuscular: cal.fichaGrupoMuscular ?? '',
            modalidad: cal.fichaModalidad as ModalidadEjercicio,
            indicaciones: cal.fichaIndicaciones ?? null,
            videoId: refVideo ? refVideo.videoId : null,
            videoUrlEmbed: refVideo ? refVideo.urlEmbed : null,
            videoUrlExterna: refVideo ? refVideo.urlCanonicaWatch : null,
            ejercicioActivoEnCatalogo: activoEnCatalogo,
            cantidadSeries: cal.cantidadSeries ?? null,
            repeticionesPrescritas: cal.repeticionesPrescritas ?? null,
            segundosPrescritos: cal.segundosPrescritos ?? null,
            notaCalentamiento: cal.notaCalentamiento ?? null,
          };
        }

        const refVideoCatalogo = ReferenciaVideo.desdeIdPersistido(ejCatalogo?.videoId ?? null);
        return {
          id: cal.id,
          ejercicioId: cal.ejercicioId,
          orden: cal.orden,
          nombreEjercicio: ejCatalogo?.nombre ?? 'Ejercicio no disponible',
          grupoMuscular: ejCatalogo?.grupoMuscular ?? '',
          modalidad: cal.modalidadReferencia as ModalidadEjercicio,
          indicaciones: ejCatalogo?.indicaciones ?? null,
          videoId: refVideoCatalogo ? refVideoCatalogo.videoId : null,
          videoUrlEmbed: refVideoCatalogo ? refVideoCatalogo.urlEmbed : null,
          videoUrlExterna: refVideoCatalogo ? refVideoCatalogo.urlCanonicaWatch : null,
          ejercicioActivoEnCatalogo: activoEnCatalogo,
          cantidadSeries: cal.cantidadSeries ?? null,
          repeticionesPrescritas: cal.repeticionesPrescritas ?? null,
          segundosPrescritos: cal.segundosPrescritos ?? null,
          notaCalentamiento: cal.notaCalentamiento ?? null,
        };
      });

      return {
        id: dia.id,
        orden: dia.orden,
        etiqueta: `Día ${dia.orden}`,
        calentamiento: calentamientoVista,
        ocurrencias: ocurrenciasVista,
      };
    });

    let condicionVigencia: CondicionVigenciaPlan | null = null;
    if (estado === EstadoPlan.PUBLICADO && filaPlan.fechaInicio && filaPlan.semanas) {
      const vig = VigenciaPlan.reconstruir(
        filaPlan.fechaInicio,
        filaPlan.semanas,
        filaPlan.fechaFin ?? undefined,
      );
      condicionVigencia = vig.condicionVigencia(fechaActualArgentina);
    }

    let configuracionEstructuras: VistaConfiguracionEstructuraDto[] | undefined = undefined;
    if (modalidad === ModalidadPlan.CIRCUITO_SEMANAL) {
      configuracionEstructuras = BLOQUES_ESTRUCTURA_VALIDOS.map((b) => {
        const cfg = configsOrm.find((c) => c.estructura === b);
        const sems = semanasOrm
          .filter((s) => s.estructura === b)
          .sort((x, y) => x.semana - y.semana);

        const semanasVista = [];
        for (let s = 1; s <= duracion; s += 1) {
          const semEncontrada = sems.find((item) => item.semana === s);
          semanasVista.push({
            semana: s,
            vueltas: semEncontrada?.vueltas ?? null,
            repeticiones: semEncontrada?.repeticiones ?? null,
            segundos: semEncontrada?.segundos ?? null,
            rirObjetivo: semEncontrada?.rirObjetivo ?? null,
          });
        }

        return {
          estructura: b,
          micropausaSegundos: cfg?.micropausaSegundos ?? null,
          macropausaSegundos: cfg?.macropausaSegundos ?? null,
          semanas: semanasVista,
        };
      });
    }

    const esBorradorActualizacion =
      estado === EstadoPlan.BORRADOR && filaPlan.planBaseId !== null;
    const esVersionAnterior =
      estado === EstadoPlan.PUBLICADO && filaPlan.reemplazadoPorPlanId !== null;
    const esVersionVigente =
      estado === EstadoPlan.PUBLICADO && filaPlan.reemplazadoPorPlanId === null;

    return {
      id: filaPlan.id,
      seriePlanId: filaPlan.seriePlanId ?? filaPlan.id,
      versionNumero: filaPlan.versionNumero ?? 1,
      planBaseId: filaPlan.planBaseId ?? null,
      reemplazadoPorPlanId: filaPlan.reemplazadoPorPlanId ?? null,
      reemplazadoEn: filaPlan.reemplazadoEn ? filaPlan.reemplazadoEn.toISOString() : null,
      motivoActualizacion: filaPlan.motivoActualizacion ?? null,
      esBorradorActualizacion,
      esVersionVigente,
      esVersionAnterior,
      alumnoId: filaPlan.alumnoId,
      autorId: filaPlan.autorId,
      autorNombre: autor?.nombre ?? 'Profesor',
      estado,
      modalidad,
      nombre: filaPlan.nombre ?? null,
      objetivoEntrenamiento: filaPlan.objetivoEntrenamiento ?? null,
      preparacionFisica: filaPlan.preparacionFisica ?? null,
      fechaInicio:
        estado === EstadoPlan.PUBLICADO
          ? (filaPlan.fechaInicio ?? null)
          : (filaPlan.fechaInicioPropuesta ?? null),
      fechaFin: estado === EstadoPlan.PUBLICADO ? (filaPlan.fechaFin ?? null) : null,
      semanas: filaPlan.semanas ?? null,
      condicionVigencia,
      revision: filaPlan.revision,
      cantidadDias: diasVista.length,
      publicadoEn: filaPlan.publicadoEn ? filaPlan.publicadoEn.toISOString() : null,
      dias: diasVista,
      configuracionEstructuras,
    };
  }

  private async reconstruirAgregado(
    filaPlan: PlanEntrenamientoOrmEntity,
  ): Promise<PlanEntrenamiento> {
    const filasDias = await this.repoDia.find({
      where: { planId: filaPlan.id },
      order: { orden: 'ASC' },
    });

    const idsDias = filasDias.map((d) => d.id);
    const filasOcurrencias =
      idsDias.length > 0
        ? await this.repoOcurrencia.find({
            where: { diaPlanId: In(idsDias) },
            order: { orden: 'ASC' },
          })
        : [];
    const filasCalentamiento =
      idsDias.length > 0
        ? await this.repoCalentamiento.find({
            where: { diaPlanId: In(idsDias) },
            order: { orden: 'ASC' },
          })
        : [];

    const ocurrenciasPorDia = new Map<string, OcurrenciaPlanOrmEntity[]>();
    for (const oc of filasOcurrencias) {
      const lista = ocurrenciasPorDia.get(oc.diaPlanId) ?? [];
      lista.push(oc);
      ocurrenciasPorDia.set(oc.diaPlanId, lista);
    }

    const calentamientoPorDia = new Map<string, CalentamientoDiaPlanOrmEntity[]>();
    for (const cal of filasCalentamiento) {
      const lista = calentamientoPorDia.get(cal.diaPlanId) ?? [];
      lista.push(cal);
      calentamientoPorDia.set(cal.diaPlanId, lista);
    }

    const estado = filaPlan.estado as EstadoPlan;
    const modalidad = (filaPlan.modalidad as ModalidadPlan) ?? ModalidadPlan.INDIVIDUAL;

    const configuracionEstructuras: ConfiguracionEstructura[] = [];
    let configsOrm: PlanEstructuraConfigOrmEntity[] = [];
    let semanasOrm: PlanSemanaPrescripcionOrmEntity[] = [];
    const duracionSemanas = filaPlan.semanas ?? 4;

    if (modalidad === ModalidadPlan.CIRCUITO_SEMANAL) {
      configsOrm = await this.repoEstructuraConfig.find({ where: { planId: filaPlan.id } });
      semanasOrm = await this.repoSemanaPrescripcion.find({ where: { planId: filaPlan.id } });

      for (const b of BLOQUES_ESTRUCTURA_VALIDOS) {
        const cfg = configsOrm.find((c) => c.estructura === b);
        const sems = semanasOrm.filter((s) => s.estructura === b);
        configuracionEstructuras.push(
          ConfiguracionEstructura.crear(
            {
              estructura: b,
              micropausaSegundos: cfg?.micropausaSegundos ?? null,
              macropausaSegundos: cfg?.macropausaSegundos ?? null,
              semanas: sems.map((s) => ({
                semana: s.semana,
                vueltas: s.vueltas,
                repeticiones: s.repeticiones,
                segundos: s.segundos,
                rirObjetivo: s.rirObjetivo,
              })),
            },
            duracionSemanas,
          ),
        );
      }
    }

    const diasDominio: DiaPlan[] = filasDias.map((filaDia) => {
      const ocsFila = (ocurrenciasPorDia.get(filaDia.id) ?? []).sort((a, b) => a.orden - b.orden);
      const ocsDominio: OcurrenciaPlan[] = ocsFila.map((oc) => {
        const cargaNum =
          oc.cargaKg !== null && oc.cargaKg !== undefined ? Number(oc.cargaKg) : null;
        const datosBorrador = DatosPrescripcionBorrador.crear({
          modalidadReferencia: oc.modalidadReferencia as ModalidadEjercicio,
          admiteCargaReferencia: Boolean(oc.admiteCargaReferencia),
          convencionCargaReferencia:
            (oc.convencionCargaReferencia as ConvencionCarga | null) ?? null,
          cantidadSeries: oc.cantidadSeries ?? null,
          repeticionesPrescritas: oc.repeticionesPrescritas ?? null,
          segundosPrescritos: oc.segundosPrescritos ?? null,
          descansoSegundos: oc.descansoSegundos ?? null,
          cargaKg: cargaNum,
        });

        let fichaPublicada: FichaEjercicio | null = null;
        let prescripcionPublicada: Prescripcion | null = null;

        if (estado === EstadoPlan.PUBLICADO && oc.fichaNombre && oc.fichaModalidad) {
          fichaPublicada = FichaEjercicio.reconstruir({
            nombre: oc.fichaNombre,
            grupoMuscular: oc.fichaGrupoMuscular ?? '',
            modalidad: oc.fichaModalidad as ModalidadEjercicio,
            admiteCarga: Boolean(oc.fichaAdmiteCarga),
            convencionCarga: (oc.fichaConvencionCarga as ConvencionCarga | null) ?? null,
            indicaciones: oc.fichaIndicaciones ?? null,
            video: ReferenciaVideo.desdeIdPersistido(oc.fichaVideoId),
          });

          prescripcionPublicada = Prescripcion.crear({
            modalidad: fichaPublicada.modalidad,
            admiteCarga: fichaPublicada.admiteCarga,
            convencionCarga: fichaPublicada.convencionCarga,
            cantidadSeries: oc.cantidadSeries!,
            repeticionesPrescritas: oc.repeticionesPrescritas ?? null,
            segundosPrescritos: oc.segundosPrescritos ?? null,
            descansoSegundos: oc.descansoSegundos!,
            cargaKg: cargaNum !== null ? CargaKg.crear(cargaNum) : null,
          });
        }

        return OcurrenciaPlan.reconstruir({
          id: oc.id,
          ejercicioId: oc.ejercicioId,
          orden: oc.orden,
          bloque: (oc.bloque as BloqueEstructura | null) ?? null,
          datosBorrador,
          fichaPublicada,
          prescripcionPublicada,
        });
      });

      const calsFila = (calentamientoPorDia.get(filaDia.id) ?? []).sort(
        (a, b) => a.orden - b.orden,
      );
      const calsDominio: OcurrenciaPlan[] = calsFila.map((cal) => {
        const datosBorrador = DatosPrescripcionBorrador.crear({
          modalidadReferencia: cal.modalidadReferencia as ModalidadEjercicio,
          admiteCargaReferencia: Boolean(cal.admiteCargaReferencia),
          convencionCargaReferencia:
            (cal.convencionCargaReferencia as ConvencionCarga | null) ?? null,
          cantidadSeries: cal.cantidadSeries ?? null,
          repeticionesPrescritas: cal.repeticionesPrescritas ?? null,
          segundosPrescritos: cal.segundosPrescritos ?? null,
          descansoSegundos: null,
          cargaKg: null,
        });

        let fichaPublicada: FichaEjercicio | null = null;
        let prescripcionPublicada: Prescripcion | null = null;

        if (estado === EstadoPlan.PUBLICADO && cal.fichaNombre && cal.fichaModalidad) {
          fichaPublicada = FichaEjercicio.reconstruir({
            nombre: cal.fichaNombre,
            grupoMuscular: cal.fichaGrupoMuscular ?? '',
            modalidad: cal.fichaModalidad as ModalidadEjercicio,
            admiteCarga: Boolean(cal.fichaAdmiteCarga),
            convencionCarga: (cal.fichaConvencionCarga as ConvencionCarga | null) ?? null,
            indicaciones: cal.fichaIndicaciones ?? null,
            video: ReferenciaVideo.desdeIdPersistido(cal.fichaVideoId),
          });

          prescripcionPublicada = Prescripcion.crear({
            modalidad: fichaPublicada.modalidad,
            admiteCarga: fichaPublicada.admiteCarga,
            convencionCarga: fichaPublicada.convencionCarga,
            cantidadSeries: cal.cantidadSeries!,
            repeticionesPrescritas: cal.repeticionesPrescritas ?? null,
            segundosPrescritos: cal.segundosPrescritos ?? null,
            descansoSegundos: 0,
            cargaKg: null,
          });
        }

        return OcurrenciaPlan.reconstruir({
          id: cal.id,
          ejercicioId: cal.ejercicioId,
          orden: cal.orden,
          seccion: SeccionDiaPlan.CALENTAMIENTO,
          bloque: null,
          notaCalentamiento: cal.notaCalentamiento ?? null,
          datosBorrador,
          fichaPublicada,
          prescripcionPublicada,
        });
      });

      return DiaPlan.crear(filaDia.id, filaDia.orden, ocsDominio, calsDominio);
    });

    const vigenciaPublicada =
      estado === EstadoPlan.PUBLICADO && filaPlan.fechaInicio && filaPlan.semanas
        ? VigenciaPlan.reconstruir(
            filaPlan.fechaInicio,
            filaPlan.semanas,
            filaPlan.fechaFin ?? undefined,
          )
        : null;

    return PlanEntrenamiento.reconstruir({
      id: filaPlan.id,
      seriePlanId: filaPlan.seriePlanId ?? filaPlan.id,
      versionNumero: filaPlan.versionNumero ?? 1,
      planBaseId: filaPlan.planBaseId ?? null,
      reemplazadoPorPlanId: filaPlan.reemplazadoPorPlanId ?? null,
      reemplazadoEn: filaPlan.reemplazadoEn ?? null,
      motivoActualizacion: filaPlan.motivoActualizacion ?? null,
      alumnoId: filaPlan.alumnoId,
      autorId: filaPlan.autorId,
      estado,
      modalidad,
      configuracionEstructuras,
      nombre: filaPlan.nombre ?? null,
      objetivoEntrenamiento: filaPlan.objetivoEntrenamiento ?? null,
      preparacionFisica: filaPlan.preparacionFisica ?? null,
      fechaInicioPropuesta: filaPlan.fechaInicioPropuesta ?? null,
      semanas: filaPlan.semanas ?? null,
      vigenciaPublicada,
      revision: filaPlan.revision,
      dias: diasDominio,
      publicadoEn: filaPlan.publicadoEn ?? null,
    });
  }
}

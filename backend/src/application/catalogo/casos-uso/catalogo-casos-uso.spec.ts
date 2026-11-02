import { ConvencionCarga } from '../../../domain/catalogo/convencion-carga.enum';
import { Ejercicio } from '../../../domain/catalogo/ejercicio.entity';
import { ModalidadEjercicio } from '../../../domain/catalogo/modalidad-ejercicio.enum';
import { normalizarTextoParaBusqueda } from '../../../domain/catalogo/normalizador-texto.util';
import {
  FiltroCatalogoEjercicios,
  RepositorioEjercicio,
  VistaEjercicioCatalogo,
  mapearEjercicioAVistaCatalogo,
} from '../../../domain/catalogo/repositorio-ejercicio.interface';
import { CorreoElectronico } from '../../../domain/identidad/correo-electronico.vo';
import { Cuenta } from '../../../domain/identidad/cuenta.entity';
import { EstadoCuenta } from '../../../domain/identidad/estado-cuenta.enum';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { GeneradorIdentidad } from '../../identidad/contratos/generador-identidad.interface';
import { CrearEjercicioUseCase } from './crear-ejercicio.use-case';
import { DesactivarEjercicioUseCase } from './desactivar-ejercicio.use-case';
import { EditarEjercicioUseCase } from './editar-ejercicio.use-case';
import { ListarCatalogoEjerciciosUseCase } from './listar-catalogo-ejercicios.use-case';
import { ObtenerEjercicioUseCase } from './obtener-ejercicio.use-case';

class RepositorioCuentaFalso implements RepositorioCuenta {
  public cuentas = new Map<string, Cuenta>();

  public async buscarPorId(id: string): Promise<Cuenta | null> {
    return this.cuentas.get(id) ?? null;
  }

  public async buscarPorCorreo(): Promise<Cuenta | null> {
    return null;
  }

  public async buscarAdministradorInicial(): Promise<Cuenta | null> {
    return null;
  }

  public async listarProfesores(): Promise<Cuenta[]> {
    return [];
  }

  public async guardarNuevaConCredencial(cuenta: Cuenta, _hashContrasena: string): Promise<void> {
    void _hashContrasena;
    this.cuentas.set(cuenta.id, cuenta);
  }

  public async actualizarIdentidad(cuenta: Cuenta): Promise<void> {
    this.cuentas.set(cuenta.id, cuenta);
  }

  public async actualizarEstado(cuenta: Cuenta): Promise<void> {
    this.cuentas.set(cuenta.id, cuenta);
  }

  public async obtenerHashContrasena(): Promise<string | null> {
    return null;
  }

  public async actualizarHashContrasena(): Promise<void> {}
}

class RepositorioEjercicioEnMemoria implements RepositorioEjercicio {
  public ejercicios = new Map<string, Ejercicio>();

  public async guardar(ejercicio: Ejercicio): Promise<void> {
    const copia = Ejercicio.reconstruir({
      id: ejercicio.id,
      nombre: ejercicio.nombre,
      grupoMuscular: ejercicio.grupoMuscular,
      modalidad: ejercicio.modalidad,
      admiteCarga: ejercicio.admiteCarga,
      convencionCarga: ejercicio.convencionCarga,
      indicaciones: ejercicio.indicaciones,
      video: ejercicio.video,
      activo: ejercicio.activo,
      usadoEnPlanPublicado: ejercicio.usadoEnPlanPublicado,
    });
    this.ejercicios.set(copia.id, copia);
  }

  public async buscarPorId(id: string): Promise<Ejercicio | null> {
    const encontrado = this.ejercicios.get(id);
    if (!encontrado) {
      return null;
    }
    return Ejercicio.reconstruir({
      id: encontrado.id,
      nombre: encontrado.nombre,
      grupoMuscular: encontrado.grupoMuscular,
      modalidad: encontrado.modalidad,
      admiteCarga: encontrado.admiteCarga,
      convencionCarga: encontrado.convencionCarga,
      indicaciones: encontrado.indicaciones,
      video: encontrado.video,
      activo: encontrado.activo,
      usadoEnPlanPublicado: encontrado.usadoEnPlanPublicado,
    });
  }

  public async buscarCatalogo(
    filtro?: FiltroCatalogoEjercicios,
  ): Promise<VistaEjercicioCatalogo[]> {
    const busquedaNorm = filtro?.busquedaNombre
      ? normalizarTextoParaBusqueda(filtro.busquedaNombre)
      : '';
    const grupoNorm = filtro?.grupoMuscular
      ? normalizarTextoParaBusqueda(filtro.grupoMuscular)
      : '';

    return Array.from(this.ejercicios.values())
      .filter((ej) => {
        if (filtro?.soloActivos && !ej.activo) {
          return false;
        }
        if (busquedaNorm && !ej.nombreNormalizado.includes(busquedaNorm)) {
          return false;
        }
        if (grupoNorm && ej.grupoMuscularNormalizado !== grupoNorm) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const cmpNombre = a.nombreNormalizado.localeCompare(b.nombreNormalizado, 'es');
        if (cmpNombre !== 0) {
          return cmpNombre;
        }
        return a.id.localeCompare(b.id);
      })
      .map(mapearEjercicioAVistaCatalogo);
  }

  public async listarGruposMusculares(): Promise<string[]> {
    const mapa = new Map<string, string>();
    for (const ej of this.ejercicios.values()) {
      if (!mapa.has(ej.grupoMuscularNormalizado)) {
        mapa.set(ej.grupoMuscularNormalizado, ej.grupoMuscular);
      }
    }
    return Array.from(mapa.values()).sort((a, b) => a.localeCompare(b, 'es'));
  }
}

class GeneradorSecuencial implements GeneradorIdentidad {
  private n = 0;

  public generarUuid(): string {
    this.n += 1;
    return `ej-${String(this.n).padStart(3, '0')}`;
  }

  public generarTokenSeguro(): string {
    return 'tok';
  }
}

describe('Casos de Uso de Catálogo de Ejercicios (HU-03: MCA-03.1 a MCA-03.5, MR-04 a MR-06)', () => {
  let repoCuenta: RepositorioCuentaFalso;
  let repoEjercicio: RepositorioEjercicioEnMemoria;
  let generador: GeneradorSecuencial;
  let crearEjercicioUseCase: CrearEjercicioUseCase;
  let listarCatalogoUseCase: ListarCatalogoEjerciciosUseCase;
  let obtenerEjercicioUseCase: ObtenerEjercicioUseCase;
  let editarEjercicioUseCase: EditarEjercicioUseCase;
  let desactivarEjercicioUseCase: DesactivarEjercicioUseCase;

  beforeEach(async () => {
    repoCuenta = new RepositorioCuentaFalso();
    repoEjercicio = new RepositorioEjercicioEnMemoria();
    generador = new GeneradorSecuencial();

    await repoCuenta.guardarNuevaConCredencial(
      Cuenta.crearAdministradorInicial({
        id: 'admin-1',
        nombre: 'Admin',
        correo: CorreoElectronico.crear('admin@gimnasio.com'),
      }),
      'hash',
    );
    await repoCuenta.guardarNuevaConCredencial(
      Cuenta.crearProfesor({
        id: 'profe-a',
        nombre: 'Profesor A',
        correo: CorreoElectronico.crear('profea@gimnasio.com'),
      }),
      'hash',
    );
    await repoCuenta.guardarNuevaConCredencial(
      Cuenta.crearProfesor({
        id: 'profe-b',
        nombre: 'Profesor B',
        correo: CorreoElectronico.crear('profeb@gimnasio.com'),
      }),
      'hash',
    );
    await repoCuenta.guardarNuevaConCredencial(
      Cuenta.reconstruir({
        id: 'profe-inactivo',
        nombre: 'Profesor Inactivo',
        correo: 'inactivo@gimnasio.com',
        rol: RolCuenta.PROFESOR,
        estado: EstadoCuenta.INACTIVA,
        esAdministradorInicial: false,
      }),
      'hash',
    );
    await repoCuenta.guardarNuevaConCredencial(
      Cuenta.crearAlumno({
        id: 'alumno-1',
        nombre: 'Alumno Demo',
        correo: CorreoElectronico.crear('alumno@gimnasio.com'),
      }),
      'hash',
    );

    crearEjercicioUseCase = new CrearEjercicioUseCase(repoCuenta, repoEjercicio, generador);
    listarCatalogoUseCase = new ListarCatalogoEjerciciosUseCase(repoCuenta, repoEjercicio);
    obtenerEjercicioUseCase = new ObtenerEjercicioUseCase(repoCuenta, repoEjercicio);
    editarEjercicioUseCase = new EditarEjercicioUseCase(repoCuenta, repoEjercicio);
    desactivarEjercicioUseCase = new DesactivarEjercicioUseCase(repoCuenta, repoEjercicio);
  });

  it('MCA-03.1 y MCA-03.5: catálogo compartido entre profesores activos; permite nombres duplicados con identidad propia y rechaza a administrador, alumno o profesor inactivo', async () => {
    const ej1 = await crearEjercicioUseCase.ejecutar({
      profesorAutenticadoId: 'profe-a',
      nombre: 'Press militar',
      grupoMuscular: 'Hombros',
      modalidad: ModalidadEjercicio.REPETICIONES,
      admiteCarga: true,
      convencionCarga: ConvencionCarga.TOTAL,
      indicaciones: 'De pie con barra olímpica',
      enlaceVideo: 'https://www.youtube.com/watch?v=ABCDEFGHIJK',
    });

    // Otro profesor activo puede crear una variante con el mismo nombre y distinta convención
    const ej2 = await crearEjercicioUseCase.ejecutar({
      profesorAutenticadoId: 'profe-b',
      nombre: 'Press militar',
      grupoMuscular: 'Hombros',
      modalidad: ModalidadEjercicio.REPETICIONES,
      admiteCarga: true,
      convencionCarga: ConvencionCarga.POR_MANCUERNA,
      indicaciones: 'Sentado con mancuernas',
    });

    expect(ej1.id).not.toBe(ej2.id);

    // Profesor B consulta y ve ambos ejercicios del catálogo compartido
    const catalogoParaB = await listarCatalogoUseCase.ejecutar({
      profesorAutenticadoId: 'profe-b',
    });
    expect(catalogoParaB.ejercicios).toHaveLength(2);

    // Administrador, alumno y profesor inactivo son rechazados en todas las operaciones
    for (const actorNoAutorizado of ['admin-1', 'alumno-1']) {
      await expect(
        listarCatalogoUseCase.ejecutar({ profesorAutenticadoId: actorNoAutorizado }),
      ).rejects.toMatchObject({ codigo: 'ACCESO_PROHIBIDO' });
      await expect(
        obtenerEjercicioUseCase.ejecutar({
          profesorAutenticadoId: actorNoAutorizado,
          ejercicioId: ej1.id,
        }),
      ).rejects.toMatchObject({ codigo: 'ACCESO_PROHIBIDO' });
      await expect(
        crearEjercicioUseCase.ejecutar({
          profesorAutenticadoId: actorNoAutorizado,
          nombre: 'X',
          grupoMuscular: 'Y',
          modalidad: ModalidadEjercicio.TIEMPO,
          admiteCarga: false,
        }),
      ).rejects.toMatchObject({ codigo: 'ACCESO_PROHIBIDO' });
      await expect(
        editarEjercicioUseCase.ejecutar({
          profesorAutenticadoId: actorNoAutorizado,
          ejercicioId: ej1.id,
          nombre: 'X',
          grupoMuscular: 'Y',
          modalidad: ModalidadEjercicio.TIEMPO,
          admiteCarga: false,
        }),
      ).rejects.toMatchObject({ codigo: 'ACCESO_PROHIBIDO' });
      await expect(
        desactivarEjercicioUseCase.ejecutar({
          profesorAutenticadoId: actorNoAutorizado,
          ejercicioId: ej1.id,
        }),
      ).rejects.toMatchObject({ codigo: 'ACCESO_PROHIBIDO' });
    }

    await expect(
      listarCatalogoUseCase.ejecutar({ profesorAutenticadoId: 'profe-inactivo' }),
    ).rejects.toMatchObject({ codigo: 'NO_AUTORIZADO' });
  });

  it('MCA-03.2: busca por parte del nombre sin distinguir mayúsculas ni acentos, filtra por grupo muscular, combina ambos y ordena por nombre e ID', async () => {
    await crearEjercicioUseCase.ejecutar({
      profesorAutenticadoId: 'profe-a',
      nombre: 'Extensión de cuádriceps en sillón',
      grupoMuscular: 'Cuádriceps',
      modalidad: ModalidadEjercicio.REPETICIONES,
      admiteCarga: true,
      convencionCarga: ConvencionCarga.MAQUINA,
    });
    await crearEjercicioUseCase.ejecutar({
      profesorAutenticadoId: 'profe-a',
      nombre: 'Extensión de tríceps en polea',
      grupoMuscular: 'Tríceps',
      modalidad: ModalidadEjercicio.REPETICIONES,
      admiteCarga: true,
      convencionCarga: ConvencionCarga.MAQUINA,
    });
    await crearEjercicioUseCase.ejecutar({
      profesorAutenticadoId: 'profe-a',
      nombre: 'Sentadilla búlgara',
      grupoMuscular: 'Cuádriceps',
      modalidad: ModalidadEjercicio.REPETICIONES,
      admiteCarga: true,
      convencionCarga: ConvencionCarga.POR_MANCUERNA,
    });

    // Búsqueda parcial sin acentos ni mayúsculas ("EXTENSION")
    const porNombre = await listarCatalogoUseCase.ejecutar({
      profesorAutenticadoId: 'profe-a',
      busquedaNombre: 'EXTENSION',
    });
    expect(porNombre.ejercicios.map((e) => e.nombre)).toEqual([
      'Extensión de cuádriceps en sillón',
      'Extensión de tríceps en polea',
    ]);

    // Búsqueda + filtro de grupo muscular combinados
    const combinada = await listarCatalogoUseCase.ejecutar({
      profesorAutenticadoId: 'profe-a',
      busquedaNombre: 'extension',
      grupoMuscular: 'cuadriceps',
    });
    expect(combinada.ejercicios).toHaveLength(1);
    expect(combinada.ejercicios[0].nombre).toBe('Extensión de cuádriceps en sillón');

    // Sin coincidencias devuelve lista vacía
    const vacia = await listarCatalogoUseCase.ejecutar({
      profesorAutenticadoId: 'profe-a',
      busquedaNombre: 'Dominadas lastradas',
    });
    expect(vacia.ejercicios).toEqual([]);
  });

  it('MCA-03.3, MCA-03.4 y MCA-03.5: edita antes y después de usadoEnPlanPublicado, conserva datos ante error y desactiva conservando el registro', async () => {
    const creado = await crearEjercicioUseCase.ejecutar({
      profesorAutenticadoId: 'profe-a',
      nombre: 'Plancha frontal',
      grupoMuscular: 'Zona media',
      modalidad: ModalidadEjercicio.TIEMPO,
      admiteCarga: false,
      indicaciones: 'Mantener pelvis neutra',
      enlaceVideo: 'https://youtu.be/ABCDEFGHIJK',
    });

    // Error al editar con URL inválida no modifica lo guardado
    await expect(
      editarEjercicioUseCase.ejecutar({
        profesorAutenticadoId: 'profe-b',
        ejercicioId: creado.id,
        nombre: 'Nombre fallido',
        grupoMuscular: 'Otro',
        modalidad: ModalidadEjercicio.TIEMPO,
        admiteCarga: false,
        indicaciones: 'No debe guardarse',
        enlaceVideo: 'https://youtube.com/shorts/ID_CORTO',
      }),
    ).rejects.toMatchObject({ codigo: 'VIDEO_URL_INVALIDA' });

    const trasFallo = await obtenerEjercicioUseCase.ejecutar({
      profesorAutenticadoId: 'profe-a',
      ejercicioId: creado.id,
    });
    expect(trasFallo.nombre).toBe('Plancha frontal');
    expect(trasFallo.videoId).toBe('ABCDEFGHIJK');

    // Edición exitosa con enlace de YouTube Shorts y parámetros auxiliares
    const editadoConShorts = await editarEjercicioUseCase.ejecutar({
      profesorAutenticadoId: 'profe-b',
      ejercicioId: creado.id,
      nombre: 'Plancha frontal',
      grupoMuscular: 'Zona media',
      modalidad: ModalidadEjercicio.TIEMPO,
      admiteCarga: false,
      indicaciones: 'Indicaciones actualizadas',
      enlaceVideo: 'https://www.youtube.com/shorts/SHORTVID123/?si=compartir123',
    });
    expect(editadoConShorts.videoId).toBe('SHORTVID123');
    expect(editadoConShorts.videoUrlEmbed).toBe('https://www.youtube.com/embed/SHORTVID123');

    // Simulación de primer uso en plan publicado (regla de dominio MR-05)
    const entidad = await repoEjercicio.buscarPorId(creado.id);
    entidad!.marcarUsadoEnPlanPublicado();
    await repoEjercicio.guardar(entidad!);

    await expect(
      editarEjercicioUseCase.ejecutar({
        profesorAutenticadoId: 'profe-b',
        ejercicioId: creado.id,
        nombre: 'Plancha lateral',
        grupoMuscular: 'Zona media',
        modalidad: ModalidadEjercicio.TIEMPO,
        admiteCarga: false,
        indicaciones: 'Cambio inválido de nombre',
      }),
    ).rejects.toMatchObject({ codigo: 'EJERCICIO_CARACTERISTICAS_CONGELADAS' });

    const editadoPermitido = await editarEjercicioUseCase.ejecutar({
      profesorAutenticadoId: 'profe-b',
      ejercicioId: creado.id,
      nombre: 'Plancha frontal',
      grupoMuscular: 'Zona media',
      modalidad: ModalidadEjercicio.TIEMPO,
      admiteCarga: false,
      indicaciones: 'Activar abdomen y glúteos durante todo el bloque',
      enlaceVideo: '',
    });
    expect(editadoPermitido.indicaciones).toBe('Activar abdomen y glúteos durante todo el bloque');
    expect(editadoPermitido.videoId).toBeNull();

    // Desactivar conserva el registro con activo = false
    const desactivado = await desactivarEjercicioUseCase.ejecutar({
      profesorAutenticadoId: 'profe-a',
      ejercicioId: creado.id,
    });
    expect(desactivado.activo).toBe(false);

    const consultadoDesactivado = await obtenerEjercicioUseCase.ejecutar({
      profesorAutenticadoId: 'profe-b',
      ejercicioId: creado.id,
    });
    expect(consultadoDesactivado.activo).toBe(false);
    expect(consultadoDesactivado.nombre).toBe('Plancha frontal');
  });
});

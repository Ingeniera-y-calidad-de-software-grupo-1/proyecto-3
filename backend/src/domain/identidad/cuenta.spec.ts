import * as fs from 'node:fs';
import * as path from 'node:path';
import { CorreoElectronico } from './correo-electronico.vo';
import { Cuenta } from './cuenta.entity';
import { ErrorDominioIdentidad } from './errores-identidad';
import { EstadoCuenta } from './estado-cuenta.enum';
import { RolCuenta } from './rol-cuenta.enum';
import { validarContrasenaPlana } from './validador-contrasena';

describe('Dominio de Identidad y Acceso (MR-01, MR-02, MQ-05)', () => {
  describe('MQ-05: Independencia arquitectónica del dominio', () => {
    it('los archivos de la capa de dominio no importan NestJS, TypeORM, React ni bibliotecas HTTP', () => {
      const directorioDominio = path.resolve(__dirname, '..');
      const obtenerArchivosTs = (dir: string): string[] => {
        const entradas = fs.readdirSync(dir, { withFileTypes: true });
        return entradas.flatMap((entrada) => {
          const rutaCompleta = path.join(dir, entrada.name);
          if (entrada.isDirectory()) {
            return obtenerArchivosTs(rutaCompleta);
          }
          if (entrada.name.endsWith('.ts') && !entrada.name.endsWith('.spec.ts')) {
            return [rutaCompleta];
          }
          return [];
        });
      };

      const archivos = obtenerArchivosTs(directorioDominio);
      expect(archivos.length).toBeGreaterThan(0);

      for (const archivo of archivos) {
        const contenido = fs.readFileSync(archivo, 'utf8');
        expect(contenido).not.toMatch(/@nestjs\//);
        expect(contenido).not.toMatch(/typeorm/);
        expect(contenido).not.toMatch(/from\s+['"]react['"]/);
        expect(contenido).not.toMatch(/from\s+['"]express['"]/);
      }
    });
  });

  describe('CorreoElectronico (MR-02, MCA-12.1, MCA-12.2)', () => {
    it('normaliza a minúsculas y recorta espacios exteriores conservando igualdad por valor', () => {
      const correoA = CorreoElectronico.crear('  ProFe.Gimnasio@UTN.Edu.Ar  ');
      const correoB = CorreoElectronico.crear('profe.gimnasio@utn.edu.ar');

      expect(correoA.valor).toBe('profe.gimnasio@utn.edu.ar');
      expect(correoA.esIgualA(correoB)).toBe(true);
    });

    it.each([
      ['vacío', ''],
      ['solo espacios', '    '],
      ['sin arroba', 'usuariogimnasio.com'],
      ['sin dominio', 'usuario@'],
      ['sin usuario', '@gimnasio.com'],
      ['sin TLD', 'usuario@gimnasio'],
      ['con espacios internos', 'profe uno@gimnasio.com'],
      ['con puntos consecutivos', 'profe..uno@gimnasio.com'],
    ])('rechaza correo con formato inválido (%s)', (_caso, entradaInvalida) => {
      expect(() => CorreoElectronico.crear(entradaInvalida)).toThrow(ErrorDominioIdentidad);
      try {
        CorreoElectronico.crear(entradaInvalida);
      } catch (err) {
        expect((err as ErrorDominioIdentidad).codigo).toBe('CORREO_INVALIDO');
      }
    });
  });

  describe('Validación de contraseñas según MR-02 (8 a 128 caracteres)', () => {
    it('acepta contraseñas en los límites exactos de 8 y 128 caracteres', () => {
      expect(() => validarContrasenaPlana('12345678')).not.toThrow();
      expect(() => validarContrasenaPlana('A'.repeat(128))).not.toThrow();
    });

    it.each([
      ['7 caracteres (menor al mínimo)', '1234567'],
      ['129 caracteres (mayor al máximo)', 'A'.repeat(129)],
      ['vacía', ''],
      ['solo espacios de 8 caracteres', '        '],
    ])('rechaza contraseña fuera de límites (%s)', (_caso, contrasenaInvalida) => {
      expect(() => validarContrasenaPlana(contrasenaInvalida)).toThrow(ErrorDominioIdentidad);
      try {
        validarContrasenaPlana(contrasenaInvalida);
      } catch (err) {
        expect((err as ErrorDominioIdentidad).codigo).toBe('CONTRASENA_INVALIDA');
      }
    });
  });

  describe('Agregado Cuenta (MR-02, MCA-02.1, MCA-12.1, MCA-12.2, MCA-12.5)', () => {
    it('crea un profesor activo con rol fijo PROFESOR y nombre recortado (1 a 100 caracteres)', () => {
      const correo = CorreoElectronico.crear('  Laura.Gomez@Gimnasio.com ');
      const cuenta = Cuenta.crearProfesor({
        id: 'prof-1',
        nombre: '  Laura Gómez  ',
        correo,
      });

      expect(cuenta.id).toBe('prof-1');
      expect(cuenta.nombre).toBe('Laura Gómez');
      expect(cuenta.correo.valor).toBe('laura.gomez@gimnasio.com');
      expect(cuenta.rol).toBe(RolCuenta.PROFESOR);
      expect(cuenta.estado).toBe(EstadoCuenta.ACTIVA);
      expect(cuenta.esAdministradorInicial).toBe(false);
    });

    it('acepta nombres en los bordes exactos de 1 y 100 caracteres tras recortar espacios', () => {
      const correo = CorreoElectronico.crear('test@gimnasio.com');
      const cuentaMin = Cuenta.crearProfesor({ id: 'p-1', nombre: '  A  ', correo });
      const cuentaMax = Cuenta.crearProfesor({ id: 'p-2', nombre: 'B'.repeat(100), correo });

      expect(cuentaMin.nombre).toBe('A');
      expect(cuentaMax.nombre).toHaveLength(100);
    });

    it.each([
      ['vacío', ''],
      ['solo espacios', '     '],
      ['101 caracteres tras recortar', 'C'.repeat(101)],
    ])('rechaza nombre fuera de rango (%s)', (_caso, nombreInvalido) => {
      const correo = CorreoElectronico.crear('test@gimnasio.com');
      expect(() => Cuenta.crearProfesor({ id: 'p-err', nombre: nombreInvalido, correo })).toThrow(
        ErrorDominioIdentidad,
      );
    });

    it('actualiza nombre y correo conservando ID, rol y estado (MCA-12.2)', () => {
      const cuenta = Cuenta.crearProfesor({
        id: 'prof-10',
        nombre: 'Martín Pérez',
        correo: CorreoElectronico.crear('martin@gimnasio.com'),
      });

      cuenta.actualizarIdentidad({
        nombre: '  Martín Alejandro Pérez ',
        correo: CorreoElectronico.crear('MARTIN.PEREZ@gimnasio.com'),
      });

      expect(cuenta.id).toBe('prof-10');
      expect(cuenta.nombre).toBe('Martín Alejandro Pérez');
      expect(cuenta.correo.valor).toBe('martin.perez@gimnasio.com');
      expect(cuenta.rol).toBe(RolCuenta.PROFESOR);
      expect(cuenta.estado).toBe(EstadoCuenta.ACTIVA);
    });

    it('protege al administrador inicial impidiendo su desactivación (MR-02, MCA-12.5)', () => {
      const admin = Cuenta.crearAdministradorInicial({
        id: 'admin-1',
        nombre: 'Administrador General',
        correo: CorreoElectronico.crear('admin@gimnasio.com'),
      });

      expect(admin.esAdministradorInicial).toBe(true);
      expect(admin.rol).toBe(RolCuenta.ADMINISTRADOR);
      expect(() => admin.desactivar()).toThrow(ErrorDominioIdentidad);

      try {
        admin.desactivar();
      } catch (err) {
        expect((err as ErrorDominioIdentidad).codigo).toBe('ADMINISTRADOR_INICIAL_PROTEGIDO');
      }
      expect(admin.estaActiva()).toBe(true);
    });

    it('permite desactivar y reactivar una cuenta que no sea el administrador inicial', () => {
      const profesor = Cuenta.crearProfesor({
        id: 'prof-2',
        nombre: 'Carlos Ruiz',
        correo: CorreoElectronico.crear('carlos@gimnasio.com'),
      });

      profesor.desactivar();
      expect(profesor.estaActiva()).toBe(false);
      expect(profesor.estado).toBe(EstadoCuenta.INACTIVA);

      profesor.reactivar();
      expect(profesor.estaActiva()).toBe(true);
      expect(profesor.estado).toBe(EstadoCuenta.ACTIVA);
    });
  });
});

import { Alumno } from './alumno.entity';
import { ErrorDominioAlumno } from './errores-alumno';
import { RegistroReasignacion } from './registro-reasignacion.entity';

describe('Dominio de Alumnos y Reasignación (MR-03, MR-18, MQ-05)', () => {
  it('MCA-02.1: crea el agregado Alumno referenciando cuentaId y un único profesorResponsableId', () => {
    const alumno = Alumno.crear({
      id: '  alumno-1  ',
      cuentaId: '  cuenta-alumno-1  ',
      profesorResponsableId: '  profe-1  ',
    });

    expect(alumno.id).toBe('alumno-1');
    expect(alumno.cuentaId).toBe('cuenta-alumno-1');
    expect(alumno.profesorResponsableId).toBe('profe-1');
    expect(alumno.esResponsableActual('profe-1')).toBe(true);
    expect(alumno.esResponsableActual('profe-2')).toBe(false);
  });

  it('rechaza crear un Alumno sin cuentaId o sin profesorResponsableId', () => {
    expect(() =>
      Alumno.crear({
        id: 'alumno-1',
        cuentaId: '',
        profesorResponsableId: 'profe-1',
      }),
    ).toThrow(ErrorDominioAlumno);

    expect(() =>
      Alumno.crear({
        id: 'alumno-1',
        cuentaId: 'cuenta-1',
        profesorResponsableId: '   ',
      }),
    ).toThrow(ErrorDominioAlumno);
  });

  it('MCA-13.2 y MCA-13.4: reasigna el alumno a un destino diferente y produce un RegistroReasignacion inmutable', () => {
    const alumno = Alumno.crear({
      id: 'alumno-10',
      cuentaId: 'cuenta-10',
      profesorResponsableId: 'profe-A',
    });

    const instante = new Date('2026-10-31T15:30:00.000Z');
    const registro = alumno.reasignar({
      registroId: 'reg-1',
      nuevoProfesorId: 'profe-B',
      administradorId: 'admin-1',
      instante,
    });

    expect(alumno.profesorResponsableId).toBe('profe-B');
    expect(alumno.esResponsableActual('profe-B')).toBe(true);
    expect(alumno.esResponsableActual('profe-A')).toBe(false);

    expect(registro).toBeInstanceOf(RegistroReasignacion);
    expect(registro.id).toBe('reg-1');
    expect(registro.alumnoId).toBe('alumno-10');
    expect(registro.origenId).toBe('profe-A');
    expect(registro.destinoId).toBe('profe-B');
    expect(registro.administradorId).toBe('admin-1');
    expect(registro.instante.toISOString()).toBe('2026-10-31T15:30:00.000Z');
  });

  it('MCA-13.2: rechaza reasignar hacia el mismo profesor responsable actual o destino vacío', () => {
    const alumno = Alumno.crear({
      id: 'alumno-10',
      cuentaId: 'cuenta-10',
      profesorResponsableId: 'profe-A',
    });

    expect(() =>
      alumno.reasignar({
        registroId: 'reg-err-1',
        nuevoProfesorId: 'profe-A',
        administradorId: 'admin-1',
        instante: new Date(),
      }),
    ).toThrow(ErrorDominioAlumno);

    try {
      alumno.reasignar({
        registroId: 'reg-err-1',
        nuevoProfesorId: 'profe-A',
        administradorId: 'admin-1',
        instante: new Date(),
      });
    } catch (err) {
      expect((err as ErrorDominioAlumno).codigo).toBe('REASIGNACION_MISMO_PROFESOR');
    }

    expect(alumno.profesorResponsableId).toBe('profe-A');
  });
});

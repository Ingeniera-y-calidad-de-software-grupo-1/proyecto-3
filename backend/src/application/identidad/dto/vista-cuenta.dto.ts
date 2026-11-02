import { Cuenta } from '../../../domain/identidad/cuenta.entity';
import { EstadoCuenta } from '../../../domain/identidad/estado-cuenta.enum';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';

/**
 * Vista pública de una cuenta autenticada o listada (sin contraseñas, hashes ni tokens).
 * Cumple CA-01.1, CA-01.4, CA-12.2 y MQ-01.
 */
export interface VistaCuentaDto {
  id: string;
  nombre: string;
  correo: string;
  rol: RolCuenta;
  estado: EstadoCuenta;
}

export function mapearCuentaAVista(cuenta: Cuenta): VistaCuentaDto {
  return {
    id: cuenta.id,
    nombre: cuenta.nombre,
    correo: cuenta.correo.valor,
    rol: cuenta.rol,
    estado: cuenta.estado,
  };
}

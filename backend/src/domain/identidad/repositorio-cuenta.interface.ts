import { CorreoElectronico } from './correo-electronico.vo';
import { Cuenta } from './cuenta.entity';

export const REPOSITORIO_CUENTA = Symbol('REPOSITORIO_CUENTA');

/**
 * Contrato de persistencia del agregado Cuenta (DOC-03-DOM §9.1).
 * Definido hacia el interior del dominio; no filtra entidades ORM ni QueryBuilder.
 */
export interface RepositorioCuenta {
  buscarPorId(id: string): Promise<Cuenta | null>;
  buscarPorCorreo(correo: CorreoElectronico): Promise<Cuenta | null>;
  buscarAdministradorInicial(): Promise<Cuenta | null>;
  listarProfesores(): Promise<Cuenta[]>;
  guardarNuevaConCredencial(cuenta: Cuenta, hashContrasena: string): Promise<void>;
  actualizarIdentidad(cuenta: Cuenta): Promise<void>;
  actualizarEstado(cuenta: Cuenta): Promise<void>;
  obtenerHashContrasena(cuentaId: string): Promise<string | null>;
  actualizarHashContrasena(cuentaId: string, nuevoHash: string): Promise<void>;
}

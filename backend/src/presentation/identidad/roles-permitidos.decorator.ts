import { SetMetadata } from '@nestjs/common';
import { RolCuenta } from '../../domain/identidad/rol-cuenta.enum';

export const ROLES_PERMITIDOS_KEY = 'rolesPermitidos';

export const RolesPermitidos = (...roles: RolCuenta[]) => SetMetadata(ROLES_PERMITIDOS_KEY, roles);

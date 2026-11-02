import { Injectable } from '@nestjs/common';
import { randomBytes, randomUUID } from 'node:crypto';
import { GeneradorIdentidad } from '../../../application/identidad/contratos/generador-identidad.interface';

@Injectable()
export class GeneradorIdentidadCripto implements GeneradorIdentidad {
  public generarUuid(): string {
    return randomUUID();
  }

  public generarTokenSeguro(bytes = 32): string {
    return randomBytes(bytes).toString('hex');
  }
}

import { Injectable } from '@nestjs/common';
import { RelojSistema } from '../../../application/identidad/contratos/reloj-sistema.interface';

@Injectable()
export class RelojSistemaReal implements RelojSistema {
  public ahora(): Date {
    return new Date();
  }
}

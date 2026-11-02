import { Injectable } from '@nestjs/common';
import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { ServicioHashContrasena } from '../../../application/identidad/contratos/servicio-hash-contrasena.interface';

/**
 * Servicio de hashing seguro de contraseñas utilizando `node:crypto.scrypt`
 * (biblioteca estándar mantenida de Node.js, conforme a NIST SP 800-132 y DOC-02-HU §5).
 *
 * Formato almacenado:
 * `scrypt$N=<N>,r=<r>,p=<p>$<saltBase64>$<hashBase64>`
 */
@Injectable()
export class ServicioHashScrypt implements ServicioHashContrasena {
  private static readonly ALGORITMO = 'scrypt';
  private static readonly COSTO_N = 16384; // 2^14
  private static readonly BLOQUE_R = 8;
  private static readonly PARALELISMO_P = 1;
  private static readonly LONGITUD_CLAVE = 64;
  private static readonly LONGITUD_SAL = 16;

  public async generarHash(contrasenaPlana: string): Promise<string> {
    const sal = randomBytes(ServicioHashScrypt.LONGITUD_SAL);
    const derivado = await this.derivarClave(
      contrasenaPlana,
      sal,
      ServicioHashScrypt.COSTO_N,
      ServicioHashScrypt.BLOQUE_R,
      ServicioHashScrypt.PARALELISMO_P,
      ServicioHashScrypt.LONGITUD_CLAVE,
    );

    const parametros = `N=${ServicioHashScrypt.COSTO_N},r=${ServicioHashScrypt.BLOQUE_R},p=${ServicioHashScrypt.PARALELISMO_P}`;
    return `${ServicioHashScrypt.ALGORITMO}$${parametros}$${sal.toString('base64')}$${derivado.toString('base64')}`;
  }

  public async verificar(contrasenaPlana: string, hashAlmacenado: string): Promise<boolean> {
    if (typeof hashAlmacenado !== 'string') {
      return false;
    }

    const partes = hashAlmacenado.split('$');
    if (partes.length !== 4 || partes[0] !== ServicioHashScrypt.ALGORITMO) {
      return false;
    }

    const [, parametrosStr, salB64, hashB64] = partes;
    const matchParams = /^N=(\d+),r=(\d+),p=(\d+)$/.exec(parametrosStr);
    if (!matchParams) {
      return false;
    }

    const costoN = parseInt(matchParams[1], 10);
    const bloqueR = parseInt(matchParams[2], 10);
    const paralelismoP = parseInt(matchParams[3], 10);

    try {
      const sal = Buffer.from(salB64, 'base64');
      const esperado = Buffer.from(hashB64, 'base64');
      if (sal.length === 0 || esperado.length === 0) {
        return false;
      }

      const calculado = await this.derivarClave(
        contrasenaPlana,
        sal,
        costoN,
        bloqueR,
        paralelismoP,
        esperado.length,
      );

      if (calculado.length !== esperado.length) {
        return false;
      }

      return timingSafeEqual(calculado, esperado);
    } catch {
      return false;
    }
  }

  private derivarClave(
    contrasena: string,
    sal: Buffer,
    N: number,
    r: number,
    p: number,
    keylen: number,
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      scryptCallback(
        contrasena,
        sal,
        keylen,
        { N, r, p, maxmem: 64 * 1024 * 1024 },
        (err, derivedKey) => {
          if (err) {
            reject(err);
          } else {
            resolve(derivedKey);
          }
        },
      );
    });
  }
}

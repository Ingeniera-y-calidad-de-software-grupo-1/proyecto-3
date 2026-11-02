import { ServicioHashScrypt } from './servicio-hash-scrypt';

describe('ServicioHashScrypt (MQ-01, CA-01.4)', () => {
  const servicio = new ServicioHashScrypt();

  it('genera hashes con sal aleatoria y verifica correctamente la contraseña plana', async () => {
    const hash1 = await servicio.generarHash('MiContrasenaSegura123');
    const hash2 = await servicio.generarHash('MiContrasenaSegura123');

    expect(hash1).not.toBe(hash2);
    expect(hash1.startsWith('scrypt$N=16384,r=8,p=1$')).toBe(true);
    expect(hash1).not.toContain('MiContrasenaSegura123');

    await expect(servicio.verificar('MiContrasenaSegura123', hash1)).resolves.toBe(true);
    await expect(servicio.verificar('MiContrasenaSegura123', hash2)).resolves.toBe(true);
    await expect(servicio.verificar('OtraContrasenaDistinta', hash1)).resolves.toBe(false);
  });

  it('rechaza hashes malformados o adulterados sin lanzar excepciones no controladas', async () => {
    await expect(servicio.verificar('Clave1234', 'formato-invalido')).resolves.toBe(false);
    await expect(servicio.verificar('Clave1234', 'scrypt$N=16384$abc$def')).resolves.toBe(false);
  });
});

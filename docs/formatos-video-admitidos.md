# Especificación de Formatos de Video Admitidos (MR-06 y Aclaración 12.1)

## 1. Contexto y Reglas de Negocio

En el marco del **Catálogo Compartido de Ejercicios (HU-03)**, la regla **MR-06** y la aclaración del apartado **12.1** del Análisis de Dominio establecen que los videos demostrativos son opcionales y deben vincularse exclusivamente a YouTube.

Para brindar mayor flexibilidad a los profesores que utilizan contenido en formato vertical moderno, se amplió el objeto de valor `ReferenciaVideo` para aceptar enlaces de **YouTube Shorts**, preservando todas las restricciones de seguridad y normalización existentes.

---

## 2. Formatos Admitidos

El sistema admite los siguientes formatos de entrada:

| Tipo                              | Formato de URL                                                           | Ejemplos válidos                                                                                                                                                                                                         |
| :-------------------------------- | :----------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Videos estándar de YouTube**    | `https://youtube.com/watch?v=ID`<br>`https://www.youtube.com/watch?v=ID` | `https://www.youtube.com/watch?v=dQw4w9WgXcQ`<br>`https://youtube.com/watch?v=A1b2_C3-d4E&t=45s`                                                                                                                         |
| **YouTube Shorts** _(Ampliación)_ | `https://youtube.com/shorts/ID`<br>`https://www.youtube.com/shorts/ID`   | `https://youtube.com/shorts/ABCDEFGHIJK`<br>`https://www.youtube.com/shorts/A1b2_C3-d4E/`<br>`https://www.youtube.com/shorts/ABCDEFGHIJK?si=abc123xyz`<br>`https://youtube.com/shorts/ABCDEFGHIJK/?si=xyz&feature=share` |
| **Enlaces cortos youtu.be**       | `https://youtu.be/ID`                                                    | `https://youtu.be/ABCDEFGHIJK`<br>`https://youtu.be/ABCDEFGHIJK/`<br>`https://youtu.be/ABCDEFGHIJK?si=abc123`                                                                                                            |

### Tratamiento de parámetros y barras finales

- **Barra final (`/`):** Es opcional tanto en YouTube Shorts (`/shorts/ID/`) como en enlaces cortos (`youtu.be/ID/`).
- **Parámetros auxiliares:** Parámetros de compartir (`si`, `feature`), tiempo (`t`) o listas (`list`) se descartan automáticamente durante el parseo, almacenando en base de datos únicamente el identificador alfanumérico limpio de 11 caracteres.

---

## 3. Restricciones de Seguridad e Invariantes

El objeto de valor `ReferenciaVideo` aplica las siguientes validaciones estrictas:

1. **Protocolo:** Requiere estrictamente `https://`. Se rechaza cualquier enlace `http://`.
2. **Hosts permitidos:** Únicamente `youtube.com`, `www.youtube.com` y `youtu.be`. Se rechazan subdominios móviles (`m.youtube.com`), derivados (`music.youtube.com`), dominios impostores (`notyoutube.com`) o ataques de sufijo (`youtube.com.attacker.com`).
3. **Credenciales y puertos:** Se rechazan URLs con credenciales embebidas (`https://user:pass@youtube.com/...`) y puertos explícitos (`:443`, `:8080`).
4. **Validación del ID:** El identificador debe tener exactamente **11 caracteres** pertenecientes al conjunto ASCII `[A-Za-z0-9_-]`. Se rechazan IDs incompletos, excedidos o con caracteres especiales.
5. **Rutas no autorizadas:** Se rechazan enlaces con subrutas extra (ej. `/shorts/ID/extra` o `youtu.be/ID/extra`), rutas `/embed/` directas o rutas sin identificador (`/shorts` o `/shorts/`).
6. **Inyección de código:** Se rechazan cadenas con etiquetas HTML o `<iframe ...>`.

---

## 4. Reproducción e Integración

- **Almacenamiento:** En la tabla `ejercicios_catalogo` se persiste exclusivamente la columna `videoId` (`VARCHAR(11)`).
- **Reproductor embebido:** La URL del iframe se genera siempre mediante la ruta canónica estándar:
  ```text
  https://www.youtube.com/embed/{videoId}
  ```
  **No se utiliza `/shorts/` como URL de iframe**, garantizando compatibilidad total con la política de inserción de YouTube.
- **Reproducción bajo demanda:** El iframe no posee parámetro `autoplay`. Al cerrar la vista modal o la sección de detalle, el componente desmonta el iframe deteniendo inmediatamente la reproducción de audio y video.
- **Enlace alternativo:** Se expone la URL externa `https://www.youtube.com/watch?v={videoId}` para permitir abrir el video directamente en la plataforma oficial ante restricciones del navegador.

import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { CodigoErrorAlumno, ErrorDominioAlumno } from '../../domain/alumnos/errores-alumno';
import { CodigoErrorCatalogo, ErrorDominioCatalogo } from '../../domain/catalogo/errores-catalogo';
import {
  CodigoErrorIdentidad,
  ErrorDominioIdentidad,
} from '../../domain/identidad/errores-identidad';
import { CodigoErrorPlan, ErrorDominioPlan } from '../../domain/planes/errores-plan';
import { CodigoErrorSesion, ErrorDominioSesion } from '../../domain/sesiones/errores-sesion';
import {
  CodigoErrorMedicion,
  ErrorDominioMedicion,
} from '../../domain/mediciones/errores-medicion';

@Catch(
  ErrorDominioIdentidad,
  ErrorDominioAlumno,
  ErrorDominioCatalogo,
  ErrorDominioPlan,
  ErrorDominioSesion,
  ErrorDominioMedicion,
)
export class ErrorIdentidadExceptionFilter implements ExceptionFilter {
  public catch(
    exception:
      | ErrorDominioIdentidad
      | ErrorDominioAlumno
      | ErrorDominioCatalogo
      | ErrorDominioPlan
      | ErrorDominioSesion
      | ErrorDominioMedicion,
    host: ArgumentsHost,
  ): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.BAD_REQUEST;
    if (exception instanceof ErrorDominioAlumno) {
      status = this.mapearEstadoHttpAlumno(exception.codigo);
    } else if (exception instanceof ErrorDominioCatalogo) {
      status = this.mapearEstadoHttpCatalogo(exception.codigo);
    } else if (exception instanceof ErrorDominioPlan) {
      status = this.mapearEstadoHttpPlan(exception.codigo);
    } else if (exception instanceof ErrorDominioSesion) {
      status = this.mapearEstadoHttpSesion(exception.codigo);
    } else if (exception instanceof ErrorDominioMedicion) {
      status = this.mapearEstadoHttpMedicion(exception.codigo);
    } else {
      status = this.mapearEstadoHttpIdentidad(exception.codigo);
    }

    response.status(status).json({
      codigo: exception.codigo,
      mensaje: exception.message,
    });
  }

  private mapearEstadoHttpIdentidad(codigo: CodigoErrorIdentidad): number {
    switch (codigo) {
      case 'CREDENCIALES_INVALIDAS':
      case 'NO_AUTORIZADO':
        return HttpStatus.UNAUTHORIZED;
      case 'ACCESO_PROHIBIDO':
      case 'ADMINISTRADOR_INICIAL_PROTEGIDO':
        return HttpStatus.FORBIDDEN;
      case 'CUENTA_NO_ENCONTRADA':
        return HttpStatus.NOT_FOUND;
      case 'CORREO_DUPLICADO':
      case 'DESACTIVACION_PROFESOR_CON_ALUMNOS':
        return HttpStatus.CONFLICT;
      case 'NOMBRE_CUENTA_INVALIDO':
      case 'CORREO_INVALIDO':
      case 'CONTRASENA_INVALIDA':
      case 'ROL_CUENTA_INVALIDO':
      case 'CONTRASENA_ACTUAL_INCORRECTA':
      default:
        return HttpStatus.BAD_REQUEST;
    }
  }

  private mapearEstadoHttpAlumno(codigo: CodigoErrorAlumno): number {
    switch (codigo) {
      case 'ALUMNO_NO_ENCONTRADO':
        return HttpStatus.NOT_FOUND;
      case 'REASIGNACION_MISMO_PROFESOR':
      case 'DESTINO_REASIGNACION_INVALIDO':
      case 'PROFESOR_RESPONSABLE_INVALIDO':
      case 'ALUMNO_CON_RESPONSABLE_ASIGNADO':
      default:
        return HttpStatus.BAD_REQUEST;
    }
  }

  private mapearEstadoHttpCatalogo(codigo: CodigoErrorCatalogo): number {
    switch (codigo) {
      case 'EJERCICIO_NO_ENCONTRADO':
        return HttpStatus.NOT_FOUND;
      case 'EJERCICIO_CARACTERISTICAS_CONGELADAS':
      case 'EJERCICIO_YA_INACTIVO':
        return HttpStatus.CONFLICT;
      case 'DATOS_EJERCICIO_INVALIDOS':
      case 'COMBINACION_CARGA_INVALIDA':
      case 'VIDEO_URL_INVALIDA':
      default:
        return HttpStatus.BAD_REQUEST;
    }
  }

  private mapearEstadoHttpPlan(codigo: CodigoErrorPlan): number {
    switch (codigo) {
      case 'PLAN_NO_ENCONTRADO':
        return HttpStatus.NOT_FOUND;
      case 'CONFLICTO_REVISION_PLAN':
      case 'PLAN_PUBLICADO_INMUTABLE':
      case 'PLAN_VERSION_DESACTUALIZADA':
      case 'PLAN_VENCIDO_NO_MODIFICABLE':
      case 'BORRADOR_NO_DESCARTABLE':
      case 'VIGENCIA_SUPERPUESTA':
      case 'EJERCICIO_INACTIVO_EN_PLAN':
      case 'PRESCRIPCION_INCOMPATIBLE_CON_CATALOGO':
      case 'ALUMNO_NO_ACTIVO_PARA_PLAN':
        return HttpStatus.CONFLICT;
      case 'DATOS_PLAN_INVALIDOS':
      case 'PRESCRIPCION_INVALIDA':
      case 'ESTRUCTURA_PLAN_INVALIDA':
      case 'FECHA_VIGENCIA_INVALIDA':
      default:
        return HttpStatus.BAD_REQUEST;
    }
  }

  private mapearEstadoHttpSesion(codigo: CodigoErrorSesion): number {
    switch (codigo) {
      case 'SESION_NO_ENCONTRADA':
      case 'DIA_PLAN_NO_ENCONTRADO':
        return HttpStatus.NOT_FOUND;
      case 'PLAN_NO_VIGENTE_PARA_INICIAR':
      case 'PLAN_VERSION_REEMPLAZADA':
      case 'SESION_YA_EN_CURSO':
      case 'SESION_CERRADA_INMUTABLE':
      case 'CONFLICTO_REVISION_SESION':
      case 'ALUMNO_NO_ACTIVO_PARA_SESION':
        return HttpStatus.CONFLICT;
      case 'DATOS_SESION_INVALIDOS':
      case 'DATOS_SERIE_INVALIDOS':
      case 'MOTIVO_INVALIDO':
      case 'PERCEPCION_INVALIDA':
      case 'PERCEPCION_SIN_SERIE_REALIZADA':
      case 'FINALIZACION_SESION_INVALIDA':
      default:
        return HttpStatus.BAD_REQUEST;
    }
  }

  private mapearEstadoHttpMedicion(codigo: CodigoErrorMedicion): number {
    switch (codigo) {
      case 'MEDICION_NO_ENCONTRADA':
        return HttpStatus.NOT_FOUND;
      case 'MEDICION_DUPLICADA':
      case 'ALUMNO_NO_ACTIVO_PARA_MEDICION':
        return HttpStatus.CONFLICT;
      case 'PERMISO_DENEGADO':
        return HttpStatus.FORBIDDEN;
      case 'PESO_INVALIDO':
      case 'FECHA_INVALIDA':
      case 'DATOS_MEDICION_INVALIDOS':
      default:
        return HttpStatus.BAD_REQUEST;
    }
  }
}

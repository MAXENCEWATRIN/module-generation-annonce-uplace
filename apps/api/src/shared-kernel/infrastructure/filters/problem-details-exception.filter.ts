import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import { Response } from 'express';
import { BaseHttpError } from '../../domain/errors/base-http.error.js';

/**
 * Traduit toute BaseHttpError (et ses sous-classes) en réponse HTTP au format
 * Problem Details (RFC 9457), plutôt qu'un 500 générique.
 */
@Catch(BaseHttpError)
export class ProblemDetailsExceptionFilter implements ExceptionFilter {
  catch(exception: BaseHttpError, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    response.status(exception.status).json(exception.toProblemDetails());
  }
}

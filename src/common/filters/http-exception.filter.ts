import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { randomUUID } from 'node:crypto';
import { StandardError } from '../errors/standard-error';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<Request>();
    const isHttpException = exception instanceof HttpException;
    const status = isHttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const exceptionResponse = isHttpException ? exception.getResponse() : undefined;
    const traceId = request.header('x-request-id') ?? randomUUID();
    const message =
      typeof exceptionResponse === 'string'
        ? exceptionResponse
        : typeof exceptionResponse === 'object' && 'message' in exceptionResponse
          ? String(exceptionResponse.message)
          : 'An unexpected error occurred';

    const body: StandardError = {
      type: `https://themongolz.example/errors/http-${String(status)}`,
      title: HttpStatus[status] ?? 'HTTP error',
      status,
      detail: status >= 500 ? 'The request could not be completed' : message,
      code: `HTTP_${String(status)}`,
      instance: request.originalUrl,
      traceId,
    };

    if (status >= 500) {
      this.logger.error({ err: exception, traceId }, 'Unhandled request failure');
    } else {
      this.logger.warn({ traceId, status, path: request.originalUrl }, message);
    }

    response.status(status).type('application/problem+json').json(body);
  }
}

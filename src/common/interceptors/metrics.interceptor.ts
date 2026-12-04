import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Request, Response } from 'express';
import { Counter, Histogram, Registry } from '@prometheus-io/client';
import { Observable, tap } from 'rxjs';

type RoutedRequest = Omit<Request, 'route'> & { route?: { path?: string } };

@Injectable()
export class MetricsInterceptor implements NestInterceptor {
  private readonly requestDuration: Histogram<'method' | 'route' | 'status'>;
  private readonly requestCount: Counter<'method' | 'route' | 'status'>;

  constructor(private readonly registry: Registry) {
    this.requestDuration = new Histogram({
      name: 'http_server_request_duration_seconds',
      help: 'HTTP request duration in seconds',
      labelNames: ['method', 'route', 'status'] as const,
      buckets: [0.01, 0.025, 0.05, 0.1, 0.3, 0.5, 1, 3],
      registers: [registry],
    });
    this.requestCount = new Counter({
      name: 'http_server_requests_total',
      help: 'Total HTTP requests',
      labelNames: ['method', 'route', 'status'] as const,
      registers: [registry],
    });
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const startedAt = process.hrtime.bigint();
    const request = context.switchToHttp().getRequest<RoutedRequest>();
    const response = context.switchToHttp().getResponse<Response>();

    return next.handle().pipe(
      tap({
        finalize: () => {
          const route = request.route?.path
            ? `${request.baseUrl}${request.route.path}`
            : 'unmatched';
          const labels = {
            method: request.method,
            route,
            status: String(response.statusCode),
          };
          this.requestCount.inc(labels);
          this.requestDuration.observe(
            labels,
            Number(process.hrtime.bigint() - startedAt) / 1_000_000_000,
          );
        },
      }),
    );
  }
}

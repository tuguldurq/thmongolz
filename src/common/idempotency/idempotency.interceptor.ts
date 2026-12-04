import {
  applyDecorators,
  BadRequestException,
  CallHandler,
  ConflictException,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  UseInterceptors,
} from '@nestjs/common';
import { Request } from 'express';
import { createHash } from 'node:crypto';
import { catchError, from, map, mergeMap, Observable, of, throwError } from 'rxjs';
import { AuthenticatedPrincipal } from '../../auth/auth.types';
import { DatabaseService } from '../../infrastructure/database.service';

interface IdempotencyRow {
  request_hash: string;
  status: 'PROCESSING' | 'COMPLETED';
  response: unknown;
}

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  constructor(private readonly database: DatabaseService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context
      .switchToHttp()
      .getRequest<Request & { principal?: AuthenticatedPrincipal }>();
    const keyHeader = request.header('idempotency-key');
    const key = Array.isArray(keyHeader) ? undefined : keyHeader?.trim();
    if (!key || key.length < 8 || key.length > 200) {
      throw new BadRequestException('Idempotency-Key must contain 8 to 200 characters');
    }
    const accountId = request.principal?.accountId;
    if (!accountId) {
      throw new ConflictException('Authenticated actor is required for idempotency');
    }
    const endpoint = `${request.method} ${request.path}`;
    const requestHash = createHash('sha256')
      .update(JSON.stringify({ body: request.body as unknown, endpoint }))
      .digest('hex');

    return from(this.reserve(accountId, endpoint, key, requestHash)).pipe(
      mergeMap((existing) => {
        if (existing) {
          if (existing.request_hash !== requestHash) {
            throw new ConflictException('Idempotency-Key is already bound to another request');
          }
          if (existing.status === 'PROCESSING') {
            throw new ConflictException('An identical request is still processing');
          }
          return of(existing.response);
        }
        return next.handle().pipe(
          mergeMap((response: unknown) =>
            from(this.complete(accountId, endpoint, key, response)).pipe(map(() => response)),
          ),
          catchError((error: unknown) =>
            from(this.release(accountId, endpoint, key)).pipe(
              mergeMap(() => throwError(() => error)),
            ),
          ),
        );
      }),
    );
  }

  private async reserve(
    accountId: string,
    endpoint: string,
    key: string,
    requestHash: string,
  ): Promise<IdempotencyRow | null> {
    await this.database.query('DELETE FROM idempotency_records WHERE expires_at <= now()');
    const inserted = await this.database.query<IdempotencyRow>(
      `INSERT INTO idempotency_records
         (actor_account_id, endpoint, idempotency_key, request_hash, status, expires_at)
       VALUES ($1, $2, $3, $4, 'PROCESSING', now() + interval '24 hours')
       ON CONFLICT DO NOTHING
       RETURNING request_hash, status, response`,
      [accountId, endpoint, key, requestHash],
    );
    if (inserted.rows[0]) {
      return null;
    }
    const existing = await this.database.query<IdempotencyRow>(
      `SELECT request_hash, status, response FROM idempotency_records
       WHERE actor_account_id = $1 AND endpoint = $2 AND idempotency_key = $3`,
      [accountId, endpoint, key],
    );
    return existing.rows[0] ?? null;
  }

  private async complete(
    accountId: string,
    endpoint: string,
    key: string,
    response: unknown,
  ): Promise<void> {
    await this.database.query(
      `UPDATE idempotency_records
       SET status = 'COMPLETED', response = $4::jsonb
       WHERE actor_account_id = $1 AND endpoint = $2 AND idempotency_key = $3`,
      [accountId, endpoint, key, JSON.stringify(response)],
    );
  }

  private async release(accountId: string, endpoint: string, key: string): Promise<void> {
    await this.database.query(
      `DELETE FROM idempotency_records
       WHERE actor_account_id = $1 AND endpoint = $2 AND idempotency_key = $3
         AND status = 'PROCESSING'`,
      [accountId, endpoint, key],
    );
  }
}

export const Idempotent = (): MethodDecorator =>
  applyDecorators(UseInterceptors(IdempotencyInterceptor));

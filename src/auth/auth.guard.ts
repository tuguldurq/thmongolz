import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { DatabaseService } from '../infrastructure/database.service';
import { PLATFORM_ROLES_KEY } from './auth.decorators';
import { AuthenticatedPrincipal, PlatformRole } from './auth.types';
import { TokenService } from './token.service';

interface AccountRow {
  status: string;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: TokenService,
    private readonly database: DatabaseService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<Request & { principal?: AuthenticatedPrincipal }>();
    const authorization = request.header('authorization');
    if (!authorization?.startsWith('Bearer ')) {
      throw new UnauthorizedException('A bearer token is required');
    }

    const principal = await this.tokens.verifyAccessToken(authorization.slice(7));
    const account = await this.database.query<AccountRow>(
      'SELECT status FROM accounts WHERE id = $1',
      [principal.accountId],
    );
    if (account.rows[0]?.status !== 'ACTIVE') {
      throw new ForbiddenException('Account is not active');
    }

    const requiredRoles = this.reflector.getAllAndOverride<PlatformRole[] | undefined>(
      PLATFORM_ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (
      requiredRoles &&
      !principal.platformRoles.includes('PLATFORM_ADMIN') &&
      requiredRoles.some((role) => !principal.platformRoles.includes(role))
    ) {
      throw new ForbiddenException('Insufficient platform role');
    }

    request.principal = principal;
    return true;
  }
}

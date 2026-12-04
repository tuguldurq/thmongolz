import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { jwtVerify, SignJWT } from 'jose';
import { Environment } from '../config/env';
import { AuthenticatedPrincipal } from './auth.types';

@Injectable()
export class TokenService {
  private readonly secret: Uint8Array;
  private readonly issuer: string;
  private readonly audience = 'themongolz-platform';

  constructor(private readonly config: ConfigService<Environment, true>) {
    this.secret = new TextEncoder().encode(config.get('JWT_SECRET', { infer: true }));
    this.issuer = config.get('PUBLIC_BASE_URL', { infer: true });
  }

  async createAccessToken(principal: AuthenticatedPrincipal): Promise<string> {
    return new SignJWT({
      type: 'access',
      email: principal.email,
      username: principal.username,
      platformRoles: principal.platformRoles,
    })
      .setProtectedHeader({ alg: 'HS256', typ: 'JWT', kid: 'platform-secret-v1' })
      .setSubject(principal.accountId)
      .setAudience(this.audience)
      .setIssuer(this.issuer)
      .setIssuedAt()
      .setJti(randomUUID())
      .setExpirationTime(`${String(this.config.get('ACCESS_TOKEN_TTL_SECONDS', { infer: true }))}s`)
      .sign(this.secret);
  }

  async verifyAccessToken(token: string): Promise<AuthenticatedPrincipal> {
    try {
      const { payload } = await jwtVerify(token, this.secret, {
        algorithms: ['HS256'],
        audience: this.audience,
        issuer: this.issuer,
      });
      if (
        payload.type !== 'access' ||
        typeof payload.sub !== 'string' ||
        typeof payload.email !== 'string' ||
        typeof payload.username !== 'string' ||
        !Array.isArray(payload.platformRoles)
      ) {
        throw new UnauthorizedException('Invalid access token');
      }
      return {
        accountId: payload.sub,
        email: payload.email,
        username: payload.username,
        platformRoles: payload.platformRoles.filter(
          (role): role is AuthenticatedPrincipal['platformRoles'][number] =>
            role === 'PLATFORM_ADMIN' || role === 'FINANCE_ADMIN' || role === 'SUPPORT_ADMIN',
        ),
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Invalid access token');
    }
  }

  createRefreshToken(): { token: string; hash: string } {
    const token = randomBytes(48).toString('base64url');
    return { token, hash: this.hashToken(token) };
  }

  createActionToken(): { token: string; hash: string } {
    const token = randomBytes(32).toString('base64url');
    return { token, hash: this.hashToken(token) };
  }

  hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}

import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { jwtVerify, SignJWT } from 'jose';
import { Environment } from '../config/env';

interface SessionClaims {
  accountId: string;
  gameId: string;
  versionId: string;
  sessionId: string;
  regionId: string;
  serverId: string;
  matchId: string | null;
  jti: string;
}

@Injectable()
export class SessionTokenService {
  private readonly secret: Uint8Array;
  private readonly issuer: string;

  constructor(private readonly config: ConfigService<Environment, true>) {
    this.secret = new TextEncoder().encode(config.get('JWT_SECRET', { infer: true }));
    this.issuer = config.get('PUBLIC_BASE_URL', { infer: true });
  }

  async issue(claims: Omit<SessionClaims, 'jti'>): Promise<{
    token: string;
    jti: string;
    expiresIn: number;
  }> {
    const jti = randomUUID();
    const expiresIn = this.config.get('SESSION_TOKEN_TTL_SECONDS', { infer: true });
    const token = await new SignJWT({
      type: 'game-session',
      gameId: claims.gameId,
      versionId: claims.versionId,
      sessionId: claims.sessionId,
      regionId: claims.regionId,
      matchId: claims.matchId,
    })
      .setProtectedHeader({ alg: 'HS256', typ: 'JWT', kid: 'game-session-v1' })
      .setIssuer(this.issuer)
      .setAudience(claims.serverId)
      .setSubject(claims.accountId)
      .setIssuedAt()
      .setJti(jti)
      .setExpirationTime(`${String(expiresIn)}s`)
      .sign(this.secret);
    return { token, jti, expiresIn };
  }

  async verify(token: string, serverId: string): Promise<SessionClaims> {
    try {
      const { payload } = await jwtVerify(token, this.secret, {
        algorithms: ['HS256'],
        audience: serverId,
        issuer: this.issuer,
      });
      if (
        payload.type !== 'game-session' ||
        typeof payload.sub !== 'string' ||
        typeof payload.jti !== 'string' ||
        typeof payload.gameId !== 'string' ||
        typeof payload.versionId !== 'string' ||
        typeof payload.sessionId !== 'string' ||
        typeof payload.regionId !== 'string' ||
        (payload.matchId !== null && typeof payload.matchId !== 'string')
      ) {
        throw new UnauthorizedException('Invalid game session credential');
      }
      return {
        accountId: payload.sub,
        gameId: payload.gameId,
        versionId: payload.versionId,
        sessionId: payload.sessionId,
        regionId: payload.regionId,
        serverId,
        matchId: payload.matchId,
        jti: payload.jti,
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new UnauthorizedException('Invalid game session credential');
    }
  }
}

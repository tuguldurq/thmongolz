import { BadRequestException, ConflictException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { describe, expect, it } from 'vitest';
import { BetaService } from '../src/beta/beta.service';
import { BetaApplicationDto } from '../src/beta/beta.dto';
import { validateEnvironment } from '../src/config/env';

describe('BetaService', () => {
  it('requires explicit consent and adult confirmation', async () => {
    const environment = validateEnvironment({
      DATABASE_URL: 'postgresql://user:secret@localhost:5432/app',
      REDIS_URL: 'redis://localhost:6379',
      BETA_WAITLIST_ENABLED: 'true',
    });
    const service = new BetaService({} as never, new ConfigService(environment));
    const application = Object.assign(new BetaApplicationDto(), {
      applicantType: 'TESTER',
      email: 'tester@example.test',
      displayName: 'Tester',
      acceptTerms: true,
      acceptPrivacy: false,
      adultConfirmed: true,
    });

    await expect(service.apply(application)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('does not silently open applications before the launch flag is enabled', async () => {
    const environment = validateEnvironment({
      DATABASE_URL: 'postgresql://user:secret@localhost:5432/app',
      REDIS_URL: 'redis://localhost:6379',
    });
    const service = new BetaService({} as never, new ConfigService(environment));
    const application = Object.assign(new BetaApplicationDto(), {
      applicantType: 'DEVELOPER',
      email: 'developer@example.test',
      displayName: 'Developer',
      acceptTerms: true,
      acceptPrivacy: true,
      adultConfirmed: true,
    });

    await expect(service.apply(application)).rejects.toBeInstanceOf(ConflictException);
  });

  it('reports deferred Phase 6 and 7 work as launch blockers', () => {
    const environment = validateEnvironment({
      DATABASE_URL: 'postgresql://user:secret@localhost:5432/app',
      REDIS_URL: 'redis://localhost:6379',
      LAUNCH_MODE: 'technical-beta',
    });
    const service = new BetaService({} as never, new ConfigService(environment));

    const readiness = service.readiness();
    expect(readiness.ready).toBe(false);
    expect(readiness.blocking.map((gate) => gate.key)).toEqual(
      expect.arrayContaining(['monetization', 'load-certification', 'regional-compliance']),
    );
  });
});

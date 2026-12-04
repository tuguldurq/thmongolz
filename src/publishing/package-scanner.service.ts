import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Environment } from '../config/env';

export type ScanStatus = 'CLEAN' | 'SUSPICIOUS' | 'FAILED';

export interface PackageScanResult {
  status: ScanStatus;
  details: Record<string, unknown>;
}

@Injectable()
export class PackageScannerService {
  constructor(private readonly config: ConfigService<Environment, true>) {}

  async scan(contents: Buffer, sha256: string): Promise<PackageScanResult> {
    const endpoint = this.config.get('PACKAGE_SCANNER_ENDPOINT', { infer: true });
    if (!endpoint) {
      return this.localPreflight(contents, sha256);
    }

    const body = new FormData();
    body.append('package', new Blob([contents], { type: 'application/zip' }), 'package.zip');
    body.append('sha256', sha256);
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${this.config.get('PACKAGE_SCANNER_TOKEN', { infer: true }) ?? ''}`,
      },
      body,
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) {
      throw new ServiceUnavailableException('Package scanner is unavailable');
    }
    const payload: unknown = await response.json();
    if (!this.isScanResult(payload)) {
      throw new ServiceUnavailableException('Package scanner returned an invalid response');
    }
    return payload;
  }

  private localPreflight(contents: Buffer, sha256: string): PackageScanResult {
    const reasons: string[] = [];
    if (contents.byteLength < 22 || contents[0] !== 0x50 || contents[1] !== 0x4b) {
      reasons.push('package is not a ZIP archive');
    }
    const text = contents.toString('latin1');
    if (text.includes('../') || text.includes('..\\')) {
      reasons.push('archive contains a traversal path');
    }
    return reasons.length
      ? { status: 'SUSPICIOUS', details: { reasons, sha256, engine: 'local-preflight' } }
      : { status: 'CLEAN', details: { sha256, engine: 'local-preflight' } };
  }

  private isScanResult(value: unknown): value is PackageScanResult {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    const record = value as Record<string, unknown>;
    return (
      (record.status === 'CLEAN' || record.status === 'SUSPICIOUS' || record.status === 'FAILED') &&
      typeof record.details === 'object' &&
      record.details !== null
    );
  }
}

import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Environment } from '../config/env';

export interface StoredPackage {
  key: string;
  sizeBytes: number;
  sha256: string;
}

@Injectable()
export class PackageStorageService {
  private readonly root: string;

  constructor(config: ConfigService<Environment, true>) {
    this.root = config.get('PACKAGE_STORAGE_PATH', { infer: true });
  }

  async save(gameId: string, contents: Buffer): Promise<StoredPackage> {
    const directory = join(this.root, gameId);
    const key = join(gameId, `${randomUUID()}.package`);
    await mkdir(directory, { recursive: true, mode: 0o700 });
    const destination = join(this.root, key);
    await writeFile(destination, contents, { flag: 'wx', mode: 0o600 });
    return {
      key,
      sizeBytes: contents.byteLength,
      sha256: createHash('sha256').update(contents).digest('hex'),
    };
  }

  async remove(key: string): Promise<void> {
    if (!/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.package$/.test(key)) {
      throw new InternalServerErrorException('Invalid package storage key');
    }
    await rm(join(this.root, key), { force: true });
  }

  async read(key: string): Promise<Buffer> {
    if (!/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.package$/.test(key)) {
      throw new InternalServerErrorException('Invalid package storage key');
    }
    return readFile(join(this.root, key));
  }
}

import { BadRequestException, Injectable } from '@nestjs/common';
import { isIP } from 'node:net';
import { lookup } from 'node:dns/promises';

@Injectable()
export class ServerSecurityService {
  async validateEndpoint(value: string): Promise<void> {
    const url = new URL(value);
    if (!['https:', 'wss:'].includes(url.protocol) || url.username || url.password) {
      throw new BadRequestException('Server endpoint must use HTTPS or WSS without credentials');
    }
    const addresses = await lookup(url.hostname, { all: true });
    if (!addresses.length || addresses.some(({ address }) => this.isPrivateAddress(address))) {
      throw new BadRequestException('Server endpoint resolves to a restricted network address');
    }
  }

  private isPrivateAddress(address: string): boolean {
    const family = isIP(address);
    if (family === 6) {
      return (
        address === '::1' ||
        address === '::' ||
        address.toLowerCase().startsWith('fc') ||
        address.toLowerCase().startsWith('fd') ||
        address.toLowerCase().startsWith('fe80:')
      );
    }
    const [first = -1, second = -1] = address.split('.').map(Number);
    return (
      first === 0 ||
      first === 10 ||
      first === 127 ||
      (first === 100 && second >= 64 && second <= 127) ||
      (first === 169 && second === 254) ||
      (first === 172 && second >= 16 && second <= 31) ||
      (first === 192 && second === 168)
    );
  }
}

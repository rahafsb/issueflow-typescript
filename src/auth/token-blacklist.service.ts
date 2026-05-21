import { Injectable } from '@nestjs/common';

@Injectable()
export class TokenBlacklistService {
  private readonly revokedTokenIds = new Set<string>();

  revoke(jti: string): void {
    this.revokedTokenIds.add(jti);
  }

  isRevoked(jti: string): boolean {
    return this.revokedTokenIds.has(jti);
  }
}

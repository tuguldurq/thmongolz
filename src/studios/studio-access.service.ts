import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../infrastructure/database.service';
import { StudioRole } from '../auth/auth.types';

const roleRank: Record<StudioRole, number> = {
  VIEWER: 1,
  DEVELOPER: 2,
  ADMIN: 3,
  OWNER: 4,
};

@Injectable()
export class StudioAccessService {
  constructor(private readonly database: DatabaseService) {}

  async requireRole(studioId: string, accountId: string, minimum: StudioRole): Promise<StudioRole> {
    const result = await this.database.query<{ role: StudioRole }>(
      `SELECT role FROM studio_memberships
       WHERE studio_id = $1 AND account_id = $2`,
      [studioId, accountId],
    );
    const role = result.rows[0]?.role;
    if (!role) {
      throw new NotFoundException('Studio not found');
    }
    if (roleRank[role] < roleRank[minimum]) {
      throw new ForbiddenException('Insufficient studio role');
    }
    return role;
  }
}

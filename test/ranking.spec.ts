import { describe, expect, it } from 'vitest';
import { DatabaseService } from '../src/infrastructure/database.service';
import { SubmitRankedResultDto } from '../src/ranking/ranking.dto';
import { RankingService } from '../src/ranking/ranking.service';

describe('RankingService result validation', () => {
  const service = new RankingService(Object.create(DatabaseService.prototype) as DatabaseService);

  function result(score: number, lines: number, level: number): SubmitRankedResultDto {
    return Object.assign(new SubmitRankedResultDto(), {
      runToken: 'a'.repeat(43),
      score,
      lines,
      level,
      durationSeconds: 30,
    });
  }

  it('rejects points when no lines were cleared', async () => {
    await expect(
      service.submitResult('e9c9e10e-4b2c-4ec9-a0e5-ef3d84c0e8d0', 'account-id', result(100, 0, 1)),
    ).rejects.toThrow('Score is inconsistent with cleared lines');
  });

  it('rejects a level inconsistent with the line count', async () => {
    await expect(
      service.submitResult('e9c9e10e-4b2c-4ec9-a0e5-ef3d84c0e8d0', 'account-id', result(500, 4, 3)),
    ).rejects.toThrow('Level is inconsistent with cleared lines');
  });

  it('rejects scores above the game scoring ceiling', async () => {
    await expect(
      service.submitResult(
        'e9c9e10e-4b2c-4ec9-a0e5-ef3d84c0e8d0',
        'account-id',
        result(10_000, 1, 1),
      ),
    ).rejects.toThrow('Score exceeds the maximum possible result');
  });
});

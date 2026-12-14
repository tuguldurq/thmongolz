import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { SubmitGameResultDto } from '../src/gamedata/gamedata.dto';
import { validateGameResult } from '../src/gamedata/gamedata.service';

describe('GameDataService', () => {
  function result(score: number, metadata: Record<string, unknown>, durationSeconds = 10) {
    return Object.assign(new SubmitGameResultDto(), {
      runToken: 'a'.repeat(43),
      score,
      durationSeconds,
      metadata,
    });
  }

  it('rejects an impossible scoring rate', () => {
    expect(() => validateGameResult(result(1_000_000, {}))).toThrow(
      'Score exceeds the allowed rate',
    );
  });

  it('rejects inconsistent Tetris metrics', () => {
    expect(() => validateGameResult(result(1_000, { lines: 10, level: 1 }))).toThrow(
      'Game metrics are invalid',
    );
  });
});

import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { DatabaseService } from '../infrastructure/database.service';

interface SubscriptionMeterRow {
  studio_id: string;
  spending_limit_cents: number;
  alert_threshold_percent: number;
  estimated_cents: string;
}

@Injectable()
export class MeteringService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MeteringService.name);
  private timer?: ReturnType<typeof setInterval>;

  constructor(private readonly database: DatabaseService) {}

  onModuleInit(): void {
    this.timer = setInterval(() => {
      void this.processHealthMeasurements().catch((error: unknown) => {
        this.logger.error({ err: error }, 'Hosting metering worker failed');
      });
    }, 15_000);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  async processHealthMeasurements(): Promise<number> {
    return this.database.transaction(async (client) => {
      const result = await client.query<{
        health_id: string;
        server_id: string;
        game_id: string;
        studio_id: string;
        received_at: Date;
        active_sessions: number;
        player_count: number;
        cpu_percent: string | null;
        cpu_milli: number;
        memory_mib: number;
        storage_mib: number;
        interval_seconds: number;
        bandwidth_bytes: string;
      }>(
        `WITH candidates AS (
           SELECT she.id AS health_id, sr.id AS server_id, sr.game_id, g.studio_id,
                  she.received_at, she.active_sessions, she.player_count, she.cpu_percent,
                  COALESCE((sr.runtime_profile->>'cpuMilli')::int, hp.cpu_milli, 500) AS cpu_milli,
                  COALESCE((sr.runtime_profile->>'memoryMiB')::int, hp.memory_mib, 512) AS memory_mib,
                  COALESCE((sr.runtime_profile->>'storageMiB')::int, hp.storage_mib, 1024) AS storage_mib,
                  sr.health_interval_seconds AS interval_seconds,
                  she.bandwidth_bytes::bigint AS bandwidth_bytes
           FROM server_health_events she
           JOIN server_registrations sr ON sr.id = she.server_id
           JOIN games g ON g.id = sr.game_id
           LEFT JOIN game_hosting_policies hp ON hp.game_id = sr.game_id
           WHERE sr.mode = 'PLATFORM_HOSTED'
             AND (sr.last_metered_health_event_id IS NULL
                  OR she.id > sr.last_metered_health_event_id)
           ORDER BY she.id
           LIMIT 500
           FOR UPDATE OF sr SKIP LOCKED
         )
         SELECT * FROM candidates`,
      );
      for (const row of result.rows) {
        const cpuPercent = Number(row.cpu_percent ?? 0);
        await client.query(
          `INSERT INTO hosting_usage_measurements
             (server_id, game_id, studio_id, source_event_id, measured_at, interval_seconds,
              cpu_millicore_seconds, memory_mib_seconds, storage_mib_seconds,
              bandwidth_bytes, active_sessions)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
           ON CONFLICT (source_event_id) DO NOTHING`,
          [
            row.server_id,
            row.game_id,
            row.studio_id,
            row.health_id,
            row.received_at,
            row.interval_seconds,
            Math.round(row.cpu_milli * (cpuPercent / 100) * row.interval_seconds),
            row.memory_mib * row.interval_seconds,
            row.storage_mib * row.interval_seconds,
            Number(row.bandwidth_bytes),
            row.active_sessions,
          ],
        );
        await client.query(
          `UPDATE server_registrations
           SET last_metered_health_event_id = greatest(
             COALESCE(last_metered_health_event_id, 0), $2
           )
           WHERE id = $1`,
          [row.server_id, row.health_id],
        );
      }
      await this.warnSpendingLimits();
      return result.rows.length;
    });
  }

  private async warnSpendingLimits(): Promise<void> {
    const result = await this.database.query<SubscriptionMeterRow>(
      `WITH month_usage AS (
         SELECT hum.studio_id,
                round(sum(
                  hum.cpu_millicore_seconds * p.cpu_millicore_second_price +
                  hum.memory_mib_seconds * p.memory_mib_second_price +
                  hum.bandwidth_bytes * p.bandwidth_byte_price +
                  hum.storage_mib_seconds * p.storage_mib_second_price
                ) * 100)::text AS estimated_cents
         FROM hosting_usage_measurements hum
         JOIN studio_hosting_subscriptions shs ON shs.studio_id = hum.studio_id
         JOIN hosting_plans p ON p.id = shs.plan_id
         WHERE hum.measured_at >= date_trunc('month', now())
         GROUP BY hum.studio_id
       )
       SELECT shs.studio_id, shs.spending_limit_cents, shs.alert_threshold_percent,
              mu.estimated_cents
       FROM studio_hosting_subscriptions shs
       JOIN month_usage mu ON mu.studio_id = shs.studio_id
       WHERE shs.active = true AND shs.spending_limit_cents > 0
         AND mu.estimated_cents::numeric >=
             shs.spending_limit_cents * shs.alert_threshold_percent / 100`,
    );
    for (const row of result.rows) {
      this.logger.warn(
        {
          studioId: row.studio_id,
          estimatedCents: row.estimated_cents,
          spendingLimitCents: row.spending_limit_cents,
        },
        'Studio hosting spending threshold reached',
      );
    }
  }
}

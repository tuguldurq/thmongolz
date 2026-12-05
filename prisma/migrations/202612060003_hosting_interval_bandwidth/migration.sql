ALTER TABLE "server_health_events"
  ADD COLUMN "bandwidth_bytes" BIGINT NOT NULL DEFAULT 0
    CHECK ("bandwidth_bytes" >= 0);

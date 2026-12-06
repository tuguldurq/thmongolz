CREATE TYPE "BetaApplicantType" AS ENUM ('DEVELOPER', 'TESTER');
CREATE TYPE "BetaApplicationStatus" AS ENUM (
  'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'WAITLISTED', 'REJECTED'
);
CREATE TYPE "LaunchGateStatus" AS ENUM ('PASS', 'WARN', 'BLOCKED', 'DEFERRED');

CREATE TABLE "beta_applications" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "applicant_type" "BetaApplicantType" NOT NULL,
  "email" TEXT NOT NULL,
  "display_name" TEXT NOT NULL,
  "studio_name" TEXT,
  "game_summary" TEXT,
  "engine" TEXT,
  "region_id" TEXT,
  "terms_accepted_at" TIMESTAMPTZ(3) NOT NULL,
  "privacy_accepted_at" TIMESTAMPTZ(3) NOT NULL,
  "adult_confirmed_at" TIMESTAMPTZ(3) NOT NULL,
  "status" "BetaApplicationStatus" NOT NULL DEFAULT 'SUBMITTED',
  "reviewed_by_account_id" UUID REFERENCES "accounts"("id") ON DELETE SET NULL,
  "review_note" TEXT,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("applicant_type", "email")
);
CREATE INDEX "beta_applications_status_created_idx"
  ON "beta_applications" ("status", "created_at");

CREATE TABLE "beta_feedback" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "account_id" UUID REFERENCES "accounts"("id") ON DELETE SET NULL,
  "category" TEXT NOT NULL
    CHECK ("category" IN ('BUG', 'PERFORMANCE', 'USABILITY', 'DEVELOPER', 'MODERATION')),
  "rating" INTEGER CHECK ("rating" BETWEEN 1 AND 5),
  "game_id" UUID REFERENCES "games"("id") ON DELETE SET NULL,
  "build_tag" TEXT NOT NULL,
  "summary" TEXT NOT NULL,
  "details" TEXT,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "beta_feedback_category_created_idx"
  ON "beta_feedback" ("category", "created_at" DESC);

CREATE TABLE "launch_gate_evidence" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "gate_key" TEXT NOT NULL,
  "status" "LaunchGateStatus" NOT NULL,
  "evidence_type" TEXT NOT NULL,
  "evidence_ref" TEXT NOT NULL,
  "build_tag" TEXT NOT NULL,
  "checked_by" TEXT NOT NULL,
  "notes" TEXT,
  "checked_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("gate_key", "build_tag")
);
CREATE INDEX "launch_gate_evidence_build_status_idx"
  ON "launch_gate_evidence" ("build_tag", "status");

CREATE TABLE "game_categories" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "name" TEXT NOT NULL UNIQUE,
  "slug" TEXT NOT NULL UNIQUE,
  "active" BOOLEAN NOT NULL DEFAULT TRUE,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO account_platform_roles (account_id, role)
SELECT accounts.id, role.role
FROM accounts
CROSS JOIN (VALUES
  ('PLATFORM_ADMIN'::"PlatformRole"),
  ('SUPPORT_ADMIN'::"PlatformRole"),
  ('FINANCE_ADMIN'::"PlatformRole")
) AS role(role)
WHERE lower(accounts.email) = 'phase2-1796405443450@example.test'
ON CONFLICT (account_id, role) DO NOTHING;

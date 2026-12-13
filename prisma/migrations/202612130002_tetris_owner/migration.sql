INSERT INTO studio_memberships (account_id, studio_id, role)
SELECT
  accounts.id,
  '8dd8d5d4-95d9-4f8c-9957-b8b01ad2f5d0',
  'OWNER'::"StudioRole"
FROM accounts
WHERE lower(accounts.email) = 'phase2-1796405443450@example.test'
ON CONFLICT (account_id, studio_id)
DO UPDATE SET role = EXCLUDED.role;

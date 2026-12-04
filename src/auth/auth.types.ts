export const platformRoles = ['PLATFORM_ADMIN', 'FINANCE_ADMIN', 'SUPPORT_ADMIN'] as const;
export type PlatformRole = (typeof platformRoles)[number];

export const studioRoles = ['OWNER', 'ADMIN', 'DEVELOPER', 'VIEWER'] as const;
export type StudioRole = (typeof studioRoles)[number];

export interface AuthenticatedPrincipal {
  accountId: string;
  email: string;
  username: string;
  platformRoles: PlatformRole[];
}

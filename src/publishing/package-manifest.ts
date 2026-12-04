import { z } from 'zod';

const relativePath = z
  .string()
  .min(1)
  .max(512)
  .regex(/^[A-Za-z0-9][A-Za-z0-9_./-]*$/)
  .refine((value) => !value.split('/').includes('..'), 'path traversal is not allowed');

export const packageManifestSchema = z
  .object({
    schemaVersion: z.literal(1),
    gameId: z.uuid(),
    version: z.string().regex(/^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)([-+].*)?$/),
    kind: z.enum(['browser', 'downloadable-client', 'dedicated-server']),
    engine: z.object({ name: z.string().min(1).max(64), version: z.string().min(1).max(64) }),
    platforms: z
      .array(z.enum(['web', 'windows-x64', 'linux-x64', 'macos-arm64', 'macos-x64']))
      .min(1),
    entrypoint: relativePath,
    artifacts: z
      .array(
        z.object({
          path: relativePath,
          sha256: z.string().regex(/^[a-f0-9]{64}$/),
          sizeBytes: z.number().int().min(1).max(53_687_091_200),
          mediaType: z.string().min(1).max(255),
        }),
      )
      .min(1)
      .max(128),
    multiplayer: z.object({
      mode: z.enum(['none', 'real-time', 'turn-based']),
      serverAuthority: z.boolean(),
      minPlayers: z.number().int().min(1).max(500),
      maxPlayers: z.number().int().min(1).max(500),
      protocol: z.enum(['none', 'websocket', 'udp']),
    }),
    resources: z.object({
      cpuMilli: z.number().int().min(100).max(16_000),
      memoryMiB: z.number().int().min(128).max(65_536),
      storageMiB: z.number().int().min(64).max(65_536),
      maxProcesses: z.number().int().min(16).max(4096),
    }),
    supportedRegions: z.array(z.string().regex(/^[a-z]{2,3}-[a-z0-9-]+-[0-9]+$/)).optional(),
  })
  .strict();

export type PackageManifest = z.infer<typeof packageManifestSchema>;

export function parsePackageManifest(value: string): PackageManifest {
  const parsed: unknown = JSON.parse(value);
  return packageManifestSchema.parse(parsed);
}

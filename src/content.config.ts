import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected ISO date format YYYY-MM-DD');

const httpsUrl = z
  .string()
  .url()
  .refine((u) => u.startsWith('https://'), 'URL must use HTTPS');

export const osEntrySchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(2),
  shortName: z.string().min(2),
  vendor: z.string().min(2),
  category: z.enum(['windows', 'linux', 'macos']),
  tier: z.enum(['primary', 'distro']),
  version: z.string().min(1),
  codename: z.string().optional(),
  releaseDate: isoDate,
  endOfSupport: isoDate.nullable(),
  supportNote: z.string().min(1),
  license: z.enum(['paid', 'free', 'mac-only']),
  licenseLabel: z.string().min(1),
  architecture: z.array(z.string().min(1)).min(1),
  summary: z.string().min(10),
  tagline: z.string().min(4),
  tags: z.array(z.string().min(1)).min(1),
  officialUrl: httpsUrl,
  checksumUrl: httpsUrl.optional(),
  legacyPage: z.string().optional(),
  downloadOptions: z
    .array(
      z.object({
        name: z.string().min(1),
        description: z.string().min(1),
        url: httpsUrl,
      })
    )
    .min(1),
  requirements: z.object({
    cpu: z.string().min(1),
    ramMinGb: z.number().positive(),
    ramLabel: z.string().min(1),
    storageMinGb: z.number().positive(),
    storageLabel: z.string().min(1),
    display: z.string().min(1),
    tpm: z.enum(['required', 'not-required', 'na']),
    secureBoot: z.string().min(1),
    firmware: z.string().min(1),
    hardwareNote: z.string().optional(),
    compatibleModels: z
      .array(
        z.object({
          model: z.string().min(1),
          requirement: z.string().min(1),
        })
      )
      .optional(),
  }),
  ratings: z.object({
    beginner: z.number().int().min(1).max(5),
    gaming: z.number().int().min(1).max(5),
    privacy: z.number().int().min(1).max(5),
    oldHardware: z.number().int().min(1).max(5),
    customization: z.number().int().min(1).max(5),
    development: z.number().int().min(1).max(5),
  }),
  strengths: z.array(z.string().min(1)).min(1),
  tradeOffs: z.array(z.string().min(1)).min(1),
  installSteps: z
    .array(
      z.object({
        title: z.string().min(1),
        detail: z.string().min(1),
        command: z.string().optional(),
      })
    )
    .min(1),
  lastVerified: isoDate,
  verificationNote: z.string().min(5),
});

export type OsEntryData = z.infer<typeof osEntrySchema>;

const osCollection = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/os' }),
  schema: osEntrySchema,
});

export const collections = {
  os: osCollection,
};

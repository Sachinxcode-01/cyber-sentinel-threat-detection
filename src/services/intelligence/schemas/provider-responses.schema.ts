import { z } from 'zod';

/**
 * Google Safe Browsing API v5 (`hashes.search`) response schema.
 * https://developers.google.com/safe-browsing/reference/rest/v5/hashes/search
 */
export const googleSafeBrowsingV5ResponseSchema = z.object({
  fullHashes: z
    .array(
      z.object({
        fullHash: z.string().min(1),
        fullHashDetails: z
          .array(
            z.object({
              threatType: z.string().min(1),
              attributes: z.array(z.string()).optional(),
            }),
          )
          .optional()
          .default([]),
      }),
    )
    .optional()
    .default([]),
  cacheDuration: z.string().optional(),
});

export type GoogleSafeBrowsingV5Response = z.infer<typeof googleSafeBrowsingV5ResponseSchema>;

/**
 * abuse.ch URLhaus `/v1/url/` response schema.
 * https://urlhaus.abuse.ch/api/
 */
export const urlhausLookupResponseSchema = z.object({
  query_status: z.enum(['ok', 'no_results', 'invalid_url']).or(z.string().min(1)),
  id: z.string().optional(),
  urlhaus_reference: z.string().optional(),
  url_status: z.string().optional(),
  threat: z.string().optional(),
  date_added: z.string().optional(),
  tags: z.array(z.string()).nullable().optional(),
});

export type UrlhausLookupResponse = z.infer<typeof urlhausLookupResponseSchema>;

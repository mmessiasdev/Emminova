import { z } from "zod";

import { sectionIds, themeIds } from "./landingTypes";

export const themeIdSchema = z.enum(themeIds);
export const sectionIdSchema = z.enum(sectionIds);
export const motionIntensitySchema = z.enum(["low", "medium", "high"]);

export const rawLandingConfigurationSchema = z
  .object({
    theme: z.unknown().optional(),
    path: z.unknown().optional(),
    "font-family": z.unknown().optional(),
    sections: z
      .object({
        order: z.array(z.unknown()).optional(),
        enabled: z.record(z.string(), z.unknown()).optional(),
      })
      .optional(),
    motion: z
      .object({
        enabled: z.unknown().optional(),
        intensity: z.unknown().optional(),
      })
      .optional(),
    media: z
      .object({
        resolution: z
          .object({
            width: z.unknown().optional(),
            height: z.unknown().optional(),
          })
          .optional(),
        fit: z.unknown().optional(),
      })
      .optional(),
  })
  .passthrough();

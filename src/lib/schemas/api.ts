import { z } from "zod";

const addressSchema = z.object({
  cep: z.string(),
  street: z.string(),
  number: z.string(),
  neighborhood: z.string(),
  city: z.string(),
  state: z.string(),
  complement: z.string().optional(),
});

const step1DraftSchema = z.object({
  hotelName: z.string(),
  address: addressSchema,
  whatsapp: z.string(),
  showWhatsappPublic: z.boolean(),
  email: z.string(),
  showEmailPublic: z.boolean(),
  checkInTime: z.string(),
  checkOutTime: z.string(),
  showHoursPublic: z.boolean(),
});

const dogSizeSchema = z.enum(["small", "medium", "large"]);

const step2DraftSchema = z.object({
  acceptsDogs: z.boolean(),
  acceptsCats: z.boolean(),
  dogSizes: z.array(dogSizeSchema).optional().default([]),
  notes: z.string().optional(),
});

const step3DraftSchema = z.object({
  requiresVaccination: z.boolean(),
  description: z.string(),
  showDescriptionPublic: z.boolean(),
  coverImageUrl: z.string().nullable().optional(),
});

export const hotelDraftSchema = z.object({
  id: z.string().nullable().optional(),
  ownerId: z.string(),
  step1: step1DraftSchema,
  step2: step2DraftSchema.nullable().optional(),
  step3: step3DraftSchema.nullable().optional(),
  slug: z.string().nullable().optional(),
  originalSlug: z.string().nullable().optional(),
  isPublished: z.boolean().optional(),
  accentColor: z.string().nullable().optional(),
});

export type HotelDraftSchema = z.infer<typeof hotelDraftSchema>;

import { z } from "zod";

const addressSchema = z.object({
  cep: z.string().max(20),
  street: z.string().max(100),
  number: z.string().max(20),
  neighborhood: z.string().max(100),
  city: z.string().max(100),
  state: z.string().max(50),
  complement: z.string().max(255).optional(),
});

const step1DraftSchema = z.object({
  hotelName: z.string().max(100),
  address: addressSchema,
  whatsapp: z.string().max(50),
  showWhatsappPublic: z.boolean(),
  email: z.string().max(255),
  showEmailPublic: z.boolean(),
  checkInTime: z.string().max(10),
  checkOutTime: z.string().max(10),
  showHoursPublic: z.boolean(),
});

const dogSizeSchema = z.enum(["small", "medium", "large"]);

const step2DraftSchema = z.object({
  acceptsDogs: z.boolean(),
  acceptsCats: z.boolean(),
  dogSizes: z.array(dogSizeSchema).max(10).optional().default([]),
  notes: z.string().max(1000).optional(),
});

const step3DraftSchema = z.object({
  requiresVaccination: z.boolean(),
  description: z.string().max(5000),
  showDescriptionPublic: z.boolean(),
  coverImageUrl: z
    .string()
    .url()
    .max(2048)
    .refine((val) => val.startsWith("http:") || val.startsWith("https:"), {
      message: "URL deve começar com http:// ou https://",
    })
    .nullable()
    .optional(),
});

// Regex para validar slugs: apenas letras minúsculas, números e hífens
const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const hotelDraftSchema = z.object({
  id: z.string().uuid("ID inválido").max(36).nullable().optional(),
  ownerId: z.string().uuid("ownerId deve ser um UUID válido").max(36),
  step1: step1DraftSchema,
  step2: step2DraftSchema.nullable().optional(),
  step3: step3DraftSchema.nullable().optional(),
  slug: z.string().max(100).regex(slugRegex, "Slug inválido").nullable().optional(),
  originalSlug: z.string().max(100).regex(slugRegex, "Original slug inválido").nullable().optional(),
  isPublished: z.boolean().optional(),
  accentColor: z.string().max(20).nullable().optional(),
});

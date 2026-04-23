import { z } from "zod";

export const step1Schema = z.object({
  hotelName: z.string()
    .min(3, "Nome deve ter ao menos 3 caracteres")
    .max(80, "Nome muito longo"),
  
  address: z.object({
    cep: z.string()
      .min(1, "CEP obrigatório")
      .max(9, "CEP muito longo")
      .regex(/^\d{5}-\d{3}$/, "CEP inválido")
      .transform(val => val.replace(/\D/g, '')),
    street: z.string().min(1, "Rua obrigatória").max(100, "Máximo 100 caracteres"),
    number: z.string().min(1, "Número obrigatório").max(20, "Máximo 20 caracteres"),
    complement: z.string().max(255, "Máximo 255 caracteres").optional(),
    neighborhood: z.string().min(1, "Bairro obrigatório").max(100, "Máximo 100 caracteres"),
    city: z.string().min(1, "Cidade obrigatória").max(100, "Máximo 100 caracteres"),
    state: z.string()
      .max(2, "UF inválida")
      .regex(/^[A-Z]{2}$/, "UF inválida")
  }),

  whatsapp: z.string()
    .min(1, "WhatsApp obrigatório")
    .max(15, "WhatsApp muito longo")
    .regex(/^\(\d{2}\) \d{4,5}-\d{4}$/, "WhatsApp inválido")
    .transform(val => val.replace(/\D/g, '')),
  
  showWhatsappPublic: z.boolean().default(true),
  showEmailPublic: z.boolean().default(true),
  showHoursPublic: z.boolean().default(true),
  
  email: z.string()
    .email("E-mail inválido")
    .max(255, "E-mail muito longo")
    .toLowerCase(),

  checkInTime: z.string()
    .max(5, "Formato: HH:MM")
    .regex(/^\d{2}:\d{2}$/, "Formato: HH:MM")
    .default("14:00"),

  checkOutTime: z.string()
    .max(5, "Formato: HH:MM")
    .regex(/^\d{2}:\d{2}$/, "Formato: HH:MM")
    .default("12:00")
});

export const step2Schema = z.object({
  acceptsDogs: z.boolean().default(false),
  acceptsCats: z.boolean().default(false),
  
  dogSizes: z.array(z.enum(['small', 'medium', 'large'])).max(10).optional(),
  
  notes: z.string().max(240, "Máximo 240 caracteres").optional()
})
.refine((data) => data.acceptsDogs || data.acceptsCats, {
  message: "Selecione ao menos uma espécie",
  path: ["acceptsDogs"]
})
.refine((data) => {
  if (data.acceptsDogs && (!data.dogSizes || data.dogSizes.length === 0)) {
    return false;
  }
  return true;
}, {
  message: "Selecione ao menos um porte de cão",
  path: ["dogSizes"]
});

export const step3Schema = z.object({
  requiresVaccination: z.boolean().default(true),
  
  description: z.string()
    .min(40, "Descrição muito curta (mínimo 40 caracteres)")
    .max(240, "Máximo 240 caracteres"),
  showDescriptionPublic: z.boolean().default(true),
  
  coverImage: z.instanceof(File).optional()
    .refine((file) => {
      if (!file) return true;
      return file.size <= 5 * 1024 * 1024; // 5MB
    }, "Imagem deve ter no máximo 5MB")
    .refine((file) => {
      if (!file) return true;
      return ['image/jpeg', 'image/png', 'image/webp'].includes(file.type);
    }, "Formato inválido (use JPG, PNG ou WebP)"),
  coverImageUrl: z.string()
    .url()
    .max(2048)
    .refine((val) => val.startsWith("http:") || val.startsWith("https:"), {
      message: "URL deve começar com http:// ou https://",
    })
    .optional()
    .nullable()
});

export type Step1Data = z.infer<typeof step1Schema>;
export type Step2Data = z.infer<typeof step2Schema>;
export type Step3Data = z.infer<typeof step3Schema>;

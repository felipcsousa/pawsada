import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

export const speciesValues = ["dog", "cat"] as const;
export const speciesEnum = z.enum(speciesValues);

export const petDetailSchema = z.object({
    name: z.string().min(1),
    species: speciesEnum,
    notes: z.string().max(500).optional().or(z.literal("")),
});

export const assignmentSchema = z.object({
    wingId: z.string().uuid(),
    petCount: z.number().int().positive(),
    petDetails: z.array(petDetailSchema).min(1),
    notes: z.string().max(500).optional().or(z.literal("")),
});

export const reservationBaseSchema = z.object({
    checkInDate: z.string().min(10),
    checkOutDate: z.string().min(10),
    petCount: z.number().int().positive(),
    tutorName: z.string().min(2),
    tutorWhatsapp: z.string().min(10),
    tutorEmail: z.string().email().optional().or(z.literal("")),
    notes: z.string().max(500).optional().or(z.literal("")),
    allocationGroupId: z.string().uuid().optional(),
    assignments: z.array(assignmentSchema).min(1),
});

export const publicReservationSchema = reservationBaseSchema.extend({
    slug: z.string().min(1),
});

export const internalReservationSchema = reservationBaseSchema.extend({
    hotelId: z.string().uuid(),
});

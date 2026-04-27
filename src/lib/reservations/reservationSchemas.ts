import { z } from "zod";
import { differenceInCalendarDays, parseISO } from "date-fns";

const MAX_RESERVATION_DAYS = 90;

const speciesValues = ["dog", "cat"] as const;
const speciesEnum = z.enum(speciesValues);

/**
 * ISO date string in YYYY-MM-DD format.
 * SCHEMA-01: Validates format, not just length.
 * SEC-01: Enforce max length before regex to prevent ReDoS and memory exhaustion
 */
const isoDateSchema = z
    .string()
    .max(10, "Data inválida")
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Data deve estar no formato YYYY-MM-DD")
    .refine(
        (date) => {
            const parsed = new Date(date);
            return !isNaN(parsed.getTime());
        },
        { message: "Data inválida" }
    );

const petDetailSchema = z.object({
    name: z.string().min(1).max(100),
    species: speciesEnum,
    notes: z.string().max(500).optional().or(z.literal("")),
});

const assignmentSchema = z.object({
    wingId: z.string().uuid(),
    petCount: z.number().int().positive(),
    petDetails: z.array(petDetailSchema).min(1).max(50),
    notes: z.string().max(500).optional().or(z.literal("")),
});

// Base object without refine (for extending)
const reservationBaseObject = z.object({
    checkInDate: isoDateSchema,
    checkOutDate: isoDateSchema,
    petCount: z.number().int().positive(),
    tutorName: z.string().min(2).max(100),
    tutorWhatsapp: z.string().min(10).max(20),
    tutorEmail: z.string().email().max(255).optional().or(z.literal("")),
    notes: z.string().max(500).optional().or(z.literal("")),
    allocationGroupId: z.string().uuid().optional(),
    assignments: z.array(assignmentSchema).min(1).max(20),
});

/**
 * SCHEMA-02: Validates checkOutDate > checkInDate at schema level.
 * Also enforces MAX_RESERVATION_DAYS to prevent DoS.
 */
const dateRangeRefine = <T extends { checkInDate: string; checkOutDate: string }>(
    schema: z.ZodType<T>
) =>
    schema.superRefine((data, ctx) => {
        if (data.checkOutDate <= data.checkInDate) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "Data de saída deve ser posterior à data de entrada",
                path: ["checkOutDate"],
            });
            return;
        }

        const start = parseISO(data.checkInDate);
        const end = parseISO(data.checkOutDate);
        const days = differenceInCalendarDays(end, start);

        if (days > MAX_RESERVATION_DAYS) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: `A reserva não pode exceder ${MAX_RESERVATION_DAYS} dias`,
                path: ["checkOutDate"],
            });
        }
    });

const reservationBaseSchema = dateRangeRefine(reservationBaseObject);

export const publicReservationSchema = dateRangeRefine(
    reservationBaseObject.extend({
        slug: z.string().min(1).max(100),
    })
);

export const internalReservationSchema = dateRangeRefine(
    reservationBaseObject.extend({
        hotelId: z.string().uuid(),
    })
);

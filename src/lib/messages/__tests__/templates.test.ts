import { getTemplatesForReservation, getTemplateById, MESSAGE_TEMPLATES } from "@/lib/messages/templates";

describe("getTemplatesForReservation", () => {
    describe("Pre-confirmation phase", () => {
        it("Given pending_owner_confirmation status when filtering then returns request_received and request_date_change", () => {
            const templates = getTemplatesForReservation({
                status: "pending_owner_confirmation",
                stayStatus: "not_arrived",
            });

            const ids = templates.map((t) => t.id);
            expect(ids).toContain("request_received");
            expect(ids).toContain("request_date_change");
            expect(ids).not.toContain("check_in_confirmed");
            expect(ids).not.toContain("request_confirmed");
        });

        it("Given owner_contacted status when filtering then returns request_contacted and request_date_change", () => {
            const templates = getTemplatesForReservation({
                status: "owner_contacted",
                stayStatus: "not_arrived",
            });

            const ids = templates.map((t) => t.id);
            expect(ids).toContain("request_contacted");
            expect(ids).toContain("request_date_change");
        });
    });

    describe("Confirmed phase (awaiting check-in)", () => {
        it("Given confirmed status with not_arrived stayStatus when filtering then returns request_confirmed and reminder_check_in", () => {
            const templates = getTemplatesForReservation({
                status: "confirmed",
                stayStatus: "not_arrived",
            });

            const ids = templates.map((t) => t.id);
            expect(ids).toContain("request_confirmed");
            expect(ids).toContain("reminder_check_in");
            expect(ids).not.toContain("check_in_confirmed");
            expect(ids).not.toContain("check_out_confirmed");
        });
    });

    describe("Exclusion logic", () => {
        it("Given confirmed status with checked_in stayStatus when filtering then EXCLUDES request_confirmed", () => {
            const templates = getTemplatesForReservation({
                status: "confirmed",
                stayStatus: "checked_in",
            });

            const ids = templates.map((t) => t.id);
            expect(ids).toContain("check_in_confirmed");
            expect(ids).not.toContain("request_confirmed");
            expect(ids).not.toContain("reminder_check_in");
        });

        it("Given confirmed status with checked_out stayStatus when filtering then EXCLUDES request_confirmed", () => {
            const templates = getTemplatesForReservation({
                status: "confirmed",
                stayStatus: "checked_out",
            });

            const ids = templates.map((t) => t.id);
            expect(ids).toContain("check_out_confirmed");
            expect(ids).toContain("thank_you");
            expect(ids).not.toContain("request_confirmed");
            expect(ids).not.toContain("reminder_check_in");
        });

        it("Given confirmed status with no_show stayStatus when filtering then EXCLUDES request_confirmed", () => {
            const templates = getTemplatesForReservation({
                status: "confirmed",
                stayStatus: "no_show",
            });

            const ids = templates.map((t) => t.id);
            expect(ids).toContain("no_show_notice");
            expect(ids).not.toContain("request_confirmed");
        });
    });

    describe("Post-stay phase", () => {
        it("Given checked_out stayStatus when filtering then returns check_out_confirmed and thank_you", () => {
            const templates = getTemplatesForReservation({
                status: "confirmed",
                stayStatus: "checked_out",
            });

            const ids = templates.map((t) => t.id);
            expect(ids).toContain("check_out_confirmed");
            expect(ids).toContain("thank_you");
        });
    });

    describe("Exit scenarios", () => {
        it("Given declined status when filtering then returns request_declined and request_declined_soft", () => {
            const templates = getTemplatesForReservation({
                status: "declined",
                stayStatus: null,
            });

            const ids = templates.map((t) => t.id);
            expect(ids).toContain("request_declined");
            expect(ids).toContain("request_declined_soft");
            expect(ids).not.toContain("request_confirmed");
            expect(ids.length).toBe(2);
        });

        it("Given cancelled status when filtering then returns request_cancelled only", () => {
            const templates = getTemplatesForReservation({
                status: "cancelled",
                stayStatus: null,
            });

            const ids = templates.map((t) => t.id);
            expect(ids).toContain("request_cancelled");
            expect(ids.length).toBe(1);
        });
    });

    describe("Temporal filter (daysBeforeCheckIn)", () => {
        it("Given confirmed status with check-in 10 days away then reminder_check_in is EXCLUDED", () => {
            const futureDate = new Date();
            futureDate.setDate(futureDate.getDate() + 10);
            const checkInDate = futureDate.toISOString().split("T")[0];

            const templates = getTemplatesForReservation({
                status: "confirmed",
                stayStatus: "not_arrived",
                checkInDate,
            });

            const ids = templates.map((t) => t.id);
            expect(ids).not.toContain("reminder_check_in");
            expect(ids).toContain("request_confirmed");
        });

        it("Given confirmed status with check-in 1 day away then reminder_check_in is INCLUDED", () => {
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            const checkInDate = tomorrow.toISOString().split("T")[0];

            const templates = getTemplatesForReservation({
                status: "confirmed",
                stayStatus: "not_arrived",
                checkInDate,
            });

            const ids = templates.map((t) => t.id);
            expect(ids).toContain("reminder_check_in");
        });
    });

    describe("Post-stay templates", () => {
        it("Given checked_out stayStatus when filtering then returns check_out_confirmed, thank_you, and invite_return", () => {
            const templates = getTemplatesForReservation({
                status: "confirmed",
                stayStatus: "checked_out",
            });

            const ids = templates.map((t) => t.id);
            expect(ids).toContain("check_out_confirmed");
            expect(ids).toContain("thank_you");
            expect(ids).toContain("invite_return");
        });
    });

    it("Given templates when sorted then respects priority order", () => {
        const templates = getTemplatesForReservation({
            status: "pending_owner_confirmation",
            stayStatus: "not_arrived",
        });

        for (let i = 1; i < templates.length; i++) {
            expect(templates[i].priority).toBeGreaterThanOrEqual(templates[i - 1].priority);
        }
    });
});

describe("getTemplateById", () => {
    it("Given a valid template id when fetching then returns the template", () => {
        const template = getTemplateById("request_received");

        expect(template).not.toBeNull();
        expect(template?.id).toBe("request_received");
        expect(template?.label).toBe("Pedido recebido");
    });

    it("Given the new thank_you template id when fetching then returns it", () => {
        const template = getTemplateById("thank_you");

        expect(template).not.toBeNull();
        expect(template?.id).toBe("thank_you");
        expect(template?.label).toBe("Agradecimento");
    });

    it("Given an invalid template id when fetching then returns null", () => {
        // @ts-expect-error - testing invalid id
        const template = getTemplateById("invalid_template");

        expect(template).toBeNull();
    });
});

describe("MESSAGE_TEMPLATES", () => {
    it("Given all templates when validated then each has unique id", () => {
        const ids = MESSAGE_TEMPLATES.map((t) => t.id);
        const uniqueIds = new Set(ids);

        expect(uniqueIds.size).toBe(ids.length);
    });

    it("Given all templates when validated then each has required fields", () => {
        for (const template of MESSAGE_TEMPLATES) {
            expect(template.id).toBeDefined();
            expect(template.label).toBeDefined();
            expect(template.description).toBeDefined();
            expect(template.body).toBeDefined();
            expect(template.applicability).toBeDefined();
            expect(typeof template.priority).toBe("number");
        }
    });

    it("Given all templates when counted then has expected count", () => {
        // We now have 13 templates
        expect(MESSAGE_TEMPLATES.length).toBe(13);
    });
});

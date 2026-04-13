"use client";

import { useMemo, useState, useCallback, useEffect, useRef } from "react";
import { formatDistanceToNow, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Phone, ChevronDown, ChevronUp, CheckCircle2, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { buildMessageContext } from "@/lib/messages/context";
import { renderMessage } from "@/lib/messages/renderer";
import { buildWhatsAppUrl } from "@/lib/messages/whatsapp";
import {
    getTemplatesForReservation,
    type MessageTemplate,
    type MessageTemplateId,
} from "@/lib/messages/templates";
import type { ReservationRecord, ReservationEventRecord } from "@/lib/supabase/reservations";
import type { HotelRecord } from "@/lib/supabase/hotels";
import type { WingWithRelations } from "@/lib/supabase/wings";

// ─── Types ────────────────────────────────────────────────────────────────────

interface QuickMessagesCardProps {
    reservation: ReservationRecord;
    hotel?: HotelRecord | null;
    wing?: WingWithRelations | null;
    events: ReservationEventRecord[];
    isSending?: boolean;
    onSent: (templateId: MessageTemplateId, message: string) => void;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildSentAtMap(events: ReservationEventRecord[]): Map<string, string> {
    const map = new Map<string, string>();
    for (const event of events) {
        if (event.event_type !== "whatsapp_message_sent") continue;
        const templateId =
            event.changes_json &&
                typeof event.changes_json === "object" &&
                "templateId" in event.changes_json
                ? (event.changes_json as Record<string, unknown>).templateId
                : null;
        if (typeof templateId === "string" && !map.has(templateId)) {
            // keep the most-recent (events are ordered desc)
            map.set(templateId, event.created_at);
        }
    }
    return map;
}

function formatSentAt(isoDate: string) {
    return formatDistanceToNow(parseISO(isoDate), { addSuffix: true, locale: ptBR });
}

// ─── Sub-components ────────────────────────────────────────────────────────────

function SentBadge({ sentAt }: { sentAt: string }) {
    return (
        <span
            className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600"
            title={`Enviado ${formatSentAt(sentAt)}`}
        >
            <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
            {formatSentAt(sentAt)}
        </span>
    );
}

function AlternativeRow({
    template,
    sentAt,
    onSelect,
}: {
    template: MessageTemplate;
    sentAt?: string;
    onSelect: (t: MessageTemplate) => void;
}) {
    return (
        <button
            type="button"
            onClick={() => onSelect(template)}
            className={cn(
                "w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl",
                "text-left text-sm transition-colors",
                "bg-white border border-ink-100 hover:border-emerald-200 hover:bg-emerald-50/40",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500",
            )}
        >
            <span className="font-medium text-ink-800 truncate">{template.label}</span>
            {sentAt ? (
                <SentBadge sentAt={sentAt} />
            ) : (
                <span className="text-[10px] text-ink-400 shrink-0">usar este</span>
            )}
        </button>
    );
}

// ─── Main Component ────────────────────────────────────────────────────────────

export function QuickMessagesCard({
    reservation,
    hotel,
    wing,
    events,
    isSending = false,
    onSent,
}: QuickMessagesCardProps) {
    const { toast } = useToast();

    // All applicable templates for current status/stayStatus
    const templates = useMemo(
        () =>
            getTemplatesForReservation({
                status: reservation.status,
                stayStatus: reservation.stay_status ?? "not_arrived",
                checkInDate: reservation.check_in_date,
            }),
        [reservation.status, reservation.stay_status, reservation.check_in_date],
    );

    const primaryTemplate = templates[0] ?? null;
    const otherTemplates = templates.slice(1);

    // Sent-at map: templateId → ISO timestamp (most recent)
    const sentAtMap = useMemo(() => buildSentAtMap(events), [events]);

    // Build message context once
    const messageContext = useMemo(
        () => buildMessageContext({ reservation, hotel, wing }),
        [reservation, hotel, wing],
    );

    // Active template (starts as primary, switches on catalog selection)
    const [activeTemplateId, setActiveTemplateId] = useState<MessageTemplateId | null>(
        primaryTemplate?.id ?? null,
    );

    const activeTemplate = useMemo(
        () => templates.find((t) => t.id === activeTemplateId) ?? primaryTemplate,
        [templates, activeTemplateId, primaryTemplate],
    );

    const generatedPrimaryMessage = useMemo(() => {
        if (!primaryTemplate) return "";
        try {
            return renderMessage(primaryTemplate.body, messageContext);
        } catch {
            return "";
        }
    }, [primaryTemplate, messageContext]);

    // Textarea value — pre-filled from active template, editable by user
    const [editedMessage, setEditedMessage] = useState<string>(generatedPrimaryMessage);
    const resetKey = `${reservation.id}:${primaryTemplate?.id ?? "none"}`;
    const previousResetKeyRef = useRef(resetKey);
    const previousGeneratedMessageRef = useRef(generatedPrimaryMessage);

    useEffect(() => {
        const shouldResetForNewReservation = previousResetKeyRef.current !== resetKey;
        const shouldRefreshGeneratedMessage = editedMessage === previousGeneratedMessageRef.current;

        if (shouldResetForNewReservation || shouldRefreshGeneratedMessage) {
            setActiveTemplateId(primaryTemplate?.id ?? null);
            setEditedMessage(generatedPrimaryMessage);
        }

        previousResetKeyRef.current = resetKey;
        previousGeneratedMessageRef.current = generatedPrimaryMessage;
    }, [editedMessage, generatedPrimaryMessage, primaryTemplate?.id, resetKey]);

    // Reset textarea whenever active template changes
    const applyTemplate = useCallback(
        (template: MessageTemplate) => {
            setActiveTemplateId(template.id);
            try {
                setEditedMessage(renderMessage(template.body, messageContext));
            } catch {
                setEditedMessage("");
            }
        },
        [messageContext],
    );

    const [catalogOpen, setCatalogOpen] = useState(false);

    const whatsappUrl = reservation.tutor_whatsapp && editedMessage
        ? buildWhatsAppUrl(reservation.tutor_whatsapp, editedMessage)
        : null;

    const handleSend = () => {
        if (!activeTemplate || !editedMessage || !whatsappUrl) {
            toast({
                title: "Mensagem indisponível",
                description: "Verifique o número de WhatsApp e o conteúdo da mensagem.",
                variant: "destructive",
            });
            return;
        }
        window.open(whatsappUrl, "_blank", "noopener");
        onSent(activeTemplate.id, editedMessage);
    };

    if (!templates.length) {
        return (
            <div className="rounded-2xl border border-ink-100 bg-white p-5 flex items-center gap-3">
                <MessageSquare className="h-4 w-4 text-ink-300 shrink-0" aria-hidden="true" />
                <p className="text-sm text-ink-400 italic">Nenhuma mensagem sugerida para este status.</p>
            </div>
        );
    }

    const primarySentAt = activeTemplate ? sentAtMap.get(activeTemplate.id) : undefined;

    return (
        <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50/40 to-white overflow-hidden">
            {/* ── Header ── */}
            <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3">
                <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-600">
                        Mensagem sugerida
                    </p>
                    {activeTemplate && (
                        <p className="text-sm font-semibold text-ink-800 mt-0.5">{activeTemplate.label}</p>
                    )}
                </div>
                <Badge className="border text-[10px] font-semibold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border-emerald-200 shrink-0">
                    WhatsApp
                </Badge>
            </div>

            {/* ── Editable textarea ── */}
            <div className="px-5 pb-3">
                <Textarea
                    value={editedMessage}
                    onChange={(e) => setEditedMessage(e.target.value)}
                    rows={5}
                    className={cn(
                        "resize-none text-sm text-ink-800 leading-relaxed rounded-xl border-ink-100",
                        "bg-white shadow-sm focus-visible:ring-emerald-400 focus-visible:border-emerald-300",
                        "placeholder:text-ink-300",
                    )}
                    placeholder="A mensagem aparecerá aqui…"
                    aria-label="Texto da mensagem"
                />
            </div>

            {/* ── Send button + sent indicator ── */}
            <div className="flex flex-wrap items-center gap-3 px-5 pb-4">
                <Button
                    type="button"
                    className="rounded-full bg-emerald-600 hover:bg-emerald-700 text-white gap-2 shadow-sm"
                    onClick={handleSend}
                    disabled={isSending || !editedMessage.trim() || !whatsappUrl}
                >
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    {isSending ? "Registrando…" : "Enviar via WhatsApp"}
                </Button>

                {primarySentAt && <SentBadge sentAt={primarySentAt} />}
            </div>

            {/* ── Catalog accordion (only if alternatives exist) ── */}
            {otherTemplates.length > 0 && (
                <div className="border-t border-emerald-100">
                    <button
                        type="button"
                        onClick={() => setCatalogOpen((v) => !v)}
                        className={cn(
                            "w-full flex items-center justify-between gap-2 px-5 py-3",
                            "text-xs font-semibold text-emerald-700 hover:bg-emerald-50/60 transition-colors",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500",
                        )}
                        aria-expanded={catalogOpen}
                    >
                        <span>
                            Ver outros templates{" "}
                            <span className="inline-flex items-center justify-center h-4 w-4 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold ml-1">
                                {otherTemplates.length}
                            </span>
                        </span>
                        {catalogOpen ? (
                            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                    </button>

                    {catalogOpen && (
                        <div className="px-5 pb-5 space-y-2">
                            {otherTemplates.map((template) => (
                                <AlternativeRow
                                    key={template.id}
                                    template={template}
                                    sentAt={sentAtMap.get(template.id)}
                                    onSelect={applyTemplate}
                                />
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

import { format, parseISO, formatDistanceStrict, differenceInCalendarDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { PetDetail } from "./types";

export function formatDateRange(startIso: string, endIso: string) {
  const startDate = format(parseISO(startIso), "dd MMM", { locale: ptBR });
  const endDate = format(parseISO(endIso), "dd MMM", { locale: ptBR });
  return `${startDate} – ${endDate}`;
}

export function formatDisplayDate(isoDate: string) {
  return format(parseISO(isoDate), "dd/MM/yyyy", { locale: ptBR });
}

export function formatDisplayDateTime(isoDate: string) {
  return format(parseISO(isoDate), "dd/MM/yyyy HH:mm", { locale: ptBR });
}

export function formatPetSummary(details: unknown) {
  const parsed = Array.isArray(details) ? (details as PetDetail[]) : [];
  if (!parsed.length) return "Pets não informados";

  const hasNames = parsed.some((item) => Boolean(item?.name));
  if (hasNames) {
    return parsed
      .map((item) => {
        const label = item?.species === "cat" ? "gato" : item?.species === "dog" ? "cão" : "pet";
        return `${item?.name ?? "Pet"} (${label})`;
      })
      .join(" · ");
  }

  return parsed
    .map((item) => {
      const label = item?.species === "cat" ? "gato(s)" : item?.species === "dog" ? "cão(ães)" : "pet(s)";
      return `${item?.count ?? 1} ${label}`;
    })
    .join(" · ");
}

export function formatCurrencyBRL(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2 });
}

export function formatWhatsapp(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.length < 10) return value;
  return digits.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
}

export function getHoldAlert(isoDate: string | null) {
  if (!isoDate) return null;
  const target = parseISO(isoDate);
  const now = new Date();
  const expired = target.getTime() < now.getTime();
  const message = expired
    ? "O prazo de retenção venceu. Atualize ou libere a vaga."
    : `Segure a vaga por mais ${formatDistanceStrict(now, target, { locale: ptBR })}.`;
  return { message, variant: expired ? "danger" : "warning" } as const;
}

export function getNightCount(checkInIso: string, checkOutIso: string) {
  const diff = differenceInCalendarDays(parseISO(checkOutIso), parseISO(checkInIso));
  return Math.max(1, diff || 1);
}

export function formatEventActor(name?: string | null, email?: string | null) {
  if (name) return name;
  if (email) return email;
  return "Sistema";
}

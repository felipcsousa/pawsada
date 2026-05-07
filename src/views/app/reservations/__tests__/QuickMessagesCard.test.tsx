import { fireEvent, render, screen } from "@testing-library/react";
import { QuickMessagesCard } from "../QuickMessagesCard";

const mutate = jest.fn();
const toast = jest.fn();

jest.mock("@tanstack/react-query", () => ({
  useMutation: () => ({ mutate, isPending: false }),
}));

jest.mock("@/lib/feedback", () => ({
  showSuccess: jest.fn(),
  showError: jest.fn(),
  showWarning: jest.fn(),
  showInfo: jest.fn(),
  showQuickSuccess: jest.fn(),
  showCustom: jest.fn(),
}));

jest.mock("@/domains/reservations/messaging/context", () => ({
  buildMessageContext: ({ reservation }: { reservation: { tutor_name: string } }) => ({
    tutorName: reservation.tutor_name,
  }),
}));

jest.mock("@/domains/reservations/messaging/renderer", () => ({
  renderMessage: (body: string, context: { tutorName: string }) =>
    body.replace("{{tutorName}}", context.tutorName),
}));

jest.mock("@/domains/reservations/messaging/templates", () => ({
  getTemplatesForReservation: () => [
    {
      id: "owner_confirmation_pending",
      label: "Confirmar reserva",
      body: "Ola {{tutorName}}",
    },
  ],
}));

jest.mock("@/domains/reservations/messaging/whatsapp", () => ({
  buildWhatsAppUrl: (_phone: string, message: string) => `https://wa.me/test?text=${encodeURIComponent(message)}`,
}));

describe("QuickMessagesCard", () => {
  const onSent = jest.fn();
  const openSpy = jest.fn();

  const reservationA = {
    id: "res-a",
    status: "pending_owner_confirmation",
    stay_status: "not_arrived",
    check_in_date: "2026-04-14",
    tutor_name: "Ana",
    tutor_whatsapp: "11999999999",
  };

  const reservationB = {
    id: "res-b",
    status: "pending_owner_confirmation",
    stay_status: "not_arrived",
    check_in_date: "2026-04-15",
    tutor_name: "Bruno",
    tutor_whatsapp: "11888888888",
  };

  beforeEach(() => {
    jest.clearAllMocks();
    window.open = openSpy;
  });

  it("resets the edited message when the reservation changes", () => {
    const { rerender } = render(
      <QuickMessagesCard
        reservation={reservationA as never}
        hotel={null}
        wing={null}
        events={[]}
        onSent={onSent}
      />
    );

    const textarea = screen.getByLabelText("Texto da mensagem") as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: "Mensagem customizada" } });
    expect(textarea.value).toBe("Mensagem customizada");

    rerender(
      <QuickMessagesCard
        reservation={reservationB as never}
        hotel={null}
        wing={null}
        events={[]}
        onSent={onSent}
      />
    );

    expect(screen.getByLabelText("Texto da mensagem")).toHaveValue("Ola Bruno");
  });

  it("preserves the custom message when the same reservation receives late prop updates", () => {
    const { rerender } = render(
      <QuickMessagesCard
        reservation={reservationA as never}
        hotel={null}
        wing={null}
        events={[]}
        onSent={onSent}
      />
    );

    const textarea = screen.getByLabelText("Texto da mensagem") as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: "Mensagem personalizada" } });

    rerender(
      <QuickMessagesCard
        reservation={{ ...reservationA } as never}
        hotel={{ id: "hotel-1", name: "Hotel A" } as never}
        wing={{ id: "wing-1", name: "Ala A" } as never}
        events={[]}
        onSent={onSent}
      />
    );

    expect(screen.getByLabelText("Texto da mensagem")).toHaveValue("Mensagem personalizada");
  });

  it("delegates send logging to the parent callback without mutating internally", () => {
    render(
      <QuickMessagesCard
        reservation={reservationA as never}
        hotel={null}
        wing={null}
        events={[]}
        onSent={onSent}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Enviar via WhatsApp/i }));

    expect(openSpy).toHaveBeenCalledTimes(1);
    expect(onSent).toHaveBeenCalledWith("owner_confirmation_pending", "Ola Ana");
    expect(mutate).not.toHaveBeenCalled();
  });

  it("disables repeated sends while the parent is logging the message", () => {
    render(
      <QuickMessagesCard
        reservation={reservationA as never}
        hotel={null}
        wing={null}
        events={[]}
        isSending
        onSent={onSent}
      />
    );

    const sendButton = screen.getByRole("button", { name: /Registrando/i });
    expect(sendButton).toBeDisabled();
  });
});

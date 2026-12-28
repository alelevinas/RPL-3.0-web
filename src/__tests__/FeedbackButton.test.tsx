import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import FeedbackButton from "@/components/FeedbackButton";
import * as feedbackService from "@/services/feedbackService";

vi.mock("@/theme/ThemeProvider", () => ({ useThemeMode: () => ({ isDark: false, toggle: vi.fn() }) }));
vi.mock("@/services/feedbackService", () => ({ send: vi.fn() }));
const send = vi.mocked(feedbackService.send);

function openAndWrite(text: string) {
  render(<FeedbackButton />);
  fireEvent.click(screen.getByRole("button", { name: "Enviar comentarios" }));
  fireEvent.change(screen.getByLabelText("Mensaje"), { target: { value: text } });
}
const submit = () => screen.getByRole("button", { name: "Enviar" });

describe("FeedbackButton", () => {
  beforeEach(() => { send.mockReset(); });

  it("sends the message with its type and the page, without the query string", async () => {
    window.history.pushState({}, "", "/courses/1/activities/2?token=secret");
    send.mockResolvedValue({ id: 1 });
    openAndWrite("  ¿Dónde veo mis notas? ");
    fireEvent.click(screen.getByRole("button", { name: "Consulta" }));
    fireEvent.click(submit());

    await screen.findByText(/Recibimos tu mensaje/, {}, { timeout: 4000 });
    expect(send).toHaveBeenCalledWith({ category: "question", message: "¿Dónde veo mis notas?", page: "/courses/1/activities/2" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("keeps the text when sending fails", async () => {
    send.mockRejectedValue({ status: 500 });
    openAndWrite("No carga");
    fireEvent.click(submit());

    await screen.findByText(/No pudimos enviar/, {}, { timeout: 4000 });
    expect(screen.getByLabelText("Mensaje")).toHaveValue("No carga");
  });

  it("does not send an empty message", () => {
    openAndWrite("   ");
    expect(submit()).toBeDisabled();
  });
});

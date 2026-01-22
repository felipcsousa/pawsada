import { renderMessage } from "@/lib/messages/renderer";

describe("renderMessage", () => {
  it("Given placeholders in a template when rendered then replaces them with context values", () => {
    const template = "Olá {{name}}, pedido {{id}}.";
    const result = renderMessage(template, { name: "Ana", id: "123" });

    expect(result).toBe("Olá Ana, pedido 123.");
  });

  it("Given an unknown placeholder when rendered then throws an error", () => {
    const template = "Olá {{name}}, pedido {{id}}.";
    const render = () => renderMessage(template, { name: "Ana" });

    expect(render).toThrow("Placeholders sem valor: id");
  });
});

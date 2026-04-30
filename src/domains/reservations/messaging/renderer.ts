import type { MessageContext } from "./context";

const PLACEHOLDER_REGEX = /{{\s*([a-zA-Z0-9_]+)\s*}}/g;

export function renderMessage(templateBody: string, context: MessageContext) {
  const missing = new Set<string>();

  const rendered = templateBody.replace(PLACEHOLDER_REGEX, (match, key) => {
    if (context[key] === undefined) {
      missing.add(key);
      return match;
    }
    return context[key];
  });

  if (missing.size) {
    const missingKeys = Array.from(missing).sort().join(", ");
    throw new Error(`Placeholders sem valor: ${missingKeys}`);
  }

  return rendered;
}

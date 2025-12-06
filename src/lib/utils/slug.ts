export function generateSlug(name: string) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function suggestAlternativeSlugs(base: string) {
  const candidates = [base];
  for (let i = 1; i <= 3; i += 1) {
    candidates.push(`${base}-${i.toString().padStart(2, "0")}`);
  }
  return candidates;
}

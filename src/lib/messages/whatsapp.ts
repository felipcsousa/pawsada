const MIN_PHONE_LENGTH = 10; // DDD (2) + número (8-9)

export function buildWhatsAppUrl(phone: string, message: string) {
  const cleanPhone = phone.replace(/\D/g, "");
  // Validar mínimo de dígitos para número brasileiro válido
  if (cleanPhone.length < MIN_PHONE_LENGTH) return null;
  const encoded = encodeURIComponent(message);
  return `https://wa.me/55${cleanPhone}?text=${encoded}`;
}

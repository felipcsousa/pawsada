export interface AddressData {
  street: string;
  neighborhood: string;
  city: string;
  state: string;
}

export async function fetchAddressByCEP(cep: string): Promise<AddressData> {
  const cleanCEP = cep.replace(/\D/g, "");

  if (cleanCEP.length !== 8) {
    throw new Error("CEP deve ter 8 dígitos");
  }

  const response = await fetch(`/api/cep/${cleanCEP}`);

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    const message =
      data && typeof data.error === "string" ? data.error : "Erro ao buscar CEP";
    throw new Error(message);
  }

  return response.json();
}

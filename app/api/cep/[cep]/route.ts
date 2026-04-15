import { NextRequest, NextResponse } from "next/server";

const CEP_REGEX = /^\d{8}$/;

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ cep: string }> },
) {
  const { cep } = await params;
  const cleanCEP = cep.replace(/\D/g, "");

  if (!CEP_REGEX.test(cleanCEP)) {
    return NextResponse.json(
      { error: "CEP deve ter 8 dígitos" },
      { status: 400 },
    );
  }

  try {
    const response = await fetch(
      `https://viacep.com.br/ws/${cleanCEP}/json/`,
      { next: { revalidate: 86400 } },
    );

    if (!response.ok) {
      return NextResponse.json(
        { error: "Erro ao buscar CEP" },
        { status: 502 },
      );
    }

    const data = await response.json();

    if (data.erro) {
      return NextResponse.json(
        { error: "CEP não encontrado" },
        { status: 404 },
      );
    }

    return NextResponse.json(
      {
        street: data.logradouro ?? "",
        neighborhood: data.bairro ?? "",
        city: data.localidade ?? "",
        state: data.uf ?? "",
      },
      { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Erro ao buscar CEP" },
      { status: 500 },
    );
  }
}

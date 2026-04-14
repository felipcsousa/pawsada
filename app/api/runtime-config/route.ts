import { NextResponse } from "next/server";
import { getServerPublicRuntimeConfig } from "@/lib/publicRuntimeConfig";

export const dynamic = "force-dynamic";

export async function GET() {
  const config = getServerPublicRuntimeConfig();

  const json = JSON.stringify(config).replace(/</g, "\\u003c");

  const script = `window.__PAWSADA_PUBLIC_CONFIG__=${json};`;

  return new NextResponse(script, {
    status: 200,
    headers: {
      "Content-Type": "application/javascript",
      "Cache-Control": "no-store",
    },
  });
}

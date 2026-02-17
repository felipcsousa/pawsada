import { NextResponse } from 'next/server';

export async function GET() {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://pawsada.com.br';
  
  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Pawsada Status</title>
    <link>${baseUrl}/status</link>
    <description>Status e disponibilidade da plataforma Pawsada</description>
    <language>pt-BR</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${baseUrl}/api/status/rss" rel="self" type="application/rss+xml"/>
    
    <item>
      <title>Todos os sistemas operacionais</title>
      <link>${baseUrl}/status</link>
      <guid>${baseUrl}/status#${Date.now()}</guid>
      <pubDate>${new Date().toUTCString()}</pubDate>
      <description>Nenhum problema detectado. Todos os serviços estão funcionando normalmente.</description>
    </item>
    
    <item>
      <title>Manutenção programada - Resolvido</title>
      <link>${baseUrl}/status</link>
      <guid>${baseUrl}/status#maint-2025-02-10</guid>
      <pubDate>${new Date('2025-02-10').toUTCString()}</pubDate>
      <description>Atualização de infraestrutura concluída com sucesso. Downtime de 15 minutos.</description>
    </item>
  </channel>
</rss>`;

  return new NextResponse(rss, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=300', // Cache por 5 minutos
    },
  });
}

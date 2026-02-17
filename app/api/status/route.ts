import { NextResponse } from 'next/server';

export async function GET() {
  // Aqui você poderia fazer health checks reais nos serviços
  // Por enquanto, retornamos status mockado para demonstração
  
  const status = {
    status: 'operational', // operational, degraded, outage
    services: {
      web: { status: 'operational', uptime: '99.9%' },
      api: { status: 'operational', uptime: '99.8%' },
      database: { status: 'operational', uptime: '99.9%' },
      auth: { status: 'operational', uptime: '99.9%' },
      storage: { status: 'operational', uptime: '99.5%' },
    },
    incidents: [],
    lastUpdated: new Date().toISOString(),
    maintenance: null,
  };

  return NextResponse.json(status, {
    headers: {
      'Cache-Control': 'public, max-age=60', // Cache por 1 minuto
    },
  });
}

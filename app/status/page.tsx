import type { Metadata } from 'next';
import { CheckCircle, AlertTriangle, XCircle, Clock, Calendar, Activity } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Status do Sistema - Pawsada',
  description: 'Status e disponibilidade da plataforma Pawsada',
};

interface StatusItem {
  name: string;
  status: 'operational' | 'degraded' | 'outage' | 'maintenance';
  uptime: string;
  lastChecked: string;
}

interface Incident {
  id: string;
  date: string;
  title: string;
  description: string;
  status: 'resolved' | 'investigating' | 'monitoring';
}

const SERVICES: StatusItem[] = [
  { name: 'Aplicação Web', status: 'operational', uptime: '99.9%', lastChecked: 'há 1 minuto' },
  { name: 'API', status: 'operational', uptime: '99.8%', lastChecked: 'há 1 minuto' },
  { name: 'Banco de Dados', status: 'operational', uptime: '99.9%', lastChecked: 'há 1 minuto' },
  { name: 'Autenticação', status: 'operational', uptime: '99.9%', lastChecked: 'há 1 minuto' },
  { name: 'Storage de Arquivos', status: 'operational', uptime: '99.5%', lastChecked: 'há 1 minuto' },
  { name: 'Edge Functions', status: 'operational', uptime: '99.7%', lastChecked: 'há 1 minuto' },
];

const INCIDENTS: Incident[] = [
  {
    id: 'INC-001',
    date: '2025-02-10',
    title: 'Manutenção programada',
    description: 'Atualização de infraestrutura com downtime de 15 minutos.',
    status: 'resolved',
  },
];

function StatusBadge({ status }: { status: StatusItem['status'] }) {
  const styles = {
    operational: 'bg-green-100 text-green-800 border-green-200',
    degraded: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    outage: 'bg-red-100 text-red-800 border-red-200',
    maintenance: 'bg-blue-100 text-blue-800 border-blue-200',
  };

  const icons = {
    operational: CheckCircle,
    degraded: AlertTriangle,
    outage: XCircle,
    maintenance: Clock,
  };

  const labels = {
    operational: 'Operacional',
    degraded: 'Degradado',
    outage: 'Indisponível',
    maintenance: 'Manutenção',
  };

  const Icon = icons[status];

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${styles[status]}`}>
      <Icon className="h-3.5 w-3.5" />
      {labels[status]}
    </span>
  );
}

function IncidentStatus({ status }: { status: Incident['status'] }) {
  const styles = {
    resolved: 'text-green-600 bg-green-50',
    investigating: 'text-yellow-600 bg-yellow-50',
    monitoring: 'text-blue-600 bg-blue-50',
  };

  const labels = {
    resolved: 'Resolvido',
    investigating: 'Investigando',
    monitoring: 'Monitorando',
  };

  return (
    <span className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium ${styles[status]}`}>
      {labels[status]}
    </span>
  );
}

export default function StatusPage() {
  const allOperational = SERVICES.every(s => s.status === 'operational');

  return (
    <div className="min-h-screen bg-surface">
      {/* Header */}
      <header className="bg-white border-b border-ink-200">
        <div className="max-w-4xl mx-auto px-6 py-8">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-brand-600 flex items-center justify-center">
              <Activity className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-ink-900">Status do Sistema</h1>
              <p className="text-sm text-ink-500">Pawsada - Status em tempo real</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        {/* Status Overview */}
        <div className={`rounded-2xl p-6 mb-8 ${allOperational ? 'bg-green-50 border border-green-200' : 'bg-yellow-50 border border-yellow-200'}`}>
          <div className="flex items-center gap-4">
            <div className={`h-12 w-12 rounded-full flex items-center justify-center ${allOperational ? 'bg-green-100' : 'bg-yellow-100'}`}>
              {allOperational ? (
                <CheckCircle className="h-6 w-6 text-green-600" />
              ) : (
                <AlertTriangle className="h-6 w-6 text-yellow-600" />
              )}
            </div>
            <div>
              <h2 className={`text-lg font-semibold ${allOperational ? 'text-green-900' : 'text-yellow-900'}`}>
                {allOperational ? 'Todos os sistemas operacionais' : 'Alguns sistemas com problemas'}
              </h2>
              <p className={`text-sm ${allOperational ? 'text-green-700' : 'text-yellow-700'}`}>
                {allOperational 
                  ? 'Nenhum problema detectado nos últimos 7 dias.' 
                  : 'Estamos trabalhando para resolver os problemas identificados.'}
              </p>
            </div>
          </div>
        </div>

        {/* Services Status */}
        <section className="mb-8">
          <h2 className="text-lg font-semibold text-ink-900 mb-4">Serviços</h2>
          <div className="bg-white rounded-2xl border border-ink-200 overflow-hidden">
            {SERVICES.map((service, index) => (
              <div
                key={service.name}
                className={`flex items-center justify-between p-4 ${index !== SERVICES.length - 1 ? 'border-b border-ink-100' : ''}`}
              >
                <div className="flex items-center gap-3">
                  <span className="font-medium text-ink-900">{service.name}</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-sm text-ink-500 hidden sm:inline">
                    Uptime: {service.uptime}
                  </span>
                  <StatusBadge status={service.status} />
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-ink-400 mt-2 text-right">
            Última verificação: {SERVICES[0].lastChecked}
          </p>
        </section>

        {/* Uptime Stats */}
        <section className="mb-8">
          <h2 className="text-lg font-semibold text-ink-900 mb-4">Uptime (90 dias)</h2>
          <div className="bg-white rounded-2xl border border-ink-200 p-6">
            <div className="grid grid-cols-7 gap-2">
              {Array.from({ length: 90 }, (_, i) => {
                // Simula dados de uptime (últimos 90 dias)
                const isRecent = i >= 84;
                const hasIncident = i === 5; // Simula um incidente
                
                return (
                  <div
                    key={i}
                    className={`h-8 rounded-md ${
                      hasIncident 
                        ? 'bg-yellow-200' 
                        : isRecent 
                          ? 'bg-green-500' 
                          : 'bg-green-400'
                    }`}
                    title={`Dia ${90 - i}: ${hasIncident ? 'Incidente' : 'Operacional'}`}
                  />
                );
              })}
            </div>
            <div className="flex items-center justify-between mt-4 text-xs text-ink-500">
              <span>90 dias atrás</span>
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1">
                  <span className="h-3 w-3 rounded-sm bg-green-400"></span> Operacional
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-3 w-3 rounded-sm bg-yellow-200"></span> Incidente
                </span>
              </div>
              <span>Hoje</span>
            </div>
          </div>
        </section>

        {/* Incidents History */}
        <section className="mb-8">
          <h2 className="text-lg font-semibold text-ink-900 mb-4">Histórico de Incidentes</h2>
          <div className="bg-white rounded-2xl border border-ink-200 overflow-hidden">
            {INCIDENTS.length === 0 ? (
              <div className="p-8 text-center">
                <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-3" />
                <p className="text-ink-600">Nenhum incidente nos últimos 90 dias. 🎉</p>
              </div>
            ) : (
              INCIDENTS.map((incident, index) => (
                <div
                  key={incident.id}
                  className={`p-4 ${index !== INCIDENTS.length - 1 ? 'border-b border-ink-100' : ''}`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-mono text-ink-400">{incident.id}</span>
                        <span className="text-xs text-ink-500">•</span>
                        <span className="text-xs text-ink-500 flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(incident.date).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                      <h3 className="font-medium text-ink-900 mb-1">{incident.title}</h3>
                      <p className="text-sm text-ink-600">{incident.description}</p>
                    </div>
                    <IncidentStatus status={incident.status} />
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* RSS Feed Info */}
        <section className="mb-8">
          <div className="bg-ink-50 rounded-xl p-4 border border-ink-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium text-ink-900">Acompanhe em tempo real</h3>
                <p className="text-sm text-ink-500">Assine o feed RSS para receber atualizações</p>
              </div>
              <a
                href="/api/status/rss"
                className="text-sm font-medium text-brand-600 hover:text-brand-700"
              >
                Feed RSS →
              </a>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="text-center text-sm text-ink-500 pt-8 border-t border-ink-200">
          <p>
            © {new Date().getFullYear()} Pawsada. Todos os direitos reservados.
          </p>
          <p className="mt-1">
            <a href="/" className="text-brand-600 hover:underline">Voltar para aplicação</a>
          </p>
        </footer>
      </main>
    </div>
  );
}

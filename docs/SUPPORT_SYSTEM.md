# Sistema de Suporte Automático - Pawsada

Este documento descreve o sistema de suporte automático implementado para a plataforma Pawsada.

## Componentes

### 1. HelpWidget (`src/components/support/HelpWidget.tsx`)
Widget flutuante no canto inferior direito da tela que fornece:

- **Busca na documentação**: Pesquisa nas FAQs
- **5 Perguntas Frequentes**: Respostas rápidas para dúvidas comuns
- **Form de Suporte**: Envio de tickets async
- **Mensagens Proativas**: Intercom-style messages baseadas no comportamento do usuário

### 2. Página de Status (`app/status/page.tsx`)
Página pública em `/status` mostrando:
- Status atual de todos os serviços
- Uptime dos últimos 90 dias
- Histórico de incidentes
- Feed RSS para notificações

### 3. Tabela support_tickets (Supabase)
Armazena os tickets de suporte com:
- Dados do solicitante (nome, email)
- Descrição do problema
- Status (open, in_progress, resolved, closed)
- Prioridade (low, medium, high, urgent)
- Metadados (URL, user agent)

### 4. Edge Function (`supabase/functions/support-tickets/`)
Processa os tickets e envia emails:
- Email para equipe de suporte
- Email de confirmação para o usuário
- Integração com Resend (configurável)

## Configuração

### Variáveis de Ambiente

Adicione ao `.env`:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Email (Resend)
RESEND_API_KEY=your_resend_key
SUPPORT_EMAIL=suporte@pawsada.com.br

# App
NEXT_PUBLIC_APP_URL=https://pawsada.com.br
```

### Deploy da Edge Function

```bash
supabase functions deploy support-tickets
```

### Aplicar Migration

```bash
supabase migration up
```

## Mensagens Proativas

O sistema envia mensagens automáticas baseadas em eventos:

1. **Primeira visita** (dia 1): "Primeira vez aqui? Veja o tour"
2. **5 pets cadastrados** (dia 3): "🎉 Cadastrou 5 pets!"
3. **Ajuda com faturamento** (dia 7): "Precisa de ajuda com faturamento?"

### Como rastrear eventos

Use o hook `useProactiveTracking`:

```tsx
import { useProactiveTracking } from '@/hooks/useProactiveTracking';

function PetForm() {
  const { trackPetCreated } = useProactiveTracking();
  
  const handleSubmit = async () => {
    // ... criar pet
    trackPetCreated();
  };
}
```

## SLA

- **Tempo de resposta**: 24 horas úteis
- **Exibido no widget** e **email de confirmação**

## APIs

### POST /api/support/tickets
Cria um novo ticket de suporte.

**Body:**
```json
{
  "name": "João Silva",
  "email": "joao@exemplo.com",
  "description": "Problema ao criar reserva",
  "userId": "uuid",
  "url": "https://pawsada.com.br/reservations",
  "userAgent": "Mozilla/5.0..."
}
```

### GET /api/status
Retorna status atual do sistema em JSON.

### GET /api/status/rss
Feed RSS com atualizações de status.

## Testes

Para testar as mensagens proativas, execute no console:

```javascript
// Resetar tracking
localStorage.clear();

// Simular 5 pets
localStorage.setItem('pawsada_pets_count', '5');

// Simular 7 dias desde signup
const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
localStorage.setItem('pawsada_signup_date', sevenDaysAgo.toString());

// Recarregar a página
```

## Próximos Passos

- [ ] Implementar painel administrativo para gerenciar tickets
- [ ] Adicionar notificações em tempo real (WebSocket)
- [ ] Integrar com chat ao vivo (ex: Crisp, Intercom)
- [ ] Adicionar mais FAQs baseadas em dados reais
- [ ] Implementar sistema de avaliação de respostas

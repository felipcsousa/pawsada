# Sistema de Suporte - Pawsada

Este documento descreve o fluxo de suporte da plataforma Pawsada.

## Visão Geral

O suporte é atendido por um canal externo de terceiros. O HelpWidget redireciona o usuário para a URL configurada em `NEXT_PUBLIC_SUPPORT_URL`, com fallback para `mailto:suporte@pawsada.com.br`.

## Componentes

### 1. HelpWidget (`src/components/support/HelpWidget.tsx`)
Widget flutuante no canto inferior direito da tela que fornece:

- **Busca na documentação**: Pesquisa nas FAQs
- **5 Perguntas Frequentes**: Respostas rápidas para dúvidas comuns
- **Link para suporte externo**: Abre o canal de suporte configurado em nova aba
- **Mensagens Proativas**: Mensagens baseadas no comportamento do usuário

### 2. Página de Status (`app/status/page.tsx`)
Página pública em `/status` mostrando:
- Status atual de todos os serviços
- Uptime dos últimos 90 dias
- Histórico de incidentes
- Feed RSS para notificações

## Configuração

### Variáveis de Ambiente

Adicione ao `.env`:

```env
# Canal de suporte (obrigatório para produção)
# Pode ser uma URL de chat (ex: Crisp), helpdesk, ou mailto.
NEXT_PUBLIC_SUPPORT_URL="mailto:suporte@pawsada.com.br"

# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_key

# App
NEXT_PUBLIC_APP_URL=https://pawsada.com.br
```

## Mensagens Proativas

O sistema envia mensagens automáticas baseadas em eventos:

1. **Primeira visita** (dia 1): "Primeira vez aqui? Veja o tour"
2. **5 pets cadastrados** (dia 3): "Cadastrou 5 pets!"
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
- **Exibido no widget**

## APIs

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

- [ ] Adicionar mais FAQs baseadas em dados reais
- [ ] Implementar sistema de avaliação de respostas

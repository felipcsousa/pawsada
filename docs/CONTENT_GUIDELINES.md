# Diretrizes de Conteúdo e UX Writing

Este documento estabelece o vocabulário controlado, tom de voz e padrões de microcopy para a aplicação Pawsada.

## 1. Vocabulário Controlado

Termos padronizados para garantir consistência em toda a plataforma.

| Conceito | Termo Oficial | Termos a Evitar | Contexto de Uso |
|----------|---------------|-----------------|-----------------|
| Dono do animal | **Tutor** | Dono, Cliente, Pai/Mãe de pet | Em toda a interface (ex: "Nome do tutor", "Buscar tutor") |
| Animal hospedado | **Pet** | Animal, Cachorro/Gato (genericamente) | Contagem, listas, fichas (ex: "Adicionar pet", "Valor por pet") |
| Área de dormida | **Ala** | Quarto, Box, Canil, Gaiola | Configuração e seleção de local (ex: "Alas configuradas", "Nova ala") |
| Capacidade | **Vagas / Ocupação** | Lotação, Espaço | Dashboard e disponiblidade |
| Reserva (interna) | **Pedido / Reserva** | Agendamento | "Nova reserva" (ação), "Pedido" (status pendente) |
| Preço | **Diária / Valor** | Taxa, Custo | "Diária base", "Valor por pet" |

## 2. Tom e Voz

O tom da Pawsada é **Profissional, Acolhedor e Direto**.
- **Profissional**: Transmite confiança e organização.
- **Acolhedor**: Humaniza a gestão de cuidados com animais.
- **Direto**: Evita jargões técnicos desnecessários, focando na clareza.

### Exemplos:
- ✅ "A reserva foi confirmada." (Claro e passivo/neutro)
- ❌ "Sucesso! Confirmamos a estadia do bichinho." (Muito informal/infantil)
- ❌ "O objeto Reserva mudou de estado para confirmado." (Técnico demais)

## 3. Microcopy e Feedback

### Botões e Ações
- Usar verbos no infinitivo ou imperativo suave para ações principais.
- **Padrão**: "Criar", "Salvar", "Editar", "Confirmar", "Voltar".
- **Feedback**: Usar Toasts para confirmações de ações ("Ala salva com sucesso"). Usar orações completas.

### Mensagens de Erro
- Devem ser explicativas e, quando possível, sugerir solução.
- ✅ "Selecione pelo menos uma espécie para esta ala."
- ❌ "Erro de validação."
- ✅ "O limite por reserva não pode ser maior que a capacidade total da ala."

## 4. Auditoria de Telas Específicas

### Capacidade & Alas (`/settings/capacity`)
- **Objetivo**: Configurar a estrutura física e regras de ocupação.
- **Problemas Identificados (Jan 2026)**:
  - **Agrupamento**: Campos de capacidade ("Máx. por reserva") estão separados da "Capacidade máxima".
  - **Terminologia**: "Controle de Capacidade" pode ser mais intuitivo ("Limite de vagas").
  - **Clareza**: "Compartilhamento" (Mesmo tutor vs Misto) precisa de explicação visual ou textual.
  - **Ordem**: Notas internas deveriam estar por último, antes da ativação.

### Dashboard (`/today`)
- **Objetivo**: Visão geral operacional.
- **Vocabulário**: "Chegadas" (Check-ins), "Saídas" (Check-outs), "Hóspedes" (Atuais).

---
*Documento vivo - atualizar conforme novas decisões de design.*

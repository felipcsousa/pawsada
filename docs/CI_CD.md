# CI/CD minimo para integridade

Este documento define o menor ciclo de CI/CD no GitHub para garantir integridade da aplicacao sem inflar tempo de pipeline.

## Objetivo

- Bloquear merge de PR com regressao funcional, de build ou de seguranca basica.
- Manter feedback rapido em PR (meta de ate 4 minutos).

## Workflow obrigatorio

Arquivo: `.github/workflows/ci.yml`

Gatilhos:

- `pull_request` em `main`
- `push` em `main`
- `workflow_dispatch`

Job unico obrigatorio (`ci`), com esta ordem:

1. `npm ci`
2. `npm run lint`
3. `npm run audit:finddomnode`
4. `node scripts/verify-headers.mjs`
5. `npm test -- --coverage --testPathIgnorePatterns=".worktrees"`
6. `npm run build`
7. `npm audit --omit=dev --audit-level=high`

Racional da ordem:

- Falha rapida em checks estaticos.
- Validacao de comportamento com testes.
- Validacao de runtime SSR/type check com build.
- Gate final de dependencia com risco alto/critico.

## Regras minimas de protecao de branch (main)

- Exigir Pull Request (sem push direto na `main`).
- Exigir 1 aprovacao.
- Exigir resolucao de todas as conversas.
- Exigir branch atualizada antes do merge.
- Exigir check obrigatorio `CI / ci`.

## Variaveis de ambiente no CI

Os valores usados no CI para build/test sao placeholders e nao devem conter segredo:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_APP_ORIGIN`
- `NEXT_PUBLIC_MARKETING_ORIGIN`

## Roadmap incremental

Fase 1 (agora):

- Pipeline minimo acima como gate obrigatorio.
- Branch protection ativa na `main`.

Fase 2 (quando necessario):

- Adicionar smoke E2E leve (landing, pagina publica, auth).
- Adicionar `merge_group` se o time adotar merge queue.
- Adicionar varredura automatica de segredos se ainda nao estiver ativa.

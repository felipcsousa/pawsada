# Repository Guidelines

## Project Structure & Module Organization
- Next app router em `app/` (landing em `app/page.tsx`; auth/onboarding em `app/(app)/auth/*` e `app/(app)/onboarding`; área logada em `app/(app)/(today|calendar|inbox|profile|public-page)`).  
- **Domínios de produto** em `src/domains/*` (`hotels`, `wings`, `reservations`, `onboarding`, `public-page`, `platform`). Código novo de negócio deve entrar aqui, não em `src/lib`.
- UI, hooks e utilitários compartilhados em `src/` (`src/components`, `src/views/**` usados como client components de composição de tela, `src/lib` restrito a utilitários/infra, estilos em `src/index.css`).  
- Supabase clients/tipos em `src/integrations/supabase` (infraestrutura); assets estáticos em `src/assets`; testes próximos ao código.
- Imports devem apontar para `@/domains/<dominio>` em vez de `@/lib/supabase/*` ou `@/lib/<feature>`.
- `src/views/**/serverActions.ts` é padrão legado. Actions reusáveis devem ficar em `src/domains/<dominio>/actions.ts` ou `app/**/actions.ts` quando específicas da rota.

## Build, Test, and Development Commands
- `npm run dev` – inicia Next em modo dev.  
- `npm run build` – build de produção (SSR/ISR) e checagem de tipos.  
- `npm run lint` – roda ESLint em todo o repositório.  
- `npm run test` – Jest com Testing Library.  
Use Node 20 (versao usada no CI) e configure `.env` a partir de `.env.example` (`NEXT_PUBLIC_SUPABASE_*`, `NEXT_PUBLIC_APP_ORIGIN`).

## Coding Style & Naming Conventions
- TypeScript + React funcional; use `next/link`/`next/navigation` (não use React Router).  
- Tailwind utilitário; reutilize primitivos em `src/components/ui` e layouts em `src/components/layouts`.  
- Para componentes de UI, sempre use shadcn/ui como base, aplicando os design tokens já definidos na plataforma (`src/index.css`).
- Nomes: `PascalCase` para componentes, `camelCase` para variáveis/funções, arquivos de página em kebab-case dentro de `app/`.  
- Comentários só quando necessários; evite `any` e mantenha imports limpos.

## Frontend UX Premises
- Páginas novas da área logada devem ter `loading.tsx` com skeleton que espelha a hierarquia real (mesmos blocos/grades do layout final), usando o `Skeleton` de `src/components/ui/skeleton`; evitar spinners genéricos.  
- Skeletons devem ser leves (sem gráficos reais ou lógica de dados), respeitar espaçamentos/tipografia do layout e não introduzir shimmer excessivo.

### Mobile UX Rules
- **Touch targets**: mínimo 44x44px para qualquer elemento interativo.
- **Surfaces**: mobile = sempre `Drawer` (bottom sheet). Desktop pode usar `Dialog` ou `Sheet`. Use `ResponsiveSurface` de `src/components/ui/responsive-surface.tsx` para automatizar a decisão.
- **Z-index scale**: bottom nav `z-40`, FAB `z-30`, help widget `z-20`, sticky CTA `z-10`, toasts `z-50`.
- **Microcopy**: sem emojis em toasts, títulos ou mensagens do sistema. Seguir tom "Profissional, Acolhedor e Direto" (ver `docs/CONTENT_GUIDELINES.md`).
- **Fixed elements**: nunca empilhar mais de 2 elementos fixos no rodapé mobile. Respeitar `pb-24` no conteúdo principal para compensar bottom nav.

## Testing Guidelines
- Framework: Jest + Testing Library.  
- Coloque specs próximas ao código (`ComponentName.test.tsx`); cubra fluxos críticos (auth, redirects, formulários, página pública de hotel).  
- Antes de PR: rode `npm run test` e `npm run build`.

## Commit & Pull Request Guidelines
- Commits curtos e imperativos (ex.: `Add hotel ISR page`, `Fix auth redirect`).  
- PRs devem incluir objetivo, passos de teste, screenshots para mudanças visuais e links para issues/tickets.  
- Rebase antes de pedir review; remova `console.log` e imports não usados.
- Prefira commits atômicos: uma mudança lógica por commit, mantida pequena (ex.: “Ajustar middleware de domínio” separado de “Atualizar testes de login”). Evite misturar refactor, feature e fix no mesmo commit.
- Prefixos sugeridos para commits/PRs: `feat:` para novas funcionalidades, `fix:` para correções, `chore:` para manutenção/config, `refactor:` para mudanças internas sem alterar comportamento, `docs:` para documentação e `test:` para cobertura de testes. Use frases imperativas após o prefixo (ex.: `feat: add calendar filters`).

## Security & Configuration Tips
- Não versione `.env`; use `.env.example` como referência.  
- Supabase: mantenha `NEXT_PUBLIC_SUPABASE_*` corretos e atualize redirect URLs ao trocar domínios.  
- Domínios: alinhe middleware/vercel.json com o domínio do app/marketing e verifique DNS/SSL na Vercel.

## Documentation & AI Guidelines
- Documentações centrais estão na pasta `/docs`. Consulte-as **antes** de criar novas interfaces ou fluxos.
- `docs/CONTENT_GUIDELINES.md`: Vocabulário controlado, tom de voz e padrões de microcopy.
- `docs/BORDER_RADIUS_GUIDELINES.md`: Padrões de UI para bordas e containers.
- Mantenha `AGENTS.md` atualizado com novas regras descobertas durante o desenvolvimento.

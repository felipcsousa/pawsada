# Surface Components Guidelines (Modal, Sheet, Drawer)

Este documento define quando e como usar cada tipo de componente de superfície na plataforma Pawsada.

## Componentes Disponíveis

| Componente | Biblioteca | Descrição |
|------------|------------|-----------|
| `Drawer` | vaul | Bottom sheet animado (swipe-to-dismiss) |
| `Sheet` | Radix Dialog | Painel lateral (slide-in) |
| `Dialog` | Radix Dialog | Modal centralizado |

## Regras de Aplicação por Viewport

### Mobile (<768px)

| Tipo de Interação | Componente | Justificativa |
|-------------------|------------|---------------|
| Formulários completos | **Drawer** | Touch-friendly, swipe natural |
| Confirmações/Alertas | **Drawer** | Consistência com apps nativos |
| Seleções rápidas | **Drawer** | Ergonômico para polegar |
| Navegação secundária | **Drawer** | Familiar ao usuário mobile |
| Detalhes/visualização | **Drawer** | Maximiza área útil |

> **Regra**: Em mobile, use **sempre** `Drawer` (bottom sheet).

### Desktop (≥768px)

| Tipo de Interação | Componente | Justificativa |
|-------------------|------------|---------------|
| Formulários extensos | **Sheet** (right) | Mantém contexto da página |
| Detalhes de item | **Sheet** (right) | Padrão panel-detail |
| Confirmações críticas | **Dialog** | Foco total do usuário |
| Alertas destrutivos | **Dialog** | Impede ação acidental |
| Seleções simples | **Dialog** | Centralizado, rápido |

## Padrão de Implementação Responsivo

```tsx
import { useIsMobile } from "@/hooks/use-mobile";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerFooter } from "@/components/ui/drawer";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from "@/components/ui/sheet";

function ResponsivePanel({ open, onOpenChange, children }) {
  const isMobile = useIsMobile();
  
  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="max-h-[90vh]">
          <div className="overflow-y-auto flex-1">{children}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        {children}
      </SheetContent>
    </Sheet>
  );
}
```

## Checklist de Decisão

```
1. É mobile?
   → Sim: Drawer (sempre)
   → Não: Continuar...

2. É confirmação/alerta destrutivo?
   → Sim: Dialog
   → Não: Continuar...

3. É formulário ou visualização de detalhes?
   → Sim: Sheet (side panel)
   → Não: Dialog
```

## Estilos e Tokens

| Propriedade | Drawer | Sheet | Dialog |
|-------------|--------|-------|--------|
| Border radius | `rounded-t-2xl` | `rounded-l-2xl` (right) | `rounded-2xl` |
| Max height | `max-h-[90vh]` | `100vh` | `max-h-[90vh]` |
| Scroll | Inner content | Content area | Inner content |
| Overlay | `bg-black/80` | `bg-black/80` | `bg-black/80` |

## Componente Responsivo Unificado

Use `ResponsiveSurface` de `src/components/ui/responsive-surface.tsx` para automatizar a regra mobile=Drawer / desktop=Dialog:

```tsx
import { ResponsiveSurface } from "@/components/ui/responsive-surface";

<ResponsiveSurface
  open={open}
  onOpenChange={setOpen}
  title="Título"
  description="Descrição opcional"
  footer={<Button>Confirmar</Button>}
>
  <p>Conteúdo</p>
</ResponsiveSurface>
```

Props: `open`, `onOpenChange`, `title?`, `description?`, `children`, `footer?`, `className?`, `desktopVariant?`.

## Exemplos na Codebase

- **ResponsiveSurface**: Componente unificado (Drawer mobile / Dialog desktop)
- **ReservationDetailsDrawer**: Usa Drawer tanto mobile quanto desktop (a ser refatorado)
- **ReservationWidget > ReservationDetailsDialog**: Padrão responsivo (Drawer mobile, Dialog desktop)
- **NewReservationDrawer**: Drawer → Sheet (desktop) após refactor

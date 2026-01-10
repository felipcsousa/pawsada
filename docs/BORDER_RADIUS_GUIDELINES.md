# Border Radius Guidelines

## Princípio Matemático

Para nested elements (containers dentro de containers), use a fórmula:

```
innerRadius = outerRadius - padding
```

## Tokens Disponíveis

| Token | Valor | Uso Recomendado |
|-------|-------|-----------------|
| `rounded-xs` | 6px | Micro elementos, chips internos |
| `rounded-sm` | 8px | Badges, checkboxes |
| `rounded-md` | 12px | Inputs, cards pequenos |
| `rounded-lg` | 16px | Cards médios, dialogs |
| `rounded-xl` | 20px | Buttons, containers proneminentes |
| `rounded-2xl` | 24px | Drawers, containers grandes |
| `rounded-3xl` | 32px | Hero sections, modais grandes |

## Regras

### 1. Componentes Primitivos são Uniformes

Buttons, inputs, e outros primitivos mantêm seu radius **consistente** independente do contexto:

```tsx
// ✅ Correto - button sempre usa rounded-xl
<Button>Submit</Button>

// ❌ Errado - não mude o radius do button baseado em contexto
<Button className="rounded-md">Submit</Button>
```

### 2. Containers Definem o Contexto

Ao criar containers com nested elements, escolha o radius do container considerando o padding:

```tsx
// Container com rounded-2xl (24px) e padding p-4 (16px)
// Visual inner radius ≈ 24 - 16 = 8px
<div className="rounded-2xl p-4">
  <Button>Submit</Button>  {/* Button mantém rounded-xl */}
</div>
```

### 3. Tabela de Combinações Recomendadas

| Container Radius | Padding | Resultado Visual |
|------------------|---------|------------------|
| `rounded-3xl` (32px) | `p-4` (16px) | Gap harmonioso |
| `rounded-2xl` (24px) | `p-4` (16px) | Gap equilibrado |
| `rounded-2xl` (24px) | `p-6` (24px) | Gap mínimo |
| `rounded-xl` (20px) | `p-3` (12px) | Gap sutil |

### 4. Quando o Cálculo Resulta em ≤ 0

Se `outerRadius - padding ≤ 0`, use **2-4px** como inner radius mínimo:

```tsx
// Container com rounded-lg (16px) e p-6 (24px)
// Cálculo: 16 - 24 = -8 → usar 2-4px mínimo
<div className="rounded-lg p-6">
  <div className="rounded-sm">...</div>  {/* rounded-sm = 8px */}
</div>
```

## Exemplos Práticos

### Card com Button

```tsx
<Card className="rounded-2xl p-6">
  <CardContent>
    <Button>Confirmar</Button>
  </CardContent>
</Card>
```

### Dialog/Drawer com Form

```tsx
<DrawerContent> {/* rounded-t-2xl */}
  <div className="p-6">
    <Input /> {/* rounded-md */}
    <Button>Salvar</Button> {/* rounded-xl */}
  </div>
</DrawerContent>
```

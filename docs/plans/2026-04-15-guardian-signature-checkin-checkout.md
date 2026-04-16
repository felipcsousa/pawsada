# Guardian Signature for Check-in / Check-out - Implementation Plan

**Workflow:** wf-20260415-184745-feature
**Branch:** feature/wf-20260415-184745-guardian-signature-checkin-checkout

## Architecture

Add optional guardian signature capture to check-in and check-out flows. Store signature files in private Supabase Storage bucket, persist metadata in a reusable table, mirror latest signature references on reservation row.

## Implementation Order

### Task 1: SignaturePad Component
**Create:** `src/components/signature/SignaturePad.tsx`
**Create:** `src/components/signature/signature-utils.ts`

Canvas-based signature pad:
- Pointer Events API (touch + mouse)
- devicePixelRatio scaling for retina
- Prevent page scroll while drawing on mobile
- Export transparent PNG data URL
- API: `onChange(hasSignature: boolean)`, `onExport(dataUrl: string)`, `disabled?`, `height?`
- Clear button, 44x44 min touch targets
- Empty canvas detection

### Task 2: SignatureCaptureSurface
**Create:** `src/views/app/reservations/SignatureCaptureSurface.tsx`
**Create:** `src/domains/reservations/signature-consent.ts`

Wrap SignaturePad in ResponsiveSurface:
- Mobile = Drawer, Desktop = Dialog
- Title by action ("Assinatura no check-in" / "Assinatura no check-out")
- Consent text visible before save
- Optional signer name field prefilled from tutor_name
- Clear/Save/Cancel actions
- Return payload: { signedByName, dataUrl, consentText, consentVersion, signedAt }

Consent text (MVP): "Ao assinar, o responsavel confirma a realizacao do check-in/check-out e concorda com o registro desta assinatura como prova de aceite do atendimento e das condicoes aplicaveis."

### Task 3: Domain/Data Layer
**Create:** `src/domains/reservations/signatures.ts`
**Modify:** `src/domains/reservations/index.ts`
**Modify:** `src/lib/supabase/reservations.ts`

Types: ReservationSignatureKind = "check_in" | "check_out"
Helpers: uploadReservationSignature(), createReservationSignatureRecord()
Extend stay update input with optional signature data

### Task 4: StayActionDialog Integration
**Modify:** `src/views/app/reservations/StayActionDialog.tsx`

For check_in and check_out actions:
- Add optional "Coletar assinatura" button
- Show "Assinatura coletada" summary state after capture
- "Refazer assinatura" to re-open capture
- Keep submit enabled without signature
- Include signature payload in onConfirm

### Task 5: TodayDashboard Mutation Wiring
**Modify:** `src/views/app/TodayDashboard.tsx`

Update stay mutation handler to:
- Upload signature if provided
- Create signature record
- Pass mirror fields into reservation stay update

### Task 6: Reservation Types & Exports
**Modify:** `src/domains/reservations/index.ts`

Export all new signature types/helpers through domain barrel.
Ensure all imports use @/domains/reservations.

## Key Conventions
- Mobile surfaces = always Drawer (ResponsiveSurface)
- Touch targets: minimum 44x44px
- No emojis in toasts/titles
- New business code in src/domains/*, not src/lib
- Use shadcn/ui as base

## Post-MVP
- DB migration (hotel_reservation_signatures table + reservation columns + Storage bucket)
- Signature preview in reservation details
- Signed URL helper
- Link signature to future contract records

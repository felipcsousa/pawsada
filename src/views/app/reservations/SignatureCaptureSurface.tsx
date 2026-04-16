"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  SignaturePad,
  type SignaturePadHandle,
} from "@/components/signature/SignaturePad";
import {
  SIGNATURE_CONSENT_TEXT,
  SIGNATURE_CONSENT_VERSION,
} from "@/domains/reservations/signature-consent";

type SignatureKind = "check_in" | "check_out";

interface SignatureCaptureSurfaceProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  signatureKind: SignatureKind;
  signerName?: string;
  onSave: (data: {
    signedByName: string;
    dataUrl: string;
    consentText: string;
    consentVersion: string;
    signedAt: string;
  }) => void;
}

export function SignatureCaptureSurface({
  open,
  onOpenChange,
  signatureKind,
  signerName,
  onSave,
}: SignatureCaptureSurfaceProps) {
  const isMobile = useIsMobile();
  const padRef = useRef<SignaturePadHandle>(null);
  const [name, setName] = useState(signerName ?? "");
  const [hasSignature, setHasSignature] = useState(false);

  useEffect(() => {
    if (!open) {
      setHasSignature(false);
      setName(signerName ?? "");
      padRef.current?.clear();
    }
  }, [open, signerName]);

  const title =
    signatureKind === "check_in"
      ? "Assinatura no check-in"
      : "Assinatura no check-out";
  const description =
    signatureKind === "check_in"
      ? "Registre a assinatura do responsavel ao confirmar o check-in."
      : "Registre a assinatura do responsavel ao confirmar o check-out.";
  const consentText = SIGNATURE_CONSENT_TEXT[signatureKind];

  const handleSave = useCallback(() => {
    if (!padRef.current) return;
    const dataUrl = padRef.current.exportSignature();
    if (!dataUrl || !name.trim()) return;

    onSave({
      signedByName: name.trim(),
      dataUrl,
      consentText,
      consentVersion: SIGNATURE_CONSENT_VERSION,
      signedAt: new Date().toISOString(),
    });
  }, [name, consentText, onSave]);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        setHasSignature(false);
        setName(signerName ?? "");
      }
      onOpenChange(nextOpen);
    },
    [onOpenChange, signerName],
  );

  const canSave = hasSignature && name.trim().length > 0;

  const bodyContent = (
    <div className="space-y-4">
      <div className="space-y-1">
        <Label htmlFor="signature-name">Nome do responsavel</Label>
        <Input
          id="signature-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nome completo"
          autoComplete="off"
        />
      </div>

      <SignaturePad
        ref={padRef}
        onChange={setHasSignature}
        height={200}
      />

      <div className="rounded-xl border border-ink-100 bg-ink-50/60 px-3 py-2">
        <p className="text-[11px] leading-relaxed text-ink-500">
          {consentText}
        </p>
      </div>
    </div>
  );

  const footerContent = (
    <>
      <Button
        type="button"
        variant="outline"
        className="rounded-full"
        onClick={() => handleOpenChange(false)}
      >
        Cancelar
      </Button>
      <Button
        type="button"
        className="rounded-full"
        disabled={!canSave}
        onClick={handleSave}
      >
        Salvar assinatura
      </Button>
    </>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={handleOpenChange}>
        <DrawerContent className="max-h-[92vh] rounded-t-3xl flex flex-col">
          <DrawerHeader className="px-6 pt-6 pb-2 shrink-0 text-left">
            <DrawerTitle>{title}</DrawerTitle>
            <DrawerDescription>{description}</DrawerDescription>
          </DrawerHeader>
          <div className="flex-1 overflow-y-auto px-6 pb-6">
            {bodyContent}
          </div>
          <DrawerFooter className="border-t border-ink-100 px-6 py-4 shrink-0 gap-2">
            {footerContent}
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="rounded-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {bodyContent}
        <DialogFooter className="gap-2 pt-2">
          {footerContent}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

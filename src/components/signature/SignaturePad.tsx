"use client";

import React, {
  useCallback,
  useEffect,
  useImperativeHandle,
  forwardRef,
  useRef,
  useState,
} from "react";
import { isCanvasEmpty, exportCanvasAsDataUrl, setupCanvasSize } from "./signature-utils";
import { Button } from "@/components/ui/button";

export interface SignaturePadHandle {
  exportSignature: () => string;
  clear: () => void;
}

interface SignaturePadProps {
  onChange?: (hasSignature: boolean) => void;
  disabled?: boolean;
  height?: number;
  className?: string;
}

export const SignaturePad = forwardRef<SignaturePadHandle, SignaturePadProps>(
  function SignaturePad(
    { onChange, disabled = false, height = 200, className },
    ref,
  ) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const isDrawingRef = useRef(false);
    const lastPosRef = useRef<{ x: number; y: number } | null>(null);
    const [hasContent, setHasContent] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    // Stable refs to avoid stale closures and unnecessary callback recreation
    const hasContentRef = useRef(hasContent);
    hasContentRef.current = hasContent;

    const onChangeRef = useRef(onChange);
    onChangeRef.current = onChange;

    useImperativeHandle(ref, () => ({
      exportSignature: () => {
        const canvas = canvasRef.current;
        if (!canvas) return "";
        return exportCanvasAsDataUrl(canvas);
      },
      clear: handleClear,
    }));

    const getPointerPos = useCallback(
      (e: React.PointerEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        if (!canvas) return { x: 0, y: 0 };
        const rect = canvas.getBoundingClientRect();
        return {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        };
      },
      [],
    );

    const handlePointerDown = useCallback(
      (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (disabled) return;
        e.preventDefault();
        isDrawingRef.current = true;
        lastPosRef.current = getPointerPos(e);

        // User started drawing — optimistically mark as having content.
        // handlePointerUp reconciles with actual canvas pixels afterwards.
        setHasContent(true);
        onChangeRef.current?.(true);

        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.beginPath();
        ctx.moveTo(lastPosRef.current.x, lastPosRef.current.y);
        ctx.lineTo(lastPosRef.current.x, lastPosRef.current.y);
        ctx.strokeStyle = "#1a1a2e";
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.stroke();
      },
      [disabled, getPointerPos],
    );

    const handlePointerMove = useCallback(
      (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (!isDrawingRef.current || disabled) return;
        e.preventDefault();

        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx || !lastPosRef.current) return;

        const pos = getPointerPos(e);
        ctx.beginPath();
        ctx.moveTo(lastPosRef.current.x, lastPosRef.current.y);
        ctx.lineTo(pos.x, pos.y);
        ctx.strokeStyle = "#1a1a2e";
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.stroke();
        lastPosRef.current = pos;

        if (!hasContentRef.current) {
          setHasContent(true);
          onChangeRef.current?.(true);
        }
      },
      [disabled, getPointerPos],
    );

    const handlePointerUp = useCallback(() => {
      const wasDrawing = isDrawingRef.current;
      isDrawingRef.current = false;
      lastPosRef.current = null;

      // Reconcile hasContent with actual canvas pixel state after drawing
      if (wasDrawing) {
        const canvas = canvasRef.current;
        if (canvas) {
          const empty = isCanvasEmpty(canvas);
          const actualHasContent = !empty;
          setHasContent(actualHasContent);
          onChangeRef.current?.(actualHasContent);
        }
      }
    }, []);

    const handleClear = useCallback(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      setHasContent(false);
      onChangeRef.current?.(false);
    }, []);

    useEffect(() => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;

      const width = container.clientWidth;
      setupCanvasSize(canvas, width, height);

      const observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const w = entry.contentRect.width;
          setupCanvasSize(canvas, w, height);
          // setupCanvasSize clears canvas pixels — sync hasContent with actual state
          const empty = isCanvasEmpty(canvas);
          const actualHasContent = !empty;
          if (hasContentRef.current !== actualHasContent) {
            setHasContent(actualHasContent);
            onChangeRef.current?.(actualHasContent);
          }
        }
      });
      observer.observe(container);
      return () => observer.disconnect();
    }, [height]);

    return (
      <div ref={containerRef} className={className}>
        <div className="relative rounded-xl border border-ink-200 bg-ink-50/50 overflow-hidden">
          {!hasContent && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <span className="text-sm text-ink-300 select-none">
                Assine aqui
              </span>
            </div>
          )}
          <canvas
            ref={canvasRef}
            role="img"
            aria-label="Área de assinatura"
            className="touch-none w-full cursor-crosshair"
            style={{ height: `${height}px` }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
          />
        </div>
        <div className="mt-2 flex justify-end">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-[44px] text-xs text-ink-500"
            onClick={handleClear}
            disabled={disabled || !hasContent}
          >
            Limpar
          </Button>
        </div>
      </div>
    );
  },
);

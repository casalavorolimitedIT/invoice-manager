"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MAX_SIGNATURE_COORDINATES, MAX_SIGNATURE_STROKES } from "@/lib/spa-forms/answers";
import type { SpaFormSignature } from "@/lib/spa-forms/types";

// Strokes are stored in this coordinate space, whatever size the pad is drawn at.
const WIDTH = 600;
const HEIGHT = 200;

function strokePath(points: number[]) {
  let path = `M${points[0]} ${points[1]}`;
  for (let index = 2; index < points.length; index += 2) path += `L${points[index]} ${points[index + 1]}`;
  return path;
}

function Strokes({ strokes }: { strokes: number[][] }) {
  return strokes.map((points, index) => (
    <path
      key={index}
      d={strokePath(points)}
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ));
}

export function SignatureImage({ signature, name }: { signature: SpaFormSignature; name: string }) {
  if (signature.method === "typed") {
    return <p className="font-serif text-2xl italic">{signature.text}</p>;
  }
  return (
    <svg viewBox={`0 0 ${signature.width} ${signature.height}`} role="img" aria-label={`Signature of ${name}`} className="h-24 max-w-full">
      <Strokes strokes={signature.strokes} />
    </svg>
  );
}

/** A stray tap is not a signature. */
export function isSigned(signature: SpaFormSignature | null): signature is SpaFormSignature {
  if (!signature) return false;
  if (signature.method === "typed") return signature.text.trim().length >= 2;
  return signature.strokes.reduce((total, points) => total + points.length, 0) >= 16;
}

export function SignaturePad({
  id,
  value,
  onChange,
  error,
}: {
  id: string;
  value: SpaFormSignature | null;
  onChange: (value: SpaFormSignature | null) => void;
  error?: string;
}) {
  const [typing, setTyping] = useState(value?.method === "typed");
  const activePointer = useRef<number | null>(null);
  const strokes = value?.method === "drawn" ? value.strokes : [];

  function point(event: React.PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const clamp = (position: number, max: number) => Math.round(Math.min(max, Math.max(0, position)));
    return [
      clamp(((event.clientX - box.left) / box.width) * WIDTH, WIDTH),
      clamp(((event.clientY - box.top) / box.height) * HEIGHT, HEIGHT),
    ];
  }

  function draw(next: number[][]) {
    onChange({ method: "drawn", width: WIDTH, height: HEIGHT, strokes: next });
  }

  function start(event: React.PointerEvent<SVGSVGElement>) {
    if (activePointer.current !== null || event.button !== 0 || strokes.length >= MAX_SIGNATURE_STROKES) return;
    activePointer.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    const [x, y] = point(event);
    draw([...strokes, [x, y, x, y]]);
  }

  function move(event: React.PointerEvent<SVGSVGElement>) {
    const current = strokes.at(-1);
    if (activePointer.current !== event.pointerId || !current) return;
    const [x, y] = point(event);
    if (Math.hypot(x - current[current.length - 2], y - current[current.length - 1]) < 2) return;
    if (strokes.reduce((total, points) => total + points.length, 0) + 2 > MAX_SIGNATURE_COORDINATES) return;
    draw([...strokes.slice(0, -1), [...current, x, y]]);
  }

  function end(event: React.PointerEvent<SVGSVGElement>) {
    if (activePointer.current === event.pointerId) activePointer.current = null;
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-4">
        <Label htmlFor={typing ? id : undefined} className="text-sm font-semibold">
          Signature
        </Label>
        <div className="flex gap-1">
          {!typing && strokes.length > 0 ? (
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>
              Clear
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setTyping(!typing);
              onChange(null);
            }}
          >
            {typing ? "Draw instead" : "Type instead"}
          </Button>
        </div>
      </div>

      {typing ? (
        <Input
          id={id}
          value={value?.method === "typed" ? value.text : ""}
          onChange={(event) => onChange({ method: "typed", text: event.target.value })}
          placeholder="Type your name to sign"
          maxLength={120}
          aria-invalid={error ? true : undefined}
          className="h-16 bg-background font-serif text-2xl italic md:text-2xl"
        />
      ) : (
        <div
          id={id}
          tabIndex={-1}
          className="relative rounded-md border border-input bg-background outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            role="img"
            aria-label="Signature area. Draw with a finger or mouse, or choose Type instead."
            className="block aspect-3/1 w-full cursor-crosshair touch-none"
            onPointerDown={start}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
          >
            <line x1={24} x2={WIDTH - 24} y1={156} y2={156} stroke="var(--border)" strokeWidth={2} />
            <Strokes strokes={strokes} />
          </svg>
          {strokes.length === 0 ? (
            <p className="pointer-events-none absolute inset-x-0 top-1/3 text-center text-sm text-muted-foreground">
              Sign here with your finger or mouse
            </p>
          ) : null}
        </div>
      )}
      {error ? <p className="text-sm font-medium text-destructive">{error}</p> : null}
    </div>
  );
}

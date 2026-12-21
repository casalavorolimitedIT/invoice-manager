"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnswerList } from "@/components/spa-forms/answer-list";
import { CopyReference } from "@/components/spa-forms/copy-reference";
import { DataRoute, DataUseButton } from "@/components/spa-forms/data-use";
import { fieldElementId, FormFields } from "@/components/spa-forms/form-fields";
import { Reading } from "@/components/spa-forms/reading";
import { isSigned, SignaturePad } from "@/components/spa-forms/signature";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { parseAnswers } from "@/lib/spa-forms/answers";
import { getSpaForm } from "@/lib/spa-forms/definitions";
import type { SpaFormAnswers, SpaFormDefinition, SpaFormSignature, SpaFormType } from "@/lib/spa-forms/types";
import { cn } from "@/lib/utils";

function createId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}

type Props = { formType: SpaFormType; slug: string; spaName: string };

export function SpaFormFlow(props: Props) {
  const form = getSpaForm(props.formType);
  const [sent, setSent] = useState<{ reference: string; signed: boolean } | null>(null);

  if (!form) return null;
  // Unmounting the form after sending clears the answers, which matters on a shared tablet.
  if (sent) return <Sent {...props} form={form} {...sent} />;
  return <Steps {...props} form={form} onSent={setSent} />;
}

function Steps({
  form,
  slug,
  spaName,
  onSent,
}: Props & { form: SpaFormDefinition; onSent: (result: { reference: string; signed: boolean }) => void }) {
  const [answers, setAnswers] = useState<SpaFormAnswers>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [furthest, setFurthest] = useState(0);
  const [signNow, setSignNow] = useState<boolean | null>(form.signAfterConsultation ? null : true);
  const [signedName, setSignedName] = useState("");
  const [signature, setSignature] = useState<SpaFormSignature | null>(null);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const attempt = useRef({ id: "", payload: "" });

  const screens = [
    ...form.steps.map(({ id, title }) => ({ id, title })),
    { id: "review", title: "Check your answers" },
    { id: "sign", title: "Agree and send" },
  ];

  // The step lives in the URL so the phone's back button moves one step back
  // instead of leaving and losing everything. A reload starts over.
  const requestedId = useSearchParams().get("step");
  const requested = screens.findIndex((screen) => screen.id === requestedId);
  const index = Math.min(Math.max(requested, 0), furthest);
  const step = form.steps[index];
  const screen = screens[index];
  const reviewIndex = form.steps.length;
  const reviewed = furthest >= reviewIndex;

  const shownIndex = useRef(index);
  useEffect(() => {
    if (shownIndex.current === index) return;
    shownIndex.current = index;
    window.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, [index]);

  const dirty = Object.keys(answers).length > 0;
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function goTo(target: number) {
    setErrors({});
    setSendError("");
    setFurthest((current) => Math.max(current, target));
    window.history.pushState(null, "", `?step=${screens[target].id}`);
  }

  function clearError(id: string) {
    setErrors((current) => {
      if (!current[id]) return current;
      const next = { ...current };
      delete next[id];
      return next;
    });
  }

  function change(id: string, value: string | string[]) {
    setAnswers((current) => ({ ...current, [id]: value }));
    clearError(id);
  }

  function showErrors(found: Record<string, string>) {
    setErrors(found);
    // Wait for the messages to render so the first one is scrolled into view with its field.
    requestAnimationFrame(() => {
      const elements = Object.keys(found)
        .map((id) => document.getElementById(fieldElementId(id)))
        .filter((element) => element !== null)
        .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
      elements[0]?.focus({ preventScroll: true });
      (elements[0]?.closest("label") ?? elements[0])?.scrollIntoView({ block: "center" });
    });
  }

  function next() {
    const found = parseAnswers(step?.fields ?? [], answers).errors;
    if (Object.keys(found).length > 0) return showErrors(found);
    goTo(reviewed && index < reviewIndex ? reviewIndex : index + 1);
  }

  async function send() {
    const found: Record<string, string> = {};
    if (signNow === null) found.sign_now = "Choose when you're signing.";
    if (signNow && signedName.trim().length < 2) found.signed_name = "Enter your full name.";
    if (signNow && !isSigned(signature)) found.signature = "Add your signature.";
    if (Object.keys(found).length > 0) return showErrors(found);

    const payload = JSON.stringify({
      form_version: form.version,
      answers,
      signed_name: signNow ? signedName : null,
      signature: signNow ? signature : null,
    });
    // Retrying the same answers reuses the id, so a dropped reply can't create a duplicate.
    if (attempt.current.payload !== payload) attempt.current = { id: createId(), payload };

    setSending(true);
    setSendError("");
    try {
      const response = await fetch(`/spa-forms/${slug}/${form.type}/api`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Submission-Id": attempt.current.id },
        body: payload,
      });
      const result = (await response.json().catch(() => null)) as { reference?: string; error?: string } | null;
      if (response.ok && result?.reference) {
        onSent({ reference: result.reference, signed: Boolean(signNow) });
        return;
      }
      setSendError(result?.error ?? "Your form wasn't sent. Try again.");
    } catch {
      setSendError("Your form wasn't sent because the connection dropped. Your answers are still here. Try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-16">
      <aside className="hidden lg:block">
        <nav aria-label="Form sections" className="sticky top-8">
          <p className="mb-4 font-bold text-primary">{form.shortTitle}</p>
          <ol className="space-y-1 text-sm">
            {screens.map((item, itemIndex) => (
              <li key={item.id}>
                <button
                  type="button"
                  disabled={itemIndex > furthest}
                  aria-current={itemIndex === index ? "step" : undefined}
                  onClick={() => goTo(itemIndex)}
                  className={cn(
                    "w-full border-l-2 border-transparent px-3 py-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 enabled:hover:bg-muted disabled:text-muted-foreground",
                    itemIndex === index && "border-primary bg-muted font-bold",
                  )}
                >
                  {item.title}
                </button>
              </li>
            ))}
          </ol>
        </nav>
      </aside>

      <form
        noValidate
        className="max-w-2xl"
        onSubmit={(event) => {
          event.preventDefault();
          if (screen.id === "sign") void send();
          else next();
        }}
      >
        <div className="mb-8 lg:hidden">
          <p className="mb-2 text-sm text-muted-foreground">
            {form.shortTitle}, step {index + 1} of {screens.length}
          </p>
          <div className="h-1.5 bg-muted" aria-hidden>
            <div className="h-full bg-primary transition-[width] motion-reduce:transition-none" style={{ width: `${((index + 1) / screens.length) * 100}%` }} />
          </div>
        </div>

        <h1 ref={heading} tabIndex={-1} className="text-3xl leading-tight text-primary outline-none sm:text-4xl">
          {screen.title}
        </h1>

        {step ? (
          <>
            <p className="mt-3 max-w-prose leading-relaxed text-muted-foreground">{step.why}</p>
            {index === 0 ? (
              <div className="mt-6 bg-muted px-4 py-3 text-sm leading-relaxed">
                Nothing is sent until the last step. Your answers then go to {spaName}&apos;s private client records.{" "}
                <DataUseButton
                  spaName={spaName}
                  label="See who can read them"
                  className="font-semibold text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                />
              </div>
            ) : null}
            <div className="mt-8 space-y-8">
              {step.reading ? <Reading sections={step.reading} /> : null}
              {step.fields ? <FormFields fields={step.fields} answers={answers} errors={errors} onChange={change} /> : null}
            </div>
          </>
        ) : null}

        {screen.id === "review" ? (
          <div className="mt-8 space-y-8">
            {form.steps.map((item, itemIndex) =>
              item.fields ? (
                <section key={item.id}>
                  <div className="flex items-center justify-between gap-4 bg-muted py-1.5 pr-2 pl-4">
                    <h2 className="font-sans text-base font-bold tracking-normal text-primary">{item.title}</h2>
                    <Button type="button" variant="ghost" onClick={() => goTo(itemIndex)} aria-label={`Edit ${item.title}`}>
                      Edit
                    </Button>
                  </div>
                  <div className="px-4">
                    <AnswerList fields={item.fields} answers={parseAnswers(item.fields, answers).answers} />
                  </div>
                </section>
              ) : null,
            )}
          </div>
        ) : null}

        {screen.id === "sign" ? (
          <div className="mt-8 space-y-8">
            <Reading sections={form.consent} />

            {form.signAfterConsultation ? (
              <fieldset className="space-y-3">
                <legend className="font-bold">When are you signing?</legend>
                {[
                  { value: true, title: "Sign now", text: "I'm at the spa and my aesthetician has explained the treatment." },
                  { value: false, title: "Sign later, at my visit", text: "I'm filling this in before my visit. Send my answers now and I'll sign in person." },
                ].map((option) => (
                  <label
                    key={option.title}
                    className="flex cursor-pointer gap-3 rounded-md border border-input p-4 has-checked:border-primary has-checked:bg-muted has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
                  >
                    <input
                      id={option.value ? fieldElementId("sign_now") : undefined}
                      type="radio"
                      name="sign_now"
                      checked={signNow === option.value}
                      onChange={() => {
                        setSignNow(option.value);
                        setErrors({});
                      }}
                      className="mt-1 size-4 shrink-0 accent-primary"
                    />
                    <span>
                      <span className="block font-bold">{option.title}</span>
                      <span className="text-sm text-muted-foreground">{option.text}</span>
                    </span>
                  </label>
                ))}
                {errors.sign_now ? <p className="text-sm font-medium text-destructive">{errors.sign_now}</p> : null}
              </fieldset>
            ) : null}

            {signNow ? (
              <div className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor={fieldElementId("signed_name")} className="text-sm font-semibold">
                    Your full name
                  </Label>
                  <Input
                    id={fieldElementId("signed_name")}
                    value={signedName}
                    autoComplete="name"
                    maxLength={120}
                    aria-invalid={errors.signed_name ? true : undefined}
                    onChange={(event) => {
                      setSignedName(event.target.value);
                      clearError("signed_name");
                    }}
                  />
                  {errors.signed_name ? <p className="text-sm font-medium text-destructive">{errors.signed_name}</p> : null}
                </div>
                <SignaturePad
                  id={fieldElementId("signature")}
                  value={signature}
                  onChange={(value) => {
                    setSignature(value);
                    clearError("signature");
                  }}
                  error={errors.signature}
                />
                <p className="text-sm text-muted-foreground">Today&apos;s date is recorded when you send.</p>
              </div>
            ) : null}

            <section className="border-t pt-8">
              <h2 className="mb-5 text-2xl text-primary">Where your answers go</h2>
              <DataRoute spaName={spaName} />
            </section>
          </div>
        ) : null}

        <div className="sticky bottom-0 -mx-5 mt-10 border-t bg-background px-5 py-4 sm:mx-0 sm:px-0">
          {sendError ? (
            <p role="alert" className="mb-3 text-sm font-medium text-destructive">
              {sendError}
            </p>
          ) : null}
          <div className="flex gap-3">
            {index > 0 ? (
              <Button type="button" variant="outline" className="h-12 px-6 text-base" disabled={sending} onClick={() => goTo(index - 1)}>
                Back
              </Button>
            ) : null}
            <Button type="submit" className="h-12 flex-1 text-base sm:flex-none sm:px-10" disabled={sending}>
              {screen.id === "sign"
                ? sending
                  ? "Sending…"
                  : signNow === false
                    ? "Send answers"
                    : "Sign and send"
                : reviewed && index < reviewIndex
                  ? "Save and check answers"
                  : "Continue"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}

function Sent({
  form,
  slug,
  spaName,
  reference,
  signed,
}: Props & { form: SpaFormDefinition; reference: string; signed: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="max-w-2xl">
      <h1 ref={heading} tabIndex={-1} className="text-3xl leading-tight text-primary outline-none sm:text-4xl">
        {signed ? "Signed and sent" : "Answers sent"}
      </h1>
      <p className="mt-3 leading-relaxed">
        {spaName} now has your {form.shortTitle.toLowerCase()} form.{" "}
        {signed
          ? "Your aesthetician will go through it with you before treatment starts."
          : "At the spa, your aesthetician will explain the treatment and ask you to sign."}
      </p>
      <div className="mt-8 bg-muted p-5">
        <p className="text-sm">Your reference</p>
        <CopyReference reference={reference} />
        <p className="mt-2 text-sm text-muted-foreground">
          Keep this in case you want to see, correct, or delete what you sent. Your answers have been cleared from this page.
        </p>
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
        <Button className="h-12 px-6 text-base" nativeButton={false} render={<a href={`/spa-forms/${slug}`} />}>
          Fill in another form
        </Button>
        <DataUseButton spaName={spaName} />
      </div>
    </div>
  );
}

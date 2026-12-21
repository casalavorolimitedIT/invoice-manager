"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { SpaFormAnswers, SpaFormField } from "@/lib/spa-forms/types";
import { cn } from "@/lib/utils";

type FieldProps = {
  answers: SpaFormAnswers;
  errors: Record<string, string>;
  onChange: (id: string, value: string | string[]) => void;
};

/** Every control has an element with this id, so errors can be focused. */
export const fieldElementId = (id: string) => `field-${id}`;

const optionClass =
  "flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-input bg-background px-4 text-sm font-medium transition-colors select-none hover:bg-muted has-checked:border-primary has-checked:bg-primary has-checked:text-white has-focus-visible:ring-3 has-focus-visible:ring-ring/50";

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={`${fieldElementId(id)}-error`} className="text-sm font-medium text-destructive">
      {message}
    </p>
  );
}

function text(answers: SpaFormAnswers, id: string) {
  const value = answers[id];
  return typeof value === "string" ? value : "";
}

function TextField({
  id,
  label,
  kind,
  required,
  hint,
  autoComplete,
  answers,
  errors,
  onChange,
}: FieldProps & {
  id: string;
  label: string;
  kind: "text" | "tel" | "email" | "date" | "textarea";
  required?: boolean;
  hint?: string;
  autoComplete?: string;
}) {
  const elementId = fieldElementId(id);
  const shared = {
    id: elementId,
    value: text(answers, id),
    required,
    autoComplete,
    "aria-invalid": errors[id] ? true : undefined,
    "aria-describedby":
      [hint ? `${elementId}-hint` : "", errors[id] ? `${elementId}-error` : ""].filter(Boolean).join(" ") || undefined,
  };

  return (
    <div className="space-y-2">
      <Label htmlFor={elementId} className="text-sm leading-snug font-semibold">
        {label}
        {required ? null : <span className="font-normal text-muted-foreground"> (optional)</span>}
      </Label>
      {hint ? (
        <p id={`${elementId}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {kind === "textarea" ? (
        <Textarea
          {...shared}
          rows={4}
          className="min-h-28 bg-background"
          onChange={(event) => onChange(id, event.target.value)}
        />
      ) : (
        <Input
          {...shared}
          type={kind}
          className="bg-background"
          onChange={(event) => onChange(id, event.target.value)}
        />
      )}
      <FieldError id={id} message={errors[id]} />
    </div>
  );
}

function Options({
  id,
  options,
  type,
  selected,
  onSelect,
  className,
}: {
  id: string;
  options: { value: string; label: string }[];
  type: "radio" | "checkbox";
  selected: string[];
  onSelect: (value: string) => void;
  className?: string;
}) {
  return options.map((option, index) => (
    <label key={option.value} className={cn(optionClass, className)}>
      <input
        id={index === 0 ? fieldElementId(id) : undefined}
        type={type}
        name={id}
        value={option.value}
        checked={selected.includes(option.value)}
        onChange={() => onSelect(option.value)}
        className="sr-only"
      />
      {option.label}
    </label>
  ));
}

export function FormFields({ fields, answers, errors, onChange }: FieldProps & { fields: SpaFormField[] }) {
  return fields.map((field) => {
    switch (field.kind) {
      case "choice":
        return (
          <fieldset key={field.id} className="space-y-3" aria-describedby={errors[field.id] ? `${fieldElementId(field.id)}-error` : undefined}>
            <legend className="text-sm font-semibold">
              {field.label}
              {field.required ? null : <span className="font-normal text-muted-foreground"> (optional)</span>}
            </legend>
            <div className="flex flex-wrap gap-2">
              <Options
                id={field.id}
                type="radio"
                options={field.options.map((option) => ({ value: option, label: option }))}
                selected={[text(answers, field.id)]}
                onSelect={(value) => onChange(field.id, value)}
              />
            </div>
            <FieldError id={field.id} message={errors[field.id]} />
          </fieldset>
        );

      case "multi": {
        const value = answers[field.id];
        const selected = Array.isArray(value) ? value : [];
        const options = field.other ? [...field.options, "Other"] : field.options;
        return (
          <fieldset key={field.id} className="space-y-3">
            <legend className="text-sm font-semibold">
              {field.label}
              <span className="font-normal text-muted-foreground"> (choose any, or none)</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              <Options
                id={field.id}
                type="checkbox"
                options={options.map((option) => ({ value: option, label: option }))}
                selected={selected}
                onSelect={(option) =>
                  onChange(
                    field.id,
                    selected.includes(option) ? selected.filter((item) => item !== option) : [...selected, option],
                  )
                }
              />
            </div>
            {selected.includes("Other") ? (
              <TextField
                id={`${field.id}_other`}
                kind="text"
                label="What is the other one?"
                required
                answers={answers}
                errors={errors}
                onChange={onChange}
              />
            ) : null}
          </fieldset>
        );
      }

      case "yesno": {
        const answered = field.questions.filter((question) => text(answers, question.id)).length;
        const anyYes = field.questions.some((question) => answers[question.id] === "yes");
        return (
          <div key={field.id} className="space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <p className="text-sm font-semibold">{field.label}</p>
              <p className="text-sm text-muted-foreground tabular-nums">
                {answered} of {field.questions.length} answered
              </p>
            </div>
            <div className="divide-y border-y">
              {field.questions.map((question) => (
                <div key={question.id} role="radiogroup" aria-labelledby={`${question.id}-label`} className="space-y-2 py-4">
                  <div className="flex items-center justify-between gap-4">
                    <p id={`${question.id}-label`} className="leading-snug">
                      {question.label}
                    </p>
                    <div className="flex shrink-0 gap-2">
                      <Options
                        id={question.id}
                        type="radio"
                        className="w-14 px-0"
                        options={[
                          { value: "yes", label: "Yes" },
                          { value: "no", label: "No" },
                        ]}
                        selected={[text(answers, question.id)]}
                        onSelect={(value) => onChange(question.id, value)}
                      />
                    </div>
                  </div>
                  <FieldError id={question.id} message={errors[question.id]} />
                </div>
              ))}
            </div>
            {field.detailsId && anyYes ? (
              <TextField
                id={field.detailsId}
                kind="textarea"
                label="Details about what you answered yes to"
                hint="For example the condition, medication name, or when it happened."
                required
                answers={answers}
                errors={errors}
                onChange={onChange}
              />
            ) : null}
          </div>
        );
      }

      default:
        return (
          <TextField
            key={field.id}
            id={field.id}
            kind={field.kind}
            label={field.label}
            required={field.required}
            hint={field.hint}
            autoComplete={field.autoComplete}
            answers={answers}
            errors={errors}
            onChange={onChange}
          />
        );
    }
  });
}

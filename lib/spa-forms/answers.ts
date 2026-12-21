import { z } from "zod";
import type {
  SpaFormAnswers,
  SpaFormDefinition,
  SpaFormField,
  SpaFormStatus,
  SpaFormSubmission,
} from "./types";

const MAX_TEXT = 300;
const MAX_LONG_TEXT = 2000;

const isEmail = (value: string) => z.string().email().safeParse(value).success;

/** Today as YYYY-MM-DD in the reader's own time zone. */
export function todayIso() {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
}

function isRealDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function text(raw: Record<string, unknown>, id: string) {
  const value = raw[id];
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Validates raw answers against a form's fields. Used by the form for inline
 * errors and by the API routes, which must not trust the browser. Only known
 * fields and listed options survive into `answers`.
 */
export function parseAnswers(fields: SpaFormField[], raw: Record<string, unknown>) {
  const answers: SpaFormAnswers = {};
  const errors: Record<string, string> = {};

  const keepText = (id: string, max: number) => {
    const value = text(raw, id);
    if (value.length > max) errors[id] = `Keep this under ${max} characters.`;
    if (value) answers[id] = value;
    return value;
  };

  for (const field of fields) {
    switch (field.kind) {
      case "choice": {
        const value = text(raw, field.id);
        if (field.options.includes(value)) answers[field.id] = value;
        else if (field.required || value) errors[field.id] = "Choose one option.";
        break;
      }
      case "multi": {
        const chosen = raw[field.id];
        const allowed = field.other ? [...field.options, "Other"] : field.options;
        const values = Array.isArray(chosen) ? allowed.filter((option) => chosen.includes(option)) : [];
        if (values.length > 0) answers[field.id] = values;
        if (values.includes("Other") && !keepText(`${field.id}_other`, MAX_TEXT)) {
          errors[`${field.id}_other`] = "Tell us what the other one is.";
        }
        break;
      }
      case "yesno": {
        for (const question of field.questions) {
          const value = text(raw, question.id);
          if (value === "yes" || value === "no") answers[question.id] = value;
          else errors[question.id] = "Choose yes or no.";
        }
        if (field.detailsId && field.questions.some((question) => answers[question.id] === "yes")) {
          if (!keepText(field.detailsId, MAX_LONG_TEXT)) {
            errors[field.detailsId] = "Give a few details about what you answered yes to.";
          }
        }
        break;
      }
      default: {
        const value = keepText(field.id, field.kind === "textarea" ? MAX_LONG_TEXT : MAX_TEXT);
        if (!value) {
          if (field.required) errors[field.id] = `Enter ${field.label.charAt(0).toLowerCase()}${field.label.slice(1)}.`;
        } else if (field.kind === "email" && !isEmail(value)) {
          errors[field.id] = "Enter an email address like name@example.com.";
        } else if (field.kind === "tel" && value.replace(/\D/g, "").length < 7) {
          errors[field.id] = "Enter a full phone number.";
        } else if (field.kind === "date") {
          if (!isRealDate(value)) errors[field.id] = "Enter a valid date.";
          // Compared with tomorrow in UTC so no time zone is rejected for being ahead of the server.
          else if (field.pastOnly && value > new Date(Date.now() + 86_400_000).toISOString().slice(0, 10)) {
            errors[field.id] = "This date is in the future.";
          }
        }
      }
    }
  }

  return { answers, errors };
}

export function getFormFields(form: SpaFormDefinition) {
  return form.steps.flatMap((step) => step.fields ?? []);
}

export function ageOn(dateOfBirth: string, on = todayIso()) {
  const years = Number(on.slice(0, 4)) - Number(dateOfBirth.slice(0, 4));
  return on.slice(5) < dateOfBirth.slice(5) ? years - 1 : years;
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${value}T00:00:00Z`),
  );
}

/** Timestamps are shown in the spa's time zone so server and browser agree. */
export function formatTimestamp(value: string) {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" }).format(
    new Date(value),
  );
}

export type AnswerRow = { id: string; label: string; value: string; flagged?: boolean };

/** Turns one field's stored answers into rows to read back. */
export function describeField(field: SpaFormField, answers: SpaFormAnswers): AnswerRow[] {
  const value = answers[field.id];

  switch (field.kind) {
    case "yesno": {
      const rows: AnswerRow[] = field.questions.map((question) => ({
        id: question.id,
        label: question.label,
        value: answers[question.id] === "yes" ? "Yes" : answers[question.id] === "no" ? "No" : "",
        flagged: answers[question.id] === "yes",
      }));
      const details = field.detailsId ? answers[field.detailsId] : undefined;
      if (field.detailsId && typeof details === "string") {
        rows.push({ id: field.detailsId, label: "Details", value: details, flagged: true });
      }
      return rows;
    }
    case "multi": {
      const other = answers[`${field.id}_other`];
      const values = Array.isArray(value)
        ? value.map((option) => (option === "Other" && typeof other === "string" ? `Other: ${other}` : option))
        : [];
      return [{ id: field.id, label: field.label, value: values.join(", ") }];
    }
    case "date": {
      if (typeof value !== "string") return [{ id: field.id, label: field.label, value: "" }];
      const age = field.id === "date_of_birth" ? ` (age ${ageOn(value)})` : "";
      return [{ id: field.id, label: field.label, value: `${formatDate(value)}${age}` }];
    }
    default:
      return [{ id: field.id, label: field.label, value: typeof value === "string" ? value : "" }];
  }
}

/** Everything staff should check before treating: yes answers, allergies and medications. */
export function getHealthFlags(form: SpaFormDefinition, answers: SpaFormAnswers): string[] {
  return getFormFields(form).flatMap((field) => {
    if (field.kind === "yesno") {
      if (!field.detailsId) return [];
      return field.questions.filter((question) => answers[question.id] === "yes").map((question) => question.label);
    }
    if (field.kind === "choice" || !field.alert) return [];
    const value = answers[field.id];
    if (typeof value === "string") return [`${field.alert}: ${value}`];
    return (value ?? []).map((option) => `${field.alert}: ${option === "Other" ? answers[`${field.id}_other`] : option}`);
  });
}

export function getSubmissionStatus(
  submission: Pick<SpaFormSubmission, "client_signed_at" | "aesthetician_signed_at">,
): SpaFormStatus {
  if (!submission.client_signed_at) return "needs-client-signature";
  return submission.aesthetician_signed_at ? "complete" : "needs-aesthetician";
}

export const MAX_SIGNATURE_STROKES = 100;
export const MAX_SIGNATURE_COORDINATES = 20000;

export const signatureSchema = z.discriminatedUnion("method", [
  z.object({
    method: z.literal("drawn"),
    width: z.number().min(1).max(4000),
    height: z.number().min(1).max(4000),
    // Each stroke is a flat [x, y, x, y, …] list.
    strokes: z
      .array(z.array(z.number()).min(4).max(MAX_SIGNATURE_COORDINATES).refine((points) => points.length % 2 === 0))
      .min(1)
      .max(MAX_SIGNATURE_STROKES)
      .refine((strokes) => strokes.reduce((total, points) => total + points.length, 0) <= MAX_SIGNATURE_COORDINATES),
  }),
  z.object({ method: z.literal("typed"), text: z.string().trim().min(2).max(120) }),
]);

export const signedNameSchema = z.string().trim().min(2, "Enter your full name.").max(120);

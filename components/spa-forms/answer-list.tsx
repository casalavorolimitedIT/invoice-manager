import { describeField } from "@/lib/spa-forms/answers";
import type { SpaFormAnswers, SpaFormField } from "@/lib/spa-forms/types";
import { cn } from "@/lib/utils";

export function AnswerList({ fields, answers }: { fields: SpaFormField[]; answers: SpaFormAnswers }) {
  return (
    <dl className="divide-y text-sm">
      {fields.flatMap((field) => describeField(field, answers)).map((row) => (
        <div key={row.id} className="grid gap-1 py-3 sm:grid-cols-[1fr_1fr] sm:gap-6">
          <dt className="text-muted-foreground">{row.label}</dt>
          <dd className={cn("break-words whitespace-pre-wrap", row.flagged && "font-bold", !row.value && "text-muted-foreground")}>
            {row.value || "Not answered"}
          </dd>
        </div>
      ))}
    </dl>
  );
}

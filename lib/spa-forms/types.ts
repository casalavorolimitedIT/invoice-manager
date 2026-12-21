export const SPA_FORM_TYPES = [
  "facial-consultation",
  "chemical-peel",
  "microneedling",
  "zena-algae-peel",
] as const;

export type SpaFormType = (typeof SPA_FORM_TYPES)[number];

export type SpaFormField =
  | {
      kind: "text" | "tel" | "email" | "date" | "textarea";
      id: string;
      label: string;
      required?: boolean;
      hint?: string;
      autoComplete?: string;
      /** Dates only: reject anything after today. */
      pastOnly?: boolean;
      /** Any answer is shown to staff as something to check, after this prefix. */
      alert?: string;
    }
  | { kind: "choice"; id: string; label: string; options: string[]; required?: boolean }
  | {
      kind: "multi";
      id: string;
      label: string;
      options: string[];
      /** Adds an "Other" option whose text is stored under `${id}_other`. */
      other?: boolean;
      /** Each chosen option is shown to staff as something to check, after this prefix. */
      alert?: string;
    }
  | {
      /** A list of yes/no questions, every one of which must be answered. */
      kind: "yesno";
      id: string;
      label: string;
      questions: { id: string; label: string }[];
      /** Text answer required as soon as any question is answered yes. */
      detailsId?: string;
    };

/** Text the client reads. Wording comes from the printed Selene Spa forms. */
export type SpaFormReading = {
  title: string;
  paragraphs?: string[];
  listIntro?: string;
  items?: string[];
  closing?: string;
};

export type SpaFormStep = {
  id: string;
  title: string;
  /** Tells the client why the section exists and what the spa does with it. */
  why: string;
  reading?: SpaFormReading[];
  fields?: SpaFormField[];
};

export type SpaFormDefinition = {
  type: SpaFormType;
  /**
   * Bump whenever consent wording or questions change. Each submission stores
   * the version it was signed against.
   */
  version: number;
  title: string;
  shortTitle: string;
  summary: string;
  steps: SpaFormStep[];
  /** What the client's signature agrees to. */
  consent: SpaFormReading[];
  /**
   * The wording has the client confirm that the treatment was explained in
   * person, so someone filling it in early can leave the signature for the spa.
   */
  signAfterConsultation: boolean;
  aestheticianDeclaration?: string;
  /** Assessment questions completed by the aesthetician in the dashboard. */
  staffFields?: SpaFormField[];
  hasTreatmentRecord?: boolean;
};

export type SpaFormAnswers = Record<string, string | string[]>;

export type SpaFormSignature =
  | { method: "drawn"; width: number; height: number; strokes: number[][] }
  | { method: "typed"; text: string };

export type SpaTreatmentRecordRow = {
  date: string;
  treatment: string;
  products: string;
  therapist: string;
  response: string;
};

export type SpaStaffRecord = {
  assessment?: SpaFormAnswers;
  treatments?: SpaTreatmentRecordRow[];
};

export type SpaFormSubmission = {
  id: string;
  business_unit_id: string;
  reference: string;
  form_type: SpaFormType;
  form_version: number;
  client_name: string;
  phone_number: string;
  answers: SpaFormAnswers;
  client_signed_name: string | null;
  client_signature: SpaFormSignature | null;
  client_signed_at: string | null;
  client_signature_witness: string | null;
  staff_record: SpaStaffRecord;
  staff_record_updated_at: string;
  aesthetician_name: string | null;
  aesthetician_signature: SpaFormSignature | null;
  aesthetician_signed_at: string | null;
  created_at: string;
};

export type SpaFormStatus = "needs-client-signature" | "needs-aesthetician" | "complete";

/** What the dashboard list shows. Medical answers stay on the server. */
export type SpaFormSubmissionSummary = Pick<
  SpaFormSubmission,
  "id" | "business_unit_id" | "reference" | "form_type" | "client_name" | "phone_number" | "created_at"
> & {
  status: SpaFormStatus;
  treatment_date: string | null;
  health_flag_count: number;
};

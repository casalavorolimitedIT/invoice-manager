/**
 * Where a guest came from.
 *
 * The whole feature is driven by the `GUEST_SOURCE_CHANNELS` table below: the
 * form renders itself from these descriptors, and the guest list filters and
 * labels read from them too. Adding a channel — or a new social platform, or a
 * booking site — is a one-line edit here with no migration and no form changes,
 * because the database stores plain text rather than an enum.
 */

export type GuestSourceDetailConfig =
  /** Channel needs nothing beyond itself, e.g. a returning guest. */
  | { kind: "none" }
  /** Free text, e.g. the name of the agent who referred the guest. */
  | {
      kind: "text";
      label: string;
      placeholder?: string;
      required: boolean;
    }
  /**
   * A known list. `allowOther` adds an "Other" entry that reveals a text input,
   * so staff are never blocked by a platform missing from the list — whatever
   * they type is stored in the same column as the preset values.
   */
  | {
      kind: "select";
      label: string;
      placeholder: string;
      options: readonly { value: string; label: string }[];
      allowOther: boolean;
      otherLabel?: string;
      otherPlaceholder?: string;
      required: boolean;
    };

export type GuestSourceChannel = {
  value: string;
  label: string;
  /** Shown under the channel picker once selected. */
  description?: string;
  detail: GuestSourceDetailConfig;
};

/** Sentinel used only inside the form; never persisted. */
export const GUEST_SOURCE_OTHER_VALUE = "__other__";

export const GUEST_SOURCE_CHANNELS: readonly GuestSourceChannel[] = [
  {
    value: "walk-in",
    label: "Walk-in",
    description: "Arrived without a prior referral or booking.",
    detail: { kind: "none" },
  },
  {
    value: "agent",
    label: "Agent / Broker",
    detail: {
      kind: "text",
      label: "Agent name",
      placeholder: "Who referred this guest?",
      required: true,
    },
  },
  {
    value: "social-media",
    label: "Social media",
    detail: {
      kind: "select",
      label: "Platform",
      placeholder: "Select platform",
      options: [
        { value: "instagram", label: "Instagram" },
        { value: "facebook", label: "Facebook" },
        { value: "tiktok", label: "TikTok" },
        { value: "whatsapp", label: "WhatsApp" },
        { value: "x", label: "X (Twitter)" },
        { value: "linkedin", label: "LinkedIn" },
        { value: "youtube", label: "YouTube" },
        { value: "snapchat", label: "Snapchat" },
      ],
      allowOther: true,
      otherLabel: "Which platform?",
      otherPlaceholder: "Name the platform",
      required: true,
    },
  },
  {
    value: "booking-platform",
    label: "Booking platform",
    detail: {
      kind: "select",
      label: "Platform",
      placeholder: "Select platform",
      options: [
        { value: "booking-com", label: "Booking.com" },
        { value: "airbnb", label: "Airbnb" },
        { value: "expedia", label: "Expedia" },
        { value: "hotels-com", label: "Hotels.com" },
        { value: "tripadvisor", label: "Tripadvisor" },
        { value: "agoda", label: "Agoda" },
      ],
      allowOther: true,
      otherLabel: "Which platform?",
      otherPlaceholder: "Name the platform",
      required: true,
    },
  },
  {
    value: "referral",
    label: "Friend / Family referral",
    detail: {
      kind: "text",
      label: "Who referred them?",
      placeholder: "Name of the person who referred them",
      required: false,
    },
  },
  {
    value: "returning-guest",
    label: "Returning guest",
    description: "Has stayed or been treated here before.",
    detail: { kind: "none" },
  },
  {
    value: "website",
    label: "Website / Google search",
    detail: { kind: "none" },
  },
  {
    value: "corporate",
    label: "Corporate / Company booking",
    detail: {
      kind: "text",
      label: "Company name",
      placeholder: "Which company?",
      required: true,
    },
  },
  {
    value: "other",
    label: "Other",
    detail: {
      kind: "text",
      label: "Where did they hear about us?",
      placeholder: "Describe the source",
      required: true,
    },
  },
] as const;

const CHANNELS_BY_VALUE = new Map(
  GUEST_SOURCE_CHANNELS.map((channel) => [channel.value, channel])
);

const DETAIL_LABELS_BY_VALUE = new Map(
  GUEST_SOURCE_CHANNELS.flatMap((channel) =>
    channel.detail.kind === "select"
      ? channel.detail.options.map((option) => [option.value, option.label] as const)
      : []
  )
);

export function getGuestSourceChannel(value?: string | null) {
  return value ? CHANNELS_BY_VALUE.get(value) ?? null : null;
}

/** Unknown channels render as their stored value rather than disappearing. */
export function guestSourceChannelLabel(value?: string | null) {
  if (!value) return "";
  return CHANNELS_BY_VALUE.get(value)?.label ?? value;
}

/** Preset platforms resolve to their label; free-text details render as typed. */
export function guestSourceDetailLabel(value?: string | null) {
  if (!value) return "";
  return DETAIL_LABELS_BY_VALUE.get(value) ?? value;
}

/** "Social media · Instagram", or just the channel when there is no detail. */
export function guestSourceSummary(source: {
  source_channel?: string | null;
  source_detail?: string | null;
}) {
  const channel = guestSourceChannelLabel(source.source_channel);
  if (!channel) return "";

  const detail = guestSourceDetailLabel(source.source_detail);
  return detail ? `${channel} · ${detail}` : channel;
}

export function isGuestSourceDetailRequired(channelValue?: string | null) {
  const channel = getGuestSourceChannel(channelValue);
  if (!channel || channel.detail.kind === "none") return false;
  return channel.detail.required;
}

export const GUEST_SOURCE_FILTER_ITEMS = [
  { value: "all", label: "All sources" },
  { value: "none", label: "Not recorded" },
  ...GUEST_SOURCE_CHANNELS.map((channel) => ({
    value: channel.value,
    label: channel.label,
  })),
];

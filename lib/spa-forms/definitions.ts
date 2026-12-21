import type { SpaFormDefinition, SpaFormField, SpaFormReading, SpaFormStep, SpaFormType } from "./types";

// Questions and consent wording are transcribed from the printed Selene Spa
// forms. Bump a form's `version` when changing either.

/** Clients know the spa by this name, whatever its business unit is called. */
export const SPA_NAME = "Selene Spa";

const GENDERS = ["Female", "Male", "Non-binary", "Prefer not to say"];

function aboutYouStep(options: { treatmentDate: boolean }): SpaFormStep {
  const fields: SpaFormField[] = [
    { kind: "text", id: "full_name", label: "Full name", required: true, autoComplete: "name" },
    { kind: "date", id: "date_of_birth", label: "Date of birth", required: true, autoComplete: "bday", pastOnly: true },
    { kind: "choice", id: "gender", label: "Gender", options: GENDERS, required: true },
    { kind: "tel", id: "phone_number", label: "Phone number", required: true, autoComplete: "tel" },
    { kind: "email", id: "email", label: "Email address", autoComplete: "email" },
    { kind: "text", id: "home_address", label: "Home address", autoComplete: "street-address" },
    { kind: "text", id: "occupation", label: "Occupation", autoComplete: "organization-title" },
    { kind: "text", id: "emergency_name", label: "Emergency contact's name", required: true, autoComplete: "off" },
    { kind: "text", id: "emergency_relationship", label: "Their relationship to you", required: true, autoComplete: "off" },
    { kind: "tel", id: "emergency_phone", label: "Their phone number", required: true, autoComplete: "off" },
  ];

  if (options.treatmentDate) {
    fields.push({ kind: "date", id: "treatment_date", label: "Date of treatment", hint: "Leave blank if you haven't booked yet." });
  }

  return {
    id: "about-you",
    title: "About you",
    why: "So the spa can identify your record, contact you, and reach someone in an emergency.",
    fields,
  };
}

function healthStep(questions: [id: string, label: string][]): SpaFormStep {
  return {
    id: "health",
    title: "Your health",
    why: "Some conditions and medications make this treatment unsafe. Your aesthetician checks these answers before starting.",
    fields: [
      {
        kind: "yesno",
        id: "health",
        label: "Answer yes or no to each question",
        questions: questions.map(([id, label]) => ({ id, label })),
        detailsId: "health_details",
      },
    ],
  };
}

type TreatmentConsent = {
  type: SpaFormType;
  title: string;
  shortTitle: string;
  summary: string;
  overview: string[];
  benefits: SpaFormReading;
  expected: SpaFormReading;
  risks: SpaFormReading;
  health: [id: string, label: string][];
  before: string[];
  after: string[];
  acknowledgements: string[];
  photography: { intro: string; closing: string };
  privacy: string;
  liability: string;
  declaration: string;
  aestheticianDeclaration: string;
};

function treatmentConsentForm(consent: TreatmentConsent): SpaFormDefinition {
  return {
    type: consent.type,
    version: 1,
    title: consent.title,
    shortTitle: consent.shortTitle,
    summary: consent.summary,
    signAfterConsultation: true,
    aestheticianDeclaration: consent.aestheticianDeclaration,
    steps: [
      aboutYouStep({ treatmentDate: true }),
      {
        id: "treatment",
        title: "The treatment",
        why: "Read what the treatment does, how your skin may react, and what can go wrong. Note anything you want to ask.",
        reading: [
          { title: "Treatment overview", paragraphs: consent.overview },
          consent.benefits,
          consent.expected,
          consent.risks,
        ],
      },
      healthStep(consent.health),
      {
        id: "care",
        title: "Before and after",
        why: "Following these instructions lowers the chance of a bad reaction.",
        reading: [
          { title: "Pre-treatment instructions", listIntro: "I understand that I should:", items: consent.before },
          { title: "Post-treatment instructions", listIntro: "I agree to:", items: consent.after },
        ],
      },
      {
        id: "photos",
        title: "Photographs",
        why: "You can say no and still have the treatment.",
        reading: [
          {
            title: "Photography consent",
            paragraphs: [consent.photography.intro, consent.photography.closing],
          },
        ],
        fields: [
          {
            kind: "choice",
            id: "photo_consent",
            label: "I consent to clinical photographs being taken.",
            options: ["Yes", "No"],
            required: true,
          },
        ],
      },
    ],
    consent: [
      { title: "Client acknowledgement", listIntro: "I acknowledge that:", items: consent.acknowledgements },
      { title: "Privacy and confidentiality", paragraphs: [consent.privacy] },
      { title: "Liability statement", paragraphs: [consent.liability] },
      { title: "Client declaration", paragraphs: [consent.declaration] },
    ],
  };
}

const facialConsultation: SpaFormDefinition = {
  type: "facial-consultation",
  version: 1,
  title: "Client facial consultation and consent form",
  shortTitle: "Facial consultation",
  summary: "For your first facial, or when your skin or health has changed.",
  signAfterConsultation: false,
  steps: [
    aboutYouStep({ treatmentDate: false }),
    {
      id: "medical-history",
      title: "Medical history",
      why: "Your aesthetician uses this to rule out treatments that aren't safe for you.",
      fields: [
        {
          kind: "yesno",
          id: "medical",
          label: "Answer yes or no for each condition",
          questions: [
            { id: "medical_pregnancy", label: "Pregnancy/Breastfeeding" },
            { id: "medical_diabetes", label: "Diabetes" },
            { id: "medical_high_blood_pressure", label: "High Blood Pressure" },
            { id: "medical_heart_disease", label: "Heart Disease" },
            { id: "medical_cancer", label: "Cancer" },
            { id: "medical_epilepsy", label: "Epilepsy" },
            { id: "medical_autoimmune", label: "Autoimmune Disease" },
            { id: "medical_thyroid", label: "Thyroid Disorder" },
            { id: "medical_asthma", label: "Asthma" },
            { id: "medical_cold_sores", label: "Cold Sores (Herpes Simplex)" },
            { id: "medical_keloid", label: "Keloid Scarring" },
            { id: "medical_skin_infection", label: "Skin Infection" },
            { id: "medical_blood_clotting", label: "Blood Clotting Disorder" },
            { id: "medical_recent_surgery", label: "Recent Surgery (within 6 months)" },
          ],
          detailsId: "medical_details",
        },
      ],
    },
    {
      id: "allergies",
      title: "Allergies and medications",
      why: "So nothing that could cause a reaction is used on your skin.",
      fields: [
        {
          kind: "multi",
          id: "allergies",
          label: "Do you have allergies to any of the following?",
          options: ["Latex", "Aspirin", "Fragrance", "Essential Oils", "Food", "Cosmetics", "Medications", "Sunscreen"],
          other: true,
          alert: "Allergy",
        },
        { kind: "textarea", id: "current_medications", label: "Current medications", hint: "Leave blank if you take none.", alert: "Current medications" },
      ],
    },
    {
      id: "skin-history",
      title: "Skin history",
      why: "Recent treatments and active products change what your skin can tolerate.",
      fields: [
        {
          kind: "yesno",
          id: "skin_history",
          label: "Have you used any of the following within the past 12 months?",
          questions: [
            { id: "past_chemical_peel", label: "Chemical Peel" },
            { id: "past_microneedling", label: "Microneedling" },
            { id: "past_laser", label: "Laser Treatment" },
            { id: "past_botox", label: "Botox" },
            { id: "past_fillers", label: "Dermal Fillers" },
            { id: "past_microdermabrasion", label: "Microdermabrasion" },
            { id: "past_ipl", label: "IPL" },
          ],
        },
        { kind: "text", id: "product_toner", label: "Toner you use now" },
        { kind: "text", id: "product_serum", label: "Serum you use now" },
        { kind: "text", id: "product_moisturizer", label: "Moisturizer you use now" },
        { kind: "text", id: "product_sunscreen", label: "Sunscreen you use now" },
        { kind: "text", id: "product_prescription", label: "Prescription creams", hint: "Retinol, Tretinoin, Hydroquinone, etc." },
      ],
    },
    {
      id: "lifestyle",
      title: "Lifestyle",
      why: "Daily habits affect how your skin heals. Skip anything you'd rather not answer.",
      fields: [
        { kind: "choice", id: "water", label: "How much water do you drink daily?", options: ["Less than 1 litre", "1–2 litres", "More than 2 litres"] },
        { kind: "choice", id: "smoke", label: "Do you smoke?", options: ["Yes", "No"] },
        { kind: "choice", id: "alcohol", label: "Do you consume alcohol?", options: ["Yes", "No"] },
        { kind: "choice", id: "sunscreen_use", label: "How often do you wear sunscreen?", options: ["Daily", "Sometimes", "Never"] },
        { kind: "choice", id: "sleep", label: "Average sleep", options: ["Less than 5 hours", "6–8 hours", "More than 8 hours"] },
        { kind: "choice", id: "stress", label: "Stress level", options: ["Low", "Moderate", "High"] },
      ],
    },
    {
      id: "concerns",
      title: "Skin concerns",
      why: "This is what your aesthetician will plan the treatment around.",
      fields: [
        {
          kind: "multi",
          id: "concerns",
          label: "Choose all that apply",
          options: [
            "Acne", "Acne Scars", "Hyperpigmentation", "Melasma", "Fine Lines", "Wrinkles", "Large Pores",
            "Blackheads", "Whiteheads", "Dry Skin", "Oily Skin", "Combination Skin", "Sensitive Skin", "Rosacea",
            "Dull Skin", "Uneven Skin Tone", "Dehydration", "Skin Laxity", "Hair Growth",
          ],
          other: true,
        },
        { kind: "text", id: "primary_concern", label: "Primary concern" },
        { kind: "textarea", id: "desired_outcome", label: "Desired treatment outcome" },
      ],
    },
  ],
  consent: [
    {
      title: "Informed consent",
      paragraphs: [
        "I confirm that the information provided on this form is accurate and complete to the best of my knowledge. I understand that withholding medical information may affect the safety and outcome of my treatment.",
        "I understand that aesthetic treatments may carry risks including temporary redness, swelling, sensitivity, bruising, peeling, irritation, allergic reactions, or pigmentation changes. No guarantees have been made regarding treatment outcomes.",
        "I agree to follow all pre-treatment and post-treatment instructions provided by my aesthetician.",
        "I consent to receive facial and aesthetic treatments deemed appropriate after professional consultation.",
      ],
    },
  ],
  staffFields: [
    { kind: "choice", id: "skin_type", label: "Skin type", options: ["Normal", "Dry", "Oily", "Combination", "Sensitive"] },
    { kind: "choice", id: "fitzpatrick", label: "Fitzpatrick skin type", options: ["I", "II", "III", "IV", "V", "VI"] },
    {
      kind: "multi",
      id: "observed",
      label: "Observed conditions",
      options: [
        "Open Comedones", "Closed Comedones", "Active Acne", "Post-inflammatory Hyperpigmentation", "Melasma",
        "Fine Lines", "Wrinkles", "Enlarged Pores", "Dehydration", "Broken Capillaries", "Rosacea", "Sun Damage",
        "Pigmentation",
      ],
      other: true,
    },
    { kind: "textarea", id: "treatment_recommended", label: "Treatment recommended" },
    { kind: "textarea", id: "products_recommended", label: "Products recommended" },
    { kind: "textarea", id: "homecare_advice", label: "Homecare advice" },
    { kind: "text", id: "treatment_frequency", label: "Treatment frequency" },
  ],
  hasTreatmentRecord: true,
};

const chemicalPeel = treatmentConsentForm({
  type: "chemical-peel",
  title: "Chemical peel treatment informed consent form",
  shortTitle: "Chemical peel",
  summary: "A chemical solution that exfoliates the outer layers of skin.",
  overview: [
    "A Chemical Peel is a professional skin resurfacing procedure that involves the application of a controlled chemical solution to exfoliate damaged outer layers of the skin. The treatment stimulates cellular turnover, improves skin texture, and promotes healthier, smoother, and more youthful-looking skin.",
    "The depth and intensity of the peel depend on your skin condition, treatment goals, and the professional assessment of your Aesthetician.",
  ],
  benefits: {
    title: "Benefits of chemical peel",
    listIntro: "Chemical Peel treatments may improve:",
    items: [
      "Acne and acne breakouts", "Acne scarring", "Hyperpigmentation", "Melasma", "Sun damage", "Uneven skin tone",
      "Rough skin texture", "Fine lines and wrinkles", "Enlarged pores", "Dull complexion",
      "Overall skin brightness and clarity",
    ],
    closing: "Individual results vary and multiple treatment sessions may be required.",
  },
  expected: {
    title: "Expected treatment response",
    listIntro: "Following treatment, I understand I may experience:",
    items: [
      "Mild redness", "Warmth", "Tightness", "Dryness", "Flaking or peeling", "Temporary skin sensitivity",
      "Mild swelling", "Temporary itching",
    ],
    closing: "These effects are generally temporary and are considered part of the normal healing process.",
  },
  risks: {
    title: "Possible risks and complications",
    listIntro: "Although uncommon, I understand that possible risks include:",
    items: [
      "Allergic reaction", "Excessive irritation", "Infection", "Blistering", "Persistent redness",
      "Hyperpigmentation", "Hypopigmentation", "Delayed healing", "Cold sore reactivation", "Scarring (rare)",
    ],
    closing: "No guarantee has been made regarding the outcome or duration of results.",
  },
  health: [
    ["health_pregnancy", "Are you pregnant or breastfeeding?"],
    ["health_infection", "Do you have active cold sores, skin infection, or open wounds?"],
    ["health_eczema", "Do you currently have eczema, psoriasis, dermatitis, or rosacea in the treatment area?"],
    ["health_isotretinoin", "Have you used Isotretinoin (Accutane) within the last 6–12 months (or as advised by your healthcare provider)?"],
    ["health_resurfacing", "Have you had laser treatment, microneedling, dermabrasion, or another chemical peel within the last 4 weeks?"],
    ["health_retinoids", "Are you currently using Retinol, Tretinoin, Adapalene, or other prescription exfoliating products?"],
    ["health_hair_removal", "Have you waxed, threaded, shaved, or used depilatory creams on the treatment area within the past week?"],
    ["health_keloid", "Do you have a history of keloid or hypertrophic scarring?"],
    ["health_allergy", "Have you experienced an allergic reaction to skincare products, acids, or previous chemical peels?"],
    ["health_medication", "Are you currently taking antibiotics, steroids, blood-thinning medication, or medications that increase sun sensitivity?"],
    ["health_healing", "Do you have diabetes, an autoimmune condition, or any medical condition affecting healing?"],
    ["health_sun", "Have you recently had excessive sun exposure or used a tanning bed?"],
    ["health_other", "Do you have any other medical condition your Aesthetician should know about?"],
  ],
  before: [
    "Avoid excessive sun exposure before treatment.",
    "Wear sunscreen daily.",
    "Avoid waxing, threading, or hair removal in the treatment area for at least one week before treatment.",
    "Stop using Retinoids, exfoliating acids, and irritating skincare products as instructed.",
    "Inform my Aesthetician of any medications, allergies, illnesses, or recent cosmetic procedures.",
    "Arrive with clean skin free from makeup where possible.",
  ],
  after: [
    "Follow all aftercare instructions provided by Selene Spa.",
    "Apply SPF 30–50 sunscreen daily.",
    "Avoid direct sun exposure until fully healed.",
    "Keep the skin moisturized.",
    "Avoid picking, scratching, or peeling flaking skin.",
    "Avoid swimming pools, steam rooms, saunas, and strenuous exercise for at least 24–48 hours or as advised.",
    "Avoid exfoliating products, retinoids, vitamin C, and active skincare ingredients until advised by my Aesthetician.",
    "Contact Selene Spa if I experience excessive swelling, blistering, or signs of infection.",
  ],
  acknowledgements: [
    "The treatment has been explained to me.",
    "I understand the benefits and possible risks.",
    "I understand that no guarantee has been made regarding the results.",
    "I understand that multiple sessions may be required.",
    "I have truthfully disclosed my medical history.",
    "I have had the opportunity to ask questions and all my questions have been answered satisfactorily.",
    "I understand the importance of following pre- and post-treatment instructions.",
    "I voluntarily consent to undergo this treatment.",
  ],
  photography: {
    intro: "Clinical photographs may be taken before and after treatment for documentation of treatment progress.",
    closing: "I understand these photographs will remain confidential and will not be used for marketing purposes without my separate written permission.",
  },
  privacy:
    "Selene Spa respects your privacy. All personal information, consultation records, treatment notes, and clinical photographs will be handled confidentially and maintained in accordance with applicable privacy and data protection requirements.",
  liability:
    "I understand that my treatment outcome depends on several factors, including my skin condition, lifestyle, medical history, and compliance with aftercare instructions. I release Selene Spa and its Aestheticians from liability for complications resulting from incomplete disclosure of medical information or failure to follow professional advice and aftercare instructions.",
  declaration:
    "I certify that the information I have provided is complete and accurate to the best of my knowledge. I have carefully read and understood this consent form and voluntarily consent to receive the Chemical Peel treatment.",
  aestheticianDeclaration:
    "I confirm that I have explained the Chemical Peel procedure, expected benefits, potential risks, contraindications, expected recovery, and aftercare instructions. I have answered all questions to the best of my knowledge and believe the client has given informed consent.",
});

const microneedling = treatmentConsentForm({
  type: "microneedling",
  title: "Microneedling treatment informed consent form",
  shortTitle: "Microneedling",
  summary: "Fine needles that prompt the skin to make more collagen.",
  overview: [
    "Microneedling, also known as Collagen Induction Therapy (CIT), is a minimally invasive aesthetic procedure that uses sterile, single-use fine needles to create controlled microchannels in the skin. These micro-injuries stimulate the body's natural wound-healing response, encouraging the production of collagen and elastin, which are essential for healthy, firm, and youthful-looking skin.",
    "The procedure may also improve the penetration and effectiveness of professional topical serums applied during treatment. Depending on your skin concerns, multiple sessions may be recommended to achieve optimal results.",
  ],
  benefits: {
    title: "Benefits of microneedling",
    listIntro: "Microneedling may improve:",
    items: [
      "Fine lines and wrinkles", "Acne scars and superficial scars", "Enlarged pores", "Uneven skin texture",
      "Hyperpigmentation and post-inflammatory pigmentation", "Sun-damaged skin", "Stretch marks",
      "Mild skin laxity", "Skin firmness and elasticity", "Overall skin tone and radiance",
      "Enhanced absorption of professional skincare products",
    ],
    closing: "Treatment results vary depending on skin condition, age, lifestyle, medical history, and compliance with aftercare instructions.",
  },
  expected: {
    title: "Expected treatment response",
    listIntro: "Following treatment, I understand I may experience:",
    items: [
      "Redness similar to a mild sunburn", "Mild swelling", "Tenderness", "Skin tightness", "Dryness",
      "Temporary pinpoint bleeding during treatment", "Mild bruising in sensitive areas",
      "Temporary skin sensitivity", "Mild flaking or peeling", "Temporary roughness",
    ],
    closing: "These reactions are expected and generally resolve within several days.",
  },
  risks: {
    title: "Possible risks and complications",
    listIntro: "Although uncommon, I understand that possible risks include:",
    items: [
      "Infection", "Allergic reaction to topical products used during treatment", "Persistent redness",
      "Excessive swelling", "Hyperpigmentation", "Hypopigmentation", "Acne flare-up", "Milia formation",
      "Cold sore (Herpes Simplex) reactivation", "Delayed wound healing", "Scarring (rare)",
    ],
    closing: "No guarantee has been made regarding treatment outcomes or the duration of results.",
  },
  health: [
    ["health_pregnancy", "Are you currently pregnant or breastfeeding?"],
    ["health_infection", "Do you have an active skin infection, cold sores, warts, or open wounds in the treatment area?"],
    ["health_acne", "Do you currently have inflamed or cystic acne requiring medical treatment?"],
    ["health_eczema", "Do you have eczema, psoriasis, dermatitis, or an active rosacea flare-up in the treatment area?"],
    ["health_isotretinoin", "Have you used Isotretinoin (Accutane) within the past 6–12 months (or as advised by your healthcare provider)?"],
    ["health_resurfacing", "Have you undergone laser treatment, chemical peeling, dermabrasion, or another skin resurfacing procedure within the last 4 weeks?"],
    ["health_retinoids", "Are you currently using Retinol, Tretinoin, Adapalene, or other prescription exfoliating products?"],
    ["health_keloid", "Do you have a history of keloid or hypertrophic scarring?"],
    ["health_bleeding", "Do you have a bleeding disorder or are you taking blood-thinning medication (e.g., aspirin, warfarin, clopidogrel)?"],
    ["health_healing", "Do you have diabetes or any medical condition that affects wound healing?"],
    ["health_immune", "Do you have an autoimmune disorder or a weakened immune system?"],
    ["health_allergy", "Have you experienced an allergic reaction to topical anaesthetics, skincare products, nickel, or stainless steel?"],
    ["health_injectables", "Have you received Botulinum toxin or dermal fillers in the treatment area within the last 2 weeks?"],
    ["health_medication", "Are you currently taking antibiotics, steroids, immunosuppressants, or other medications that may affect healing?"],
    ["health_sun", "Have you recently had excessive sun exposure or used a tanning bed?"],
    ["health_other", "Do you have any other medical condition your Aesthetician should know about before treatment?"],
  ],
  before: [
    "Avoid excessive sun exposure for at least one week before treatment.",
    "Wear sunscreen daily before treatment.",
    "Discontinue Retinoids, exfoliating acids, and other irritating skincare products as instructed.",
    "Avoid waxing, threading, or depilatory creams on the treatment area for at least one week before treatment.",
    "Avoid alcohol and excessive caffeine for 24 hours before treatment where possible.",
    "Inform my Aesthetician of all medications, allergies, illnesses, and recent cosmetic procedures.",
    "Arrive with clean skin free from makeup where possible.",
  ],
  after: [
    "Follow all aftercare instructions provided by Selene Spa.",
    "Keep the treated skin clean and avoid touching it unnecessarily.",
    "Avoid applying makeup for at least 24 hours or as advised.",
    "Apply SPF 30–50 sunscreen daily.",
    "Avoid direct sun exposure until the skin has fully healed.",
    "Avoid strenuous exercise, swimming pools, saunas, steam rooms, and excessive sweating for at least 24–48 hours or as instructed.",
    "Avoid exfoliating products, Retinoids, Vitamin C, scrubs, and active skincare ingredients until my skin has recovered.",
    "Use only the recommended post-treatment skincare products.",
    "Contact Selene Spa immediately if I experience excessive swelling, prolonged redness, severe pain, or signs of infection.",
  ],
  acknowledgements: [
    "The Microneedling procedure has been fully explained to me.",
    "I understand the benefits, expected healing process, risks, and possible side effects.",
    "I understand that multiple treatment sessions may be recommended to achieve optimal results.",
    "I understand that treatment results vary between individuals and cannot be guaranteed.",
    "I have truthfully disclosed my medical history.",
    "I have had the opportunity to ask questions and have received satisfactory answers.",
    "I understand the importance of following all pre-treatment and post-treatment instructions.",
    "I voluntarily consent to undergo the Microneedling treatment.",
  ],
  photography: {
    intro: "Clinical photographs may be taken before and after treatment to document treatment progress.",
    closing: "I understand that these photographs will remain confidential and will not be used for educational or marketing purposes without my separate written consent.",
  },
  privacy:
    "Selene Spa is committed to protecting your privacy. All consultation records, treatment notes, clinical photographs, and personal information will be treated as confidential and maintained in accordance with applicable privacy and data protection requirements.",
  liability:
    "I understand that treatment outcomes depend on several factors, including my skin condition, age, medical history, lifestyle, and adherence to aftercare instructions. I release Selene Spa and its Aestheticians from liability for complications resulting from incomplete disclosure of medical information or failure to follow professional advice and prescribed aftercare instructions.",
  declaration:
    "I certify that the information I have provided is complete and accurate to the best of my knowledge. I have carefully read and understood this consent form and voluntarily consent to receive the Microneedling treatment.",
  aestheticianDeclaration:
    "I confirm that I have explained the Microneedling procedure, expected benefits, potential risks, contraindications, expected recovery, and aftercare instructions. I have answered all questions to the best of my knowledge and believe the client has given informed consent.",
});

const zenaAlgaePeel = treatmentConsentForm({
  type: "zena-algae-peel",
  title: "Zena algae peel treatment informed consent form",
  shortTitle: "Zena algae peel",
  summary: "A non-acid peel made with marine algae and botanicals.",
  overview: [
    "The Zena Algae Peel is an advanced, non-acid biological skin resurfacing treatment that stimulates the skin's natural regeneration process. Unlike traditional chemical peels, the treatment utilizes natural marine algae and botanical ingredients to activate cell renewal from within the skin.",
    "The treatment works by increasing microcirculation and stimulating collagen production, leading to controlled peeling over the following days. As the skin renews itself, healthier, smoother, brighter, and more even-toned skin is revealed.",
    "The degree of peeling varies from person to person and depends on individual skin condition, skin sensitivity, and adherence to post-treatment instructions.",
  ],
  benefits: {
    title: "Benefits of Zena algae peel",
    listIntro: "The Zena Algae Peel may improve:",
    items: [
      "Active acne and congested skin", "Acne scars and post-inflammatory pigmentation", "Hyperpigmentation",
      "Melasma", "Uneven skin tone", "Enlarged pores", "Fine lines and early signs of ageing",
      "Rough skin texture", "Oily skin", "Dull complexion", "Skin firmness and elasticity",
      "Overall skin clarity and radiance",
    ],
    closing: "Optimal results may require a series of treatments combined with appropriate home skincare.",
  },
  expected: {
    title: "Expected treatment response",
    listIntro: "Following treatment, I understand I may experience:",
    items: [
      "Redness", "Tingling or prickling sensation", "Warmth", "Tightness", "Mild swelling", "Dryness", "Itching",
      "Skin roughness", "Peeling or flaking beginning approximately 2–5 days after treatment",
      "Temporary skin sensitivity",
    ],
    closing: "These responses are expected and indicate the skin's natural renewal process.",
  },
  risks: {
    title: "Possible risks and complications",
    listIntro: "Although uncommon, I understand possible risks include:",
    items: [
      "Allergic reaction", "Infection", "Excessive irritation", "Persistent redness", "Hyperpigmentation",
      "Hypopigmentation", "Delayed healing", "Cold sore reactivation", "Scarring (rare)",
    ],
    closing: "Results vary among individuals, and no guarantee has been made regarding the outcome or duration of results.",
  },
  health: [
    ["health_pregnancy", "Are you currently pregnant or breastfeeding?"],
    ["health_infection", "Do you have an active skin infection, cold sores, warts, or open wounds in the treatment area?"],
    ["health_acne", "Do you currently have inflamed or cystic acne requiring medical treatment?"],
    ["health_eczema", "Do you have eczema, psoriasis, dermatitis, or an active rosacea flare-up?"],
    ["health_isotretinoin", "Have you used Isotretinoin (Accutane) within the past 6–12 months (or as advised by your healthcare provider)?"],
    ["health_resurfacing", "Have you undergone laser treatment, chemical peeling, microneedling, dermabrasion, or another resurfacing procedure within the last 4 weeks?"],
    ["health_retinoids", "Are you currently using Retinol, Tretinoin, Adapalene, or other prescription exfoliating products?"],
    ["health_marine_allergy", "Do you have known allergies to marine ingredients, algae, botanical extracts, or skincare products?"],
    ["health_peel_reaction", "Have you experienced an allergic reaction to a previous peel or resurfacing treatment?"],
    ["health_keloid", "Do you have a history of keloid or hypertrophic scarring?"],
    ["health_healing", "Do you have diabetes, an autoimmune disorder, or any medical condition that may impair healing?"],
    ["health_medication", "Are you currently taking antibiotics, steroids, blood-thinning medication, or medications that increase skin sensitivity?"],
    ["health_sun", "Have you had excessive sun exposure or used a tanning bed within the last two weeks?"],
    ["health_other", "Do you have any other medical condition your Aesthetician should be aware of before treatment?"],
  ],
  before: [
    "Avoid excessive sun exposure for at least one week before treatment.",
    "Wear sunscreen daily before treatment.",
    "Discontinue Retinoids, exfoliating acids, and irritating skincare products as instructed.",
    "Avoid waxing, threading, shaving, or depilatory creams on the treatment area for at least one week.",
    "Inform my Aesthetician of any medications, allergies, illnesses, or recent cosmetic procedures.",
    "Arrive with clean skin free from makeup where possible.",
  ],
  after: [
    "Follow all aftercare instructions provided by Selene Spa.",
    "Avoid washing the treated area for the period recommended by my Aesthetician.",
    "Do not pick, rub, or remove peeling skin.",
    "Use only the recommended post-treatment skincare products.",
    "Apply SPF 30–50 sunscreen daily.",
    "Avoid direct sunlight until healing is complete.",
    "Avoid swimming pools, steam rooms, saunas, strenuous exercise, and excessive sweating until advised.",
    "Avoid chemical exfoliants, Retinoids, Vitamin C, scrubs, and other active ingredients until my skin has fully recovered.",
    "Contact Selene Spa immediately if I experience severe swelling, excessive pain, blistering, or signs of infection.",
  ],
  acknowledgements: [
    "The Zena Algae Peel procedure has been fully explained to me.",
    "I understand that visible peeling varies between individuals and cannot be guaranteed.",
    "I understand the expected healing process, benefits, risks, and possible side effects.",
    "I understand that multiple treatment sessions may be recommended to achieve optimal results.",
    "I have truthfully disclosed my medical history.",
    "I have had the opportunity to ask questions and have received satisfactory answers.",
    "I understand the importance of following all pre-treatment and post-treatment instructions.",
    "I voluntarily consent to undergo the Zena Algae Peel treatment.",
  ],
  photography: {
    intro: "Clinical photographs may be taken before and after treatment to document treatment progress.",
    closing: "I understand that these photographs will remain confidential and will not be used for educational or marketing purposes without my separate written consent.",
  },
  privacy:
    "Selene Spa respects your privacy. All consultation records, treatment notes, photographs, and personal information will be treated as confidential and maintained in accordance with applicable privacy and data protection requirements.",
  liability:
    "I understand that treatment outcomes depend on my individual skin condition, medical history, lifestyle, and adherence to aftercare instructions. I release Selene Spa and its Aestheticians from liability for complications arising from incomplete disclosure of medical information or failure to follow professional advice and prescribed aftercare.",
  declaration:
    "I certify that the information provided is complete and accurate to the best of my knowledge. I have carefully read and understood this consent form and voluntarily consent to receive the Zena Algae Peel treatment.",
  aestheticianDeclaration:
    "I confirm that I have explained the Zena Algae Peel procedure, expected benefits, possible risks, contraindications, healing process, and aftercare instructions. I have answered all questions to the best of my knowledge and believe the client has given informed consent.",
});

export const SPA_FORMS: SpaFormDefinition[] = [facialConsultation, chemicalPeel, microneedling, zenaAlgaePeel];

export function getSpaForm(type: string): SpaFormDefinition | null {
  return SPA_FORMS.find((form) => form.type === type) ?? null;
}

// Yes/no choices about adding text to a product, e.g. "Add custom text: No / Yes" on Keepsake Keychains,
// "Mention text on the bookmark", "Add initials on top of the ring box". When the customer picks "No",
// the boxes for typing text are hidden; when they pick "Yes", a box for their text is shown.

type AttributeLike = { name: string; type?: string; values?: { value: string }[] | null };
type SelectionsLike = Record<string, { value: string } | undefined>;

const TEXT_WORDS = /\b(text|texts|name|names|engrav\w*|initials?|message|wording|quote)\b/i;
const NO_ANSWER = /^\s*(no|none|nil|not required|not needed|without)\b/i;

export const isNoAnswer = (value: string | undefined | null) => !!value && NO_ANSWER.test(value);

/** A choice about adding text that has a "No" answer and at least one other answer. */
export const isTextChoice = (attr: AttributeLike) => {
  if (attr.type === "text" || !TEXT_WORDS.test(attr.name)) return false;
  const values = (attr.values || []).map((v) => v.value);
  return values.some((v) => isNoAnswer(v)) && values.some((v) => !!v && !isNoAnswer(v));
};

/** The customer answered "No" to adding text, so no text box should be shown. */
export const textDeclined = (attributes: AttributeLike[], selected: SelectionsLike) =>
  attributes.some((a) => isTextChoice(a) && isNoAnswer(selected[a.name]?.value));

/** The text choice answered "Yes" (or similar), which needs a box for the customer's text. */
export const textWanted = <A extends AttributeLike>(attributes: A[], selected: SelectionsLike): A | undefined =>
  attributes.find((a) => isTextChoice(a) && !!selected[a.name]?.value && !isNoAnswer(selected[a.name]?.value));

/** Name the customer's text is saved under in the bag, the order and the WhatsApp message. */
export const YOUR_TEXT = "Your text";

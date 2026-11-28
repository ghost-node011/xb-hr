// The Employee Handbook is a PDF that HR uploads from the Handbook page; the
// live one's details are in settings.handbook (null until uploaded). This
// file only holds the wording around it — there is deliberately no policy
// prose here, because a second copy in the app would drift out of step
// with the document people actually sign.

/**
 * Optional jump targets for the PDF viewer during onboarding, matching the
 * handbook's own numbered sections: { n, page, title }. Empty hides the
 * section list.
 */
export const HANDBOOK_SECTIONS = [];

/** Wording the employee is agreeing to when they acknowledge. */
export function acknowledgementText(handbook) {
  return handbook
    ? `I confirm that I have received, read and understood the ${handbook.title}, and I agree to comply with the policies set out in it.`
    : "I confirm that I have received and understood Xpand Bharat's company policies as shared by HR, and I agree to comply with them.";
}

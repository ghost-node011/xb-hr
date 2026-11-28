// The company's policies live in an Employee Handbook PDF, served from
// /public. This file only describes it — there is deliberately no policy
// prose here, because a second copy of the text in the app would quietly
// drift out of step with the document people actually sign.
//
// Xpand Bharat's handbook isn't in the portal yet, so HANDBOOK is null and
// the welcome flow asks new joiners to acknowledge the policies HR shares
// with them instead. To publish one: put the PDF in /public, fill in
// HANDBOOK (and HANDBOOK_SECTIONS with its page numbers), and the welcome
// flow switches to the read-to-the-end viewer on its own.

export const HANDBOOK = null;
// e.g. { file: "/employee-handbook.pdf", title: "Xpand Bharat Employee Handbook",
//        version: "v1", revisedOn: "2026-12-01", pageCount: 40 }

/**
 * Jump targets for the PDF viewer, matching the handbook's own numbered
 * sections. `page` is the physical page in the PDF, which is what the
 * `#page=` fragment expects. e.g. { n: 1, page: 3, title: "Leave" }
 */
export const HANDBOOK_SECTIONS = [];

/** Wording the employee is agreeing to when they acknowledge. */
export const ACKNOWLEDGEMENT_TEXT = HANDBOOK
  ? `I confirm that I have received, read and understood the ${HANDBOOK.title}, and I agree to comply with the policies set out in it.`
  : "I confirm that I have received and understood Xpand Bharat's company policies as shared by HR, and I agree to comply with them.";

/** URL for the viewer, optionally opened at a given page. */
export function handbookUrl(page) {
  if (!HANDBOOK) return null;
  return page ? `${HANDBOOK.file}#page=${page}` : HANDBOOK.file;
}

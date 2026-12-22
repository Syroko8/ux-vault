/**
 * Element ids shared across components through `document.getElementById` and hash links.
 * Renaming one requires no other change, but every element listed here must keep `tabIndex={-1}`
 * so it can receive programmatic focus.
 */

/** The `<h1>` of the current view (hero title or workspace title); route focus lands here. */
export const VIEW_TITLE_ID = 'view-title'

/** The landing's category section; also the `#categories` pseudo-route used by "Explore". */
export const CATEGORIES_ANCHOR_ID = 'categories'

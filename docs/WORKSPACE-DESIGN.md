# Workspace design

The interface prioritizes searching, comparing and acting on job listings.
The explorer opens directly on the working surface. The list and detail view
share a selection state on desktop. On mobile, selecting a role opens its
detail view with a return button.

## Visual system

- Use the neutral canvas, white surfaces and deep teal for primary actions and
  selected states. Reserve amber for warnings and uncertainty.
- Use Manrope for headings and DM Sans for interface text. Keep labels concise
  and avoid decorative headings where the page title already provides context.
- Use dividers and spacing to group information. Keep source, location and
  skill overlap visible in each listing.
- Place application actions before the decision guide. Label sample-profile
  results and keep the original listing accessible.
- Collapse explorer filters on small screens. Keep search and results visible.
- Preserve keyboard focus, reduced-motion preferences and meaningful labels.

The [Frontend Design skill](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md)
informed the design direction. The existing application and accessibility
guidance informed the responsive and interaction checks.

## Verification

Run `npm test`, `npm run build`, `npm run test:ux` and
`npm run test:a11y`. Browser checks require the app running at the configured
URL. The accessibility report covers selected rendered states and does not
replace testing with assistive technology.

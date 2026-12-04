# Browser and accessibility baseline

Phase 2 establishes the backend contract for accessible browser and developer interfaces. It is
applicable before player or developer UI implementation and does not claim a UI conformance audit.

## Browser support

- Current major Chrome, Edge, Firefox, and Safari releases, plus one previous major version.
- UTF-8 JSON, HTTPS, ISO 8601 UTC timestamps, and WebSocket-capable browsers.
- No service relies on a browser-specific extension. File upload, search, and token flows use
  standard `fetch`, FormData, HTTP, and Web Storage APIs.
- Responsive and progressive-enhancement behavior is required; critical actions must not depend on
  color, hover, drag-and-drop, animation, or pointer-only interaction.

## Accessibility acceptance

- WCAG 2.2 AA is the interface acceptance baseline.
- Every control has a programmatic label; form errors are associated with fields and announced.
- Keyboard operation has a visible focus state, logical order, no traps, and skip navigation.
- Text contrast, non-text contrast, zoom to 200%, 320 CSS-pixel reflow, and reduced-motion behavior
  are tested.
- Semantic headings, landmarks, tables, lists, and live regions are used instead of visual structure.
- Icons and visual status indicators have accessible text equivalents.
- Dialogs manage focus and return it to the triggering control.
- API validation uses stable error codes and field mappings so UI errors can be localized and linked.
- Automated axe checks and manual keyboard/screen-reader smoke tests are required in the Phase 4 UI
  release gate.

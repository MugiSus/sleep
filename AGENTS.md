# Sleep Timeline
- Use Astro and SolidJS. Keep the application static unless the owner explicitly requests an authenticated backend.
- Target domain: sleep.mugisus.me. Publish the owner's selected sleep dates, times and stages in the static site. Keep source exports, identifiers and generated records out of Git and logs.
- Process visitor imports locally in the browser. Do not transmit them or add telemetry, third-party scripts or analytics that could collect them.
- Preserve the compact timeline: white background, 12px rows, 10px rectangular stage bars, 1px horizontal baseline, five 1x4px ticks (12/18/00/06/12), 8px date-column gap, no year in row labels, tabular numerals, identical clock and date label styles, newest first, continuous scrolling without pagination.
- Use the current stage color variables. Do not add decorative cards or headings.
- Run npm test and npm run build before changes are released.

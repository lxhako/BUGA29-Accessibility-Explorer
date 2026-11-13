# Accessibility and reliability requirements

## Primary user journeys

1. Search for a toilet or other visitor facility in Bacharach.
2. Filter for reported wheelchair access and inspect the source.
3. Open nearby street-level imagery with a clear image date when known.
4. Identify conflicting or missing accessibility information.
5. Switch between German and English and use the interface on a mobile device.

## WCAG 2.2 AA checklist

- [ ] All controls accessible by keyboard with visible focus
- [ ] Text alternatives to essential interactive-map information
- [ ] Contrast checked against AA thresholds
- [ ] Forms have programmatic labels and useful errors
- [ ] Source availability and loading feedback announced to assistive technology
- [ ] Focus order logical on mobile and desktop
- [ ] No essential information conveyed by marker color alone
- [ ] Motion and 3D interaction have 2D alternatives
- [ ] Target size, zoom and responsive reflow verified manually
- [ ] Screen-reader and keyboard test sessions documented

## Information trust policy

- `yes`, `limited` and `no` are **reported source statuses**, not a promise or on-site verification.
- A missing tag means **unknown**.
- A disagreement between sources is marked as a **conflict** and displayed as unknown in the aggregate.
- Old cached entries must be labeled stale, including their age.
- Camera imagery may be historical, not at the location of the actual entrance and not sufficient to prove accessibility.
- Future routing must identify unknown obstacles and never promise a safe or step-free route.
- Existing Bacharach features must not be confused with proposed future BUGA29 infrastructure.

## Scope

The prototype uses a 1.5 km radius around Bacharach. Mapillary queries are limited to a small surrounding distance. It is not a comprehensive assessment of BUGA29, a verified route planner or a replacement for official accessibility guidance.

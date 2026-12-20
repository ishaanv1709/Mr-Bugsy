# Supplementary sensitivity analysis

Recorded before inspecting submissions or the reference implementation. The main comparison remains the independently authored 12 mutants, scored separately. This additional test studies many more small boundary changes without selecting individual mutations by hand.

Parse all four reference functions using TypeScript. Change one operator at a time from the fixed set below across all files. Include only mutations that the independent functional cases detect. Exclude parse failures, a broken interface, timeouts, uncaught exceptions and changes affecting loop controls. Deduplicate mutations with identical observable output across the full independent inputs when available. Publish the denominator and all results, regardless of direction. Only an assertion mismatch is a detected fault. Require a clean reference suite. Keep this diagnostic separate from the primary win criteria.

Operator pairs: less than and less than or equal, greater than and greater than or equal, strict equality and inequality, minimum and maximum, arithmetic addition and subtraction, floor and ceil. This narrow analysis describes sensitivity to small program edits, not the quality of a production deployment.

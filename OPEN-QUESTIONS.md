# Open questions

Decisions still to be made before a public release. Each one lists what the
0.1 draft assumes for now.

## Naming

- **Project name.** Draft uses "OpenGarPat" (Open Garment Pattern).
- **File extension.** Decided: `.ogp`. Note: the acronym OGP is also used by
  unrelated projects (for example the Open Graph protocol for web pages), so
  the full name "OpenGarPat" should be used in text and searches.
- **Domain and trademark.** Not registered, not checked with any trademark
  office.

## Licence

- Licence of the specification and of the tools is not chosen. Common choices
  for an open standard: CC BY 4.0 for the text, MIT or Apache-2.0 for code.

## Format

1. **Grading values: offset from base or step between sizes?** Draft stores
   the offset from the base size. It is unambiguous and easy to read; pattern
   makers usually think in steps, which a program can show by subtraction.
2. **Y axis.** Draft uses y upward (as in CAD exchange formats). Screen
   formats such as SVG use y downward.
3. **Handles.** Draft stores handles relative to the node. Alternative:
   absolute coordinates.
4. **Corner types.** Draft has `sharp`, `bevel`, `square` and `mirror`, stated by
   each segment for its own two ends. The exact geometry of each one still has to be
   written down and drawn, and other corner types in common use surveyed.
5. **Outline: sewing line or cutting line?** Draft allows both through
   `outlineIs`, default `sewLine`. A single mandatory choice would be simpler
   for readers.
6. **Notch position** is measured along the outline. Should a notch also be
   allowed at a parameter of a segment (0–1)?
7. **Grading of internal lines and of handles** is minimal in 0.1.
8. **Internal seams** (a seam line drawn inside a piece instead of on its
   outline) and segments on internal lines are not covered yet.
9. **Darts and pleats** are internal lines with a `purpose`. They may need
   their own element.
10. **Measurements and size charts** (body measurements per size) are out of
   0.1.
11. **Features of industrial CAD systems** still to be surveyed, so the format
    does not miss anything in common use: grade rule libraries, stripe and
    plaid matching points, shrinkage per material, piece categories, annotation
    rules, seam corner types, mirrored and half pieces.
12. **Markers** (nesting results) are out of scope for 0.1. A companion format
    may come later.

## Not verified yet

- The JSON Schema was checked only with this project's own validator
  (`tools/validate.js`), which implements the subset of JSON Schema the schema
  uses. It has not been run through an independent JSON Schema validator.
- No program reads or writes this format yet.
- The comparator was tested on the examples only: each file against itself,
  against a disguised equivalent (moved, renamed ids, different first node, a
  curve split in two) and against files with planted errors. It has not been
  used on the output of a real converter.

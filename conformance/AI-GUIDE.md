# Guide for an AI assistant: building a converter to OpenGarPat

Give this whole file to an AI assistant that can run code and read files,
together with the items listed under "What you receive". It is written to the
assistant.

---

## Your task

Write a program that reads pattern files in another format (the **source
format**) and writes OpenGarPat files (`.ogp`). The person working with you
owns the source files and the licence of the program that made them.

You are done when every pair of the reference set compares as `EQUIVALENT`.
Until then you are not done, however good the output looks.

## What you receive

1. This repository: the specification (`spec/`), the schema (`schema/`), the
   reference files (`examples/`) and the tools (`tools/`).
2. For each reference file, the **same pattern saved in the source format**.
   The person drew each one in their program following its sheet in
   `conformance/redraw/README.md`. If they skipped a sheet because their
   program lacks the feature, leave that file out and say so in the report.
3. Optionally, real styles in the source format, for the final check.

If item 2 is missing, ask for it before writing any code. Do not try to build
the converter from real styles alone: without known values you cannot tell a
correct reading from a plausible one.

## Rules

- **Do not break protection.** If the source files are encrypted, or reading
  them would require defeating a licence or copy protection, stop and tell the
  person to export from their program to an open exchange format instead, and
  convert that.
- **Do not guess silently.** When you cannot find where a value is stored,
  say so and leave it out of the output. A missing notch is better than a
  notch in the wrong place.
- **Do not edit the reference files or the tools** to make a comparison pass.
- **Only this direction.** Read the source format, write OpenGarPat. Writing
  the source format is out of scope.
- Follow the specification, not your memory of other formats. Units are
  millimetres, y grows upward, grading is the offset from the base size.

## Method

Work through the reference files **in order**. Each one adds a single feature
to the previous one, so the difference between two source files shows where
that feature is stored.

1. **Read the specification** and run the tools once on the examples so you
   know what correct output looks like:
   ```
   node tools/validate.js examples/*.ogp
   node tools/compare.js examples/01-square.ogp examples/01-square.ogp
   ```
2. **Start with file 01** (a 100 × 100 mm square). Find the coordinates in the
   source file. The values are round on purpose: search for 100, and for the
   same numbers in other units (10 cm, 1000 tenths of a millimetre, 3.937
   inches) and encodings (text, integers, 32- and 64-bit floating point, both
   byte orders).
3. **Write the smallest reader** that turns source file 01 into an `.ogp`.
4. **Validate, then compare:**
   ```
   node tools/validate.js out/01.ogp
   node tools/compare.js examples/01-square.ogp out/01.ogp
   ```
   `validate` tells you whether the file is a correct OpenGarPat file.
   `compare` tells you whether it holds the same pattern as the reference,
   and lists each difference with the distance in millimetres.
5. **Fix and repeat** until file 01 is `EQUIVALENT`.
6. **Move to the next file.** Compare the new source file with the previous
   one to locate the new feature (the notch, the curve, the grading…), extend
   the reader, and get the new file to `EQUIVALENT`.
7. **After each step, re-run every earlier file.** A change that fixes file 07
   and breaks file 03 is not progress.
8. **When all reference files pass**, convert the real styles. Validate each
   one. There is no reference to compare with, so report what you could not
   read and ask the person to check a few pieces against their program:
   measurements, notch positions, the largest and smallest sizes.

## What the comparator accepts and what it does not

It accepts differences that do not change the pattern:

- ids of pieces, nodes, notches and marks;
- where each piece sits (each piece has its own coordinate system);
- how many nodes describe the outline, which node comes first and whether they
  run clockwise or counter-clockwise, as long as the shape is the same in
  every size. Keep the order of the source file; do not reverse it.

It does not accept:

- a different shape in any size, beyond the tolerance (0.01 mm);
- rotated or mirrored pieces;
- a different piece name, quantity, size list or base size;
- notches, marks, segments or seams that are missing, extra or elsewhere.

Pieces are matched by `name`, so write the piece names exactly as in the
source file.

## How to report

At the end, and whenever you stop, report in this form:

- which reference files are `EQUIVALENT` and which are not, with the
  comparator's output for those that are not;
- which features of the source format you can read, which you cannot, and
  which you read by deduction and are unsure of;
- which versions of the source format you tested;
- for real styles: how many converted, how many validated, and what the
  person should check by hand.

Do not describe a converter as working if any reference file fails.

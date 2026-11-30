# Conformance and the reference set

Status: the tools exist and `examples/` holds 25 files: 24 single-feature
files and one complete style. File 90 was written by hand for this set; it is
not a production pattern.

## The reference set

The reference set is a collection of OpenGarPat files with known values. It
has two uses:

1. **Proving that a program reads the format correctly.** A program that loads
   every file and reports the expected values is compatible.
2. **Building a converter from any other format**, including formats nobody
   has documented.

Each file tests **one thing only**, with round values that are easy to
recognise:

| File | Content |
|---|---|
| 01 | A 100 × 100 mm square, nothing else |
| 02 | The same square with a notch 30 mm from a corner |
| 03 | The same square with one curved side, known handles |
| 04 | The same square graded 5 mm per size on one side, 4 sizes |
| 05 | The same square with a 15 mm button in the centre |
| 06 | The same square divided into 4 segments: three seams with 10 mm allowance, one 20 mm hem; grain line |
| 07 | Graded square with a fixed notch and a proportional notch |
| 08 | Two pieces, two size sets, one seam |
| 09 | Square with the four kinds of segment: hem turned twice, seam, raw edge, fold of the fabric |
| 10 | Graded square with a notch that has its own distance in each size (26, 30 and 35 mm) |
| 11 | Square with a 3 mm drill hole |
| 12 | Square with a vertical 20 mm buttonhole |
| 13 | Square with a straight internal line |
| 14 | Square with a dart, 20 mm wide and 60 mm long, drawn dashed |
| 15 | Square with a text |
| 16 | Asymmetric piece cut as a mirrored pair, allowed at 0° and 180° |
| 17 | Graded square whose button and internal line move with the sizes |
| 18 | Curved side whose handles change with the size |
| 19 | Square with a closed internal sewing line (a pocket with a curved bottom) |
| 20 | Square with an internal fold line |
| 21 | Two pieces joined by a seam with ease (110 mm sewn to 100 mm) |
| 22 | Square with four internal lines, one in each line style |
| 23 | The curved side of file 03 written as a B-spline of degree 3 (same shape) |
| 24 | Graded square with a B-spline side: three interior control points, one knot |
| 90 | Complete style: T-shirt with front, back, sleeve and neckband, 4 sizes |
| 91–99 | More complete styles (not written yet) |

Because file 02 differs from file 01 only by the notch, the difference between
the two shows exactly how any format stores a notch.

## Building a converter from another format

This method does not depend on the other program's vendor, and this project
does not publish or host converters for third-party formats. The owner of a
licence builds the converter for the program they use, with their own files.

1. **Redraw.** In the other program, draw each file of the reference set
   and save it in that program's format. The [redraw kit](redraw/README.md)
   has one sheet per file: a picture, every value to type (points, grading,
   notches, buttons, allowances…) and a plotter file (`.plt`) with the
   outline, to import instead of typing the points.
2. **Pair.** You now have pairs: the same pattern in the other format and in
   OpenGarPat.
3. **Compare.** Find where each value lives in the other format. Round values
   (30, 100, 15) are easy to locate. An AI assistant can do most of this step
   when given the pairs.
4. **Write the reader** and convert every file of the set.
5. **Validate and compare.** Run `tools/validate.js` on each result, then
   `tools/compare.js reference.ogp result.ogp`. Fix what differs and repeat
   until every file is `EQUIVALENT`.
6. **Check real styles.** Only after 100 % on the reference set, convert some
   real styles and check a few by hand.

[AI-GUIDE.md](AI-GUIDE.md) is a ready-made brief for steps 3 to 6: hand it to an
AI assistant together with this repository and the pairs.

## Tools

| Tool | Use |
|---|---|
| `tools/validate.js` | Is this a correct OpenGarPat file? |
| `tools/compare.js` | Do two files hold the same pattern? |
| `tools/redraw.js` | Rebuilds the redraw kit from `examples/` |

## Limits

- **Protected files.** If the other format is encrypted or the program is
  protected, do not try to break the protection. Use the program's own export
  to an exchange format as a bridge.
- **Licence terms.** Respecting the licence of the other program is the
  responsibility of whoever builds the converter.
- **Direction.** Reading a closed format is much easier than writing it. This
  method promises the way *into* OpenGarPat only.
- **Versions.** Different versions of a program may write different files; the
  set should be saved in each main version.

## Tolerance

Positions are compared with a tolerance of 0.01 mm. Names, counts, sizes and
types must match exactly.

# Redraw kit

To build a converter from another program's format you need each reference
file saved **by that program**. This folder helps you redraw them: one sheet
per reference file, with a picture, every value to type, and a plotter file
with the outline.

This file and everything else in this folder is generated from `examples/` by
`node tools/redraw.js`. Do not edit by hand.

## How to use

1. **Import the plotter file** (`.plt`, HPGL, 40 units per millimetre) into
   your program, or type the points of the sheet. The plotter file holds only
   the outline of each piece in the base size.
2. **Check the scale**: the square of file 01 must measure 100 × 100 mm.
3. **Add everything else with your program's own tools**, at the places given
   in the sheet: notches with the notch tool, buttons with the button tool,
   grading in the grading table, allowances per side, and so on. A notch drawn
   as a loose line is not a notch: the converter must learn how your program
   stores a real one.
4. **Curved sides**: a plotter file has no curves, only many short lines, and
   it rounds to 0.025 mm. Where the sheet says "curve" or "B-spline", draw the
   side again with your program's curve tool and the control points given, and
   use the imported outline only to check the shape.
5. **Graded files**: type the grading of each point from the table. The picture
   shows all sizes nested, the base size in the heavy line.
6. **Name the pieces and sizes exactly as written.** The comparator matches
   pieces by name.
7. **Save one file per sheet**, with the same number in the name
   (`01`, `02`, …), in your program's format.

If your program cannot do something a sheet asks for (for example a notch with
its own distance in each size), skip that sheet and tell the assistant which
ones you skipped and why.

## Reading the sheets

- Units are millimetres; x grows to the right and y grows **upward**.
- Points are listed in the order of the outline. Your program may number them
  in the other direction; that is fine.
- A notch distance is measured **along the outline**, from the point named, in
  the direction of the point named after "towards". The sheet also gives the
  resulting position in each size, to check.
- Grading is the move of a point **from the base size** (not from the
  neighbouring size).
- "Control points" of a curve are given as positions, not as offsets.

---

## 01 Square 100 x 100

Files: [01-square.plt](01-square.plt) (outline) · [../../examples/01-square.ogp](../../examples/01-square.ogp) (reference)

![01-square](01-square.svg)

- Size set: **M** (base)

### Piece `SQUARE`

Name it exactly `SQUARE`; quantity 1.

**Points** (mm, y grows upward)

| Point | x | y | Line to the next point |
|---|---|---|---|
| n1 | 0 | 0 | straight |
| n2 | 100 | 0 | straight |
| n3 | 100 | 100 | straight |
| n4 | 0 | 100 | straight |

---

## 02 Square with a notch 30 mm from n1

Files: [02-square-notch.plt](02-square-notch.plt) (outline) · [../../examples/02-square-notch.ogp](../../examples/02-square-notch.ogp) (reference)

![02-square-notch](02-square-notch.svg)

- Size set: **M** (base)

### Piece `SQUARE`

Name it exactly `SQUARE`; quantity 1.

**Points** (mm, y grows upward)

| Point | x | y | Line to the next point |
|---|---|---|---|
| n1 | 0 | 0 | straight |
| n2 | 100 | 0 | straight |
| n3 | 100 | 100 | straight |
| n4 | 0 | 100 | straight |

**Notches**

- `k1`: 30 mm from point n1, measured along the outline towards n2; shape slit; depth 5 mm. Position: (30, 0).

---

## 03 Square with one curved side

Files: [03-curve.plt](03-curve.plt) (outline) · [../../examples/03-curve.ogp](../../examples/03-curve.ogp) (reference)

![03-curve](03-curve.svg)

- Size set: **M** (base)

### Piece `SQUARE`

Name it exactly `SQUARE`; quantity 1.
In the plotter file this piece is moved by (0, 15); the coordinates below are the piece's own.

**Points** (mm, y grows upward)

| Point | x | y | Line to the next point |
|---|---|---|---|
| n1 | 0 | 0 | curve, control points (30, -20) and (70, -20) |
| n2 | 100 | 0 | straight |
| n3 | 100 | 100 | straight |
| n4 | 0 | 100 | straight |

---

## 04 Square graded 5 mm per size on the right side

Files: [04-graded.plt](04-graded.plt) (outline) · [../../examples/04-graded.ogp](../../examples/04-graded.ogp) (reference)

![04-graded](04-graded.svg)

- Size set: S, **M** (base), L, XL

### Piece `SQUARE`

Name it exactly `SQUARE`; quantity 1.

**Points** (mm, y grows upward; grading is the move from the base size)

| Point | x | y | Line to the next point | S (dx, dy) | L (dx, dy) | XL (dx, dy) |
|---|---|---|---|---|---|---|
| n1 | 0 | 0 | straight | 0, 0 | 0, 0 | 0, 0 |
| n2 | 100 | 0 | straight | -5, 0 | 5, 0 | 10, 0 |
| n3 | 100 | 100 | straight | -5, 0 | 5, 0 | 10, 0 |
| n4 | 0 | 100 | straight | 0, 0 | 0, 0 | 0, 0 |

---

## 05 Square with a 15 mm button in the centre

Files: [05-button.plt](05-button.plt) (outline) · [../../examples/05-button.ogp](../../examples/05-button.ogp) (reference)

![05-button](05-button.svg)

- Size set: **M** (base)

### Piece `SQUARE`

Name it exactly `SQUARE`; quantity 1.

**Points** (mm, y grows upward)

| Point | x | y | Line to the next point |
|---|---|---|---|
| n1 | 0 | 0 | straight |
| n2 | 100 | 0 | straight |
| n3 | 100 | 100 | straight |
| n4 | 0 | 100 | straight |

**Inside the piece**

- Button `b1`, 15 mm across, centre (50, 50).

---

## 06 Square: three seams with 10 mm allowance and a 20 mm hem turned once

Files: [06-seam-allowance.plt](06-seam-allowance.plt) (outline) · [../../examples/06-seam-allowance.ogp](../../examples/06-seam-allowance.ogp) (reference)

![06-seam-allowance](06-seam-allowance.svg)

- Size set: **M** (base)

### Piece `SQUARE`

Name it exactly `SQUARE`; quantity 1; the outline is the sewing line (the allowance is added outside it); default allowance 10 mm.
Grain line from (50, 20) to (50, 80).

**Points** (mm, y grows upward)

| Point | x | y | Line to the next point |
|---|---|---|---|
| n1 | 0 | 0 | straight |
| n2 | 100 | 0 | straight |
| n3 | 100 | 100 | straight |
| n4 | 0 | 100 | straight |

**Segments of the outline**

| Segment | From → to | Kind | Allowance | Corners |
|---|---|---|---|---|
| bottom | n1 → n2 | hem | 20 mm | start: mirror, end: mirror |
| right | n2 → n3 | seam | 10 mm | — |
| top | n3 → n4 | seam | 10 mm | — |
| left | n4 → n1 | seam | 10 mm | — |

---

## 07 Graded square, notch fixed and notch proportional

Files: [07-notch-graded.plt](07-notch-graded.plt) (outline) · [../../examples/07-notch-graded.ogp](../../examples/07-notch-graded.ogp) (reference)

![07-notch-graded](07-notch-graded.svg)

- Size set: S, **M** (base), L

### Piece `SQUARE`

Name it exactly `SQUARE`; quantity 1.

**Points** (mm, y grows upward; grading is the move from the base size)

| Point | x | y | Line to the next point | S (dx, dy) | L (dx, dy) |
|---|---|---|---|---|---|
| n1 | 0 | 0 | straight | 0, 0 | 0, 0 |
| n2 | 100 | 0 | straight | -10, 0 | 10, 0 |
| n3 | 100 | 100 | straight | -10, 0 | 10, 0 |
| n4 | 0 | 100 | straight | 0, 0 | 0, 0 |

**Notches**

- `k1`: 30 mm from point n1, measured along the outline towards n2; the same distance in every size. Position: S (30, 0), M (30, 0), L (30, 0).
- `k2`: 50 mm from point n4, measured along the outline towards n3; proportional: the same fraction of the stretch n3 → n4 in every size. Position: S (45, 100), M (50, 100), L (55, 100).

---

## 08 Two pieces joined by a seam, two size sets

Files: [08-two-pieces-seam.plt](08-two-pieces-seam.plt) (outline) · [../../examples/08-two-pieces-seam.ogp](../../examples/08-two-pieces-seam.ogp) (reference)

![08-two-pieces-seam](08-two-pieces-seam.svg)

- Size set `body`: S, **M** (base), L
- Size set `trim`: **ONE** (base)
- Material `m1`: Main fabric

### Piece `FRONT`

Name it exactly `FRONT`; quantity 1; cut as a mirrored pair; size set `body`; material `m1`.

**Points** (mm, y grows upward; grading is the move from the base size)

| Point | x | y | Line to the next point | S (dx, dy) | L (dx, dy) |
|---|---|---|---|---|---|
| n1 | 0 | 0 | straight | 0, 0 | 0, 0 |
| n2 | 100 | 0 | straight | -5, 0 | 5, 0 |
| n3 | 100 | 100 | straight | -5, 0 | 5, 0 |
| n4 | 0 | 100 | straight | 0, 0 | 0, 0 |

**Segments of the outline**

| Segment | From → to | Kind | Allowance | Corners |
|---|---|---|---|---|
| bottom | n1 → n2 | hem | 20 mm | — |
| side | n2 → n3 | seam | 10 mm | — |
| top | n3 → n4 | seam | 10 mm | — |
| centre | n4 → n1 | seam | 10 mm | — |

### Piece `BAND`

Name it exactly `BAND`; quantity 2; size set `trim`; material `m1`.
In the plotter file this piece is moved by (150, 0); the coordinates below are the piece's own.

**Points** (mm, y grows upward)

| Point | x | y | Line to the next point |
|---|---|---|---|
| n1 | 0 | 0 | straight |
| n2 | 100 | 0 | straight |
| n3 | 100 | 30 | straight |
| n4 | 0 | 30 | straight |

### Seams between pieces

- `s1` (plain): `FRONT` segment top sewn to `BAND` n1 → n2 (sewn in the opposite direction).

---

## 09 Square: hem turned twice, fold of the fabric, raw edge and seam

Files: [09-segments-hem-fold.plt](09-segments-hem-fold.plt) (outline) · [../../examples/09-segments-hem-fold.ogp](../../examples/09-segments-hem-fold.ogp) (reference)

![09-segments-hem-fold](09-segments-hem-fold.svg)

- Size set: **M** (base)

### Piece `SQUARE`

Name it exactly `SQUARE`; quantity 1.

**Points** (mm, y grows upward)

| Point | x | y | Line to the next point |
|---|---|---|---|
| n1 | 0 | 0 | straight |
| n2 | 100 | 0 | straight |
| n3 | 100 | 100 | straight |
| n4 | 0 | 100 | straight |

**Segments of the outline**

| Segment | From → to | Kind | Allowance | Corners |
|---|---|---|---|---|
| hem | n1 → n2 | hem, turned 2 times | 15 mm | start: mirror, end: mirror |
| side seam | n2 → n3 | seam | 10 mm | end: square |
| neck | n3 → n4 | raw edge (no allowance) | — | — |
| centre front | n4 → n1 | fold of the fabric (no allowance) | — | — |

---

## 10 Graded square, notch with its own distance in each size

Files: [10-notch-per-size.plt](10-notch-per-size.plt) (outline) · [../../examples/10-notch-per-size.ogp](../../examples/10-notch-per-size.ogp) (reference)

![10-notch-per-size](10-notch-per-size.svg)

- Size set: S, **M** (base), L

### Piece `SQUARE`

Name it exactly `SQUARE`; quantity 1.

**Points** (mm, y grows upward; grading is the move from the base size)

| Point | x | y | Line to the next point | S (dx, dy) | L (dx, dy) |
|---|---|---|---|---|---|
| n1 | 0 | 0 | straight | 0, 0 | 0, 0 |
| n2 | 100 | 0 | straight | -10, 0 | 10, 0 |
| n3 | 100 | 100 | straight | -10, 0 | 10, 0 |
| n4 | 0 | 100 | straight | 0, 0 | 0, 0 |

**Notches**

- `k1`: 30 mm from point n1, measured along the outline towards n2; own distance in each size: S 26 mm, M 30 mm, L 35 mm. Position: S (26, 0), M (30, 0), L (35, 0).

---

## 11 Square with a 3 mm drill hole at x 30, y 70

Files: [11-drill-hole.plt](11-drill-hole.plt) (outline) · [../../examples/11-drill-hole.ogp](../../examples/11-drill-hole.ogp) (reference)

![11-drill-hole](11-drill-hole.svg)

- Size set: **M** (base)

### Piece `SQUARE`

Name it exactly `SQUARE`; quantity 1.

**Points** (mm, y grows upward)

| Point | x | y | Line to the next point |
|---|---|---|---|
| n1 | 0 | 0 | straight |
| n2 | 100 | 0 | straight |
| n3 | 100 | 100 | straight |
| n4 | 0 | 100 | straight |

**Inside the piece**

- Drill hole `d1`, 3 mm across, centre (30, 70).

---

## 12 Square with a vertical 20 mm buttonhole in the centre

Files: [12-buttonhole.plt](12-buttonhole.plt) (outline) · [../../examples/12-buttonhole.ogp](../../examples/12-buttonhole.ogp) (reference)

![12-buttonhole](12-buttonhole.svg)

- Size set: **M** (base)

### Piece `SQUARE`

Name it exactly `SQUARE`; quantity 1.

**Points** (mm, y grows upward)

| Point | x | y | Line to the next point |
|---|---|---|---|
| n1 | 0 | 0 | straight |
| n2 | 100 | 0 | straight |
| n3 | 100 | 100 | straight |
| n4 | 0 | 100 | straight |

**Inside the piece**

- Buttonhole `h1`, 20 mm long, centre (50, 50), at 90° (0° = along x, 90° = along y).

---

## 13 Square with a straight internal line from x 20 to x 80 at y 50

Files: [13-internal-line.plt](13-internal-line.plt) (outline) · [../../examples/13-internal-line.ogp](../../examples/13-internal-line.ogp) (reference)

![13-internal-line](13-internal-line.svg)

- Size set: **M** (base)

### Piece `SQUARE`

Name it exactly `SQUARE`; quantity 1.

**Points** (mm, y grows upward)

| Point | x | y | Line to the next point |
|---|---|---|---|
| n1 | 0 | 0 | straight |
| n2 | 100 | 0 | straight |
| n3 | 100 | 100 | straight |
| n4 | 0 | 100 | straight |

**Inside the piece**

- Marking line `l1`: (20, 50) straight to (80, 50).

---

## 14 Square with a dart on the bottom edge: 20 mm wide, 60 mm long, drawn dashed

Files: [14-dart.plt](14-dart.plt) (outline) · [../../examples/14-dart.ogp](../../examples/14-dart.ogp) (reference)

![14-dart](14-dart.svg)

- Size set: **M** (base)

### Piece `SQUARE`

Name it exactly `SQUARE`; quantity 1.

**Points** (mm, y grows upward)

| Point | x | y | Line to the next point |
|---|---|---|---|
| n1 | 0 | 0 | straight |
| n2 | 100 | 0 | straight |
| n3 | 100 | 100 | straight |
| n4 | 0 | 100 | straight |

**Inside the piece**

- Dart `dt1`, drawn dashed: (40, 0) straight to (50, 60) straight to (60, 0).

---

## 15 Square with a text 8 mm high at x 20, y 50

Files: [15-text.plt](15-text.plt) (outline) · [../../examples/15-text.ogp](../../examples/15-text.ogp) (reference)

![15-text](15-text.svg)

- Size set: **M** (base)

### Piece `SQUARE`

Name it exactly `SQUARE`; quantity 1.

**Points** (mm, y grows upward)

| Point | x | y | Line to the next point |
|---|---|---|---|
| n1 | 0 | 0 | straight |
| n2 | 100 | 0 | straight |
| n3 | 100 | 100 | straight |
| n4 | 0 | 100 | straight |

**Inside the piece**

- Text `OPENGARPAT` at (20, 50), 8 mm high.

---

## 16 Asymmetric piece cut as a mirrored pair, may be laid at 0 or 180 degrees

Files: [16-pair-asymmetric.plt](16-pair-asymmetric.plt) (outline) · [../../examples/16-pair-asymmetric.ogp](../../examples/16-pair-asymmetric.ogp) (reference)

![16-pair-asymmetric](16-pair-asymmetric.svg)

- Size set: **M** (base)

### Piece `PANEL`

Name it exactly `PANEL`; quantity 1; cut as a mirrored pair; allowed rotations 0°, 180°; may not be flipped.
Grain line from (40, 20) to (40, 80).

**Points** (mm, y grows upward)

| Point | x | y | Line to the next point |
|---|---|---|---|
| n1 | 0 | 0 | straight |
| n2 | 100 | 0 | straight |
| n3 | 80 | 100 | straight |
| n4 | 0 | 100 | straight |

---

## 17 Graded square: the button and the internal line move with the sizes

Files: [17-graded-marks.plt](17-graded-marks.plt) (outline) · [../../examples/17-graded-marks.ogp](../../examples/17-graded-marks.ogp) (reference)

![17-graded-marks](17-graded-marks.svg)

- Size set: S, **M** (base), L

### Piece `SQUARE`

Name it exactly `SQUARE`; quantity 1.

**Points** (mm, y grows upward; grading is the move from the base size)

| Point | x | y | Line to the next point | S (dx, dy) | L (dx, dy) |
|---|---|---|---|---|---|
| n1 | 0 | 0 | straight | 0, 0 | 0, 0 |
| n2 | 100 | 0 | straight | -10, 0 | 10, 0 |
| n3 | 100 | 100 | straight | -10, 0 | 10, 0 |
| n4 | 0 | 100 | straight | 0, 0 | 0, 0 |

**Inside the piece**

- Button `b1`, 15 mm across, centre (50, 50). Moves with the size: S (-5, 0), L (5, 0).
- Marking line `l1`: (20, 80) straight to (80, 80) [S (-10, 0), L (10, 0)]. Values in brackets: move of that point in each size.

---

## 18 Curved side whose handles change with the size

Files: [18-graded-curve.plt](18-graded-curve.plt) (outline) · [../../examples/18-graded-curve.ogp](../../examples/18-graded-curve.ogp) (reference)

![18-graded-curve](18-graded-curve.svg)

- Size set: S, **M** (base), L

### Piece `SQUARE`

Name it exactly `SQUARE`; quantity 1.
In the plotter file this piece is moved by (0, 15); the coordinates below are the piece's own.

**Points** (mm, y grows upward; grading is the move from the base size)

| Point | x | y | Line to the next point | S (dx, dy) | L (dx, dy) |
|---|---|---|---|---|---|
| n1 | 0 | 0 | curve, control points (30, -20) and (70, -20) | 0, 0 | 0, 0 |
| n2 | 100 | 0 | straight | -10, 0 | 10, 0 |
| n3 | 100 | 100 | straight | -10, 0 | 10, 0 |
| n4 | 0 | 100 | straight | 0, 0 | 0, 0 |

- Curve n1 → n2 in size S: control points (25, -15) and (65, -15).
- Curve n1 → n2 in size L: control points (35, -25) and (75, -25).

---

## 19 Square with a closed internal sewing line: a 40 x 40 pocket with a curved bottom

Files: [19-pocket-closed-line.plt](19-pocket-closed-line.plt) (outline) · [../../examples/19-pocket-closed-line.ogp](../../examples/19-pocket-closed-line.ogp) (reference)

![19-pocket-closed-line](19-pocket-closed-line.svg)

- Size set: **M** (base)

### Piece `SQUARE`

Name it exactly `SQUARE`; quantity 1.

**Points** (mm, y grows upward)

| Point | x | y | Line to the next point |
|---|---|---|---|
| n1 | 0 | 0 | straight |
| n2 | 100 | 0 | straight |
| n3 | 100 | 100 | straight |
| n4 | 0 | 100 | straight |

**Inside the piece**

- Sewing line `pk1`: (30, 30) curve with control points (40, 18) and (60, 18) to (70, 30) straight to (70, 70) straight to (30, 70) straight to the first point (closed).

---

## 20 Square with an internal fold line across the middle

Files: [20-fold-line.plt](20-fold-line.plt) (outline) · [../../examples/20-fold-line.ogp](../../examples/20-fold-line.ogp) (reference)

![20-fold-line](20-fold-line.svg)

- Size set: **M** (base)

### Piece `SQUARE`

Name it exactly `SQUARE`; quantity 1.

**Points** (mm, y grows upward)

| Point | x | y | Line to the next point |
|---|---|---|---|
| n1 | 0 | 0 | straight |
| n2 | 100 | 0 | straight |
| n3 | 100 | 100 | straight |
| n4 | 0 | 100 | straight |

**Inside the piece**

- Fold line `f1` from (0, 50) to (100, 50).

---

## 21 Seam with ease: a 110 mm edge sewn to a 100 mm edge, stated by nodes

Files: [21-seam-ease.plt](21-seam-ease.plt) (outline) · [../../examples/21-seam-ease.ogp](../../examples/21-seam-ease.ogp) (reference)

![21-seam-ease](21-seam-ease.svg)

- Size set: **M** (base)

### Piece `LONG`

Name it exactly `LONG`; quantity 1.

**Points** (mm, y grows upward)

| Point | x | y | Line to the next point |
|---|---|---|---|
| n1 | 0 | 0 | straight |
| n2 | 110 | 0 | straight |
| n3 | 110 | 50 | straight |
| n4 | 0 | 50 | straight |

### Piece `SHORT`

Name it exactly `SHORT`; quantity 1.
In the plotter file this piece is moved by (160, 0); the coordinates below are the piece's own.

**Points** (mm, y grows upward)

| Point | x | y | Line to the next point |
|---|---|---|---|
| n1 | 0 | 0 | straight |
| n2 | 100 | 0 | straight |
| n3 | 100 | 50 | straight |
| n4 | 0 | 50 | straight |

### Seams between pieces

- `s1` (gathered): `LONG` n3 → n4 sewn to `SHORT` n1 → n2 (sewn in the opposite direction).

---

## 22 Square with four internal lines: solid at y 20, dashed at y 40, dotted at y 60, dash-dot at y 80

Files: [22-line-styles.plt](22-line-styles.plt) (outline) · [../../examples/22-line-styles.ogp](../../examples/22-line-styles.ogp) (reference)

![22-line-styles](22-line-styles.svg)

- Size set: **M** (base)

### Piece `SQUARE`

Name it exactly `SQUARE`; quantity 1.

**Points** (mm, y grows upward)

| Point | x | y | Line to the next point |
|---|---|---|---|
| n1 | 0 | 0 | straight |
| n2 | 100 | 0 | straight |
| n3 | 100 | 100 | straight |
| n4 | 0 | 100 | straight |

**Inside the piece**

- Marking line `l1`, drawn solid: (20, 20) straight to (80, 20).
- Marking line `l2`, drawn dashed: (20, 40) straight to (80, 40).
- Marking line `l3`, drawn dotted: (20, 60) straight to (80, 60).
- Marking line `l4`, drawn dash-dot: (20, 80) straight to (80, 80).

---

## 23 Square with one curved side written as a B-spline of degree 3 (same shape as file 03)

Files: [23-bspline.plt](23-bspline.plt) (outline) · [../../examples/23-bspline.ogp](../../examples/23-bspline.ogp) (reference)

![23-bspline](23-bspline.svg)

- Size set: **M** (base)

### Piece `SQUARE`

Name it exactly `SQUARE`; quantity 1.
In the plotter file this piece is moved by (0, 15); the coordinates below are the piece's own.

**Points** (mm, y grows upward)

| Point | x | y | Line to the next point |
|---|---|---|---|
| n1 | 0 | 0 | B-spline of degree 3, control points (30, -20) (70, -20) |
| n2 | 100 | 0 | straight |
| n3 | 100 | 100 | straight |
| n4 | 0 | 100 | straight |

---

## 24 Graded square with a B-spline side: degree 3, three interior control points, one knot at 0.5

Files: [24-bspline-knots-graded.plt](24-bspline-knots-graded.plt) (outline) · [../../examples/24-bspline-knots-graded.ogp](../../examples/24-bspline-knots-graded.ogp) (reference)

![24-bspline-knots-graded](24-bspline-knots-graded.svg)

- Size set: S, **M** (base), L

### Piece `SQUARE`

Name it exactly `SQUARE`; quantity 1.
In the plotter file this piece is moved by (0, 20); the coordinates below are the piece's own.

**Points** (mm, y grows upward; grading is the move from the base size)

| Point | x | y | Line to the next point | S (dx, dy) | L (dx, dy) |
|---|---|---|---|---|---|
| n1 | 0 | 0 | B-spline of degree 3, control points (20, -15) (50, -25) (80, -15), interior knots 0.5 | 0, 0 | 0, 0 |
| n2 | 100 | 0 | straight | -10, 0 | 10, 0 |
| n3 | 100 | 100 | straight | -10, 0 | 10, 0 |
| n4 | 0 | 100 | straight | 0, 0 | 0, 0 |

- B-spline n1 → n2: the control points follow the two end points (same shape, scaled and turned with the chord).

---

## 90 T-shirt: front, back, sleeve and neckband

Files: [90-tshirt.plt](90-tshirt.plt) (outline) · [../../examples/90-tshirt.ogp](../../examples/90-tshirt.ogp) (reference)

![90-tshirt](90-tshirt.svg)

- Size set: S, **M** (base), L, XL
- Material `jersey`: Cotton jersey
- Material `rib`: Rib 1x1

### Piece `FRONT`

Name it exactly `FRONT`; quantity 1; material `jersey`; allowed rotations 0°, 180°; default allowance 10 mm.
Grain line from (120, 150) to (120, 450).

**Points** (mm, y grows upward; grading is the move from the base size)

| Point | x | y | Line to the next point | S (dx, dy) | L (dx, dy) | XL (dx, dy) |
|---|---|---|---|---|---|---|
| n1 | 0 | 0 | straight | 0, 0 | 0, 0 | 0, 0 |
| n2 | 250 | 0 | straight | -10, 0 | 10, 0 | 20, 0 |
| n3 | 250 | 420 | curve, control points (205, 445) and (172, 545) | -10, -5 | 10, 5 | 20, 10 |
| n4 | 190 | 640 | straight | -6, -8 | 6, 8 | 12, 16 |
| n5 | 80 | 670 | curve, control points (70, 600) and (55, 580) | -2, -8 | 2, 8 | 4, 16 |
| n6 | 0 | 580 | straight | 0, -7 | 0, 7 | 0, 14 |

- The control points keep the same offset from their point in every size.

**Segments of the outline**

| Segment | From → to | Kind | Allowance | Corners |
|---|---|---|---|---|
| hem | n1 → n2 | hem | 20 mm | start: mirror, end: mirror |
| side seam | n2 → n3 | seam | 10 mm | — |
| armhole | n3 → n4 | seam | 10 mm | — |
| shoulder | n4 → n5 | seam | 10 mm | — |
| neckline | n5 → n6 | seam | 7 mm | — |
| centre | n6 → n1 | fold of the fabric (no allowance) | — | — |

**Notches**

- `arm`: 80 mm from point n3, measured along the outline towards n4; the same distance in every size. Position: S (194.225, 478.676), M (203.34, 483.186), L (212.522, 487.714), XL (221.764, 492.26).

**Inside the piece**

- Text `FRONT` at (60, 300), 12 mm high. Same place in every size.

### Piece `BACK`

Name it exactly `BACK`; quantity 1; material `jersey`; allowed rotations 0°, 180°; default allowance 10 mm.
In the plotter file this piece is moved by (300, 0); the coordinates below are the piece's own.
Grain line from (120, 150) to (120, 450).

**Points** (mm, y grows upward; grading is the move from the base size)

| Point | x | y | Line to the next point | S (dx, dy) | L (dx, dy) | XL (dx, dy) |
|---|---|---|---|---|---|---|
| n1 | 0 | 0 | straight | 0, 0 | 0, 0 | 0, 0 |
| n2 | 250 | 0 | straight | -10, 0 | 10, 0 | 20, 0 |
| n3 | 250 | 420 | curve, control points (205, 445) and (172, 545) | -10, -5 | 10, 5 | 20, 10 |
| n4 | 190 | 640 | straight | -6, -8 | 6, 8 | 12, 16 |
| n5 | 80 | 670 | curve, control points (55, 652) and (45, 650) | -2, -8 | 2, 8 | 4, 16 |
| n6 | 0 | 650 | straight | 0, -7 | 0, 7 | 0, 14 |

- The control points keep the same offset from their point in every size.

**Segments of the outline**

| Segment | From → to | Kind | Allowance | Corners |
|---|---|---|---|---|
| hem | n1 → n2 | hem | 20 mm | start: mirror, end: mirror |
| side seam | n2 → n3 | seam | 10 mm | — |
| armhole | n3 → n4 | seam | 10 mm | — |
| shoulder | n4 → n5 | seam | 10 mm | — |
| neckline | n5 → n6 | seam | 7 mm | — |
| centre | n6 → n1 | fold of the fabric (no allowance) | — | — |

**Notches**

- `arm1`: 80 mm from point n3, measured along the outline towards n4; the same distance in every size. Position: S (194.225, 478.676), M (203.34, 483.186), L (212.522, 487.714), XL (221.764, 492.26).
- `arm2`: 92 mm from point n3, measured along the outline towards n4; the same distance in every size. Position: S (190.439, 490.062), M (199.265, 494.472), L (208.176, 498.898), XL (217.166, 503.343).

**Inside the piece**

- Text `BACK` at (60, 300), 12 mm high. Same place in every size.
- Drill hole `label`, 2 mm across, centre (0, 630). Moves with the size: S (0, -7), L (0, 7), XL (0, 14).

### Piece `SLEEVE`

Name it exactly `SLEEVE`; quantity 1; cut as a mirrored pair; material `jersey`; allowed rotations 0°, 180°; default allowance 10 mm.
In the plotter file this piece is moved by (600, 0); the coordinates below are the piece's own.
Grain line from (210, 30) to (210, 200).

**Points** (mm, y grows upward; grading is the move from the base size)

| Point | x | y | Line to the next point | S (dx, dy) | L (dx, dy) | XL (dx, dy) |
|---|---|---|---|---|---|---|
| s1 | 40 | 0 | straight | 4, 0 | -4, 0 | -8, 0 |
| s2 | 380 | 0 | straight | -4, 0 | 4, 0 | 8, 0 |
| s3 | 420 | 120 | curve, control points (360, 130) and (300, 250) | -4, -1 | 4, 1 | 8, 2 |
| s4 | 210 | 250 | curve, control points (120, 250) and (60, 130) | 0, -3 | 0, 3 | 0, 6 |
| s5 | 0 | 120 | straight | 4, -1 | -4, 1 | -8, 2 |

- The control points keep the same offset from their point in every size.

**Segments of the outline**

| Segment | From → to | Kind | Allowance | Corners |
|---|---|---|---|---|
| hem | s1 → s2 | hem | 20 mm | start: mirror, end: mirror |
| underarm | s2 → s3 | seam | 10 mm | — |
| cap, front | s3 → s4 | seam | 10 mm | — |
| cap, back | s4 → s5 | seam | 10 mm | — |
| underarm | s5 → s1 | seam | 10 mm | — |

**Notches**

- `top`: 0 mm from point s4, measured along the outline towards s5; the same distance in every size. Position: S (210, 247), M (210, 250), L (210, 253), XL (210, 256).
- `front`: 80 mm from point s3, measured along the outline towards s4; the same distance in every size. Position: S (349.966, 162.205), M (353.723, 162.909), L (357.495, 163.625), XL (361.279, 164.354).
- `back1`: 80 mm from point s5, measured along the outline towards s4; the same distance in every size. Position: S (70.034, 162.205), M (66.277, 162.909), L (62.505, 163.625), XL (58.721, 164.354).
- `back2`: 92 mm from point s5, measured along the outline towards s4; the same distance in every size. Position: S (78.716, 170.49), M (75.024, 171.123), L (71.316, 171.773), XL (67.592, 172.436).

### Piece `NECKBAND`

Name it exactly `NECKBAND`; quantity 1; material `rib`; allowed rotations 0°; default allowance 7 mm.
In the plotter file this piece is moved by (1070, 0); the coordinates below are the piece's own.
Grain line from (190, 10) to (190, 30).

**Points** (mm, y grows upward; grading is the move from the base size)

| Point | x | y | Line to the next point | S (dx, dy) | L (dx, dy) | XL (dx, dy) |
|---|---|---|---|---|---|---|
| n1 | 0 | 0 | straight | 0, 0 | 0, 0 | 0, 0 |
| n2 | 380 | 0 | straight | -7, 0 | 7, 0 | 14, 0 |
| n3 | 380 | 40 | straight | -7, 0 | 7, 0 | 14, 0 |
| n4 | 0 | 40 | straight | 0, 0 | 0, 0 | 0, 0 |

**Segments of the outline**

| Segment | From → to | Kind | Allowance | Corners |
|---|---|---|---|---|
| edge1 | n1 → n2 | seam | 7 mm | — |
| end1 | n2 → n3 | seam | 7 mm | — |
| edge2 | n3 → n4 | seam | 7 mm | — |
| end2 | n4 → n1 | seam | 7 mm | — |

**Notches**

- `half`: 190 mm from point n1, measured along the outline towards n2; proportional: the same fraction of the stretch n1 → n2 in every size. Position: S (186.5, 0), M (190, 0), L (193.5, 0), XL (197, 0).

**Inside the piece**

- Fold line `f1` from (0, 20) to (380, 20).

### Seams between pieces

- `shoulder` (overlock): `FRONT` segment shoulder sewn to `BACK` segment shoulder.
- `side` (overlock): `FRONT` segment side sewn to `BACK` segment side.
- `armFront` (overlock): `FRONT` segment armhole sewn to `SLEEVE` segment capfront.
- `armBack` (overlock): `BACK` segment armhole sewn to `SLEEVE` segment capback (sewn in the opposite direction).
- `underarm` (overlock): `SLEEVE` segment under1 sewn to `SLEEVE` segment under2 (sewn in the opposite direction).
- `bandEnds` (plain): `NECKBAND` segment end1 sewn to `NECKBAND` segment end2 (sewn in the opposite direction).

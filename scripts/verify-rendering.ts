import assert from 'node:assert/strict'
import { Vec2, Aabb, Transform } from '../src/compose/geometry'
import {
  ArrowHeadStyle,
  ArrowShape,
  LineShape,
  QuadBezShape
} from '../src/compose/shapes/shape'
import {
  RoughOptions,
  SmoothOptions
} from '../src/compose/style/options'
import { ShapeStroke } from '../src/engine/strokes/shapestroke'
import { VectorImageStroke } from '../src/engine/strokes/imagestroke'
import { StrokeStore } from '../src/engine/store/store'
import {
  applyDocumentTransform,
  selectionPreviewDocOffset
} from '../src/engine/render/renderer'
import { COLOR_PICKER_SWATCHES } from '../src/compose/style/color'

// Rotated image strokes keep their orientation, true rotated bounds, and
// serialized state instead of collapsing back to an axis-aligned rectangle.
const image = new VectorImageStroke('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="50"><rect width="100" height="50"/></svg>', new Aabb(new Vec2(0, 0), new Vec2(100, 50)))
image.transform(Transform.rotation(Math.PI / 2, image.rect.center()))
assert.ok(Math.abs(image.rotation - Math.PI / 2) < 1e-10)
assert.ok(Math.abs(image.bounds().width() - 50) < 1e-8)
assert.ok(Math.abs(image.bounds().height() - 100) < 1e-8)
assert.match(image.toSVG(), /rotate\(90\)/)
const imageCopy = VectorImageStroke.fromJSON(image.toJSON())
assert.ok(Math.abs(imageCopy.rotation - image.rotation) < 1e-10)
assert.ok(Math.abs(imageCopy.bounds().width() - image.bounds().width()) < 1e-8)

const smooth = SmoothOptions.default()
smooth.stroke_width = 4
const rough = new RoughOptions()
rough.stroke_width = 6
rough.seed = 42
const smoothStyle = { stroke: smooth, rough, roughEnabled: false }
const roughStyle = { stroke: smooth, rough, roughEnabled: true }

// Rectangle and polygon selection match Rnote's hitbox-containment semantics:
// touching only part of a stroke is not enough to select it.
const selectionStore = new StrokeStore()
const selectableLine = new ShapeStroke(
  [new LineShape(new Vec2(20, 20), new Vec2(30, 30))],
  { smooth, rough, roughEnabled: false }
)
const selectableId = selectionStore.addStroke(selectableLine)
assert.deepEqual(selectionStore.hitTestAabb(Aabb.new(new Vec2(25, 25), new Vec2(35, 35)), true), [])
assert.deepEqual(selectionStore.hitTestAabb(Aabb.new(new Vec2(15, 15), new Vec2(35, 35)), true), [selectableId])
assert.deepEqual(
  selectionStore.hitTestPolygon([new Vec2(25, 15), new Vec2(35, 15), new Vec2(35, 35), new Vec2(25, 35)]),
  []
)
assert.deepEqual(
  selectionStore.hitTestPolygon([new Vec2(15, 15), new Vec2(35, 15), new Vec2(35, 35), new Vec2(15, 35)]),
  [selectableId]
)

// Native rnote Arrow::to_kurbo is a stem plus an open 13π/16 chevron.
const arrow = new ArrowShape(new Vec2(10, 20), new Vec2(110, 20))
assert.equal(arrow.head, ArrowHeadStyle.Open)
const smoothSvg = arrow.toSVG(smoothStyle)
assert.match(smoothSvg, /<polyline/)
assert.doesNotMatch(smoothSvg, /<polygon/)
const roughSvg = arrow.toSVG(roughStyle)
assert.match(roughSvg, /<path/)
assert.doesNotMatch(roughSvg, /<polygon/)

// All shape variants, including Béziers and arrows, must enter the rough path.
const quad = new QuadBezShape(new Vec2(0, 0), new Vec2(50, 100), new Vec2(100, 0))
assert.match(quad.toSVG(roughStyle), /^<g>/)
assert.notEqual(quad.toSVG(roughStyle), quad.toSVG(smoothStyle))

// Rough Composer bounds are skeleton + half stroke + fixed 20 document units.
const stroke = new ShapeStroke([quad], { smooth, rough, roughEnabled: true })
const geometric = quad.bounds()
const bounds = stroke.bounds()
const expectedMargin = rough.stroke_width * 0.5 + RoughOptions.ROUGH_BOUNDS_MARGIN
assert.ok(bounds.min.x <= geometric.min.x - expectedMargin)
assert.ok(bounds.max.x >= geometric.max.x + expectedMargin)

// Cached selection passes must restore DPR, camera offset and zoom before they
// render document-space geometry/chrome.
const calls: unknown[][] = []
const ctx = {
  setTransform: (...args: unknown[]) => calls.push(['setTransform', ...args]),
  translate: (...args: unknown[]) => calls.push(['translate', ...args]),
  scale: (...args: unknown[]) => calls.push(['scale', ...args])
}
applyDocumentTransform(ctx, { offset: new Vec2(37, -12), zoom: 1.75 }, 2)
assert.deepEqual(calls, [
  ['setTransform', 2, 0, 0, 2, 0, 0],
  ['translate', -37, 12],
  ['scale', 1.75, 1.75]
])

// A drag preview is stored in surface pixels; its selection chrome must move by
// the equivalent document displacement at every zoom level.
assert.deepEqual(selectionPreviewDocOffset(90, -45, 1.5), new Vec2(60, -30))

// Palette rows follow rnote-compose/color.rs: brights, darks, then hue groups.
assert.equal(COLOR_PICKER_SWATCHES.length, 9)
assert.equal(COLOR_PICKER_SWATCHES[0][0].toHex(), '#ffffff')
assert.equal(COLOR_PICKER_SWATCHES[1][4].toHex(), '#000000')
assert.equal(COLOR_PICKER_SWATCHES[2][0].toHex(), '#99c1f1')

console.log('Rendering regression checks passed')

# T-ColorKit

[简体中文](./README.md) · English　|　**[Try it]([./index.html](https://tgiroonel.github.io/T-ColorKit/))**

T-ColorKit is a dependency-free color editor for the web. Choose a solid color, edit multi-stop gradients, or build a palette from a base color. One API returns a CSS `background` value for every mode.

Select **English** in the upper-right corner of the demo. Switching languages keeps the current color and gradient, and the browser remembers your preference when local storage is available. Drag the hue slider or click a gradient stop to recolor the text. [Download index.html](./index.html) and open it offline. On GitHub, use **Download raw file** if you see source code instead of the demo.

| Solid color | Gradient | Palette |
| :---: | :---: | :---: |
| ![Color field, RGB controls, saturation and opacity](./docs/solid.png) | ![Three gradient stops and an angle control](./docs/gradient.png) | ![Triadic harmony and Morandi swatches](./docs/palette.png) |

[Choose a build](#choose-a-build) · [Quick start](#quick-start) · [Controls](#controls) · [API](#api) · [Limitations](#limitations) · [Development](#development)

## Choose a build

Load just one build. Both are minified and include CSS and SVG icons. **Min** means fewer features, not just a smaller file. The language switch is specific to the demo; the standalone library keeps its Simplified Chinese labels and original bundle size.

| Feature | Full | Min |
| --- | :---: | :---: |
| RGB, two-dimensional field, hue, saturation and alpha | ✓ | ✓ |
| Built-in ScrubInput: drag values or double-click to type | ✓ | ✓ |
| HEX entry and copy, black/white/transparent presets, eyedropper | ✓ | ✓ |
| Linear and radial gradients, draggable stops and color popovers | ✓ | ✓ |
| CMYK percentage controls | ✓ | — |
| Radial aspect ratio and rotation, reverse stops, insert in largest gap | ✓ | — |
| Freeform points and lines, high-resolution PNG export | ✓ | — |
| Six harmonies, 72 curated swatches and 216 web-safe colors | ✓ | — |

Measured sizes for 1.0.1, in bytes, with gzip level 9. These figures include ScrubInput but exclude documentation, screenshots and generated images.

| Entry | File | JS | gzip |
| --- | --- | ---: | ---: |
| Full · ESM | [t-colorkit.js](./dist/t-colorkit.js) | 27,716 | 12,064 |
| Min · ESM | [t-colorkit.min.js](./dist/t-colorkit.min.js) | 18,773 | 7,963 |
| Full · global | [t-colorkit.global.js](./dist/t-colorkit.global.js) | 27,818 | 12,101 |
| Min · global | [t-colorkit.min.global.js](./dist/t-colorkit.min.global.js) | 18,878 | 8,019 |

## Quick start

### Plain HTML

Place this markup next to the `dist` directory. You only need the referenced `.global.js` file.

```html
<h1 id="word">T-ColorKit</h1>
<div id="picker" style="max-width:354px"></div>
<script src="./dist/t-colorkit.global.js"></script>
<script>
  const word = document.querySelector('#word')
  const editor = TColorKit.create('#picker', {
    color: '#7052E8',
    onChange({ css }) {
      word.style.background = css
      word.style.backgroundClip = 'text'
      word.style.webkitBackgroundClip = 'text'
      word.style.color = 'transparent'
    }
  })
</script>
```

For Min, use `t-colorkit.min.global.js` and `TColorKitMin.create`. Set `background-clip` **after** assigning the background shorthand, which otherwise resets the clip.

### Vite 5 and TypeScript 5.5

Copy the local tarball into your app directory and run:

```sh
npm install ./t-colorkit-1.0.1.tgz
```

Alternatively, run `npm pack` in the source checkout to create the archive, or install a sibling checkout with `npm install ../T-ColorKit`. Neither method assumes that a public registry version exists.

```ts
import { create, type Editor } from 't-colorkit'
// For Min, change the module specifier to 't-colorkit/min'.

const preview = document.querySelector<HTMLElement>('#preview')!
const editor: Editor = create('#picker', {
  color: '#7052E8',
  onChange({ css }) { preview.style.background = css }
})

editor.setGradient({
  type: 'linear', angle: 124,
  stops: [
    { color: '#493CD1', pos: 0 },
    { color: '#B861ED', pos: 47 },
    { color: '#FFA07D', pos: 100 }
  ]
})
console.log(editor.getValue())
```

Create `#picker` and `#preview` before running this code. Use `moduleResolution: "Bundler"` with TypeScript. Import the built package, not its raw source: the build replaces feature flags and embeds styles.

### Vue 3

```vue
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { create, type Editor } from 't-colorkit/min'

const host = ref<HTMLElement | null>(null)
const background = ref('#7052E8')
let editor: Editor | undefined
onMounted(() => {
  editor = create(host.value!, {
    color: background.value,
    onChange: value => { background.value = value.css }
  })
})
onBeforeUnmount(() => editor?.destroy())
</script>

<template>
  <div ref="host" style="max-width:354px"></div>
  <div :style="{ background, height: '140px' }"></div>
</template>
```

## Controls

### ScrubInput · Drag to adjust

Full and Min include ScrubInput by default. No additional script or configuration is required. Drag the numbers for RGB, saturation, opacity, angle and stop position. The same controls work inside color popovers and for Full's CMYK and radial ratio. The color field, hue slider and gradient strip keep their original behavior.

| Action | Result |
| --- | --- |
| Drag horizontally | Move left to decrease or right to increase, with a live preview. Hold Shift for 10× speed or Alt for 1/10 speed |
| Double-click or double-tap | Select the value and type a replacement. Outside edit mode, numbers are not selectable and show no caret |
| Enter or click outside | Commit and clamp to the valid range. An empty field restores its previous value |
| Escape | Cancel the current input or active drag. In a popover, press Escape again to close it |
| Arrow keys or scroll wheel while focused | Step by 1, or 10 with Shift. Home / End jump to the minimum / maximum |

Upgrading from the separate add-on? Remove its script and the `ScrubInput.create(...)` wrapper. Use `create(...)` or `TColorKit.create(...)` directly as shown above.

### Solid color · 纯色

- Move horizontally in the color field to change saturation and vertically to change brightness. Use the rainbow strip for hue. RGB channels range from 0 to 255; CMYK channels in Full range from 0 to 100%.
- The alpha control reads 0 for transparent and 100 for opaque. The checkerboard is not exported. The eyedropper preserves alpha.
- HEX accepts 3, 4, 6 or 8 digits with or without `#`. `#abc8` expands to `#AABBCC88`, with alpha last. Press Enter or leave the field to commit. Escape discards uncommitted text. Invalid input restores the previous color.
- The copy icon beside HEX copies the selected color. **复制 CSS** copies the complete background value without the property name or semicolon.

### Gradient · 渐变

| Action | Result |
| --- | --- |
| Click empty space on the strip | Insert a stop using premultiplied-alpha interpolation |
| Click a stop or the current swatch | Edit that stop's color, saturation and opacity in a popover |
| Drag a stop or edit its position | Change the percentage without opening the popover; stops can cross |
| Tab, arrow keys, Delete | Focus stops, move by 1%, or delete. At least two stops remain |
| Plus and reverse buttons (Full) | Insert in the largest gap or reverse the gradient |

Popover changes apply immediately. Click **完成**, click outside or press Escape to close it. Closing does not undo applied changes. Linear angles follow CSS: 0° points up and 90° points right. Full displays radial rotation when the aspect ratio differs from 100%.

**Freeform · 自由 (Full):** Click to place a point or drag to draw a line. Click a point to edit its color. Drag a line's starting point to move the path. At least one anchor remains, and each line supports up to 128 sampled vertices. The CSS preview uses a 384 × 192 PNG. Click **PNG** to recompute and download `T-ColorKit.png` at 1536 × 768 without editing handles.

### Palette · 配色 (Full)

Click the rounded base swatch to edit the starting color. The solid and palette tabs share this color without changing gradient stops. Click a suggestion or preset to use it; right-click to copy its HEX value.

| Harmony | HSV hue offsets from the base |
| --- | --- |
| Complementary / analogous | 0°, 180° / 0°, −30°, 30° |
| Triadic / split complementary | 0°, 120°, 240° / 0°, 150°, 210° |
| Rectangular / square | 0°, 60°, 180°, 240° / 0°, 90°, 180°, 270° |

Macaron, Morandi, traditional Chinese colors, digital brands, earth tones and neutral grays each contain 12 swatches. The separate **Web 安全色** set contains all 216 combinations of `00 / 33 / 66 / 99 / CC / FF` per channel. Browsing never changes the active color. Hue shifts may look identical for gray or black; raise saturation or brightness first.

## API

See [index.d.ts](./dist/index.d.ts) for the complete declarations. `create(target, options?)` takes a CSS selector or an `HTMLElement`. It appends a Shadow DOM host without clearing the target. A missing target throws. Recommended width: 320–400px, minimum 294px.

```ts
type Mode = 'solid' | 'linear' | 'radial' | 'free'
interface Value { type: Mode; hex: string; css: string }
interface GradientOptions {
  type: 'linear' | 'radial'
  stops: { color: string; pos: number }[]
  angle?: number
  ratio?: number
}
interface Options {
  color?: string
  gradient?: GradientOptions
  onChange?: (value: Value) => void
}
```

The default `color` is `#7256EC`; the demo specifies `#52C5E8`. Passing `gradient` opens the gradient tab. `onChange` runs after the first render and when output changes, coalescing updates within a frame. `hex` refers to the selected color, while `css` represents the full result. Selecting another stop can change only `hex`.

| Method | Behavior |
| --- | --- |
| `getValue(): Value` | Read the result synchronously without waiting for the callback |
| `setColor(hex): void` | Close the popover and switch to solid without resetting the gradient |
| `setGradient(config): void` | Replace a linear or radial gradient and select the first stop after sorting |
| `destroy(): void` | Close the popover, remove external listeners and this instance, and cancel pending rendering |

Positions range from 0 to 100. Angles range from 0 to 360 and default to 125. Radial ratios range from 10 to 400 and default to 100; Min always uses 100. Values are rounded and clamped. Invalid HEX, nonfinite numbers, unsupported gradient types or fewer than two stops cause an exception.

## Limitations

- Solid and palette modes return `solid`. Linear and standard radial gradients return CSS gradients. An elliptical gradient with a nondefault ratio uses embedded SVG. Freeform uses embedded PNG. Assign `style.background`, not just `backgroundImage` or `backgroundColor`.
- `getValue()` is a rendering result, not an editable project. Save `css` to restore appearance and your own `GradientOptions` to reload a preset. The API cannot reconstruct paths or import gradient strings.
- CMYK is a screen approximation without ICC print profiles. Web-safe colors do not certify accessibility or contrast.
- Modern Chrome or Edge is recommended. The EyeDropper API requires a secure context; unsupported browsers fall back to a native color input. Clipboard access may require permission. Check CSP restrictions on inline styles and `data:` images.

## Development

The source build uses Node.js 18.20+, Vite 5.4.21 and TypeScript 5.5.4. Browser users do not need these tools.

```sh
npm ci
npm run build
npm test
npm pack
```

Tests use your installed Chrome or Edge via playwright-core. Set `CHROME_PATH` for other locations. Edit `docs/demo.template` and rebuild to change the demo. `npm run demo` previews the built page.

**GitHub Pages:** Put the project contents at the repository root. In Settings → Pages, deploy from the root of your branch. Once the site is live, the relative demo link at the top can be replaced by its public URL. GitHub does not run JavaScript inside a README.

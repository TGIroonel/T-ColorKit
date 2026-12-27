# T-ColorKit

简体中文 · [English](./README.en.md)　|　**[快速体验]([./index.html](https://tgiroonel.github.io/T-ColorKit/))**

T-ColorKit 是一个零运行时依赖的网页颜色编辑器。用同一套 API 选择纯色、编辑多色标渐变，或根据基色生成配色方案。返回值可以直接用于 CSS `background`。

体验页右上角可切换 **中文 / English**，无需刷新，不会重置当前颜色或渐变。浏览器允许本地存储时会记住语言偏好。拖动色相条，或切到「渐变」点击色标，看文字如何变化。下载 [index.html](./index.html) 即可离线打开；如果 GitHub 显示源码，请点击 **Download raw file** 后在浏览器里打开。语言切换仅用于体验页，不增加组件脚本体积。

| 纯色 | 渐变 | 配色 |
| :---: | :---: | :---: |
| ![纯色面板：二维色域、RGB、饱和度和透明度](./docs/solid.png) | ![渐变面板：三个独立色标和角度设置](./docs/gradient.png) | ![配色面板：三角配色与莫兰迪色卡](./docs/palette.png) |

[版本选择](#版本选择) · [快速接入](#快速接入) · [操作指南](#操作指南) · [API](#api) · [使用边界](#使用边界) · [开发与部署](#开发与部署)

## 版本选择

两版可独立使用。网页只需要加载其中一个脚本，样式和 SVG 图标已经内嵌。`min` 表示精简功能，**两个版本都经过压缩**。

| 能力 | Full | Min |
| --- | :---: | :---: |
| RGB、二维选色、色相、饱和度、Alpha | ✓ | ✓ |
| ScrubInput 拖拽调值、双击输入 | ✓ | ✓ |
| HEX 输入与复制、黑白透明预设、吸管 | ✓ | ✓ |
| 线性和径向渐变、色标增删与拖动、弹窗调色 | ✓ | ✓ |
| CMYK 百分比输入 | ✓ | — |
| 径向比例与旋转、反向渐变、最大间隔插入 | ✓ | — |
| 自由渐变：布点、绘线、高清 PNG 导出 | ✓ | — |
| 六种配色规则、72 个主题色、216 个 Web 安全色 | ✓ | — |

1.0.1 构建实测（字节，gzip 级别 9），包含 ScrubInput，不含文档、截图和运行时生成的图像：

| 入口          | 文件                                                          |     JS |   gzip |
| ----------- | ----------------------------------------------------------- | -----: | -----: |
| Full · ESM  | [t-colorkit.js](./dist/t-colorkit.js)                       | 27,716 | 12,064 |
| Min · ESM   | [t-colorkit.min.js](./dist/t-colorkit.min.js)               | 18,773 |  7,963 |
| Full · 普通脚本 | [t-colorkit.global.js](./dist/t-colorkit.global.js)         | 27,818 | 12,101 |
| Min · 普通脚本  | [t-colorkit.min.global.js](./dist/t-colorkit.min.global.js) | 18,878 |  8,019 |

## 快速接入

### 普通 HTML

将下面的页面放在 `dist` 文件夹旁边。只需复制一个 `.global.js` 文件即可运行。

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

使用 Min 时，将脚本换成 `t-colorkit.min.global.js`，全局变量换成 `TColorKitMin`。示例中先赋值 `background`，再设置 `background-clip`，以免背景简写重置文字裁切。

### Vite 5 + TypeScript 5.5

假设已将安装包放到应用根目录：

```sh
npm install ./t-colorkit-1.0.1.tgz
```

也可在源码目录运行 `npm pack` 自行生成安装包，或从应用目录运行 `npm install ../T-ColorKit` 安装相邻的源码工程。上述方式不依赖公共 npm 仓库中存在同名包。

```ts
import { create, type Editor } from 't-colorkit'
// Min：将包名替换为 't-colorkit/min'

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

页面需有 `#picker` 和 `#preview` 两个节点。TypeScript 推荐 `moduleResolution: "Bundler"`。不要直接引入未构建的库源码，构建步骤会替换版本常量并内联样式。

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

## 操作指南

### ScrubInput · 拖拽调值

Full 和 Min 默认内置 ScrubInput，无需额外脚本或配置。直接在 RGB、饱和度、透明度、角度或色标位置的数字上左右拖动。Full 的 CMYK、径向比例和调色弹窗也使用相同操作。二维色域、色相条与渐变色带保留原有交互。

| 操作 | 效果 |
| --- | --- |
| 左右拖动数字 | 向左减小、向右增大，实时预览；按住 Shift 加速 10 倍，Alt 降至 1/10 速度 |
| 双击数字 / 触屏轻点两次 | 全选当前数值，直接键入替换。平时数字不可选，不显示输入光标 |
| Enter / 点击外部 | 提交输入，自动限制到允许范围；空值恢复原数值 |
| Esc | 取消当前输入或正在进行的拖动；在弹窗内先取消数值编辑，再按一次关闭弹窗 |
| 聚焦后按方向键或滚动滚轮 | 每次增减 1，按住 Shift 增减 10；Home / End 跳到最小值 / 最大值 |

从旧版独立插件升级时，请移除插件脚本及 `ScrubInput.create(...)` 包装，直接调用上文示例中的 `create(...)` 或 `TColorKit.create(...)`。

### 纯色

- 二维色域横向控制饱和度，纵向控制明度。彩虹条改变色相。RGB 范围为 0–255，Full 的 CMYK 为 0–100%。
- 「透明度」显示 Alpha 百分比：0 全透明，100 完全不透明。棋盘格仅是预览底纹。吸管保留当前 Alpha。
- HEX 支持带或不带 `#` 的 3、4、6、8 位格式。例如 `#abc8` 表示 `#AABBCC88`，末尾两位是 Alpha。按 Enter 或失焦提交，Esc 丢弃未提交文本。无效输入恢复原色。
- HEX 旁的复制按钮只复制当前颜色；「复制 CSS」复制完整背景值，不含属性名和分号。

### 渐变

| 操作 | 结果 |
| --- | --- |
| 单击色带空白处 | 在当前位置插入色标，颜色按预乘 Alpha 插值 |
| 单击色标或当前颜色块 | 打开单色弹窗，独立编辑该标的颜色、饱和度和透明度 |
| 拖动色标或输入位置 | 修改百分比位置；允许越过其他色标，拖动不弹窗 |
| Tab、方向键、Delete | 聚焦色标、左右移动 1%、删除。至少保留两个色标 |
| 加号、双箭头（Full） | 在最大空隙插入色标、反转渐变 |

弹窗中的改变即时生效。点击「完成」、点击外部或按 Esc 收起，不回滚已应用的修改。线性角度采用 CSS 约定：0° 向上，90° 向右。Full 径向渐变的比例不为 100% 时可以旋转椭圆。

**自由渐变（Full）**：点工具单击画布添加锚点，线工具按住拖动绘线。单击圆点调色，拖动线头移动整条线。至少保留一个锚点，每条线最多 128 个采样节点。预览使用 384 × 192 PNG；点击 PNG 按 1536 × 768 重新计算并下载 `T-ColorKit.png`，不含编辑标记。

### 配色（Full）

点击圆角基色块调色，建议色实时更新。「配色」与「纯色」共享基色，不覆盖渐变色标。单击色卡设为基色，右键复制色值。

| 规则 | 相对基色的 HSV 色相偏移 |
| --- | --- |
| 互补 / 类似 | 0°、180° / 0°、−30°、30° |
| 三角 / 分割互补 | 0°、120°、240° / 0°、150°、210° |
| 矩形 / 正方形 | 0°、60°、180°、240° / 0°、90°、180°、270° |

马卡龙、莫兰迪、中国传统色、互联网、自然大地、中性灰各有 12 色。「Web 安全色」单独提供 216 色，每通道取 `00 / 33 / 66 / 99 / CC / FF`。浏览色卡不会改变当前颜色。灰色或黑色的色相旋转可能看不出差异，请先增加饱和度或明度。

## API

完整声明见 [index.d.ts](./dist/index.d.ts)。`create(target, options?)` 接受 CSS 选择器或 `HTMLElement`，向目标追加独立的 Shadow DOM 宿主。目标不存在时抛错。建议宽度 320–400px，最低 294px。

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

`color` 默认 `#7256EC`，体验页指定 `#52C5E8`。提供 `gradient` 时从渐变开始。首次渲染及有效输出变化时调用 `onChange`，同帧连续输入合并通知。`hex` 是所选颜色，`css` 是整个结果；切换色标时 `hex` 可能独自变化。

| 方法 | 说明 |
| --- | --- |
| `getValue(): Value` | 同步读取结果，不必等待回调 |
| `setColor(hex): void` | 关闭弹窗并切到纯色，保留渐变状态 |
| `setGradient(config): void` | 替换线性或径向渐变，按位置排序后选中首个色标 |
| `destroy(): void` | 关闭弹窗、移除外部监听和当前实例，取消待执行渲染 |

`pos` 取 0–100，`angle` 取 0–360，默认 125。`ratio` 取 10–400，默认 100，Min 固定 100。数值取整并限制范围。无效 HEX、非有限数、错误的渐变类型或少于两个色标会抛错。

## 使用边界

- 纯色与配色返回 `solid`。线性、默认径向分别返回 CSS 渐变；旋转椭圆使用内嵌 SVG，自由渐变使用内嵌 PNG。请赋给 `style.background`，不要统一赋给 `backgroundImage` 或 `backgroundColor`。
- `getValue()` 不是工程文件。保存 `css` 能恢复外观，不能还原可编辑路径。需要复用配置时，请另存传入的 `GradientOptions`。当前不支持从 CSS 字符串导入渐变。
- CMYK 是屏幕近似换算，不含印刷 ICC 校色。Web 安全色不是无障碍对比度认证。
- 推荐现代 Chrome 或 Edge。屏幕吸管依赖安全上下文和 EyeDropper API，不支持时退回系统颜色框。剪贴板可能需要授权。严格 CSP 环境请检查内联样式与 `data:` 图片策略。

## 开发与部署

源码工程使用 Node.js 18.20+、Vite 5.4.21、TypeScript 5.5.4。构建后的浏览器脚本不需要安装这些工具。

```sh
npm ci
npm run build
npm test
npm pack
```

自动化检查通过 playwright-core 使用本机 Chrome 或 Edge，非标准位置可设置 `CHROME_PATH`。修改体验布局请编辑 `docs/demo.template`，然后重新构建。`npm run demo` 可预览构建结果。

**GitHub Pages**：将工程内容放在仓库根目录，在 Settings → Pages 选择从分支根目录发布。站点生成后，可将文档顶部的相对体验链接替换为实际站点地址。GitHub README 本身不会执行 JavaScript。

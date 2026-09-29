# Container

This component is used for wrap content inside with styled background-color, border, padding and etc.

- [Usage](#usage)
- [Loading state](#loading-state)
  - [Colors](#colors)
- [Props](#props)

## Usage

```html
<UiContainer>
  <!-- content goes here -->
</UiContainer>
```

## Loading state

`isLoading` paints a moving gradient outline along the container contour and a
soft outer glow of the same colors:

```html
<UiContainer :is-loading="isCreating" :gradient-type="1">
  <!-- content goes here -->
</UiContainer>
```

- the outline is drawn by a pseudo-element and the glow by `box-shadow` on top
  of the container, so the container size never changes and the layout does not
  shift
- the gradient rotates around the contour (disabled for users with
  `prefers-reduced-motion: reduce`)
- the state is exposed to assistive techs via `aria-busy`

### Colors

`gradientType` picks the color pair of the outline — each number mixes two
project palette colors that sit far apart in the spectrum, so they stay
distinguishable from each other. When `gradientType` is not passed, a random
variant is picked on the client:

| Type | Colors |
| --- | --- |
| `0` | azure and violet |
| `1` | cyan and red |
| `2` | lime and vermilion |
| `3` | yellow and blue |
| `4` | green and orange |
| `5` | indigo and magenta |
| `6` | green and violet |
| `7` | cyan and orange |
| `8` | azure and magenta |
| `9` | amber and indigo |
| `10` | red and azure |
| `11` | yellow and violet |

## Props

Read about props in [Container component](./index.vue)

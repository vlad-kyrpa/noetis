# Component reference

`myralios-ui` is a React 19 component library. Load the library stylesheet once before your app
styles, then import components and enums from the package:

```tsx
import 'myralios-ui/styles.css';
import { Button, ButtonVariant, Space, Stack } from 'myralios-ui';
```

Every component that wraps a native element accepts that element's usual React props unless noted
otherwise. For example, `Button` accepts `onClick`, `disabled`, `name`, and `type`; `Input` accepts
`value`, `onChange`, `placeholder`, and other input attributes.

## Shared options

| Option                                                                                  | Values                                                                                    | Used by                               |
| --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------- |
| `size`                                                                                  | `Size.Sm`, `Size.Md`, `Size.Lg`                                                           | Controls, Badge, Icon, Spinner, Modal |
| `tone`                                                                                  | `Tone.Neutral`, `Primary`, `Info`, `Success`, `Warning`, `Danger`                         | Alert, Badge                          |
| text `tone`                                                                             | `TextTone.Default`, `Muted`, `Primary`, `Info`, `Success`, `Warning`, `Danger`, `Inherit` | Text, Heading, Link, Icon             |
| `gap`, `p`, `px`, `py`, `pt`, `pr`, `pb`, `pl`, `m`, `mx`, `my`, `mt`, `mr`, `mb`, `ml` | `Space.S0`–`Space.S12`                                                                    | Layout primitives                     |
| `align`                                                                                 | `Align.Start`, `Center`, `End`, `Stretch`, `Baseline`                                     | Stack, Inline                         |
| `justify`                                                                               | `Justify.Start`, `Center`, `End`, `Between`                                               | Stack, Inline                         |
| `orientation`                                                                           | `Axis.Horizontal`, `Axis.Vertical`                                                        | Divider, Gap, Radio.Group             |

`Box`, `Container`, `Grid`, `Inline`, `Stack`, `Text`, and `Link` are polymorphic: use `as` to
choose their element or a router component. Their own props take precedence over native props.

## Layout

### Box

Generic padded, margined wrapper; renders `div` by default.

| Prop          | Options / default                                 |
| ------------- | ------------------------------------------------- |
| `as`          | Element or component; default `div`               |
| spacing props | Shared `Space` props above                        |
| `surface`     | `BoxSurface.None` (default), `Base`, `Muted`      |
| `bordered`    | `boolean`, default `false`                        |
| `radius`      | `Radius.None` (default), `Sm`, `Md`, `Lg`, `Full` |

```tsx
<Box surface={BoxSurface.Muted} bordered p={Space.S4}>
  Panel
</Box>
```

### Container

Centers content and limits its width. It adds `px={Space.S4}` by default.

| Prop          | Options / default                                               |
| ------------- | --------------------------------------------------------------- |
| `as`          | Element or component; default `div`                             |
| spacing props | Shared `Space` props above; explicit `px` overrides the default |
| `size`        | `ContainerSize.Sm`, `Md`, `Lg` (default), `Full`                |

```tsx
<Container size={ContainerSize.Md}>
  <main>Content</main>
</Container>
```

### Stack

Vertical flex layout. Children stretch horizontally by default.

| Prop          | Options / default                   |
| ------------- | ----------------------------------- |
| `as`          | Element or component; default `div` |
| spacing props | Shared `Space` props above          |
| `gap`         | `Space`, default `Space.S4`         |
| `align`       | `Align`, default `Align.Stretch`    |
| `justify`     | `Justify`, default `Justify.Start`  |

```tsx
<Stack gap={Space.S3}>
  <Heading.H2>Title</Heading.H2>
  <Text>Copy</Text>
</Stack>
```

### Inline

Horizontal flex layout that wraps by default.

| Prop          | Options / default                   |
| ------------- | ----------------------------------- |
| `as`          | Element or component; default `div` |
| spacing props | Shared `Space` props above          |
| `gap`         | `Space`, default `Space.S4`         |
| `align`       | `Align`, default `Align.Center`     |
| `justify`     | `Justify`, default `Justify.Start`  |
| `wrap`        | `boolean`, default `true`           |

```tsx
<Inline gap={Space.S2}>
  <Badge>New</Badge>
  <Text>Release notes</Text>
</Inline>
```

### Grid

Responsive CSS grid. Use either a fixed column count or a minimum column width.

| Prop             | Options / default                                            |
| ---------------- | ------------------------------------------------------------ |
| `as`             | Element or component; default `div`                          |
| spacing props    | Shared `Space` props above                                   |
| `gap`            | `Space`, default `Space.S4`                                  |
| `columns`        | Fixed positive number of equal columns                       |
| `minColumnWidth` | CSS length, default `'16rem'`; ignored when `columns` is set |

```tsx
<Grid minColumnWidth="18rem" gap={Space.S4}>
  {cards}
</Grid>
```

### Gap and Divider

`Gap` is one-off empty space; prefer layout `gap` for regular groups. `Divider` fills the available
space in its axis.

| Component | Props                                                                                  |
| --------- | -------------------------------------------------------------------------------------- |
| `Gap`     | required `size: Space`; `orientation`: `Axis.Vertical` (default) or `Horizontal`       |
| `Divider` | `orientation`: `Axis.Horizontal` (default) or `Vertical`; `space: Space`, default `S0` |

```tsx
<Stack>
  <Text>Above</Text>
  <Divider space={Space.S2} />
  <Text>Below</Text>
</Stack>
```

## Typography

### Text

Body text, rendered as a `p` by default.

| Prop       | Options / default                                          |
| ---------- | ---------------------------------------------------------- |
| `as`       | Element or component; default `p`                          |
| `size`     | `TextSize.Xs`, `Sm`, `Md`, `Lg`, `Xl`, `Xl2`, `Xl3`, `Xl4` |
| `weight`   | `FontWeight.Regular`, `Medium`, `Semibold`, `Bold`         |
| `tone`     | `TextTone`; unset inherits                                 |
| `align`    | `TextAlign.Start`, `Center`, `End`                         |
| `truncate` | Single-line ellipsis, default `false`                      |
| `lines`    | Number of clamped lines; ignored when `truncate` is true   |

```tsx
<Text as="span" tone={TextTone.Muted} lines={2}>
  Secondary detail
</Text>
```

### Heading

Semantic heading with independent visual sizing. `Heading.H1` through `Heading.H6` are fixed-level
shortcuts.

| Prop                              | Options / default                                                 |
| --------------------------------- | ----------------------------------------------------------------- |
| `level`                           | `HeadingLevel.H1`–`H6`; default `H2`                              |
| `size`, `weight`, `tone`, `align` | Text options; default size follows the level and weight is `Bold` |

```tsx
<Heading.H1 size={TextSize.Xl4}>Dashboard</Heading.H1>
```

### Link

Styled anchor with a primary tone by default; it can render a router link via `as`.

| Prop                              | Options / default                                   |
| --------------------------------- | --------------------------------------------------- |
| `as`                              | Element or component; default `a`                   |
| `size`, `weight`, `tone`, `align` | Text options; `tone` defaults to `TextTone.Primary` |
| `underline`                       | `LinkUnderline.Always`, `Hover` (default), `None`   |
| `external`                        | Opens a new tab with safe `rel`; default `false`    |

```tsx
<Link href="https://example.com" external underline={LinkUnderline.Always}>
  Docs
</Link>
```

## Actions and inputs

### Button and IconButton

`Button` defaults to `type="button"`, and blocks clicks while `loading`. `IconButton` shares its
visual options, requires an accessible `label`, and shows it as a tooltip.

| Component    | Library props                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Button`     | `variant`: `ButtonVariant.Primary` (default), `Secondary`, `Ghost`, `Danger`; `size`: `Size.Md` default; `leading`, `trailing`; `fullWidth`; `loading` |
| `IconButton` | all applicable Button props; required `icon`; required `label`; excludes `children`, `leading`, `trailing`, and `fullWidth`                            |

```tsx
<Button variant={ButtonVariant.Primary} leading={<Icon name={IconName.Plus} />}>Create</Button>
<IconButton icon={<Icon name={IconName.Settings} />} label="Settings" />
```

### Field

Adds a label, hint, error, and accessible wiring to one supported control. The child receives its
generated `id`, `required`, `disabled`, `invalid`, and `aria-describedby` unless it supplies its own.

| Prop                   | Options / default                                       |
| ---------------------- | ------------------------------------------------------- |
| `label`                | required visible label content                          |
| `children`             | required form control                                   |
| `hint`, `error`        | helper/error content; `error` makes the control invalid |
| `id`                   | optional control id; generated when omitted             |
| `required`, `disabled` | `boolean`, default `false`                              |

```tsx
<Field label="Email" error={emailError}>
  <Input type="email" />
</Field>
```

### Input, Textarea, and Select

All pick up `id`, `required`, `disabled`, and invalid state from a surrounding `Field`. Their
`size` defaults to `Size.Md`; `className` is applied to the visual outer wrapper for Input and
Select, and to the textarea itself for Textarea.

| Component  | Library props                                                                    |
| ---------- | -------------------------------------------------------------------------------- |
| `Input`    | `size`; `invalid`; `leading`, `trailing` content                                 |
| `Textarea` | `size`; `invalid`; `autoResize` (default `false`); native `rows` defaults to `3` |
| `Select`   | `size`; `invalid`; `placeholder` (shown for uncontrolled selects or `value=""`)  |

```tsx
<Input leading={<Icon name={IconName.Search} />} placeholder="Search" />
<Textarea autoResize placeholder="Notes" />
<Select placeholder="Choose status"><option value="open">Open</option></Select>
```

### Checkbox and Switch

Both are native checkbox inputs with optional `label` and `description`. Use `Switch` only for an
immediate on/off setting; it adds `role="switch"`. Checkbox can also receive `invalid`.

| Component  | Library props                     |
| ---------- | --------------------------------- |
| `Checkbox` | `label`, `description`, `invalid` |
| `Switch`   | `label`, `description`            |

```tsx
<Checkbox label="Send me updates" description="About once a month" />
<Switch label="Enable notifications" defaultChecked />
```

### Radio

Compound radio group. It supports controlled (`value` + `onValueChange`) and uncontrolled
(`defaultValue`) selection. `Radio.Item` must be nested inside `Radio` or `Radio.Group`.

| Part                    | Library props                                                                                                                                                  |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Radio` / `Radio.Group` | `name` (generated if omitted), `value`, `defaultValue`, `onValueChange`, `orientation` (`Vertical` default), `gap` (`Space.S2` default), `disabled`, `invalid` |
| `Radio.Item`            | required `value`; optional `label`, `description`, `disabled`                                                                                                  |

```tsx
<Radio defaultValue="monthly" onValueChange={setPlan}>
  <Radio.Item value="monthly" label="Monthly" />
  <Radio.Item value="yearly" label="Yearly" />
</Radio>
```

## Data display and feedback

### Badge

Small status label rendered as a `span`.

| Prop      | Options / default                                 |
| --------- | ------------------------------------------------- |
| `tone`    | `Tone.Neutral` default, or other semantic tones   |
| `variant` | `BadgeVariant.Subtle` default, `Solid`, `Outline` |
| `size`    | `Size.Md` default, `Sm`, `Lg`                     |

```tsx
<Badge tone={Tone.Success} variant={BadgeVariant.Solid}>
  Paid
</Badge>
```

### List

Vertical `ul` / `ol` composed from `List.Item` rows.

| Part        | Library props                                                                  |
| ----------- | ------------------------------------------------------------------------------ |
| `List`      | `ordered` renders `ol`; `divided` draws separators; `gap: Space`, default `S0` |
| `List.Item` | `leading` and `trailing` slots                                                 |

```tsx
<List divided>
  <List.Item leading={<Icon name={IconName.Mail} />}>Inbox</List.Item>
</List>
```

### Icon

Consistent icon size and optional color. A named icon comes from the active icon registry; without
`name`, pass a `currentColor` SVG as children. It is decorative unless `label` is supplied.

| Prop    | Options / default                                                                                                  |
| ------- | ------------------------------------------------------------------------------------------------------------------ |
| `name`  | `IconName`: ArrowRight, CheckCircle, Check, ChevronDown, Close, Info, Mail, Plus, Search, Settings, Trash, Warning |
| `size`  | `Size.Md` default, `Sm`, `Lg`                                                                                      |
| `tone`  | `TextTone`; unset inherits text color                                                                              |
| `label` | accessible name; omitted means decorative                                                                          |

```tsx
<Icon name={IconName.Info} tone={TextTone.Info} label="More information" />
```

### IconProvider

Replaces named registry icons for a subtree, including icons drawn internally by `Alert` and
`Select`. Its required `icons` prop is a `Partial<IconRegistry>` keyed by `IconName`; `children` is
optional. Each replacement can be an `IconDefinition` or an SVG-rendering React component. Providers
can be nested.

```tsx
<IconProvider icons={{ [IconName.Search]: SearchIcon }}>
  <Search />
</IconProvider>
```

### Alert

Inline status message. Warning and danger alerts use `role="alert"`; other tones use
`role="status"`.

| Prop                | Options / default                              |
| ------------------- | ---------------------------------------------- |
| `tone`              | `Tone.Info` default and other semantic tones   |
| `title`, `children` | heading and body content                       |
| `icon`, `action`    | content before and after the message           |
| `onDismiss`         | shows a close button and receives its callback |
| `dismissLabel`      | close button label; default `Dismiss`          |

```tsx
<Alert tone={Tone.Warning} title="Unsaved changes" onDismiss={clearAlert}>
  Save before leaving.
</Alert>
```

### Spinner and Skeleton

Loading placeholders. `Spinner` announces its label; `Skeleton` is hidden from screen readers.

| Component  | Library props                                                                                                             |
| ---------- | ------------------------------------------------------------------------------------------------------------------------- |
| `Spinner`  | `size`: `Size.Md` default; `label`: `'Loading'` default; `className`                                                      |
| `Skeleton` | `shape`: `SkeletonShape.Rect` default, `Text`, `Circle`; `width`, `height`; `lines` (Text only, default `1`); `className` |

```tsx
<Spinner label="Saving" />
<Skeleton shape={SkeletonShape.Text} lines={3} />
```

## Overlay

### Modal

Controlled native-dialog modal. It traps focus and returns it on close. Compose it from
`Modal.Header`, `Modal.Body`, and `Modal.Footer`; use `aria-label` when omitting the header.

| Part                          | Library props                                                                                             |
| ----------------------------- | --------------------------------------------------------------------------------------------------------- |
| `Modal`                       | required `open`, `onClose`; `size`: `Size.Md` default; `closeOnBackdrop`: `true`; `closeLabel`: `'Close'` |
| `Modal.Header`                | `description`; `hideClose`: `false`                                                                       |
| `Modal.Body` / `Modal.Footer` | native `div` props                                                                                        |

```tsx
<Modal open={open} onClose={() => setOpen(false)}>
  <Modal.Header description="This cannot be undone">Delete project</Modal.Header>
  <Modal.Body>All records will be removed.</Modal.Body>
  <Modal.Footer>
    <Button variant={ButtonVariant.Danger}>Delete</Button>
  </Modal.Footer>
</Modal>
```

Use `data-autofocus` on a child to choose the initial focus target. Modal content stays mounted
while closed, preserving form state.

## Tokens and size system

All visual tokens live in [`src/styles/tokens.css`](../src/styles/tokens.css). Override them in
application CSS after importing `myralios-ui/styles.css`. Dark mode is the default; set
`<html data-theme="light">` or `<html data-theme="dark">` to force a theme.

### Spacing

The spacing system is a 4px scale. Use `Space.S0`–`Space.S12` in component props rather than raw
lengths. Numeric values are valid too (`gap={4}` is `Space.S4`).

| Token        | Value | Token        | Value |
| ------------ | ----: | ------------ | ----: |
| `--space-0`  |     0 | `--space-1`  |   4px |
| `--space-2`  |   8px | `--space-3`  |  12px |
| `--space-4`  |  16px | `--space-5`  |  20px |
| `--space-6`  |  24px | `--space-7`  |  32px |
| `--space-8`  |  40px | `--space-9`  |  48px |
| `--space-10` |  64px | `--space-11` |  80px |
| `--space-12` |  96px |              |       |

Specific spacing wins over general spacing: side (`pt`) > axis (`py`) > all sides (`p`). The same
order applies to margins.

### Controls, icons, and responsive widths

`Size` is the shared compact size scale; controls and icons deliberately use separate tokens.

| `Size` |              Control height |              Icon size |
| ------ | --------------------------: | ---------------------: |
| `Sm`   | `--control-height-sm`: 32px | `--icon-size-sm`: 16px |
| `Md`   | `--control-height-md`: 40px | `--icon-size-md`: 20px |
| `Lg`   | `--control-height-lg`: 44px | `--icon-size-lg`: 24px |

Container widths are `--container-sm` (640px), `--container-md` (960px), and `--container-lg`
(1200px). Modal widths are `--modal-width-sm` (400px), `--modal-width-md` (560px), and
`--modal-width-lg` (800px).

### Typography, color, and shape

- Type tokens run from `--text-xs` (12px) to `--text-4xl` (40px); use `TextSize` with text-like
  components.
- Weight tokens are regular (400), medium (500), semibold (600), and bold (700); use `FontWeight`.
- Semantic color tokens include `--color-primary`, `--color-info`, `--color-success`,
  `--color-warning`, and `--color-danger`, each with a `-subtle` background counterpart.
- The default `--font-mono` is Sometype Mono with sensible monospace fallbacks. Load the font in the
  host app as described in the README.
- Shape is intentionally almost square: all radius tokens are 2px apart from `--radius-none`.

The `--signal` and `--signal-hover` tokens are the fastest way to retheme primary actions, links,
focus, and selection. The source token file lists the full supported token surface, including grid,
motion, border, backdrop, and shadow tokens.

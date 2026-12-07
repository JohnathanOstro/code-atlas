# Design System

Create a clean, dark, precise desktop interface inspired by macOS applications. Avoid a crowded IDE appearance, strong gradients, excessive glass effects, heavy shadows, and prominent animations.

Use the Graphite Blue palette:

```css
/* Dark mode */
--bg: #111318;
--surface: #191D24;
--elevated: #222833;
--border: #303846;
--primary: #5EA8FF;
--text: #F3F6FA;
--muted-text: #A8B1C1;

/* Light mode */
--bg: #F5F7FA;
--surface: #FFFFFF;
--elevated: #F0F3F7;
--border: #D7DEE8;
--primary: #2778D9;
--text: #1D2939;
--muted-text: #667085;

/* Semantic colors */
--success-bg: #22C55E;
--success-text: #1E293B;
--success-border: #15803C;
--warning-bg: #FACC15;
--warning-text: #1A1A1A;
--warning-border: #BA4E00;
--danger-bg: #DC2626;
--danger-text: #FFFBEB;
--danger-border: #B91C1C;
--blocked-bg: #072A6C;
--blocked-text: #F4F7FB;
--blocked-border: #1C4996;
--overdue-bg: #EA5800;
--overdue-text: #1C1917;
--overdue-border: #C2410C;
--info-bg: #5EA8FF;
--info-text: #000000;
--info-border: #2778D9;
--disabled-bg: #27272A;
--disabled-text: #A8B1C1;
--disabled-border: #52525B;

Use CSS variables in components. Dark mode is the default. Provide a complete light theme. In light mode, Primary buttons use background #2778D9, white text, border #1F65B9, hover #3C88E7, and active #1F66BC. In dark mode, use #5EA8FF, text #07111F, border #8FC5FF, hover #7DB8FF, and active #3D8BEA.
Typography
- Hebrew: Heebo.
- English: Inter.
- Code, commands, URLs, IDs, and JSON: JetBrains Mono, always LTR.
- Do not load fonts from Google Fonts or other network sources at runtime. Use bundled local fonts or suitable fallbacks.
- Base: 14px / 1.5.
- H1: 24px / 30px.
- H2: 18px / 24px.
- H3: 15px / 20px.
- Small text and labels: 12px / 16px.
- Code: 13px / 20px.
Dimensions
- Small button: 30px high.
- Regular button and inputs: 36px high.
- Primary button: 40px high.
- Spacing scale: 4, 8, 12, 16, 24, 32, 48px.
- Expanded project sidebar: 264px.
- Collapsed project sidebar: 56px.
- Header: 64px high.
- Project sidebar row: 44px high.
- Page padding: 24px.
- Card padding: 16px.
- Cards and dialogs: 20px radius.
- Buttons and inputs: 8px radius.
- Action icons: 18px.
- Project icons: 28px.
Components
Use blue filled Primary buttons only for the main action in an area. Secondary buttons use the surface color and border. Ghost buttons have no default background or border and gain a subtle background on hover. Destructive buttons appear only for confirmed destructive actions. Disabled controls must be visibly and accessibly disabled.

Cards use the elevated surface, subtle border, and 20px radius. Hover states are restrained. Task cards also show a text priority label; never rely on color alone.

Sidebars place active markers with logical CSS properties such as border-inline-start, so they align correctly in RTL and LTR. Tabs use a thin blue underline for the active tab.

Inputs and selects use a subtle border and a clear blue keyboard focus ring. Validation errors use the danger color and a short message below the field.

Use a side panel for task details where possible. Modals use the surface color, subtle border, and a translucent backdrop. Trap focus inside an open modal, restore focus when it closes, and support Escape to close. Toasts must not cover important controls and may offer Undo where appropriate.

Use compact status chips. Blocked chips include a lock icon. Progress bars are thin, with a blue fill and a readable percentage. Empty states use a small line icon, short message, and one action. Use subtle skeletons for loading.

Provide default, hover, focus, active, disabled, and error states where applicable. Maintain accessible contrast and complete keyboard operation. Respect prefers-reduced-motion; remove movement and make transitions nearly instant when enabled.```
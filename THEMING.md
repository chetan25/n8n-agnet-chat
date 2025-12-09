# Theming System Documentation

This app uses CSS variables for comprehensive light and dark mode theming.

## Architecture

### CSS Variables (`src/app/globals.css`)

All colors are defined as CSS variables in RGB format (without the `rgb()` wrapper) to support opacity:

- **Background & Foreground**: `--color-background`, `--color-foreground`
- **Card**: `--color-card`, `--color-card-foreground`
- **Borders & Inputs**: `--color-border`, `--color-input`, `--color-input-foreground`
- **Primary Colors**: `--color-primary`, `--color-primary-foreground`, `--color-primary-hover`
- **Secondary/Muted/Accent**: For subtle UI elements
- **Destructive/Error/Success**: For feedback states
- **Ring**: For focus indicators

### Tailwind Configuration (`tailwind.config.js`)

Tailwind is configured to use CSS variables with the `darkMode: "class"` strategy. Colors are mapped to CSS variables using the `/ <alpha-value>` syntax for opacity support.

### Theme Store (`src/store/themeStore.ts`)

Zustand store that manages theme state:
- Stores theme preference in localStorage
- Applies theme class to `<html>` element
- Supports "light" and "dark" modes
- Automatically detects system preference on first load

### Theme Provider (`src/components/theme/ThemeProvider.tsx`)

React component that:
- Wraps the app in the root layout
- Ensures theme is applied on mount
- Reacts to theme changes from the store

### Theme Toggle (`src/components/theme/ThemeToggle.tsx`)

Button component that:
- Shows sun/moon icon based on current theme
- Toggles between light and dark modes
- Located in the chat interface header

## Usage

### Using Theme Colors in Components

Instead of hardcoded colors, use CSS variable-based Tailwind classes:

```tsx
// ❌ Bad - hardcoded colors
<div className="bg-gray-50 text-gray-900">

// ✅ Good - CSS variable-based
<div className="bg-background text-foreground">
```

### Available Color Classes

- `bg-background` / `text-foreground` - Main background and text
- `bg-card` / `text-card-foreground` - Card backgrounds
- `bg-primary` / `text-primary-foreground` - Primary actions
- `bg-muted` / `text-muted-foreground` - Subtle elements
- `bg-error` / `text-error-foreground` - Error states
- `border-border` - Borders
- `ring-ring` - Focus rings

### Programmatic Theme Access

```tsx
import { useThemeStore } from "@/store/themeStore";

function MyComponent() {
  const { theme, setTheme, toggleTheme } = useThemeStore();
  
  return (
    <button onClick={toggleTheme}>
      Current theme: {theme}
    </button>
  );
}
```

## Adding New Colors

1. Add CSS variable to `globals.css` in both `:root` and `.dark`:
```css
:root {
  --color-new-color: 255 255 255;
}
.dark {
  --color-new-color: 0 0 0;
}
```

2. Add to Tailwind config:
```js
colors: {
  newColor: "rgb(var(--color-new-color) / <alpha-value>)",
}
```

3. Use in components:
```tsx
<div className="bg-newColor">
```

## Theme Persistence

Theme preference is automatically saved to localStorage and restored on page load. The theme persists across browser sessions.


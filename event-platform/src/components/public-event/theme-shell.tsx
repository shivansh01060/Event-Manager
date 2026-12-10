import { FONT_CLASSNAMES } from "@/lib/fonts";
import { FONT_STACKS, readableTextColor } from "@/lib/theme";
import type { Theme } from "@/lib/validations/landing";

// Applies an organizer's colours and font to everything inside it (CSS variables).
// Shared by the event page and the confirmation page so both always look the same.
export function ThemeShell({ theme, children }: { theme: Theme; children: React.ReactNode }) {
  const style = {
    "--ev-primary": theme.primary,
    "--ev-on-primary": readableTextColor(theme.primary),
    "--ev-text": theme.text,
    background: theme.background,
    color: theme.text,
    fontFamily: FONT_STACKS[theme.font],
  } as React.CSSProperties;

  return (
    <div className={`${FONT_CLASSNAMES} min-h-screen`} style={style}>
      {children}
    </div>
  );
}

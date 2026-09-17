/** Merender latar animasi halaman autentikasi sesuai tema aplikasi yang sedang aktif. */
import { useThemeStore } from "@/store/theme-store";

export function HtmlBackground() {
  const { theme } = useThemeStore();

  return (
    <iframe
      src={`/background/glow-${theme}.html`}
      aria-hidden="true"
      tabIndex={-1}
      title="Animated glow background"
      className="pointer-events-none absolute inset-0 z-0 h-full w-full border-0"
    />
  );
}

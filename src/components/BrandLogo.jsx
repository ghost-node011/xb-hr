import { cn } from "../lib/cn";

/**
 * The Xpand Bharat logo in both themes. The artwork is navy on transparent,
 * which disappears on dark surfaces, so a light-on-dark copy sits alongside
 * it and index.css shows whichever matches the active theme.
 */
export function BrandLogo({ variant = "mark", alt = "", className }) {
  const file = variant === "full" ? "logo-full" : "logo-mark";
  return (
    <>
      <img src={`/${file}.png`} alt={alt} className={cn("logo-on-light", className)} />
      <img src={`/${file}-dark.png`} alt={alt} className={cn("logo-on-dark", className)} />
    </>
  );
}

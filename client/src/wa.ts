// Apertura di WhatsApp: su Android si può forzare WhatsApp Business (la scelta resta su questo telefono).
export type WaMode = "business" | "auto";
const KEY = "wa-app";

export const isAndroid = () => typeof navigator !== "undefined" && /android/i.test(navigator.userAgent);

export function getWaMode(): WaMode {
  try { return localStorage.getItem(KEY) === "auto" ? "auto" : "business"; } catch { return "business"; }
}
export function setWaMode(m: WaMode) {
  try { localStorage.setItem(KEY, m); } catch { /* ignora */ }
}

/** Attributi del link "Apri WhatsApp": su Android con modalità Business usa l'app com.whatsapp.w4b, con ripiego sul link normale. */
export function waLink(url: string, mode: WaMode): { href: string; target?: string; rel?: string } {
  if (mode === "business" && isAndroid()) {
    try {
      const u = new URL(url);
      const phone = u.pathname.replace(/^\//, "");
      const text = u.searchParams.get("text") ?? "";
      const href = `intent://send?phone=${phone}&text=${encodeURIComponent(text)}#Intent;scheme=whatsapp;package=com.whatsapp.w4b;S.browser_fallback_url=${encodeURIComponent(url)};end`;
      return { href };
    } catch { /* ripiego sotto */ }
  }
  return { href: url, target: "_blank", rel: "noopener" };
}

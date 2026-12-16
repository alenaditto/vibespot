export function eventLink(eventId: string): string {
  const url = new URL(window.location.href);
  url.hash = `event=${eventId}`;
  return url.toString();
}

export function eventIdFromHash(hash: string): string | null {
  const match = hash.match(/^#event=([a-z0-9-]+)$/i);
  return match?.[1] ?? null;
}

/** Hash links survive a static GitHub Pages host. Example: `#u=alena`. */
export function posterLink(userId: string): string {
  const url = new URL(window.location.href);
  url.hash = `u=${userId}`;
  return url.toString();
}

export function userIdFromHash(hash: string): string | null {
  const match = hash.match(/^#u=([a-z0-9-]+)$/i);
  return match?.[1] ?? null;
}

export async function copyText(value: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(value);
  } catch {
    const input = document.createElement("textarea");
    input.value = value;
    input.setAttribute("readonly", "true");
    input.style.position = "fixed";
    input.style.left = "-9999px";
    document.body.appendChild(input);
    input.select();
    document.execCommand("copy");
    input.remove();
  }
}

/** Native share sheet when the browser has one. Otherwise the link is copied. */
export async function shareLink(url: string, title: string): Promise<"shared" | "copied" | "cancelled"> {
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({ title, url });
      return "shared";
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return "cancelled";
    }
  }
  await copyText(url);
  return "copied";
}

/** Phones get the system share sheet. Everywhere else the link is copied. */
export async function shareEventLink(eventId: string, title: string): Promise<"shared" | "copied" | "cancelled"> {
  return shareLink(eventLink(eventId), title);
}

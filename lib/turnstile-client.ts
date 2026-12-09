import type { Locale } from "@/content/i18n";

type Turnstile = {
  render: (container: HTMLElement, options: {
    sitekey: string;
    action: string;
    language: Locale;
    execution: "execute";
    retry: "never";
    "response-field": false;
    callback: (token: string) => void;
    "error-callback": () => void;
    "expired-callback": () => void;
    "timeout-callback": () => void;
  }) => string;
  execute: (widget: string) => void;
  remove: (widget: string) => void;
};

export function verifyVisitor(container: HTMLElement, key: string, locale: Locale, action: string) {
  const turnstile = (window as Window & { turnstile?: Turnstile }).turnstile;
  if (!turnstile) return Promise.reject(new Error("Turnstile unavailable"));
  return new Promise<string>((resolve, reject) => {
    let widget: string | undefined;
    let finished = false;
    const finish = (token?: string) => {
      if (finished) return;
      finished = true;
      window.clearTimeout(timeout);
      if (token) resolve(token);
      else reject(new Error("Turnstile verification failed"));

      if (widget !== undefined) {
        try { turnstile.remove(widget); } catch { /* The widget may already have been removed. */ }
      }
    };
    const timeout = window.setTimeout(finish, 12_000);

    try {
      widget = turnstile.render(container, {
        sitekey: key,
        action,
        language: locale,
        execution: "execute",
        retry: "never",
        "response-field": false,
        callback: finish,
        "error-callback": () => finish(),
        "expired-callback": () => finish(),
        "timeout-callback": () => finish(),
      });
      if (!finished) turnstile.execute(widget);
    } catch {
      finish();
    }
  });
}


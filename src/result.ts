export type PaymishCheckoutStatus =
  /** The checkout page said the payment went through. Confirm it on your server. */
  | "success"
  /** The customer pressed "Cancel payment". */
  | "cancelled"
  /** The customer closed the page. They may still have paid, so check on your server. */
  | "closed";

export interface PaymishCheckoutResult {
  status: PaymishCheckoutStatus;
  reference?: string;
  transactionId?: string;
}

// Older React Native versions have no working URLSearchParams, so addresses are read by hand.
function split(url: string): { page: string; query: Record<string, string> } | null {
  const match = /^(https):\/\/([^/?#]+)([^?#]*)(?:\?([^#]*))?/i.exec(url);
  if (!match) return null;
  const [, , host = "", path = "", rawQuery = ""] = match;

  const query: Record<string, string> = {};
  for (const pair of rawQuery.split("&")) {
    const at = pair.indexOf("=");
    if (at < 1) continue;
    try {
      const decode = (text: string) => decodeURIComponent(text.replace(/\+/g, " "));
      query[decode(pair.slice(0, at))] = decode(pair.slice(at + 1));
    } catch {
      // A badly encoded value is not one of ours.
    }
  }
  return { page: `${host.toLowerCase().replace(/:443$/, "")}${path || "/"}`, query };
}

export function isHttps(url: string): boolean {
  return split(url) !== null;
}

/** The result carried by `url`, or null when it is not the callback address. */
export function resultFromUrl(url: string, callbackUrl: string): PaymishCheckoutResult | null {
  const here = split(url);
  const callback = split(callbackUrl);
  if (!here || !callback || here.page !== callback.page) return null;

  const { status, reference, transaction_id: transactionId } = here.query;
  return {
    status: status === "success" || status === "cancelled" ? status : "closed",
    ...(reference ? { reference } : {}),
    ...(transactionId ? { transactionId } : {}),
  };
}

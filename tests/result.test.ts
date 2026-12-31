import { describe, expect, it } from "vitest";
import { resultFromUrl } from "../src/result";

const callback = "https://shop.test/paid?order=1";

describe("resultFromUrl", () => {
  it("reads a success", () => {
    const url = "https://shop.test/paid?order=1&status=success&reference=ORDER%2D1&transaction_id=9";
    expect(resultFromUrl(url, callback)).toEqual({
      status: "success",
      reference: "ORDER-1",
      transactionId: "9",
    });
  });

  it("reads a cancel", () => {
    expect(resultFromUrl("https://SHOP.test/paid?status=cancelled", callback)?.status).toBe(
      "cancelled",
    );
  });

  it.each(["", "?status=", "?status=SUCCESS", "?status=paid", "#status=success", "?status=%E0%A4%A"])(
    "never reads %j as success",
    (query) => {
      expect(resultFromUrl(`https://shop.test/paid${query}`, callback)?.status).toBe("closed");
    },
  );

  it.each([
    "https://dashboard.paymish.com/checkout/x?status=success",
    "https://shop.test/paid/other?status=success",
    "https://shop.test.evil.com/paid?status=success",
    "https://shop.test@evil.com/paid?status=success",
    "http://shop.test/paid?status=success",
    "https://shop.test:8443/paid?status=success",
    "https://bank.test/?next=https://shop.test/paid?status=success",
    "about:blank",
  ])("ignores %s", (url) => {
    expect(resultFromUrl(url, callback)).toBeNull();
  });
});

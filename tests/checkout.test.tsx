import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PaymishCheckout } from "../src/index";
import { Modal, Pressable, WebView } from "./native";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const onFinished = vi.fn();
const element = (url: string | null) => (
  <PaymishCheckout
    authorizationUrl={url}
    callbackUrl="https://shop.test/paid"
    onFinished={onFinished}
  />
);
const link = "https://dashboard.paymish.com/checkout/abc";
const done = "https://shop.test/paid?status=success&reference=ORDER-1";

function render(url: string | null): ReactTestRenderer {
  let tree!: ReactTestRenderer;
  act(() => {
    tree = create(element(url));
  });
  return tree;
}
const page = (tree: ReactTestRenderer) => tree.root.findByType(WebView).props as Record<string, any>;

describe("PaymishCheckout", () => {
  beforeEach(() => onFinished.mockReset());

  it("shows nothing until there is a payment", () => {
    expect(render(null).toJSON()).toBeNull();
  });

  it("opens checkout and reports the result once", () => {
    const web = page(render(link));
    expect(web.source).toEqual({ uri: link });
    expect(web.onShouldStartLoadWithRequest({ url: "https://bank.test/3ds" })).toBe(true);
    expect(web.onShouldStartLoadWithRequest({ url: done })).toBe(false);
    web.onNavigationStateChange({ url: done });
    expect(onFinished).toHaveBeenCalledTimes(1);
    expect(onFinished).toHaveBeenCalledWith({ status: "success", reference: "ORDER-1" });
  });

  it("reports a second payment too", () => {
    const tree = render(link);
    page(tree).onShouldStartLoadWithRequest({ url: done });
    act(() => tree.update(element(null)));
    act(() => tree.update(element(`${link}2`)));
    page(tree).onShouldStartLoadWithRequest({ url: done });
    expect(onFinished).toHaveBeenCalledTimes(2);
  });

  it.each(["http://x.test", "intent://x", "file:///etc/hosts", "javascript:alert(1)"])(
    "blocks %s",
    (url) => {
      expect(page(render(link)).onShouldStartLoadWithRequest({ url })).toBe(false);
    },
  );

  it("reports the back button and the close button as closed", () => {
    const tree = render(link);
    act(() => (tree.root.findByType(Modal).props as Record<string, any>).onRequestClose());
    act(() => (tree.root.findAllByType(Pressable)[0]!.props as Record<string, any>).onPress());
    expect(onFinished.mock.calls).toEqual([[{ status: "closed" }]]);
  });

  it("lets the customer try again when the page does not load", () => {
    const tree = render(link);
    act(() => page(tree).onError());
    expect(tree.root.findAllByType(WebView)).toHaveLength(0);
    act(() => (tree.root.findAllByType(Pressable)[1]!.props as Record<string, any>).onPress());
    expect(page(tree).source).toEqual({ uri: link });
  });

  it("refuses an address that is not https", () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render("http://dashboard.paymish.com/checkout/abc")).toThrow(/https/);
    quiet.mockRestore();
  });
});

# Paymish React Native SDK

Take [Paymish](https://paymish.com) payments in a React Native or Expo app. It opens the Paymish checkout page inside your app and tells you how it ended.

**Documentation:** https://docs.paymish.com

## Install

```bash
npm install github:P-T-L/Paymish-React-Native-SDK react-native-webview
```

With Expo, use `npx expo install react-native-webview` for the second package. On iOS without Expo, run `pod install` after.

## How it works

1. Your app asks **your server** to start a payment. The server holds the secret key and decides the amount.
2. The server calls Paymish with a `callback_url` and gives the app the `authorization_url`.
3. The app opens checkout with this package.
4. The app asks your server if the order is paid.

Never put your secret key in the app. Anyone can take it out of an installed app.

## Use it

```tsx
import { useState } from "react";
import { Button, Text, View } from "react-native";
import { PaymishCheckout } from "paymish-react-native";

const server = "https://yourshop.com"; // your own server

export function PayScreen({ orderId }: { orderId: string }) {
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function pay() {
    const res = await fetch(`${server}/orders/${orderId}/pay`, { method: "POST" });
    if (!res.ok) return setMessage("We could not start the payment.");
    const payment = await res.json();
    setCheckoutUrl(payment.authorization_url);
  }

  async function finished() {
    setCheckoutUrl(null); // closes checkout
    // Whatever the page said, your server has the answer.
    const order = await (await fetch(`${server}/orders/${orderId}`)).json();
    setMessage(order.paid ? "Paid" : "Not paid yet");
  }

  return (
    <View>
      <Button title="Pay ₦5,000" onPress={pay} />
      <Text>{message}</Text>
      <PaymishCheckout
        authorizationUrl={checkoutUrl}
        callbackUrl="https://yourshop.com/paid"
        onFinished={finished}
      />
    </View>
  );
}
```

`callbackUrl` must be the same `callback_url` your server sent, and start with `https`. The app catches it, so the page does not have to exist.

## The result

`onFinished` gets `{ status, reference, transactionId }`:

| `status` | Meaning |
| :-- | :-- |
| `success` | The page said the payment went through. |
| `cancelled` | The customer pressed "Cancel payment". |
| `closed` | They closed the page. They may still have paid by bank transfer, so check. |

It comes from the page, so it is not proof of payment. Your server gets the proof from `GET /api/transaction-service/external/v1/verify/{reference}`: the payment is good when `data.status` is `completed` and `data.amount` is what you charged.

## Test

```bash
npm test
```

## License

[ISC](LICENSE)

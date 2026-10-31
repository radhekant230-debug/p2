# Razorpay payments — setup & operations guide

## How it works

```
Browser (/checkout)                    Netlify Functions (/api/*)                 Razorpay
-------------------                    --------------------------                 --------
Delivery form + bag  --POST create-order-->  price bag from src/data/products.js
                                             (server-side, ₹ -> paise)  --POST /v1/orders-->  Order (notes = customer + items)
                     <-- keyId, order_id, access token --
Razorpay Checkout modal (UPI/cards/netbanking/wallets) ---------------------------------------->  payment
handler(payment_id, order_id, signature)
                     --POST verify-payment-->  HMAC signature check (key secret)
                                               fetch order + payment, check order_id,
                                               amount, INR, status=captured  --GET-->
/order/:id?t=token   --GET order-status----->  live status from Razorpay (refresh-safe)
                                             Razorpay --POST razorpay-webhook--> raw-body HMAC check (webhook secret)
```

* No database exists in this project, so **Razorpay is the record of truth**. Every order's customer,
  shipping address and items are stored in the Razorpay Order `notes` — you see them in
  Razorpay Dashboard → Transactions → Orders. Fulfil orders whose status is **Paid**.
* The bag is emptied, and "Your order is confirmed" shown, **only** after the server confirms a
  captured payment with Razorpay. Authorized-but-not-captured payments show "Confirming".
* Card/UPI details never touch this site; only the public Key ID reaches the browser.

## Environment variables (Netlify → Site configuration → Environment variables)

| Name | Value | Scope |
|---|---|---|
| `RAZORPAY_KEY_ID` | `rzp_test_...` (later `rzp_live_...`) | Functions |
| `RAZORPAY_KEY_SECRET` | Key secret from the same key pair | Functions (secret) |
| `RAZORPAY_WEBHOOK_SECRET` | Secret you type when creating the webhook | Functions (secret) |
| `RAZORPAY_MODE` | `test` (later `live`) | Functions |

A test key with `RAZORPAY_MODE=live` (or vice versa) is refused, so the site can never switch
to live payments by accident. After changing variables, trigger a new deploy.

Check configuration (no secrets shown): `https://<your-site>/api/payments-health`

## One-time Netlify requirement

Netlify Functions are only deployed when the site builds from Git (or via `netlify deploy`).
A drag-and-drop upload of `dist/` will **not** include the payment API.
`netlify.toml` sets: build `npm run build`, publish `dist`, functions `netlify/functions`,
`/api/*` → functions, and an SPA fallback so `/shop`, `/order/...` survive refresh.

## Razorpay account steps (you do these — never share secrets in chat)

1. Log in at https://dashboard.razorpay.com and complete KYC / activation if prompted
   (test mode works before activation).
2. Switch the dashboard toggle to **Test Mode**.
3. Account & Settings → **API Keys** → Generate Key. Copy Key ID and Key Secret (secret is shown once).
4. Add `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_MODE=test` in Netlify and redeploy.
5. Account & Settings → **Webhooks** → Add New Webhook:
   * URL: `https://permium.netlify.app/api/razorpay-webhook`
   * Secret: a long random string → also set it as `RAZORPAY_WEBHOOK_SECRET` in Netlify.
   * Events: `payment.captured`, `payment.failed`, `order.paid` (optionally `payment.authorized`, `refund.processed`).
6. Confirm Payment Capture is **Automatic** (Account & Settings → Payment Capture). This is the default.
7. Redeploy, open `/api/payments-health` → `"paymentsReady": true`.

## Test-mode checklist

Use Razorpay's official test instruments (https://razorpay.com/docs/payments/payments/test-card-details/
and test UPI IDs such as `success@razorpay` / `failure@razorpay`). Never use real customer data.

| Scenario | Expected |
|---|---|
| Add to bag → Proceed to Checkout → fill details → Pay → succeed | "Your order is confirmed", bag emptied, order Paid in dashboard |
| Pay with failing instrument, then close modal | "Payment failed: …", bag kept, retry reuses same order |
| Close modal without paying | "Payment was cancelled", bag kept |
| Refresh the confirmation page | Still confirmed (re-checked with Razorpay) |
| Open order link with altered `t=` | Refused |
| Account page | "Orders on this device" list |
| Dashboard → Webhooks → delivery log | 200 responses; Netlify → Functions → razorpay-webhook logs show `webhook.payment_success` |
| Remove keys / wrong keys | Checkout shows "Online payments are being set up" — no modal |

Automated tests (mocked Razorpay, no keys needed): `npm test`

Local full-stack run: `npm i -g netlify-cli`, create `.env` from `.env.example`, then `netlify dev`.
(`npm run dev` alone runs Vite without the `/api` functions.)

## Going live (only when you decide)

1. Complete activation in Razorpay; switch dashboard to **Live Mode**; generate live API keys.
2. In Netlify set `RAZORPAY_KEY_ID=rzp_live_...`, the live `RAZORPAY_KEY_SECRET`, `RAZORPAY_MODE=live`.
3. Create the webhook again **in Live Mode** (webhooks are per mode) with a new secret; update `RAZORPAY_WEBHOOK_SECRET`.
4. Redeploy, check `/api/payments-health`, make one small real purchase and refund it from the dashboard.

## Notes / limits

* Rotating the key secret invalidates existing order-status links (customers can still contact you;
  orders remain in the dashboard).
* Webhook handling is idempotent and currently logs events; `handleWebhook(..., { onEvent })` in
  `netlify/lib/payments.mjs` is the hook for future e-mail or inventory automation.
* Prices come only from `src/data/products.js`; edit prices there and redeploy.

# Home Mart FRESH owner guide

Sign in through Store Ops with the existing owner account. The new sections appear above Active Orders.

- **Digital Services** — Set a price per unit or leave it blank for WhatsApp quotes. Use page as the unit for copies. Uncheck availability to hide a service. Save after editing or reordering.
- **Fresh Juice** — Start with 100 g and 200 g or add another size. Enter positive grams and rupees, then enable both the juice and its size. Save. A juice with no available sizes cannot be purchased.
- **Merchant UPI Settings** — The default QR is generated locally from the configured store address. To use an imported QR instead, choose the original static merchant QR screenshot under Import verified merchant QR. The browser reads the QR locally and checks its payment address against the saved UPI ID. Check the account before confirming. If it differs, independently verify the merchant account before changing any setting. Only the payment link is saved. The bank caption and screenshot are never uploaded. Changing the payment address disables QR mode until a matching QR is confirmed.
- **Orders** — Customers paying after checkout should scan the order-specific code in Orders or use Open UPI app. The general QR has no order reference. The payer's app may show the registered name. Continue verifying payments manually.

## Alert sound on Android and desktop

Leave the owner dashboard open and online. Turn on Order alert sound and choose Short beep or Ringtone. Tap Test sound after opening or refreshing to allow playback. Preferences are per browser and device. Check site sound permissions and media volume. New orders appear above Active Orders even if audio is blocked. The first server snapshot loads silently. A repeated snapshot or status change does not ring again.

There is no push notification service. Android may suspend a background tab or a locked screen. Desktop browsers may suspend inactive tabs too. Closed pages cannot play alerts. Physical devices and background audio have not been verified.

## Release checks

Confirm that existing Firestore rules restrict writes to config/store to the owner and permit the new services, juices and merchantQR fields. Check changes on a second browser. Confirm the recipient with a UPI scanner before taking payments. Test with a controlled order and a separate owner login. Verify a single sound on arrival, then refresh and update the order status. No further sound should play.

The page uses local copies of jsQR 1.4.0 (Apache 2.0) and qrcode-generator 1.4.4 (MIT).

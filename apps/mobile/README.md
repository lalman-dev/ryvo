# Ryvo Mobile (Android first, iOS ready)

Expo SDK 58 / React Native 0.88 / React 19.3 / TypeScript strict. Stripe React Native 0.87 is aligned with the SDK 58 / RN 0.88 generation. This app is isolated in `apps/mobile`; the existing Next.js website remains at the repository root.

## Requirements

- Node.js 22.13+ (or 24.3+)
- Android Studio + Android SDK + JDK 17 for local Android builds
- Xcode 26.4+ on macOS for local iOS builds
- An Expo account for EAS cloud builds

## Setup

```bash
cd apps/mobile
cp .env.example .env
# Edit EXPO_PUBLIC_API_URL and EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY
npm install
npx expo install --fix
npx expo-doctor
npx expo start
```

Use a development build for Stripe and other native modules (Expo Go is not the production workflow):

```bash
npx expo run:android
# Later, on macOS with Xcode:
npx expo run:ios
```

Cloud builds:

```bash
npx eas-cli build --platform android --profile preview
npx eas-cli build --platform ios --profile preview
```

## Backend changes in this branch

- Native email/password login issues a short-lived HMAC access token and a rotating opaque refresh token. Refresh tokens are stored hashed and expire after 30 days.
- Existing booking and cancellation APIs accept either the existing Auth.js session or a native bearer token.
- Added vehicle detail and favorites endpoints.
- Added native Stripe PaymentIntent creation. Amounts are recalculated/verified server-side; the Stripe webhook confirms only a matching AED amount and PaymentIntent ID.
- Existing web Stripe Checkout remains available.

Deploy the updated Next.js backend before using the mobile app. Ensure `AUTH_SECRET` is configured (32+ characters), `MONGODB_URI`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` are set. Add `payment_intent.succeeded` and `payment_intent.payment_failed` to the existing Stripe webhook endpoint's subscribed events.

## Important current scope

The first mobile foundation includes the dark-luxury shell, fleet browsing/search/category filters, vehicle detail, date/location booking creation, Stripe PaymentSheet, booking history, saved vehicles, email/password auth, and profile. English is the current interface language. Arabic translation/RTL polish, Google native sign-in, server-driven push notifications, richer multi-image galleries, and device-level QA are follow-on implementation work; the backend currently stores one primary vehicle image. Do not represent these as shipped features yet.

The app cannot process a live payment until the deployed backend, Stripe account, webhook configuration, and mobile publishable key are configured. No live production credentials are included in this repository.

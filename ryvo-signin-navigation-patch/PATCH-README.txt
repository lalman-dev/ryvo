Ryvo sign-in navigation patch

Change:
- The unauthenticated navbar Sign In action now navigates to /login instead of immediately starting Google OAuth.
- The existing login page already provides email/password sign-in, Google sign-in, and a registration link.
- No authentication provider, callback, API, or registration behavior was changed.

Apply from the Ryvo project root:
  unzip -o ~/Downloads/ryvo-signin-navigation-patch.zip -d .

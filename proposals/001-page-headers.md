# 001 · Two small changes to the page's headers

For S1, with its work on the page. Hardening only.

1. **Leave out `camera=(self)`** in `Permissions-Policy` (`apps/front/policy.ts`). No page asks for the camera: a code is read with the phone's own camera app. Write `camera=()` until something needs it.
2. **Add `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Resource-Policy: same-origin`.** Then a page that opened Vidura, or was opened by it, holds no handle on its window, and other sites cannot load its files. Before joining, try the passkey sheet and the Android shell with both.

A test reads the headers as they are served.

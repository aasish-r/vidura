# 232: A picture shared from another app becomes a note

**31 December 2026, asked for by the owner.** The Android app took text and PDFs from other apps. Now it takes one picture at a time as well. The code is in `Opening.kt` (`Shared`), `packages/engine/src/inbox.ts` and `apps/web/src/phone.ts`.

Held by: `packages/engine/test/shared-picture.test.ts` "a shared picture becomes a note", "what can carry a script is no picture"; `apps/web/e2e/owner-look.spec.ts` "shared to the phone app opens as a note"

The Kotlin half is held by `SharedTest.kt`, with a planted fault in `apps/android/breaks.mjs`, and on an emulator by "A photo shared from another app stands with the notes" in `apps/android/device.ts`.

## The choice

- **JPEG, PNG, WebP, GIF, HEIC and HEIF, up to 25 MB, one at a time.** Several at once are not offered.
- **The picture stands in Notes,** as a note of its own with the picture on it, and that note opens. Its name is the name of the file.
- **Nobody reads it.** Vidura does not look for text or things in it, and it goes to no AI.

## The four questions

- **What new can be read, by whom.** The app reads one more kind of file, and only the one that somebody hands over by the share button. No permission is added: Vidura cannot look into the gallery. Where files are kept in the cloud, the picture goes there locked, like every file ([191](191-a-file-has-its-home-at-the-server.md)).
- **Who could misuse it.** Another app can start the sharing by itself, with a file of its choice. The worst it gets is a note the person did not want. It hears nothing back.
- **What stops the rest.** The type is looked up in a short list, and what is not on it is refused. **SVG is refused,** because it can carry a script. An app that says only "image" and a star is asked what the file really is, and without an answer nothing is taken. Only addresses of the kind `content` are read, so no app can point at one of our own files. The size is counted while it is copied. The name of the file is a title and never an order.
- **What happens when it fails.** Nothing is kept, and Android shows one line: "This was not kept."

A file can say that it is a JPEG and be something else. It is then a picture that does not open. It is never run: it is handed to the page as a picture and as nothing else. HEIC and HEIF are kept whole, and a tap saves them, because browsers do not draw them.

## Weighed

- **Put it under "Papers", as a PDF.** Nothing in the app shows a picture by itself there.
- **Ask what it is for.** One more question for each photo. The note opens, so its words and tags can be written at once.
- **Every image type.** Shorter, and SVG would be among them.

## What would change our mind

People who share several photos at a time. That needs `SEND_MULTIPLE` and an answer to how many notes that makes.

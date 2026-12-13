# Holiday Games Free Sample: Netlify setup

© 2026 rldomondon. All rights reserved.

This folder is the free sample site: a page to pick an edition, the sample
Terms and Conditions, and a cut-down copy of each of the 8 editions. There is
no sign-in, so anyone with the link can try it.

## What the sample allows
- Roulette: 3 spins. Charades: one game with 3 words per category.
  Trivia: 3 questions. Gift game: 3 instructions.
- Christmas Photo Booth demo (photo-booth.html): the full Photo Booth, limited to 3 photos
  per device. After the 3rd photo, the camera and upload buttons show a "Get the full version"
  box; the photos already made can still be saved, shared and played as a slideshow.
  The borders it uses are in the frames folder, so upload that folder too.
- Each game locks after it's played once on a device. Awards, Photo list and
  Winners tally are shown locked.
- Only the sample content is in these files, so there is nothing hidden to unlock.
  (Locks are saved in the browser; clearing the browser's site data resets them.)

## Terms and Conditions emails
The first visit shows the sample Terms and Conditions. When someone accepts,
`netlify/functions/sample-terms.mjs` emails you their name, email, the date,
the terms version and the full terms text. Only you get these emails.

It sends from your Gmail account, the same way as the game sites.
1. In Netlify: Project configuration > Environment variables, add (scope: Functions):
   - `GMAIL_USER`: your Gmail address, e.g. dcenoinnovations@gmail.com
   - `GMAIL_APP_PASSWORD`: your Google app password (tick "Contains secret values")
   - `OWNER_EMAIL`: the address that receives the acceptances
2. (Optional, instead of Gmail: `RESEND_API_KEY` and `TERMS_FROM_EMAIL` from resend.com.)
3. Redeploy, then accept the terms once yourself to test.

## Send a message button
The sample page, the bottom banner and every locked game have a **Send a message**
button. It opens a short message box; **Open Messenger** copies the message and
opens a chat with the Facebook Page DcenoInnovations (https://m.me/DcenoInnovations),
where the visitor pastes it and sends. It needs no server or email setup, so it
also works with a Netlify Drop upload. Read and answer the messages in Meta
Business Suite or in Facebook while switched to the Page. To use a different
Page, change `MSGR` and the link in `make_sample.py`.

## Private visitor log (admin page)
Every visit, terms acceptance, message and finished game is saved to a private
log on Netlify (Netlify Blobs, included free with your site). Each entry has the
date and time, the page or edition, the name and email (once they've accepted
the terms), approximate location (city, region, country), IP address and device.

**Open it:** go to `https://your-sample-site.netlify.app/admin.html`. It isn't
linked from anywhere and is hidden from search engines.

**Set your password:** in Netlify > Site configuration > Environment variables,
add `ADMIN_PASSWORD` with a password of at least 10 characters that you don't
use anywhere else. Redeploy. The password is checked on Netlify's server and
is never stored in these files, so viewing the page's code won't reveal it.
After 5 wrong tries, that address is locked out for 15 minutes.

On the admin page you can search, filter by event, download a CSV for
Excel or Google Sheets, and clear the log.

## Deploy
Use Git or the Netlify CLI (`netlify deploy --prod`) so the functions and
`package.json` are deployed. A drag-and-drop upload may skip the function, and then no emails
are sent.

# Launch guide

Prepared address: **https://loudy.genxyzlab.org/**. The portfolio has not been deployed, DNS has not been changed, and Firebase credentials have not been invented. Your existing `genxyzlab.org` app stays on its current host.

## 1. Review the local site

1. Open a terminal in `C:\My Portfolio`.
2. Run `npm ci`, then `npm run dev`.
3. Open the local URL shown by Vite. Review the updated front-facing portrait, layout, dark mode, and floating images.
4. Current optimized assets are in `public/images/`. Unused originals and generated drafts were removed during deployment cleanup. The supplied headshot is used for SEO; the separate full-body portrait is used in the hero.

## 2. Create a dedicated Firebase project

1. In [Firebase Console](https://console.firebase.google.com/), create a new project for the portfolio. A dedicated project avoids changing security rules used by your existing apps.
2. Register a **Web app** under Project settings. Copy its web config into a local `.env.local` using `.env.example` as the template. These Firebase web identifiers are public configuration; never put a service-account JSON, EmailJS private key or salt in a `VITE_` variable.
3. Enable **Authentication → Sign-in method → Anonymous**. Visitors choose a public display name; their anonymous UID stays private.
4. Under Authentication settings, add `loudy.genxyzlab.org` to authorized domains. Add the Cloudflare Pages hostname once available.
5. Create **Cloud Firestore**, Standard edition, in production mode. Choose a suitable nearby region (the functions use `asia-southeast1`). Do not use open test rules.
6. Enable billing/Blaze for Cloud Functions deployment and set a budget alert. Alerts do not impose a hard spending cap.

## 3. Enable App Check

1. Create a reCAPTCHA Enterprise website key for the portfolio domain following [Firebase's web App Check guide](https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider).
2. Register the key in Firebase **App Check → your web app → reCAPTCHA Enterprise**.
3. Put the public site key in `VITE_RECAPTCHA_SITE_KEY` in `.env.local` and, later, Cloudflare build variables.
4. Add your Pages hostname to the allowed domains when testing the deployed site.
5. The callable functions already require valid App Check tokens. After confirming healthy requests, enable Firestore App Check enforcement in the Firebase console as well.
6. For local Firebase integration tests, follow Firebase's [debug provider instructions](https://firebase.google.com/docs/app-check/web/debug-provider) locally; never enable a debug token in production. Static local previews work without Firebase configuration.

## 4. Configure EmailJS and deploy the backend

1. In the existing EmailJS account, open the template used by this site. Set **From name** to `{{from_name}}`, **Reply to** to `{{reply_to}}`, and subject to `{{subject}}`.
2. Use the following plain-text template body (or escaped dynamic variables in the HTML editor):

   ```text
   Name: {{from_name}}
   Email: {{reply_to}}

   {{message}}
   ```

   The code supplies `name`, `from_name`, and `sender_name`, and repeats the name inside the message body. This fixes the code-side missing-name issue even if the old template only renders `message`; verify your actual template using a real test after setup.
3. Keep the recipient fixed to your own existing inbox; do not use visitor input for the recipient.
4. Enable non-browser API requests in EmailJS account security for the Firebase server integration, and obtain the **private key**. If your plan/account does not provide private-key server sending, configure that capability before enabling Firebase contact mode.
5. Install Node 22 LTS, then run:

   ```powershell
   npm install -g firebase-tools
   firebase login
   firebase use --add
   npm ci --prefix functions
   firebase functions:secrets:set EMAILJS_PRIVATE_KEY
   firebase functions:secrets:set ABUSE_HASH_SALT
   firebase deploy --only firestore:rules,functions
   ```

   Select the new portfolio project when prompted. Paste the EmailJS private key only at the secret prompt. For the salt, use a unique random value of at least 32 bytes from a password manager. Do not send either value in chat or commit it.
6. For deployment after frontend review, copy the Firebase web config, App Check site key and region into Cloudflare Pages build variables using the `.env.example` names.
7. Enable TTL on `expiresAt` for collection groups `limits` and `duplicates` in Firestore to clean up old abuse-control records. Expiry is also checked in application code, so TTL delay does not extend the limits.
8. Test contact with your name and verify it arrives. Test community in two browsers. Check cooldowns, duplicate messages, banned phrases, direct-write denial, and that private collections cannot be read. Live backend delivery and rules enforcement require this account setup and were not verified against a production project locally.

Until Firebase is configured, the existing browser EmailJS route remains available with best-effort browser limits, honeypot and spam validation. Browser checks can be bypassed. For production, activate the server route and configure EmailJS account restrictions so direct unauthenticated requests cannot bypass it. The existing public EmailJS identifiers are not secrets. See [EmailJS REST documentation](https://www.emailjs.com/docs/rest-api/send/).

## 5. Moderate the public room

1. In Firestore `messages`, delete inappropriate documents. They disappear from the live feed. There is no pretend or seeded conversation.
2. To block an abusive account, find its message ID in the private `messageOwners` collection, read the UID, and create `bans/{UID}` (for example `{reason: "spam"}`). Only administrative server access can see these records.
3. Public display names are self-selected, not verified identities. Anonymous users can create new accounts; App Check, IP limits, and moderation reduce abuse but do not eliminate it.
4. Edit `functions/moderation.js` to update the narrow meme-spam list; deploy functions and rebuild the frontend after changes. Avoid blocking ordinary technical words such as “sigma” on their own.
5. Public filters reject common links, email addresses and phone patterns. Review posts for private information that automated filters miss. Remove old posts and their matching ownership records according to your chosen retention policy.

## 6. Deploy to Cloudflare Pages

1. Push the reviewed code to your chosen repository without `.env.local` or secrets. Unused source assets have been removed from the working tree; review what you commit separately from what Vite publishes. Git history can still contain previously committed assets.
2. Open **Cloudflare → Workers & Pages → Create → Pages → Connect to Git** and choose the repository.
3. Set framework preset to **None**, build command to `npm run build`, build output directory to **dist**, and Node version to **22**. Add the public `VITE_` variables from step 4. Save and deploy.
4. Test your generated `*.pages.dev` URL. Only `dist` should be deployed—never upload the entire workspace.
5. In the Pages project, open **Custom domains → Set up a custom domain** and enter `loudy.genxyzlab.org`.
6. Allow Cloudflare to add the CNAME for **loudy** pointing to the Pages project. If asked to add it manually, use the exact Pages hostname shown in your dashboard. Do not change the apex `@` record or the current application records.
7. Wait for the domain and HTTPS certificate to become active. Associate the subdomain with Pages before manually adding a CNAME; see [Cloudflare's custom-domain guide](https://developers.cloudflare.com/pages/configuration/custom-domains/).
8. If you choose a different subdomain, update the canonical, Open Graph URL, JSON-LD and social image URL in `index.html`, plus `public/robots.txt` and `public/sitemap.xml`, before rebuilding. Update Firebase/reCAPTCHA allowed domains too.

Alternative: run `npm run build` locally, then use Pages Direct Upload with the contents of `dist`. Environment variables must be present during that local build.

## 7. Final checks and search indexing

1. Check the site on desktop and phone in both themes; sounds are off by default and only play after interaction.
2. Confirm GenXYZ Lab and the Drive download are publicly accessible as intended.
3. Send a real contact enquiry and confirm the sender name and Reply-to. Publish one community message, then test spam and rate-limit errors.
4. Verify the subdomain in Google Search Console and submit `https://loudy.genxyzlab.org/sitemap.xml`.
5. Inspect the canonical URL and social preview. Metadata and structured data are implemented; indexing and search rankings are not guaranteed.
6. Review the generated face likeness before publishing. Keep raw identity reference photos out of `public/`.

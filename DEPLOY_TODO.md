# Your deployment to-do

Follow [SETUP.md](SETUP.md) for detailed instructions. Current prepared URL: **https://loudy.genxyzlab.org/**. Nothing has been deployed or changed in DNS yet.

1. **Review the website and portrait.** Run `npm run dev`. Confirm the subdomain; choosing a different one requires updating the canonical URL, social metadata, structured data, robots.txt and sitemap.
2. **Use Node 22 LTS.** This matches the backend runtime. Run `npm ci` in the portfolio folder.
3. **Configure Firebase.** Create a dedicated project, enable Anonymous Authentication and Firestore, configure reCAPTCHA Enterprise App Check, and fill `.env.local` from `.env.example`. Add the live domains to the relevant allowlists. Functions deployment needs billing; set a budget alert.
4. **Configure email and deploy the backend.** Verify EmailJS uses `{{from_name}}` and `{{reply_to}}`. Enable server sending, set `EMAILJS_PRIVATE_KEY` and `ABUSE_HASH_SALT` through Firebase secrets, then deploy the functions and rules. See SETUP step 4 for commands. Do not put secrets in frontend variables.
5. **Deploy the frontend to Cloudflare Pages.** Build command: `npm run build`; output directory: `dist`; Node version: 22. Set public `VITE_` build variables before deployment. Alternatively build locally with `.env.local` and upload only `dist`.
6. **Connect the subdomain.** In the Pages project's Custom domains, add `loudy.genxyzlab.org`, follow its CNAME setup, and wait for HTTPS. Preserve the existing apex-domain records serving GenXYZ Lab.
7. **Test live behavior.** Verify a real email arrives with the sender name and correct Reply-to; test community posts, spam rejection, cooldowns and moderation. Until Firebase is configured, community posting stays disabled and contact uses the existing browser EmailJS route.
8. **Finish indexing setup.** Verify the subdomain in Google Search Console and submit `https://loudy.genxyzlab.org/sitemap.xml`. Check the social preview shows `loudy-miguel-torrejas-og.jpg`, and validate structured data with Google’s Rich Results Test (ProfilePage + Person). Search for "Loudy Miguel Torrejas" after indexing.

Deploy only `dist/`. Keep `.git`, `node_modules`, backend secrets and local settings out of uploads. Working-tree cleanup does not erase previously committed files from Git history.

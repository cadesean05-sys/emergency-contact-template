# Emergency contact page template

A simple, mobile-first contact card for your phone's lock screen QR code. Someone scans
the code and gets your photo, name, phone, email, social links and emergency contacts,
with tap-to-call, Copy buttons and a "Save contact" download.

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/cadesean05-sys/emergency-contact-template)

- **All your info lives in one file: `content.json`.** No coding needed.
- Static HTML/CSS/JS. No build step, no login, no tracking, no third-party scripts.
- Follows the phone's light/dark mode. Emerald green accents.
- A 15:00 countdown hides everything when it runs out.

> Anything in `content.json` is public to anyone who has your link. Only add what
> you're fine with a stranger who scans your phone seeing. The timer is a courtesy,
> not a lock.

---

## Make your own copy (about 10 minutes)

1. **Click "Deploy to Netlify"** above. Sign in with GitHub. Netlify copies this
   template into **a new repo in your own GitHub account** and deploys it.
   - Want the repo private? In the Netlify screen, choose to make the repo private,
     or afterwards on GitHub: repo **Settings → General → Danger Zone → Change
     visibility → Private**. Netlify keeps deploying either way.
   - Alternatively: on this repo click **Use this template → Create a new repository**
     (choose Private), then in Netlify **Add new project → Import an existing project
     → GitHub** and pick it. Leave the build command empty.
2. **Name your site.** In Netlify: **Project configuration → Change project name**,
   e.g. `jane-doe-contact`. Your page is `https://jane-doe-contact.netlify.app/emergency`.
3. **Edit `content.json`** with your info (see below).
4. **Make your lock screen image** with your exact URL (see below).

> **Seeing "This site is private / Sign in with an invited Netlify account"?** That is Netlify's visitor-access protection, not this code. In Netlify open the project → **Project configuration** → **Access & security** (or **Access control**) → **Visitor access** → set protection to **None / Public** → **Save**. Then open the link in a private browser tab to confirm.

## Editing your info on github.com

1. Open **your** repo on github.com and tap **`content.json`**.
2. Tap the **pencil** icon.
3. Change only the text **between the quotes** on the right. Keep the quotes,
   colons and commas exactly where they are.
4. Set `lastUpdated` to today (`YYYY-MM-DD`).
5. **Commit changes…** → **Commit changes**. Netlify redeploys in about a minute.

If the page then says "Could not load contact details", there's a typo (usually a
missing comma or quote). Use the file's **History** to compare with the version
that worked.

| Field | What it is | Example |
|---|---|---|
| `lastUpdated` | Shown in the footer as "Last updated …" | `"2026-12-01"` |
| `person.name` | Your name | `"Alex Sample"` |
| `person.phone` | Number that gets dialed, with country code | `"+15555550100"` |
| `person.phoneDisplay` | How the number looks on the page | `"555-555-0100"` |
| `person.emails` | One or two emails | `["alex@example.com"]` |
| `person.photo` | Photo file name | `"photo.jpg"` |
| `social.venmo`, `instagram`, `facebook`, `tiktok`, `snapchat`, `cashApp` | Your handle, or a full `https://` link. `""` hides the button. | `"@your_handle"` |
| `emergency.primary` / `alternate` / `contingency` | `name`, `relationship`, `phone` | `"Jordan"`, `"Partner"`, `"555-555-0101"` |

- An emergency tier with an empty name and phone shows a grey **"Not set yet"** card.
  Fill it in and it becomes a normal card. No code changes needed.
- Emergency phones can be typed any common way (`555-555-0101`, `(555) 555-0101`).
  10-digit numbers are treated as US numbers.
- Handle tips: Cash App cashtags start with `$`. Facebook usernames can't contain
  underscores, so if yours is a profile link, paste the full link instead.

**Photo:** upload a square JPEG about 300×300 px named `photo.jpg`
(**Add file → Upload files**, which replaces the sample). To crop and shrink one on a
computer: `pip install pillow pillow-heif` then
`python3 tools/prepare_photo.py IMG_1234.HEIC`.

## Lock screen image

```sh
pip install qrcode pillow opencv-python-headless
python3 tools/make_lockscreen.py https://YOUR-SITE.netlify.app/emergency lockscreen.png
```

This makes a 1320×2868 PNG (iPhone 17 Pro Max size; other phones crop it fine) with a
dark green, brown and gray background and a white QR card in the middle, with no text.
The QR uses high error correction, and the script decodes its own output and fails
if it doesn't match your URL exactly.

On iPhone: save it to Photos → **Settings → Wallpaper → Add New Wallpaper → Photos**
→ pick it, don't zoom → **Add**.

## How it works

- The page opens on the **Contact** tab (`/emergency#emergency` opens Emergency instead).
- **Contact:** tap to call or email, **Copy** buttons. **Save contact** lets the visitor
  pick name, phone, email 1, email 2 and photo, then downloads a `.vcf` with only
  those. Emergency contacts are never in the `.vcf`.
- **Social:** normal web links. Phones open the app when it's installed, otherwise
  the website.
- **Emergency:** Primary, Alternate, Contingency, each with tap-to-call and Copy.
- **Timer:** 15:00 from the first visit, saved in the browser. At 00:00 the info is
  removed and the page says "This page has expired. Scan the code again." Opening
  the link fresh starts a new 15:00.

## Files

`content.json` (your info) · `photo.jpg` · `index.html`, `styles.css`, `app.js` (the
page) · `netlify.toml` (serves `/emergency`, privacy headers, no search indexing) ·
`tools/` (photo and lock screen scripts)


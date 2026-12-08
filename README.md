# Luar3dLab — static B2B website

A complete, dependency-free marketing site for **Luar3dLab**, a custom 3D-printed
polymer parts service for auto repair shops, mechanical garages and motorsport
workshops.

Built with semantic HTML5, modern CSS and vanilla ES6. No framework, no build
step, no backend. Ready to publish on GitHub Pages.

## Features

- **Multilingual** — English, Italian and Spanish with instant switching.
  - Language choice is saved in `localStorage`.
  - First visit falls back to the browser language, then to English.
  - Metadata, form validation, placeholders, aria labels and image alt text are
    translated too.
- **Product examples** — seven screw-handle profiles and colour-coded M3–M10
  fasteners, with accessible dimension / use / limits tabs.
- **Materials matrix** — PETG, ASA, PA/Nylon and TPU guidance.
- **Quote form** — client-side validation, Formspree support, and a static
  email/WhatsApp draft fallback when no endpoint is configured or the endpoint
  fails. No file uploads are attempted by the static page.
- **Responsive** — tested from 360 px to 1440 px, with a mobile navigation menu.
- **Accessible** — semantic landmarks, visible focus, keyboard tabs, skip link,
  reduced-motion support and translated ARIA labels.

## Project structure

```text
.
├── index.html                 # Page markup and English fallback content
├── styles.css                 # Design system and responsive layout
├── app.js                     # Language, tabs, menu, form and UI behaviour
├── i18n/
│   ├── en.js                  # English dictionary
│   ├── it.js                  # Italian dictionary
│   └── es.js                  # Spanish dictionary
├── assets/
│   ├── custom-screw-handles.png
│   ├── metric-fasteners-m3-m10.png
│   ├── favicon.svg
│   └── fonts/                 # Self-hosted WOFF2 fonts
├── .nojekyll                  # Tells GitHub Pages not to run Jekyll
└── README.md
```

## Preview locally

The site works when you open `index.html` directly. For a closer match to
GitHub Pages, you can also serve the folder over HTTP:

```bash
# Python 3 (already available on most systems)
python3 -m http.server 4173
```

Then open <http://127.0.0.1:4173/>.

On Windows, if `python3` is not on PATH, use `py -m http.server 4173`.

## Publish on GitHub Pages

1. Create a GitHub repository and push this folder to the default branch
   (`main` or `master`).
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select the branch (`main` or `master`) and the folder **/ (root)**, then
   click **Save**.
5. Wait for the deployment to finish. The site will be available at:
   `https://<username>.github.io/<repository>/`.
6. Open the published URL and check that the language switcher and both example
   images load.

All paths are relative, so the site also works from a project subdirectory. The
empty `.nojekyll` file is included to prevent Jekyll processing.

### Custom domain (optional)

Add a `CNAME` file at the repository root containing only your domain, for
example:

```text
luar3dlab.com
```

Then configure the DNS records in your domain provider as described by GitHub's
custom-domain documentation.

## Configure the quote form

The form ships with a placeholder action:

```html
<form id="quoteForm" action="[FORMSPREE_URL]" method="POST" novalidate>
```

### Option A — Formspree (direct submission)

1. Create a form at <https://formspree.io/>.
2. Copy the endpoint URL, for example
   `https://formspree.io/f/abcdwxyz`.
3. Replace `[FORMSPREE_URL]` in `index.html` with that URL.
4. Commit and redeploy.

As soon as the action is a real `http(s)` URL, the form POSTs directly to
Formspree and shows the success panel. If the request fails, the site
automatically falls back to the email/WhatsApp draft flow.

### Option B — email / WhatsApp only (default)

Leave the placeholder in place. On submit, the form builds a formatted quote
summary and shows buttons to:

- open a pre-filled email to `info@luar3dlab.com`;
- open a pre-filled WhatsApp message;
- copy the summary to the clipboard.

Files must be attached manually to the generated email or WhatsApp draft; this
is intentional because the site is fully static.

### Contact settings

Edit the `CONFIG` object at the top of `app.js` to change the fallback contact
details:

```js
const CONFIG = {
  email: "info@luar3dlab.com",
  whatsappNumber: "393520443750",
  whatsappDisplay: "+39 352 044 3750",
  // ...
};
```

If the email or phone number changes, also update the visible contact details in
`index.html` and the contact strings in `i18n/*.js`.

## Editing translations

Each interface string is stored under a key in the three JavaScript dictionary
files. The English file is the reference dictionary; Italian and Spanish override
it.

- Add or update keys in **all three** files to keep the site consistent.
- HTML fallback text stays in English, so the page remains readable if a
  dictionary fails to load.
- The dictionaries are plain scripts, not fetched JSON, so language switching
  works from `file://` as well as GitHub Pages.
- Attribute translations use `data-i18n-aria`, `data-i18n-placeholder`,
  `data-i18n-alt` and `data-i18n-title`.

## Replacing the example images

Replace these files with new images of the same names:

```text
assets/custom-screw-handles.png
assets/metric-fasteners-m3-m10.png
```

Keep a roughly 1600 × 1100 px, 8:5.5 aspect ratio for the current card layout.
Update the `width`/`height` attributes and translated alt text in `index.html` if
the aspect ratio or subject changes.

## Notes

- Fonts are self-hosted under `assets/fonts/`. No external font or CDN requests
  are made.
- There are no cookies, analytics or tracking scripts.
- The site is a non-structural polymer parts service. The non-structural
  disclaimer is shown in the examples section, the quote form and the footer.
- When adding new sections, reuse the existing `.section`, `.container`,
  `.section-head`, `[data-reveal]` and button classes to stay consistent with the
  design system.

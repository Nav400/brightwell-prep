# Brightwell Prep

One-page site for brightwellprep.me. Plain HTML, CSS and JavaScript with no build step.

## Preview

    python -m http.server 8000

Run it in this folder, then open http://localhost:8000.

## To add later

- **Booking link.** In `index.html`, the closing button is a phone link for now. With a booking
  link it becomes "Pick a time to talk", followed by "or call or text 407-280-5115".
- **Contact email.** In `privacy/index.html`, deletion requests go to the phone number for now.

## Changing the test map

Each `<span>` in `.map` is one question. A missed one carries its skill as a class
(`linear`, `punctuation` or `words`). If the counts change, update the button labels
and the map's `aria-label` too.

## After changing the CSS or JavaScript

Change the `?v=` value on `site.css` or `site.js` in `index.html` and `privacy/index.html`.
Without that, returning visitors can get the new page with the old styling. For the same
reason, give a replaced image a new file name.

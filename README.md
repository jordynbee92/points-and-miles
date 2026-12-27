# Points and miles

Trips, points, credits and cards, as an app for a phone or a Mac. It is a plain web page with no build step, hosted on GitHub Pages.

- **No personal data belongs in this repository.** It holds only the app's code and made-up samples. Real data is in Firebase and opens only with the owner's login.
- `js/config.js` names the Firebase project. While it is `null`, the app shows the samples.
- `firestore.rules` is the database's lock. Changing it here does nothing until it is published in the Firebase console.
- `js/app.js` draws the app, `js/store.js` picks where data comes from, and `js/cloud.js` talks to Firebase.
- To ship a change, raise `VERSION` in `sw.js`.
- `data/offers.json` holds the public card offers on the Discover tab, refreshed once a day. `js/discover.js` draws them. Run `node tools/check-offers.mjs` before publishing a new file.

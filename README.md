## Mobile App (WebView Wrapper)

This app is a native-feeling wrapper around the Piece Projection website (`{{WEBSITE_URL}}`). Its only job is to let people install "the app" instead of re-typing the URL — it should never look or feel like a browser.

### Core behavior
- **Full-screen, chrome-free.** No address bar, no browser UI, no visible indication anywhere that this is a WebView. Status bar color should match the active theme (light/dark) rather than the OS default.
- **Theme.** Mirrors the website's light and dark themes exactly (tokens provided separately). App should follow system light/dark mode the same way the website does.
- **Launch sequence:**
  1. On open, show a branded screen: "Piece Projection" + a one-line description of what it is.
  2. While that's showing, check the device's internet connection in the background.
  3. If connected, load the website underneath and transition in once it's ready.
  4. If not connected, stay on the branded screen and show a "Check your connection" / Retry state — never the default browser/Google "no internet" page.
- **Mid-session connectivity loss.** If the user is navigating and a page fails to load (WiFi/data drops), don't show a broken page or system error. Return them to the same branded screen (name + description) with a retry option, styled consistently with the rest of the app.
- **Links:**
  - Links to pages on our own domain stay inside the app.
  - Links to other domains (social links, citations, etc.) open in the system browser, not inside the app.
- **Navigation.** Android hardware back button moves back through the site's page history (like browser back); if there's no history left, it exits the app as normal.
- **No browser tells.** No pull-to-refresh bounce, no long-press "open in browser"/copy-link context menu, no zoom controls, no visible loading spinners that look like a browser's — only our own branded loading/error states.

### Not in scope for this pass
- Offline caching of site content (planned for later once the website itself supports it)
- Push notifications
- Any native screens beyond the wrapper (splash, offline/retry state)
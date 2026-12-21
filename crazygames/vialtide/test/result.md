# Vialtide — CrazyGames package verification

Run at: 2026-12-21T22:57:44.127Z
Browser: Playwright Chromium
Package: crazygames/vialtide/vialtide-crazygames.zip (16 files, 705 KB unpacked)
Result: 44/44 passed

- PASS zip has index.html at its root
- PASS zip has at most 1500 files — 16 files
- PASS zip unpacks to at most 250 MB — 705 KB
- PASS index.html uses relative asset paths only
- PASS index.html loads the CrazyGames SDK v3
- PASS SDK local mode: game loading start/stop
- PASS new player reaches gameplay with zero clicks
- PASS initial download within 20 MB — 280 KB game + 29 KB SDK in 4 requests
- PASS UI text is English only
- PASS in-game tutorial shown on level 1
- PASS rewarded: SDK reported adStarted
- PASS rewarded: UI blocked during ad
- PASS rewarded: game paused during ad
- PASS rewarded: audio silent during ad — {"contexts":[],"media":[]}
- PASS rewarded: UI unblocked after ad
- PASS rewarded ad grants the extra vial
- PASS rewarded button locked after use this level
- PASS level 1 cleared with the solver solution
- PASS happytime on level clear
- PASS gameplay stop while the result is shown
- PASS extra vial caps the clear at 2 stars
- PASS level 2 loads without an ad
- PASS level 2 cleared with 3 stars at par
- PASS midgame: SDK reported adStarted
- PASS midgame: UI blocked during ad
- PASS midgame: game paused during ad
- PASS midgame: audio silent during ad — {"contexts":["suspended"],"media":[]}
- PASS midgame: UI unblocked after ad
- PASS midgame after 3 clears, then level 4
- PASS keyboard: number key selects a vial
- PASS levels panel lists 200 levels
- PASS daily goals panel opens
- PASS Daily Tide level starts
- PASS progress saved through SDK data (reload keeps level 4 unlocked)
- PASS no page errors
- PASS no 404s
- PASS 1440 desktop: every vial on screen
- PASS 1440 desktop: no page errors
- PASS sound plays after a tap
- PASS muteAudio=true keeps the game silent
- PASS 800x450: key controls fully on screen
- PASS 800x450: all text at least 11px — []
- PASS 390 phone: level 1 cleared by touch
- PASS 390 phone: no page errors

Initial download: 280 KB game + 29 KB SDK before first gameplay start

SDK events (desktop run):
- 0.4s game loading start
- 0.4s game loading stop
- 0.4s gameplay start
- 2.6s rewarded ad
- 2.6s gameplay stop
- 7.7s gameplay start
- 8.9s happytime
- 8.9s gameplay stop
- 22.3s gameplay start
- 23.9s happytime
- 23.9s gameplay stop
- 24.3s gameplay start
- 26.7s happytime
- 26.7s gameplay stop
- 27.1s midgame ad
- 32.1s gameplay start
- 46.3s gameplay stop
- 58.2s gameplay start
- 58.3s gameplay stop
- 59.4s gameplay start
- 59.5s gameplay stop
- 62.2s gameplay start
- 62.4s game loading start
- 62.4s game loading stop
- 62.4s gameplay start

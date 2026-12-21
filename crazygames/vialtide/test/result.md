# Vialtide — CrazyGames package verification

Run at: 2026-12-21T16:44:58.635Z
Browser: Playwright Chromium
Package: crazygames/vialtide/vialtide-crazygames.zip (6 files, 273 KB unpacked)
Result: 44/44 passed

- PASS zip has index.html at its root
- PASS zip has at most 1500 files — 6 files
- PASS zip unpacks to at most 250 MB — 273 KB
- PASS index.html uses relative asset paths only
- PASS index.html loads the CrazyGames SDK v3
- PASS SDK local mode: game loading start/stop
- PASS new player reaches gameplay with zero clicks
- PASS initial download within 20 MB — 272 KB game + 29 KB SDK in 4 requests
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

Initial download: 272 KB game + 29 KB SDK before first gameplay start

SDK events (desktop run):
- 0.4s game loading start
- 0.4s game loading stop
- 0.4s gameplay start
- 5.2s rewarded ad
- 5.2s gameplay stop
- 10.2s gameplay start
- 15.9s happytime
- 15.9s gameplay stop
- 17.4s gameplay start
- 22.6s happytime
- 22.6s gameplay stop
- 23.1s gameplay start
- 27.8s happytime
- 27.8s gameplay stop
- 28.3s midgame ad
- 33.3s gameplay start
- 33.5s gameplay stop
- 34.9s gameplay start
- 34.9s gameplay stop
- 36.7s gameplay start
- 36.9s game loading start
- 36.9s game loading stop
- 36.9s gameplay start

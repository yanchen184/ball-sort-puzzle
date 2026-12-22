# Vialtide — CrazyGames package verification

Run at: 2026-12-22T07:14:13.812Z
Browser: Playwright Chromium
Package: crazygames/vialtide/vialtide-crazygames.zip (16 files, 618 KB unpacked)
Result: 44/44 passed

- PASS zip has index.html at its root
- PASS zip has at most 1500 files — 16 files
- PASS zip unpacks to at most 250 MB — 618 KB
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
- 2.3s rewarded ad
- 2.3s gameplay stop
- 7.3s gameplay start
- 8.0s happytime
- 8.0s gameplay stop
- 18.7s gameplay start
- 19.4s happytime
- 19.5s gameplay stop
- 19.9s gameplay start
- 20.5s happytime
- 20.5s gameplay stop
- 20.9s midgame ad
- 25.9s gameplay start
- 35.7s gameplay stop
- 46.2s gameplay start
- 46.2s gameplay stop
- 49.5s gameplay start
- 49.7s game loading start
- 49.7s game loading stop
- 49.7s gameplay start

// GameBull hooks into the client's page. A classic script the build puts right AFTER their last script (salon.js), so their
// files stay exactly as delivered: their top-level functions (start, pick, overlay, finishRound, render, totalScore,
// scoreDetails, play) are globals that this file can wrap, and their top-level `let`s (lives, cleared, removedTiles, remaining,
// deadline, roundActive, paused, game) are shared with every classic script. The GameBull shell (main.tsx, a module) only
// talks to window.STClient below.
//
// This is the Tile Master hook layer (TILE_MASTER, live since 2026-10-15) as carried by Kappa Sushi Tile (KAPPA_SUSHI_TILE,
// 2026-12-21), on the salon re-dress of the same game: their engine.js, scoring.js, boards.js, data.js, design.js are
// byte-identical to both; app.js differs by the tile pictures and names (assets/salon/tools.png) and the label 消したタイル,
// audio.js by the music (assets/salon/salon-cafe-lounge.mp3), effects.js by sparkle.svg; new: salon.css (the whole look) and
// salon.js (presentation only: their ✂ SALON TILE mark glows on a match and turns pink on a lost life).
// A GameBull run (tournament / Score Challenge / solo / room), the client's design kept:
//  - their own PLAY (design.js + audio.js handlers): their start() = 180 s, 3 lives, their random layout from their 300, then the
//    GameBull run length (a challenge time limit or ?devSeconds moves their one deadline);
//  - their rules, tiles, tray, stage clears (+300), life loss (-100 and a new layout, score and clock carry on), their salon.js
//    reactions and their sounds are kept; the GameBull seed is only logged (their layouts are random);
//  - their run end is their own finishRound() -> overlay(): the end is handed to the shell; their result screen (合計スコア, the three
//    rows, スコア登録 button) never shows - the GameBull board replaces it. Their overlay() still runs, a moment later, because
//    un-hiding their #overlay is what stops their music (audio.js), their effects (effects.js) and their reactions (salon.js's
//    observer); gamebull.css keeps it invisible;
//  - Score Challenge: their board is dealt but frozen (their paused) under the GameBull 5..1 GO; early finish through their own
//    finishRound('target') when their HUD total reaches the target.
(function () {
  "use strict";
  var hooks = { onEnd: null };          // set by the shell: (facts, showClientEnd) => void
  var ending = true;                    // scoring is locked (no run live): true under the lobby, the intro and after the end
  var ended = true;                     // the end of the current run has been handed to the shell (once per run)
  var target = 0;                       // Score Challenge target (early finish), 0 = none
  var log = function (m) { console.log("[ST-GB] " + m); };
  var el = function (id) { return document.getElementById(id); };

  // Their home screen never shows (the GameBull lobby replaces it); their own PLAY button is still used to start a run.
  el("homeScreen").hidden = true;

  // The client's own shared scoring (their scoring.js, TileScoring.calculate, through their scoreDetails()): the board shows its
  // breakdown and GameBull receives its `score` (already floored at 0 by the client).
  function facts(reason) {
    var s = scoreDetails();
    return { reason: reason, tiles: removedTiles, cleared: cleared, lives: lives, lost: 3 - lives,
      tilePoints: s.tilePoints, clearPoints: s.clearPoints, lifePenalty: s.lifePenalty, rawScore: s.rawScore,
      total: s.score, scoringVersion: s.scoringVersion };
  }

  // ---- their run end: finishRound() -> overlay() ----
  var clientOverlay = overlay;
  overlay = function (title, text, label, fn) {
    if (ended) return;
    var f = facts(game.state);
    ending = true; ended = true;
    log("Client run end '" + f.reason + "': tiles " + f.tiles + ", stages " + f.cleared + ", lives lost " + f.lost + ", client score " + f.total +
      " (raw " + f.rawScore + ", scoring " + f.scoringVersion + ").");
    if (hooks.onEnd) hooks.onEnd(f, function () { clientOverlay(title, text, label, fn); });
    else clientOverlay(title, text, label, fn);
  };

  // ---- Score Challenge early finish (playbook section 12) ----
  // When their HUD total reaches the target: freeze input, wait one beat so the match that did it lands on screen, then end the
  // run through their own finishRound.
  var clientPick = pick;
  pick = function (id) {
    if (ending) return;
    clientPick(id);
    if (target > 0 && roundActive && !ending && totalScore() >= target) {
      ending = true; paused = true; render();
      log("Challenge target " + target + " reached at " + totalScore() + "; ending in 0.9 s.");
      // If the clock ran out during the beat, their own timeout already ended the run.
      setTimeout(function () { if (roundActive && !ended) finishRound("target"); }, 900);
    }
  };

  // ---- sound ----
  // GameBull mute = their own sound button (#muteButton: music and effects together, as their audio.js sets them; aria-pressed
  // = muted). Their page starts with sound on (their audio.js unmutes at its first load) and the GameBull default is sound on
  // too; the player's choice (their button, or the GameBull lobby's) is remembered in SalonTile_Muted. Their own key
  // (tile-master-muted) is Tile Master's and is kept apart by gb/storage-shim.js (SalonTile_client_muted here; Kappa Sushi Tile
  // has KappaSushiTile_client_muted), so the three games on the same origin never share a mute.
  var MUTE_KEY = "SalonTile_Muted";
  var pref = false, saved = null;           // pref: the player wants sound OFF
  try { saved = localStorage.getItem(MUTE_KEY); } catch (e) { /* private mode */ }
  pref = saved === "1";
  log("Sound " + (pref ? "OFF" : "ON") + (saved === null ? " (default: sound on, until the player chooses)." : " (the player's choice)."));
  function savePref() { try { localStorage.setItem(MUTE_KEY, pref ? "1" : "0"); } catch (e) { /* private mode */ } }
  var btn = el("muteButton"), internal = false;
  function theirMuted() { return btn.getAttribute("aria-pressed") === "true"; }
  // Put their switch in the wanted state with their own click handler (it saves into their shimmed key and starts / stops their
  // music through their own sync()).
  function setTheirs(wantMuted) {
    if (theirMuted() === wantMuted) return;
    internal = true;
    try { btn.click(); } finally { internal = false; }
  }
  btn.addEventListener("click", function () {
    if (internal) return;
    pref = theirMuted(); savePref();
    log("Their sound button: " + (pref ? "muted" : "sound on") + " (remembered).");
  });
  // iPhone / Safari: audio starts only inside a tap. Every tap with sound on calls their own play() with a name that has no clip:
  // it creates their audio elements inside the gesture, and in a run (their result screen hidden) it also (re)starts their music
  // (their play() does bgm.play()), which a run that began after a server call could not do by itself. Under the lobby / board
  // their result screen counts as open, so nothing plays. Audio session "playback" (iOS 16.4+): the silent switch does not mute.
  try { if (navigator.audioSession) { navigator.audioSession.type = "playback"; log("Audio session set to playback."); } } catch (e) { /* n/a */ }
  var unlocked = false;
  function unlockTap() {
    if (pref || theirMuted()) return;
    try {
      play("unlock");
      if (!unlocked) { unlocked = true; log("Game sound unlocked by a tap (their audio created inside the gesture)."); }
    } catch (e) { /* their audio not ready */ }
  }
  ["touchend", "pointerup", "click", "keydown"].forEach(function (t) { document.addEventListener(t, unlockTap, { capture: true, passive: true }); });

  // ---- free spots on their page (page pixels), measured from their own elements ----
  function box(r) { return r ? { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height } : null; }
  function rectOf(sel) { var e = document.querySelector(sel); return e ? e.getBoundingClientRect() : null; }

  window.STClient = {
    hooks: hooks,
    // Park the page under the lobby in the state of their own result screen: their music stays off, their effects pause and
    // salon.js clears its reactions until a run starts (their PLAY hides the result screen again, which resumes them).
    park: function () {
      ending = true;
      el("overlay").hidden = false;
    },
    // A run = their own PLAY, then the GameBull run length. hold = Score Challenge: the board is dealt but frozen under the 5..1
    // GO intro (their sound stays off until GO).
    start: function (runMs, challengeTarget, hold) {
      ending = false; ended = false; target = challengeTarget || 0;
      setTheirs(hold ? true : pref);        // before PLAY: their PLAY handler starts their music only when they are unmuted
      el("playButton").onclick();           // their design.js + audio.js handlers: home.hidden = true, start(), music
      deadline = Date.now() + runMs; remaining = runMs / 1000;
      if (hold) { roundActive = false; paused = true; }
      render();
      log("Their PLAY: " + (runMs / 1000) + " s on their clock, " + lives + " lives, layout " + game.boardId + " (their random pick)" +
        (hold ? ", frozen until GO" : "") + (target ? ", challenge target " + target : "") + "; sound " + (pref ? "off" : hold ? "on at GO" : "on") + ".");
    },
    go: function (runMs) {
      deadline = Date.now() + runMs; remaining = runMs / 1000;
      roundActive = true; paused = false; render();
      setTheirs(pref);
      log("Go: their clock runs (" + (runMs / 1000) + " s); sound " + (pref ? "off" : "on") + ".");
    },
    totalScore: function () { return totalScore(); },
    remaining: function () { return roundActive ? Math.max(0, (deadline - Date.now()) / 1000) : remaining; },
    deadline: function () { return deadline; },
    isRunning: function () { return roundActive && !ending; },
    // Their clock digits (#time: "03:00"), in page pixels, and a switch that hides them while the GameBull 10..1 is drawn over them.
    clock: function () {
      var t = el("time"); if (!t) return null;
      var r = t.getBoundingClientRect(); if (!r.width) return null;
      var cs = getComputedStyle(t);
      return { left: r.left, top: r.top, width: r.width, height: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2,
        fontPx: parseFloat(cs.fontSize) || 24, family: cs.fontFamily };
    },
    hideClock: function (hide) { var t = el("time"); if (t) { var v = hide ? "hidden" : ""; if (t.style.visibility !== v) t.style.visibility = v; } },
    // Their 9:16 box (.screen, centred in the window by their body grid: the page ground above and below it on tall phones, beside
    // it on wide windows, is free), their mute button (inside the box, top right), the strip under it (above their progress bar),
    // the window.
    spots: function () {
      var g = rectOf(".screen"); if (!g || !g.width) return null;
      var mute = rectOf("#muteButton"), prog = rectOf(".progress");
      var under = mute && prog ? { left: mute.left - 3, top: mute.bottom + 1, right: Math.min(g.right - 1, mute.right + 4), bottom: prog.top - 1 } : null;
      if (under) { under.width = under.right - under.left; under.height = under.bottom - under.top; }
      return { game: box(g), mute: box(mute), underMute: under, viewW: document.documentElement.clientWidth, viewH: document.documentElement.clientHeight };
    },
    muted: function () { return pref; },
    setMuted: function (v) {
      pref = !!v; savePref();
      setTheirs(pref);                       // under the lobby their result screen is open, so this starts no music
    },
    // Localhost autoplay only (gamebull/ui/DevAuto.tsx): their own pick() decides everything.
    game: function () { return game; },
    pick: function (id) { pick(id); },
  };
  window.dispatchEvent(new Event("stclient-ready"));
})();

(() => {
  if (location.hostname !== "www.youtube.com" || window.top !== window) return;

  const video = () => document.querySelector("#movie_player video, #shorts-player video");

  // Small on-screen message. Uses textContent because YouTube blocks innerHTML.
  let note, timer;
  function toast(text) {
    if (!note) {
      note = document.createElement("div");
      note.style.cssText = "position:fixed;left:24px;bottom:96px;z-index:2147483647;padding:10px 16px;border-radius:8px;background:#000d;color:#fff;font:14px Roboto,sans-serif";
    }
    note.textContent = text;
    document.body.appendChild(note);
    clearTimeout(timer);
    timer = setTimeout(() => note.remove(), 1800);
  }

  // Ad blocking: remove ad data before the player reads it.
  const strip = (o) => {
    for (const t of [o, o?.playerResponse]) {
      if (t && typeof t === "object") { delete t.adPlacements; delete t.adSlots; delete t.playerAds; }
    }
    return o;
  };
  const parse = JSON.parse;
  JSON.parse = function (...args) { return strip(parse.apply(this, args)); };
  const json = Response.prototype.json;
  Response.prototype.json = async function () { return strip(await json.call(this)); };
  let initial;
  Object.defineProperty(window, "ytInitialPlayerResponse", {
    configurable: true, get: () => initial, set: (v) => { initial = strip(v); }
  });

  // Fallback for ads that still get through, and hide promoted boxes.
  setInterval(() => {
    document.querySelector(".ytp-skip-ad-button, .ytp-ad-skip-button-modern")?.click();
    const v = document.querySelector("#movie_player.ad-showing video");
    if (v && Number.isFinite(v.duration)) v.currentTime = v.duration;
  }, 300);
  addEventListener("DOMContentLoaded", () => {
    const style = document.createElement("style");
    style.textContent = "ytd-ad-slot-renderer, ytd-rich-item-renderer:has(ytd-ad-slot-renderer), #masthead-ad, #player-ads, ytd-promoted-sparkles-web-renderer, .ytp-ad-overlay-container { display: none !important; }";
    document.head.appendChild(style);
  });

  // Loudness leveling through Web Audio.
  let audio, source, comp, wired, level = false;
  function toggleLevel() {
    const v = video();
    if (!v) return;
    audio ||= new AudioContext();
    if (wired !== v) {
      source?.disconnect();
      source = v.ytdeskSource ||= audio.createMediaElementSource(v);
      wired = v;
    }
    comp ||= new DynamicsCompressorNode(audio, { threshold: -30, ratio: 6 });
    level = !level;
    source.disconnect(); comp.disconnect();
    if (level) source.connect(comp).connect(audio.destination);
    else source.connect(audio.destination);
    audio.resume();
    toast(level ? "Loudness leveling on" : "Loudness leveling off");
  }
  let onTop = false, sleep;
  let sleepMinutes = 0;

  // Shortcuts. Space, arrows, F, T and M already work in YouTube.
  addEventListener("keydown", async (e) => {
    const key = e.key.toLowerCase();
    let action;
    if (e.key === "F11") action = async () => {
      const win = window.__TAURI__.window.getCurrentWindow();
      await win.setFullscreen(!(await win.isFullscreen()));
    };
    else if (e.ctrlKey && key === "k") action = () => document.querySelector("input[name=search_query]")?.focus();
    else if (e.ctrlKey && e.key === "ArrowRight") action = () => document.querySelector(".ytp-next-button")?.click();
    else if (e.ctrlKey && e.key === "ArrowLeft") action = () => history.back();
    else if (e.altKey && key === "p") action = () => video()?.requestPictureInPicture();
    else if (e.altKey && key === "n") action = toggleLevel;
    else if (e.altKey && key === "l") action = () => {
      const v = video();
      if (v) { v.loop = !v.loop; toast(v.loop ? "Loop on" : "Loop off"); }
    };
    else if (e.altKey && key === "t") action = async () => {
      await window.__TAURI__.window.getCurrentWindow().setAlwaysOnTop(!onTop);
      onTop = !onTop;
      toast(onTop ? "Always on top" : "Normal window");
    };
    else if (e.altKey && key === "s") action = () => {
      sleepMinutes = sleepMinutes >= 60 ? 0 : sleepMinutes + 15;
      clearTimeout(sleep);
      if (sleepMinutes) sleep = setTimeout(() => { video()?.pause(); sleepMinutes = 0; }, sleepMinutes * 60000);
      toast(sleepMinutes ? `Pausing in ${sleepMinutes} minutes` : "Sleep timer off");
    };
    if (!action) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    try { await action(); } catch (err) { toast("That didn't work: " + err.message); }
  }, true);

  // Remember playback speed between videos.
  document.addEventListener("ratechange", (e) => {
    if (e.target === video()) localStorage.setItem("ytdesk-rate", e.target.playbackRate);
  }, true);
  document.addEventListener("loadedmetadata", (e) => {
    const rate = Number(localStorage.getItem("ytdesk-rate"));
    if (rate && e.target === video()) e.target.playbackRate = rate;
  }, true);

  // SponsorBlock: skip sponsor segments marked by the community.
  let currentId, segments = [];
  async function load(id) {
    segments = [];
    try {
      const res = await fetch(`https://sponsor.ajay.app/api/skipSegments?videoID=${encodeURIComponent(id)}&categories=${encodeURIComponent('["sponsor","selfpromo","interaction","intro","outro"]')}`);
      if (res.ok) {
        const data = await res.json();
        if (id === currentId) segments = data.filter((s) => s.actionType === "skip");
      }
    } catch { /* offline or blocked: play normally */ }
  }
  setInterval(() => {
    const id = new URLSearchParams(location.search).get("v");
    if (id !== currentId) { currentId = id; if (id) load(id); else segments = []; }
    const v = video();
    if (!v || document.querySelector(".ad-showing")) return;
    for (const { segment: [start, end] } of segments) {
      if (v.currentTime >= start && v.currentTime < end - 0.5) {
        v.currentTime = end;
        toast("Skipped segment");
      }
    }
  }, 500);
})();

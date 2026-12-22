(() => {
  if (location.hostname !== "www.youtube.com" || window.top !== window) return;

  const video = () => document.querySelector("#movie_player video, #shorts-player video");

  // Small on-screen message. Uses textContent because YouTube blocks innerHTML.
  let note, timer;
  function toast(text) {
    if (!note) {
      note = document.createElement("div");
      note.style.cssText = "position:fixed;left:24px;bottom:24px;z-index:99999;padding:10px 16px;border-radius:8px;background:#000d;color:#fff;font:14px Roboto,sans-serif";
    }
    note.textContent = text;
    document.body.appendChild(note);
    clearTimeout(timer);
    timer = setTimeout(() => note.remove(), 1800);
  }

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
      const res = await fetch(`https://sponsor.ajay.app/api/skipSegments?videoID=${encodeURIComponent(id)}&category=sponsor`);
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
        toast("Skipped sponsor");
      }
    }
  }, 500);
})();

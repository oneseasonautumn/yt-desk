(() => {
  if (location.hostname !== "www.youtube.com" || window.top !== window) return;

  const css = `
  html, html[dark] { --yt-spec-base-background:#030303; --yt-spec-raised-background:#212121; --ytd-rich-item-row-usable-width:100%; }
  body, ytd-app, #masthead-container ytd-masthead, #background.ytd-masthead { background:#030303 !important; }
  ytd-masthead { border-bottom:1px solid #ffffff14; }
  ytd-topbar-logo-renderer { display:none !important; }
  ytd-mini-guide-renderer, ytd-guide-renderer, tp-yt-app-drawer #contentContainer { background:#030303 !important; border-right:1px solid #ffffff14; }
  ytd-guide-entry-renderer, yt-chip-cloud-chip-renderer, ytd-thumbnail, yt-thumbnail-view-model { border-radius:8px !important; overflow:hidden; }
  ytd-app { padding-bottom:80px; }
  #yd-bar { position:fixed; left:0; right:0; bottom:0; height:72px; z-index:2147483600; display:grid; grid-template-columns:1fr minmax(0,1.4fr) 1fr; align-items:center; gap:16px; padding:8px 16px 0; background:#212121; color:#fff; font:14px Roboto,sans-serif; }
  #yd-bar[hidden], html:has(:fullscreen) #yd-bar { display:none; }
  #yd-bar div { display:flex; align-items:center; gap:12px; min-width:0; }
  #yd-bar button { background:none; border:0; color:#fff; padding:6px; cursor:pointer; border-radius:50%; display:flex; }
  #yd-bar button:hover { background:#ffffff1f; }
  #yd-bar input { accent-color:#f03; cursor:pointer; }
  #yd-seek { position:absolute; top:-6px; left:0; width:100%; margin:0; height:12px; }
  #yd-bar img { width:64px; height:40px; object-fit:cover; border-radius:4px; }
  #yd-meta { display:block !important; overflow:hidden; white-space:nowrap; }
  #yd-meta b, #yd-meta span { display:block; overflow:hidden; text-overflow:ellipsis; }
  #yd-meta span, #yd-time { color:#aaa; }
  #yd-right { justify-content:flex-end; }
  html.yd-theater { overflow:hidden; }
  html.yd-theater #masthead-container { display:none !important; }
  html.yd-theater #movie_player { position:fixed !important; top:0; left:0; width:100vw !important; height:calc(100vh - 72px) !important; z-index:2147483000; background:#000; }
  html.yd-theater #movie_player::before { content:""; position:absolute; inset:-60px; background:var(--yd-art) center/cover; filter:blur(50px) brightness(.4); }
  html.yd-theater #movie_player .html5-video-container { height:100%; }
  html.yd-theater #movie_player video { top:5% !important; left:5% !important; width:90% !important; height:90% !important; object-fit:contain; }`;

  const el = (tag, props = {}, ...kids) => {
    const n = Object.assign(document.createElement(tag), props);
    n.append(...kids);
    return n;
  };
  const button = (label, path, onclick) => {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "24");
    svg.setAttribute("fill", "currentColor");
    const p = document.createElementNS(ns, "path");
    p.setAttribute("d", path);
    svg.append(p);
    const b = el("button", { title: label, ariaLabel: label, onclick }, svg);
    b.icon = p;
    return b;
  };

  addEventListener("DOMContentLoaded", () => {
    const root = document.documentElement;
    root.setAttribute("dark", "");
    document.head.append(el("style", { textContent: css }));

    const player = () => document.getElementById("movie_player");
    const video = () => player()?.querySelector("video");
    const theater = (on) => {
      root.classList.toggle("yd-theater", on && location.pathname === "/watch");
      dispatchEvent(new Event("resize"));
    };
    const PLAY = "M8 5v14l11-7z", PAUSE = "M6 5h4v14H6zM14 5h4v14h-4z";

    const seek = el("input", { id: "yd-seek", type: "range", min: 0, max: 1000, ariaLabel: "Seek",
      oninput: () => { const v = video(); if (v?.duration) v.currentTime = seek.value / 1000 * v.duration; } });
    const play = button("Play or pause", PLAY, () => { const v = video(); if (v) v.paused ? v.play() : v.pause(); });
    const time = el("span", { id: "yd-time" });
    const art = el("img", { alt: "" });
    const title = el("b"), author = el("span");
    const volume = el("input", { type: "range", min: 0, max: 100, ariaLabel: "Volume",
      oninput: () => { player()?.unMute(); player()?.setVolume(Number(volume.value)); } });

    const bar = el("footer", { id: "yd-bar", hidden: true }, seek,
      el("div", {},
        button("Back", "M6 6h2v12H6zm3.5 6 8.500 6V6z", () => history.back()),
        play,
        button("Next video", "M6 18l8.500-6L6 6zM16 6v12h2V6z", () => player()?.nextVideo()),
        time),
      el("div", {}, art, el("div", { id: "yd-meta" }, title, author)),
      el("div", { id: "yd-right" }, volume,
        button("Theater mode (Alt+V)", "M3 5h18v14H3zm2 2v10h14V7z", () => theater(!root.classList.contains("yd-theater")))));
    document.body.append(bar);

    addEventListener("keydown", (e) => {
      if (e.altKey && e.key.toLowerCase() === "v") { e.preventDefault(); theater(!root.classList.contains("yd-theater")); }
      else if (e.key === "Escape") theater(false);
    }, true);
    addEventListener("yt-navigate-finish", () => theater(root.classList.contains("yd-theater")));

    const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
    setInterval(() => {
      const v = video(), data = player()?.getVideoData?.();
      bar.hidden = !(v && data?.video_id);
      if (bar.hidden) return;
      const src = `https://i.ytimg.com/vi/${data.video_id}/mqdefault.jpg`;
      if (art.src !== src) { art.src = src; root.style.setProperty("--yd-art", `url("${src}")`); }
      title.textContent = data.title;
      author.textContent = data.author;
      play.icon.setAttribute("d", v.paused ? PLAY : PAUSE);
      const total = Number.isFinite(v.duration) ? v.duration : 0;
      seek.value = total ? v.currentTime / total * 1000 : 0;
      time.textContent = `${clock(v.currentTime)} / ${clock(total)}`;
      volume.value = player().getVolume?.() ?? 100;
    }, 500);
  });
})();

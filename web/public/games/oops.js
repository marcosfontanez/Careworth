(() => {
  const page = document.querySelector(".oops");
  if (!page) return;
  const find = selector => page.querySelector(selector);
  const guideMenu = find(".guide-choices");
  const guides = Array.from(guideMenu.querySelectorAll("button"));
  const portrait = find(".guide-picture");
  const voice = find(".guide-voice");
  const speak = voice.querySelector("button");
  const status = voice.querySelector("small");
  let active, call;

  function stopVoice() {
    call?.pause();
    call = null;
    status.textContent = "";
  }

  function choose(button) {
    if (button === active) return;
    stopVoice();
    active = button;
    guides.forEach(guide => {
      const selected = guide === active;
      guide.setAttribute("aria-pressed", selected);
      // Keep the tallest profile's space so selecting a pal never moves the controls.
      find("#guide-" + guide.dataset.guide).style.visibility = selected ? "visible" : "hidden";
    });
    const profile = find("#guide-" + button.dataset.guide);
    portrait.replaceChildren(button.querySelector("img").cloneNode());
    speak.querySelector("span").textContent = "Hear " + profile.querySelector("h3").textContent;
    speak.setAttribute("aria-label", speak.textContent.trim() + " call " + profile.querySelector("b").textContent);
  }

  guides.forEach((button, index) => {
    button.addEventListener("click", () => choose(button));
    button.addEventListener("keydown", event => {
      const offset = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (!offset) return;
      event.preventDefault();
      const next = guides[(index + offset + guides.length) % guides.length];
      next.focus();
      choose(next);
    });
  });
  const linkedGuide = hash => guides.find(button => hash === "#guide-" + button.dataset.guide);
  choose(linkedGuide(location.hash) || guides[0]);
  guideMenu.hidden = portrait.hidden = voice.hidden = false;
  // The same fragment also leads to the full profile when scripts are off.
  page.querySelectorAll(".cast a").forEach(link => {
    link.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      choose(linkedGuide(link.hash));
    });
  });
  window.addEventListener("hashchange", () => {
    const guide = linkedGuide(location.hash);
    if (guide) choose(guide);
  });

  speak.addEventListener("click", () => {
    stopVoice();
    const audio = new Audio("/games/media/oops/" + active.dataset.guide + ".mp3");
    call = audio;
    audio.play().catch(() => {
      if (call === audio) status.textContent = "This voice clip couldn’t play. Try again.";
    });
  });

  const viewer = find(".oops-viewer");
  if (typeof viewer.showModal !== "function") return; // Plain links still open each file.
  const media = find(".viewer-media");
  const controls = find(".viewer-controls");
  const title = find("#viewer-title");
  const note = find(".viewer-note");
  const photos = Array.from(page.querySelectorAll(".photo-grid a"));
  let current = 0;
  let opener;

  function showPhoto(index) {
    current = (index + photos.length) % photos.length;
    const link = photos[current];
    const photo = link.querySelector("img").cloneNode();
    photo.loading = "eager";
    media.replaceChildren(photo);
    title.textContent = link.parentElement.querySelector("h3").textContent;
    const extra = link.dataset.note ? " · " + link.dataset.note : "";
    controls.querySelector("span").textContent = (current + 1) + " / " + photos.length + extra;
    controls.hidden = false;
    note.textContent = "";
  }

  function showVideo(link) {
    controls.hidden = true;
    title.textContent = link.dataset.title;
    note.textContent = link.classList.contains("watch-gameplay")
      ? "Silent gameplay · Five Mitt stickers link up against Latchling. A big pop and a Starbell help Zip’s team earn three stars."
      : "Opening film · 32 seconds · English with captions";
    const video = document.createElement("video");
    video.controls = true;
    video.playsInline = true;
    video.poster = link.dataset.poster;
    video.src = link.href;
    video.setAttribute("aria-label", title.textContent);
    media.replaceChildren(video);
    // The film has open captions. Mirror them below the controls on smaller screens.
    if (link.classList.contains("watch-opening")) {
      const compact = matchMedia("(max-width: 900px), (max-height: 520px)");
      const info = note.textContent;
      const track = document.createElement("track");
      track.kind = "metadata";
      track.src = "/games/media/oops/opening.vtt";
      video.append(track);
      track.track.mode = "hidden";
      track.addEventListener("cuechange", () => {
        if (!media.contains(video) || video.error) return;
        const cue = track.track.activeCues?.[0];
        note.textContent = compact.matches ? (cue?.text || "\u00a0") : info;
      });
    }
    video.addEventListener("error", () => {
      if (media.contains(video)) note.textContent = "This video couldn’t load. Close the player and try again.";
    });
    video.play().catch(() => {
      if (!video.error && media.contains(video)) note.textContent = "Press play to start the video.";
    });
  }

  page.querySelectorAll(".photo-grid a, .watch-opening, .watch-gameplay").forEach(link => {
    link.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      stopVoice();
      opener = link;
      if (link.dataset.title) showVideo(link);
      else showPhoto(photos.indexOf(link));
      viewer.showModal();
    });
  });

  controls.firstElementChild.addEventListener("click", () => showPhoto(current - 1));
  controls.lastElementChild.addEventListener("click", () => showPhoto(current + 1));
  viewer.addEventListener("keydown", event => {
    if (controls.hidden) return;
    if (event.key === "ArrowLeft") showPhoto(current - 1);
    if (event.key === "ArrowRight") showPhoto(current + 1);
  });
  find(".viewer-close").addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", event => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener("close", () => {
    media.querySelector("video")?.pause();
    media.replaceChildren();
    opener?.focus({ preventScroll: true });
  });
  window.addEventListener("pagehide", () => {
    stopVoice();
    if (viewer.open) viewer.close();
  });
})();

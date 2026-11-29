const player = document.querySelector("#player");
const clipChoices = Array.from(document.querySelectorAll(".clip-choice"));
const clipTitle = document.querySelector("#clip-title");
const clipDescription = document.querySelector("#clip-description");

function normalClick(event) {
  return !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0;
}

for (const choice of clipChoices) {
  choice.addEventListener("click", event => {
    if (!normalClick(event)) return;
    event.preventDefault();
    if (choice.getAttribute("aria-current") !== "true") {
      for (const item of clipChoices) item.removeAttribute("aria-current");
      choice.setAttribute("aria-current", "true");
      clipTitle.textContent = choice.querySelector("strong").textContent;
      clipDescription.textContent = choice.dataset.description;
      player.setAttribute("aria-label", clipTitle.textContent);
      player.poster = choice.dataset.poster;
      player.src = choice.href;
    }
    // On browsers that require a separate tap, the native controls remain available.
    player.play().catch(() => {});
  });
}

const filters = document.querySelector(".filters");
const shots = Array.from(document.querySelectorAll(".shot"));
const viewer = document.querySelector("#viewer");
const preview = document.querySelector("#full-image");
let visibleShots = shots;
let selection = 0;

filters.hidden = false;
filters.addEventListener("click", event => {
  const filter = event.target.closest("button");
  if (!filter) return;
  const group = filter.dataset.filter;
  for (const button of filters.querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button === filter));
  }
  for (const shot of shots) shot.hidden = group !== "all" && shot.dataset.group !== group;
  visibleShots = shots.filter(shot => !shot.hidden);
  document.querySelector("#gallery-count").textContent = visibleShots.length + " screenshots";
});

function showShot(index) {
  selection = (index + visibleShots.length) % visibleShots.length;
  const shot = visibleShots[selection];
  preview.src = shot.querySelector("a").href;
  preview.alt = shot.querySelector("img").alt;
  document.querySelector("#viewer-title").textContent =
    shot.querySelector(".shot-meta").textContent + " · " + shot.querySelector(".shot-name").textContent;
  document.querySelector("#position").textContent = (selection + 1) + " / " + visibleShots.length;
}

if (typeof viewer.showModal === "function") {
  for (const shot of shots) {
    shot.querySelector("a").addEventListener("click", event => {
      if (!normalClick(event)) return;
      event.preventDefault();
      showShot(visibleShots.indexOf(shot));
      viewer.showModal();
    });
  }
  document.querySelector(".close").addEventListener("click", () => viewer.close());
  document.querySelector("#previous").addEventListener("click", () => showShot(selection - 1));
  document.querySelector("#next").addEventListener("click", () => showShot(selection + 1));
  viewer.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      showShot(selection + (event.key === "ArrowLeft" ? -1 : 1));
    }
  });
  viewer.addEventListener("click", event => {
    const bounds = viewer.getBoundingClientRect();
    if (event.target === viewer && (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom)) viewer.close();
  });
  let startTouch = null;
  preview.addEventListener("touchstart", event => {
    startTouch = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive: true});
  preview.addEventListener("touchend", event => {
    if (!startTouch || event.touches.length) return;
    const dx = event.changedTouches[0].clientX - startTouch.clientX;
    const dy = event.changedTouches[0].clientY - startTouch.clientY;
    startTouch = null;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) showShot(selection + (dx < 0 ? 1 : -1));
  }, {passive: true});
  preview.addEventListener("touchcancel", () => { startTouch = null; });
}

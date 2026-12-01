// ZoneArts owns building 63 in normal play. Load its alternate model only when selected.
(function () {
  const params = new URLSearchParams(location.search);
  const off = params.get("zarts") !== "0" || params.get("shall") === "0";
  const state = window.StudentHall = {ready: false, off, stats: {}};
  if (off) return;

  const loader = new URL(document.currentScript.src);
  const model = document.createElement("script");
  model.src = new URL("student-hall.js" + loader.search, loader).href;
  model.onerror = () => {
    state.off = true;
    state.error = "Could not load alternate building 63";
    console.warn("[StudentHall]", state.error);
  };
  document.head.appendChild(model);
})();

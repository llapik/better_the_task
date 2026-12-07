const MurDesign = (() => {
  const repo = "llapik/better_the_task";
  const path = "community/design.json";
  const raw = "https://raw.githubusercontent.com/" + repo + "/main/" + path;
  const defaults = {
    group: { color: "#db936e", pattern: "glow" },
    teacher: { color: "#ae428b", pattern: "grid" }
  };
  function valid(data) {
    return ["group", "teacher"].every(key => /^#[0-9a-f]{6}$/i.test(data?.[key]?.color)
      && ["glow", "grid", "dots", "stripes", "plain"].includes(data[key].pattern));
  }
  return { repo, path, raw, defaults, valid };
})();

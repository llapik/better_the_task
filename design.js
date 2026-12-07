const MurDesign = (() => {
  const repo = "llapik/better_the_task";
  const path = "community/design.json";
  const raw = "https://raw.githubusercontent.com/" + repo + "/main/" + path;
  const defaults = {
    group: { color: "#db936e", pattern: "glow" },
    teacher: { color: "#ae428b", pattern: "grid" }
  };
  function target(link) {
    const url = new URL(link);
    if (url.origin !== "https://odinochnek.ru") throw Error("Нужна ссылка на odinochnek.ru.");
    const page = MurPreferences.contextFor(url);
    if (!page.schedule || !page.key.includes("?")) throw Error("Открой расписание группы, преподавателя или кабинета и скопируй его адрес.");
    return page;
  }
  function valid(data) {
    return ["group", "teacher"].every(key => /^#[0-9a-f]{6}$/i.test(data?.[key]?.color)
      && ["glow", "grid", "dots", "stripes", "plain"].includes(data[key].pattern));
  }
  return { repo, path, raw, defaults, valid, target };
})();

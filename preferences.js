const MurPreferences = (() => {
  const themes = ["peach", "mint", "lilac", "site"];
  const catModes = ["sticker", "paws", "off"];
  const stikhnin = "Стихнин Александр Дмитриевич";

  function contextFor(url) {
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const schedule = path === "/mgrk/student/raspisanie";
    const teacher = schedule ? url.searchParams.get("teacher")?.trim() : "";
    const teacherId = schedule ? url.searchParams.get("teacher_id")?.trim() : "";
    const group = schedule ? url.searchParams.get("group")?.trim() : "";
    const cabinet = schedule ? url.searchParams.get("cabinet")?.trim() : "";
    const phonk = schedule && (teacherId === "50" || (!teacherId && teacher === stikhnin));

    let profile = "";
    let label = decodePath(path);
    if (phonk) {
      profile = "teacher_id=50";
      label = "Стихнин А. Д.";
    } else if (teacher || teacherId) {
      profile = teacherId ? "teacher_id=" + encodeURIComponent(teacherId) : "teacher=" + encodeURIComponent(teacher);
      label = teacher || "Преподаватель";
    } else if (group) {
      profile = "group=" + encodeURIComponent(group);
      label = "Группа " + group;
    } else if (cabinet) {
      profile = "cabinet=" + encodeURIComponent(cabinet);
      label = "Кабинет " + cabinet;
    } else if (schedule) {
      label = "Расписание";
    }

    const crew = group === "ИС-III-2" && !teacher && !teacherId;
    return {
      key: "mur:" + path + (profile ? "?" + profile : ""),
      schedule,
      phonk,
      edition: phonk ? "bar" : crew ? "crew" : "",
      enabledByDefault: phonk || crew,
      label
    };
  }

  function decodePath(path) {
    if (path === "/mgrk") return "Выбор группы";
    try {
      return decodeURI(path);
    } catch {
      return path;
    }
  }

  function normalize(saved, context) {
    const illustrated = Boolean(context.edition) && saved?.illustrated !== false;
    // Earlier releases stored "shared" even when the banner had never been edited.
    const usePoster = illustrated && saved?.illustrated === undefined;
    const baseCats = context.schedule ? "paws" : "sticker";
    return {
      enabled: typeof saved?.enabled === "boolean" ? saved.enabled : context.enabledByDefault,
      illustrated,
      sides: Boolean(context.edition) && saved?.sides !== false,
      theme: context.phonk ? "phonk" : themes.includes(saved?.theme) ? saved.theme : "peach",
      cats: context.phonk ? "off" : catModes.includes(saved?.cats) ? saved.cats : baseCats,
      backdrop: ["glow", "grid", "dots", "stripes", "plain"].includes(saved?.backdrop) ? saved.backdrop : "shared",
      wallpaper: MurBanner.valid(saved?.wallpaper) ? saved.wallpaper : "shared",
      banner: MurBanner.valid(saved?.banner) ? saved.banner : (usePoster ? "theme" : "shared"),
      cards: ["soft", "lined"].includes(saved?.cards) ? saved.cards : "theme",
      compact: context.schedule && saved?.compact === true,
      rails: context.phonk && saved?.rails !== false
    };
  }

  async function read(context) {
    const values = await chrome.storage.local.get([context.key, "design"]);
    context.enabledByDefault = context.enabledByDefault || !!values.design?.pages?.[context.key];
    return normalize(values[context.key], context);
  }

  return { contextFor, normalize, read };
})();

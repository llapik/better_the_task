const byId = id => document.getElementById(id);
const { repo, path, defaults, valid } = MurDesign;
const endpoint = "https://api.github.com/repos/" + repo + "/contents/" + path;
let draft = structuredClone(defaults);
let sha;
function render() {
  const teacher = byId("profile").value === "teacher";
  const settings = draft[byId("profile").value];
  byId("color").value = settings.color;
  byId("pattern").value = settings.pattern;
  const preview = byId("preview");
  const wallpaper = settings.wallpaper ?? "theme";
  byId("wallpaper").querySelector('[value="upload"]').hidden = !MurBanner.uploaded(wallpaper);
  byId("wallpaper").value = MurBanner.uploaded(wallpaper) ? "upload" : wallpaper;
  MurBanner.paint(preview, wallpaper, true);
  const banner = settings.banner ?? (teacher ? "theme" : "cat");
  byId("banner").querySelector('[value="upload"]').hidden = !MurBanner.uploaded(banner);
  byId("banner").value = MurBanner.uploaded(banner) ? "upload" : banner;
  MurBanner.paint(preview.querySelector("article"), banner === "theme" && teacher ? "tokyo" : banner);
  preview.dataset.pattern = settings.pattern;
  preview.style.setProperty("--tint", settings.color);
  preview.style.setProperty("--wash", settings.color + "40");
  preview.style.setProperty("--base", teacher ? "#211a24" : "#f3e7df");
  preview.style.setProperty("--ink", teacher ? "#fff2fa" : "#362822");
  byId("sample").textContent = teacher ? "Стихнин А. Д." : "ИС-III-2";
}
function lock(busy) {
  for (const id of ["profile", "color", "pattern", "banner", "banner-file", "wallpaper", "wallpaper-file", "reload"]) byId(id).disabled = busy;
  byId("submit").disabled = busy || !sha;
}
async function load() {
  lock(true);
  try {
    const response = await fetch(endpoint + "?ref=main", { cache: "no-store" });
    if (!response.ok) throw Error();
    const file = await response.json();
    const design = JSON.parse(atob(file.content));
    if (!valid(design)) throw Error();
    draft = design;
    sha = file.sha;
    render();
    byId("status").textContent = "Загружена опубликованная версия.";
  } catch {
    sha = null;
    byId("status").textContent = "Не удалось загрузить общие настройки. Проверь подключение и повтори загрузку.";
  } finally { lock(false); }
}
byId("profile").onchange = render;
for (const field of ["banner", "wallpaper"]) {
  byId(field + "-file").onchange = async event => {
    const file = event.target.files[0];
    if (!file) return;
    lock(true);
    try {
      draft[byId("profile").value][field] = await MurBanner.read(file);
      render();
      byId("status").textContent = "Фото готово к публикации.";
    } catch (error) { byId("status").textContent = error.message; }
    finally { event.target.value = ""; lock(false); }
  };
}
for (const field of ["color", "pattern", "banner", "wallpaper"]) {
  byId(field).oninput = () => { draft[byId("profile").value][field] = byId(field).value; render(); };
}
byId("reload").onclick = load;
byId("publish").onsubmit = async event => {
  event.preventDefault();
  if (!sha) return;
  lock(true);
  const token = byId("token").value.trim();
  byId("token").value = "";
  try {
    const response = await fetch(endpoint, {
      method: "PUT",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ branch: "main", message: "Обновить оформление расписания", sha,
        content: btoa(JSON.stringify(draft, null, 2) + "\n") })
    });
    if (!response.ok) {
      if (response.status === 409) {
        sha = null;
        throw Error("Другой редактор уже внёс изменения. Загрузи актуальную версию перед новой правкой.");
      }
      throw Error("GitHub отклонил публикацию (" + response.status + "). Проверь права токена и доступ к main.");
    }
    sha = (await response.json()).content.sha;
    await chrome.storage.local.set({ design: draft, designChecked: Date.now() });
    byId("status").textContent = "Оформление опубликовано.";
  } catch (error) { byId("status").textContent = error.message; }
  finally { lock(false); }
};
render();
load();

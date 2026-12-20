const byId = id => document.getElementById(id);
const { repo, path, defaults, valid } = MurDesign;
const endpoint = "https://api.github.com/repos/" + repo + "/contents/" + path;
let draft = structuredClone(defaults);
let published;
let sha;
let target;
function isTarget() { return byId("profile").value === "page"; }
function values() {
  if (!isTarget()) return draft[byId("profile").value];
  return { ...draft[target.phonk ? "teacher" : "group"], ...draft.pages?.[target.key] };
}
function edit(field, value) {
  if (isTarget()) {
    draft.pages ??= {};
    draft.pages[target.key] ??= {};
    draft.pages[target.key][field] = value;
  } else draft[byId("profile").value][field] = value;
}
function selectTarget(link) {
  target = MurDesign.target(link);
  const select = byId("profile");
  select.querySelector('[value="page"]')?.remove();
  const identity = target.label === "Преподаватель" ? decodeURIComponent(target.key.split("?")[1]) : target.label;
  select.add(new Option("Только это расписание · " + identity, "page"));
  select.value = "page";
  render();
}
byId("target-form").onsubmit = event => {
  event.preventDefault();
  try {
    selectTarget(byId("target-url").value.trim());
    byId("target-error").textContent = "";
  } catch (error) { byId("target-error").textContent = error.message; }
};
function render() {
  const teacher = isTarget() ? target.phonk : byId("profile").value === "teacher";
  const settings = values();
  const edition = isTarget() ? target.edition : teacher ? "bar" : "";
  document.documentElement.dataset.murEdition = edition;
  byId("color").value = settings.color;
  byId("pattern").value = settings.pattern;
  const preview = byId("preview");
  const wallpaper = settings.wallpaper ?? "theme";
  byId("wallpaper").querySelector('[value="upload"]').hidden = !MurBanner.uploaded(wallpaper);
  byId("wallpaper").value = MurBanner.uploaded(wallpaper) ? "upload" : wallpaper;
  MurBanner.paint(preview, wallpaper, true);
  const banner = settings.banner ?? (edition ? "theme" : "cat");
  byId("banner").querySelector('[value="upload"]').hidden = !MurBanner.uploaded(banner);
  byId("banner").value = MurBanner.uploaded(banner) ? "upload" : banner;
  MurBanner.paint(preview.querySelector("article"), banner);
  preview.dataset.pattern = settings.pattern;
  preview.style.setProperty("--tint", settings.color);
  preview.style.setProperty("--wash", settings.color + "40");
  preview.style.setProperty("--base", edition ? "#211a24" : "#f3e7df");
  preview.style.setProperty("--ink", edition ? "#fff2fa" : "#362822");
  byId("sample").textContent = isTarget() ? target.label : teacher ? "Стихнин А. Д." : "Расписание";
}
function lock(busy) {
  for (const id of ["target-url", "open-target", "profile", "color", "pattern", "banner", "banner-file", "wallpaper", "wallpaper-file", "reload"]) byId(id).disabled = busy;
  byId("submit").disabled = busy || !sha;
}
async function load() {
  lock(true);
  try {
    const response = await fetch(endpoint + "?ref=main", { cache: "no-store" });
    if (!response.ok) throw Error();
    const file = await response.json();
    let design;
    if (file.encoding === "none") {
      const raw = await fetch(file.git_url, { headers: { Accept: "application/vnd.github.raw+json" } });
      if (!raw.ok) throw Error();
      design = await raw.json();
    } else design = JSON.parse(atob(file.content));
    if (!valid(design)) throw Error();
    published = structuredClone(design);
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
      edit(field, await MurBanner.read(file));
      render();
      byId("status").textContent = "Фото готово к публикации.";
    } catch (error) { byId("status").textContent = error.message; }
    finally { event.target.value = ""; lock(false); }
  };
}
for (const field of ["color", "pattern", "banner", "wallpaper"]) {
  byId(field).oninput = () => { edit(field, byId(field).value); render(); };
}
byId("reload").onclick = load;
byId("publish").onsubmit = async event => {
  event.preventDefault();
  if (!sha) return;
  const update = structuredClone(published);
  if (isTarget()) {
    update.pages ??= {};
    update.pages[target.key] = draft.pages?.[target.key] ?? {};
  } else update[byId("profile").value] = draft[byId("profile").value];
  lock(true);
  const token = byId("token").value.trim();
  byId("token").value = "";
  try {
    const response = await fetch(endpoint, {
      method: "PUT",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ branch: "main", message: "Обновить оформление расписания", sha,
        content: btoa(JSON.stringify(update, null, 2) + "\n") })
    });
    if (!response.ok) {
      if (response.status === 409) {
        sha = null;
        throw Error("Другой редактор уже внёс изменения. Загрузи актуальную версию перед новой правкой.");
      }
      throw Error("GitHub отклонил публикацию (" + response.status + "). Проверь права токена и доступ к main.");
    }
    sha = (await response.json()).content.sha;
    published = structuredClone(update);
    await chrome.storage.local.set({ design: update, designChecked: Date.now() });
    byId("status").textContent = "Оформление опубликовано.";
  } catch (error) { byId("status").textContent = error.message; }
  finally { lock(false); }
};
const initialTarget = new URL(location.href).searchParams.get("schedule");
if (initialTarget) {
  byId("target-url").value = initialTarget;
  try { selectTarget(initialTarget); }
  catch (error) { byId("target-error").textContent = error.message; }
}
render();
load();

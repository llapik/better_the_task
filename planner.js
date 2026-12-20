const MurPlanner = (() => {
  const root = document.documentElement;
  const context = MurPreferences.contextFor(new URL(location.href));
  let sharedWallpaper = "theme";
  let personalWallpaper = "shared";
  function setWallpaper(value) {
    personalWallpaper = value;
    MurBanner.paint(root, value === "shared" ? sharedWallpaper : value, true);
  }
  let sharedBanner;
  let personalBanner = "shared";
  let illustrated = false;
  function setBanner(value, usePoster) {
    illustrated = usePoster;
    personalBanner = value;
    const fallback = illustrated || context.phonk ? "theme" : "cat";
    MurBanner.paint(root, value === "shared" ? sharedBanner ?? fallback : value);
  }
  let sharedPattern;
  let personalPattern = "shared";
  function setBackdrop(pattern) {
    personalPattern = pattern;
    root.dataset.murBackdrop = pattern === "shared" ? sharedPattern : pattern;
  }
  if (context.schedule) {
    const profile = context.phonk ? "teacher" : "group";
    function decorate(design) {
      const source = MurDesign.valid(design) ? design : MurDesign.defaults;
      const settings = { ...source[profile], ...source.pages?.[context.key] };
      root.style.setProperty("--mur-community-color", settings.color);
      sharedWallpaper = settings.wallpaper ?? "theme";
      setWallpaper(personalWallpaper);
      sharedBanner = settings.banner;
      setBanner(personalBanner, illustrated);
      sharedPattern = settings.pattern;
      setBackdrop(personalPattern);
    }
    decorate();
    chrome.storage.local.get("design").then(({ design }) => decorate(design));
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && changes.design) decorate(changes.design.newValue);
    });
    chrome.runtime.sendMessage({ type: "mur:design" }).catch(() => {});
  }

  function mount(context) {
    const dock = document.createElement("div");
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "mur-diary-trigger";
    trigger.textContent = "▦  Ежедневник";
    trigger.setAttribute("aria-label", "Ежедневник — календарь и заметки");
    const panel = document.createElement("section");
    panel.popover = "auto";
    panel.id = "mur-diary-panel";
    trigger.popoverTargetElement = panel;
    panel.setAttribute("aria-labelledby", "mur-diary-title");
    panel.className = "mur-planner";
    panel.innerHTML = `<header><h2 id="mur-diary-title">Календарь и заметки</h2><button type="button" class="mur-close" aria-label="Закрыть ежедневник">×</button></header>
      <div class="mur-notebook"><label>Дата<input type="date" required></label>
      <div class="mur-writing"><label>Личная заметка<textarea rows="3" maxlength="4000" placeholder="Что взять с собой на пары?"></textarea></label>
      <div class="mur-actions"><button type="button">Сохранить</button><span role="status"></span></div></div></div>`;
    dock.append(trigger, panel);
    document.body.append(dock);
    panel.querySelector(".mur-close").addEventListener("click", () => panel.hidePopover());
    const date = panel.querySelector("input");
    const note = panel.querySelector("textarea");
    const save = panel.querySelector(".mur-actions button");
    const status = panel.querySelector("[role=status]");
    const days = [...document.querySelectorAll(".public-day")];
    const today = new Date();
    const localDate = new Date(today - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    date.value = (days.find(day => day.matches(".today")) ?? days[0])?.querySelector("time")?.dateTime || localDate;
    let selected = date.value;
    let revision = 0;
    let dirty = false;
    const key = day => "note:" + context.key + ":" + day;
    async function load() {
      const request = ++revision;
      note.disabled = save.disabled = true;
      note.value = "";
      status.textContent = "";
      try {
        const record = await chrome.storage.local.get(key(selected));
        if (request !== revision) return;
        note.value = record[key(selected)] || "";
        note.disabled = save.disabled = false;
      } catch {
        if (request === revision) status.textContent = "Не удалось загрузить заметку.";
      }
    }
    async function persist() {
      if (note.value.trim()) await chrome.storage.local.set({ [key(selected)]: note.value });
      else await chrome.storage.local.remove(key(selected));
      dirty = false;
    }
    note.addEventListener("input", () => { dirty = true; status.textContent = "Есть изменения"; });
    save.addEventListener("click", async () => {
      save.disabled = note.disabled = date.disabled = true;
      try {
        await persist();
        status.textContent = "Сохранено в этом браузере";
      } catch { status.textContent = "Не удалось сохранить. Попробуй ещё раз."; }
      finally { save.disabled = note.disabled = date.disabled = false; }
    });
    date.addEventListener("change", async () => {
      if (!date.value) { date.value = selected; return; }
      date.disabled = note.disabled = save.disabled = true;
      try {
        if (dirty) await persist();
        selected = date.value;
        const day = days.find(day => day.querySelector("time")?.dateTime === selected);
        const link = [...document.querySelectorAll(".schedule-day-link")].find(link => link.dataset.day === day?.dataset.day);
        link?.click();
        await load();
      } catch {
        date.value = selected;
        note.disabled = save.disabled = false;
        status.textContent = "Не удалось сохранить предыдущую заметку.";
      } finally { date.disabled = false; }
    });
    load();
    return dock;
  }
  return { mount, setBackdrop, setBanner, setWallpaper };
})();

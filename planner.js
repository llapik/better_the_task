const MurPlanner = (() => {
  const root = document.documentElement;
  const context = MurPreferences.contextFor(new URL(location.href));
  if (context.schedule) {
    const profile = context.phonk ? "teacher" : "group";
    function decorate(design) {
      const settings = (MurDesign.valid(design) ? design : MurDesign.defaults)[profile];
      root.style.setProperty("--mur-community-color", settings.color);
      root.dataset.murBackdrop = settings.pattern;
    }
    decorate();
    chrome.storage.local.get("design").then(({ design }) => decorate(design));
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && changes.design) decorate(changes.design.newValue);
    });
    chrome.runtime.sendMessage({ type: "mur:design" }).catch(() => {});
  }

  function mount(heading, context) {
    const panel = document.createElement("details");
    panel.className = "mur-planner";
    panel.innerHTML = `<summary>Календарь и заметки</summary>
      <div class="mur-notebook"><label>Дата<input type="date" required></label>
      <div class="mur-writing"><label>Личная заметка<textarea rows="3" maxlength="4000" placeholder="Что взять с собой на пары?"></textarea></label>
      <div class="mur-actions"><button type="button">Сохранить</button><span role="status"></span></div></div></div>`;
    heading.after(panel);
    const date = panel.querySelector("input");
    const note = panel.querySelector("textarea");
    const save = panel.querySelector("button");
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
    return panel;
  }
  return { mount };
})();

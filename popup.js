document.querySelector("#cover-cat").src = MUR_CAT_IMAGE;

const form = document.querySelector("#settings");
const preferences = document.querySelector("#preferences");
const saveStatus = document.querySelector("#save-status");
const reset = document.querySelector("#reset");
let revision = 0;
const photos = {};
const imageFields = ["banner", "wallpaper"];
let context;

function showEdition() {
  const active = context.edition && form.elements.illustrated.checked;
  const root = document.documentElement;
  if (active) root.dataset.murEdition = context.edition;
  else delete root.dataset.murEdition;
  document.querySelector("#sides-setting").hidden = !active;
  document.querySelector("#palette-setting").hidden = context.phonk || !!active;
  document.querySelector("#cat-setting").hidden = context.phonk || !!active;
  const edition = context.phonk ? "Ночной бар" : "Феи района";
  document.querySelector("#edition-title").textContent = edition;
  document.querySelector("#edition-note").textContent = context.phonk
    ? "Выключи для возврата к ночному Токио"
    : "Выключи для возврата палитр и котиков";
  document.querySelector("#cover-subtitle").textContent = active ? edition :
    context.phonk ? "Фонк · расписание преподавателя" : "Оформление для МГРК";
}

function render(settings) {
  for (const field of imageFields) {
    photos[field] = MurBanner.uploaded(settings[field]) ? settings[field] : null;
    const select = form.elements[field];
    select.querySelector('[value="upload"]').hidden = !photos[field];
    select.value = photos[field] ? "upload" : settings[field];
  }
  form.elements.enabled.checked = settings.enabled;
  form.elements.illustrated.checked = settings.illustrated;
  form.elements.sides.checked = settings.sides;
  showEdition();
  form.elements.theme.value = settings.theme;
  form.elements.cats.value = settings.cats;
  form.elements.compact.checked = settings.compact;
  form.elements.backdrop.value = settings.backdrop;
  form.elements.cards.value = settings.cards;
  form.elements.rails.checked = settings.rails;
  preferences.disabled = !settings.enabled;
}

function persist(write) {
  const current = ++revision;
  reset.disabled = true;
  saveStatus.textContent = "Сохраняем…";
  write().then(() => {
    if (current !== revision) return;
    reset.disabled = false;
    saveStatus.textContent = "Сохранено";
  }, () => {
    if (current !== revision) return;
    reset.disabled = false;
    saveStatus.textContent = "Не удалось сохранить";
  });
}

async function start() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id !== undefined) {
      context = await chrome.tabs.sendMessage(tab.id, { type: "mur:context" });
    }
  } catch {
    // The active tab does not have a receiver until a supported page loads.
  }

  if (!context) {
    document.querySelector("#notice-text").textContent =
      "Открой страницу на odinochnek.ru. Если она уже открыта, обнови её.";
    document.querySelector("#open-schedule").hidden = false;
    return;
  }

  try {
    render(await MurPreferences.read(context));
  } catch {
    document.querySelector("#notice-text").textContent = "Не удалось загрузить настройки.";
    return;
  }

  if (context.schedule && context.key.includes("?")) {
    const editor = document.querySelector(".mur-admin-link");
    const schedule = new URL(context.key.slice(4), "https://odinochnek.ru");
    if (schedule.searchParams.has("teacher_id") && context.label !== "Преподаватель") {
      schedule.searchParams.set("teacher", context.label);
    }
    editor.href = "admin.html?schedule=" + encodeURIComponent(schedule.href);
    editor.textContent = "Редактировать это расписание ↗";
  }
  document.querySelector("#page-label").textContent = context.label;
  document.querySelector("#edition-setting").hidden = !context.edition;
  document.querySelector("#rails-setting").hidden = !context.phonk;
  if (context.phonk) {
    document.documentElement.dataset.murPopup = "phonk";
    document.querySelector("#page-note").textContent = "Расписание преподавателя";
  }
  document.querySelector("#paw-setting").hidden = !context.schedule;
  document.querySelector("#backdrop-setting").hidden = !context.schedule;
  for (const field of imageFields) document.getElementById(field + "-setting").hidden = !context.schedule;
  document.querySelector("#card-setting").hidden = !context.schedule;
  document.querySelector("#compact-setting").hidden = !context.schedule;
  document.querySelector("#other-theme-note").hidden =
    context.schedule || context.label === "Выбор группы";
  document.querySelector("#notice").hidden = true;
  form.hidden = false;

  for (const field of imageFields) {
    const file = document.getElementById(field + "-file");
    file.addEventListener("change", async event => {
      event.stopPropagation();
      if (!file.files.length) return;
      form.elements[field].disabled = file.disabled = reset.disabled = true;
      try {
        photos[field] = await MurBanner.read(file.files[0]);
        form.elements[field].querySelector('[value="upload"]').hidden = false;
        form.elements[field].value = "upload";
        form.elements[field].dispatchEvent(new Event("change", { bubbles: true }));
      } catch (error) { saveStatus.textContent = error.message; reset.disabled = false; }
      finally { form.elements[field].disabled = file.disabled = false; file.value = ""; }
    });
  }
  form.addEventListener("change", () => {
    showEdition();
    const settings = {
      enabled: form.elements.enabled.checked,
      illustrated: form.elements.illustrated.checked,
      sides: form.elements.sides.checked,
      theme: form.elements.theme.value,
      banner: form.elements.banner.value === "upload" ? photos.banner : form.elements.banner.value,
      wallpaper: form.elements.wallpaper.value === "upload" ? photos.wallpaper : form.elements.wallpaper.value,
      backdrop: form.elements.backdrop.value,
      cards: form.elements.cards.value,
      cats: form.elements.cats.value,
      compact: form.elements.compact.checked,
      rails: form.elements.rails.checked
    };
    preferences.disabled = !settings.enabled;
    persist(() => chrome.storage.local.set({ [context.key]: MurPreferences.normalize(settings, context) }));
  });

  reset.addEventListener("click", () => {
    render(MurPreferences.normalize(undefined, context));
    persist(() => chrome.storage.local.remove(context.key));
  });
}

start();

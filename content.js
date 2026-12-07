(() => {
  const root = document.documentElement;
  const context = MurPreferences.contextFor(new URL(location.href));
  const heading = document.querySelector(".schedule-page main .schedule-heading");
  const publicHome = document.body.classList.contains("home-page");
  const genericAnchor = heading ? null : document.querySelector("main h1, [role=main] h1, body > h1");
  let sticker;
  let petTimer;
  let unmountTeacher;
  let planner;

  function makeSticker() {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "mur-cat";
    button.setAttribute("aria-label", "Погладить котика");

    const cat = document.createElement("img");
    cat.src = MUR_CAT_IMAGE;
    cat.alt = "";
    cat.width = 739;
    cat.height = 986;
    cat.draggable = false;

    const reaction = document.createElement("span");
    reaction.className = "mur-cat-reaction";
    reaction.setAttribute("role", "status");
    button.append(cat, reaction);
    button.addEventListener("click", () => {
      clearTimeout(petTimer);
      reaction.textContent = "Мур! ♡";
      button.classList.add("mur-cat-petted");
      petTimer = setTimeout(() => {
        reaction.textContent = "";
        button.classList.remove("mur-cat-petted");
      }, 1700);
    });

    if (heading) {
      heading.append(button);
      return button;
    }

    const mount = document.createElement("div");
    mount.className = "mur-cat-inline";
    mount.append(button);
    if (genericAnchor) {
      genericAnchor.after(mount);
    } else {
      (document.querySelector("main, [role=main]") ?? document.body).prepend(mount);
    }
    return mount;
  }

  function apply(preferences) {
    if (heading && preferences.enabled && !planner) planner = MurPlanner.mount(context);
    if (!preferences.enabled && planner) {
      planner.remove();
      planner = null;
    }
    if (context.schedule) {
      MurPlanner.setBackdrop(preferences.backdrop);
      MurPlanner.setWallpaper(preferences.wallpaper);
      MurPlanner.setBanner(preferences.banner);
    }
    if (preferences.enabled && context.schedule) root.dataset.murCards = preferences.cards;
    else delete root.dataset.murCards;
    const showTeacher = preferences.enabled && context.phonk && heading;
    if (showTeacher && !unmountTeacher) unmountTeacher = MurTeacher.mount(heading);
    if (!showTeacher && unmountTeacher) {
      unmountTeacher();
      unmountTeacher = null;
    }
    root.toggleAttribute("data-mur-rails", Boolean(showTeacher && preferences.rails));

    if (!preferences.enabled) {
      delete root.dataset.murTheme;
      delete root.dataset.murCats;
      delete root.dataset.murCompact;
      delete root.dataset.murPage;
    } else {
      root.dataset.murTheme = context.phonk && !showTeacher ? "site" : preferences.theme;
      root.dataset.murCats = preferences.cats;
      root.dataset.murPage = heading ? "schedule" : publicHome ? "home" : "other";
      root.toggleAttribute("data-mur-compact", preferences.compact);
    }

    const showCat = preferences.enabled && preferences.cats !== "off";
    if (showCat && !sticker) sticker = makeSticker();
    if (!showCat && sticker) {
      clearTimeout(petTimer);
      sticker.remove();
      sticker = null;
    }
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message?.type === "mur:context") sendResponse(context);
  });

  let revision = 0;
  const builtInDefault = context.enabledByDefault;
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && (changes[context.key] || changes.design)) refreshPreferences();
  });

  async function refreshPreferences() {
    const request = ++revision;
    const fresh = { ...context, enabledByDefault: builtInDefault };
    const preferences = await MurPreferences.read(fresh);
    if (request === revision) {
      context.enabledByDefault = fresh.enabledByDefault;
      apply(preferences);
    }
  }
  refreshPreferences().catch(() => {});
})();

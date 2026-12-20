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
  let unmountPoster;

  function mountPoster() {
    const open = document.createElement("button");
    open.className = "mur-enlarge";
    open.type = "button";
    open.textContent = "⤢";
    open.title = "Открыть постер";
    open.setAttribute("aria-label", open.title);
    const dialog = document.createElement("dialog");
    dialog.className = "mur-poster";
    dialog.setAttribute("aria-label", context.phonk ? "Демоница в ночном баре" : "ИС-III-2 с крыльями фей");
    const close = document.createElement("button");
    close.type = "button";
    close.textContent = "×";
    close.setAttribute("aria-label", "Закрыть постер");
    dialog.append(close);
    open.addEventListener("click", () => dialog.showModal());
    dialog.addEventListener("click", () => dialog.close());
    heading.append(open);
    document.body.append(dialog);
    return () => {
      dialog.close();
      dialog.remove();
      open.remove();
    };
  }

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
    const illustrated = preferences.enabled && preferences.illustrated && !!heading;
    root.toggleAttribute("data-mur-sides", illustrated && preferences.sides);
    if (illustrated) root.dataset.murEdition = context.edition;
    else delete root.dataset.murEdition;
    if (heading && preferences.enabled && !planner) planner = MurPlanner.mount(context);
    if (!preferences.enabled && planner) {
      planner.remove();
      planner = null;
    }
    if (context.schedule) {
      MurPlanner.setBackdrop(preferences.backdrop);
      MurPlanner.setWallpaper(preferences.wallpaper);
      MurPlanner.setBanner(preferences.banner, illustrated);
    }
    if (illustrated && !unmountPoster) unmountPoster = mountPoster();
    if (!illustrated && unmountPoster) {
      unmountPoster();
      unmountPoster = null;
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
      if (illustrated && context.edition === "crew") root.dataset.murTheme = "crew";
      root.dataset.murCats = illustrated ? "off" : preferences.cats;
      root.dataset.murPage = heading ? "schedule" : publicHome ? "home" : "other";
      root.toggleAttribute("data-mur-compact", preferences.compact);
    }

    const showCat = preferences.enabled && !illustrated && preferences.cats !== "off";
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

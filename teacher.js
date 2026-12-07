const MurTeacher = (() => {
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function panel(title, className) {
    const aside = element("aside", "mur-teacher-panel " + className);
    const heading = element("h2", "mur-panel-title", title);
    heading.id = className + "-title";
    aside.setAttribute("aria-labelledby", heading.id);
    aside.append(heading);
    return aside;
  }

  function addPanels(main) {
    const calendar = main.querySelector(".schedule-day-navigation");
    const links = new Map([...(calendar?.querySelectorAll(".schedule-day-link") ?? [])]
      .map(link => [link.dataset.day, link]));
    const days = [...main.querySelectorAll(".public-days .public-day")].map(day => {
      return {
        day,
        link: links.get(day.dataset.day),
        title: day.querySelector("h2")?.textContent.trim() ?? "",
        date: day.querySelector("time")?.textContent.trim() ?? "",
        rows: [...day.querySelectorAll(".public-lesson:not(.public-lesson-gap)")]
      };
    });

    if (!days.length) return () => {};

    const counts = panel("Нагрузка недели", "mur-week-rail");
    const total = days.reduce((sum, day) => sum + day.rows.length, 0);
    const totalLabel = element("div", "mur-week-total");
    totalLabel.append(element("strong", "", String(total)), element("span", "", "занятий"));
    counts.append(totalLabel);

    const chart = element("ul", "mur-week-chart");
    const maxCount = Math.max(1, ...days.map(day => day.rows.length));
    for (const day of days) {
      const item = element("li");
      const bar = element(day.link ? "button" : "div", "mur-day-bar");
      if (day.link) {
        bar.type = "button";
        bar.setAttribute("aria-label", day.title + " · занятий " + day.rows.length);
        bar.addEventListener("click", () => day.link.click());
      }
      const track = element("span", "mur-bar-track");
      const fill = element("span", "mur-bar-fill");
      fill.style.width = (day.rows.length / maxCount * 100) + "%";
      track.append(fill);
      const shortDay = day.link?.querySelector("span")?.textContent.trim() || day.title.slice(0, 2);
      bar.append(element("span", "", shortDay), track, element("strong", "", String(day.rows.length)));
      item.append(bar);
      chart.append(item);
      day.bar = bar;
    }
    counts.append(chart);

    const agenda = panel("Занятия дня", "mur-day-rail");
    const agendaTitle = agenda.querySelector("h2");
    const agendaBody = element("div", "mur-agenda-body");
    agenda.append(agendaBody);

    function updateAgenda() {
      const selected = days.find(day => day.link?.getAttribute("aria-current") === "true");
      const today = days.find(day => day.day.classList.contains("today"));
      const current = selected ?? today ?? days.find(day => day.rows.length) ?? days[0];
      agendaTitle.textContent = current === today ? "Сегодня" : "Занятия дня";
      agendaBody.replaceChildren(element("p", "mur-agenda-date", [current.title, current.date].filter(Boolean).join(" · ")));
      if (current.rows.length) {
        const list = element("ul", "mur-agenda-list");
        for (const row of current.rows) {
          const item = element("li");
          const time = row.querySelector(".public-lesson-time")?.textContent.match(/\d{1,2}:\d{2}/)?.[0];
          const names = [...new Set([...row.querySelectorAll("h3")].map(name => name.textContent.trim()))];
          item.append(element("strong", "", time), element("span", "", names.join(" · ")));
          list.append(item);
        }
        agendaBody.append(list);
      } else {
        agendaBody.append(element("p", "mur-agenda-empty", "Занятий нет"));
      }

      for (const day of days) {
        if (day.link) day.bar.setAttribute("aria-pressed", String(day === selected));
      }
    }

    const observer = new MutationObserver(updateAgenda);
    if (calendar) observer.observe(calendar, { subtree: true, attributes: true, attributeFilter: ["aria-current"] });
    updateAgenda();
    main.append(counts, agenda);
    return () => {
      observer.disconnect();
      counts.remove();
      agenda.remove();
    };
  }

  function mount(heading) {
    const title = heading.querySelector("h1");
    const main = heading.closest("main");
    if (!title || !main) return () => {};

    const original = [...title.childNodes];
    const [surname, ...names] = title.textContent.trim().split(/\s+/);
    title.replaceChildren(
      element("span", "mur-teacher-surname", surname),
      document.createTextNode(" "),
      element("span", "mur-teacher-name", names.join(" "))
    );
    const removePanels = addPanels(main);
    return () => {
      title.replaceChildren(...original);
      removePanels();
    };
  }

  return { mount };
})();

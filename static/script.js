const paths = {
  pin: "M9 3h10l-2 3v5l3 3H8l3-3V6z M14 14v7",
  note: "M4 3h16v12l-6 6H4z M14 21v-6h6M8 8h8M8 12h4",
  spark: "M10 3Q10 12 2 12Q10 12 10 21Q10 12 18 12Q10 12 10 3Z M19 2v6M16 5h6",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l4 2",
  play: "M5 3l15 9-15 9z",
  logo: "M2 6 12 1 22 6 12 11Z M2 11 12 16 22 11 M2 16 12 21 22 16",
  menu: "M3 6h18M3 12h18M3 18h18",
  plus: "M12 4v16M4 12h16",
  search: "M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6",
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  list: "M4 5h16M4 12h16M4 19h16",
  heart: "M12 21 3 12C-2 5 7 0 12 6 17 0 26 5 21 12Z",
  moon: "M21 14A9 9 0 0 1 10 3Q8 16 21 14Z",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2M12 21v2M1 12h2M21 12h2M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2",
  more: "M5 12h.1M12 12h.1M19 12h.1",
  box: "M4 8v12h16V8M2 4h20v4H2zM10 12h4",
};
const icon = (k) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' +
  (k == "more" || k == "logo" ? 3 : 1.8) +
  '" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  paths[k] +
  '"/></svg>';
document
  .querySelectorAll("[data-icon],.brand")
  .forEach((e) =>
    e.insertAdjacentHTML("afterbegin", icon(e.dataset.icon || "logo")),
  );
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
let data = { items: [], groups: [], folders: [] };
let page = -2,
  timer;
const colors = ["#4b90fc", "#ee839f", "#9d75ed", "#f59a43", "#2eb799"],
  dot = (i) =>
    '<span class=dot style="background:' + colors[i % 5] + '"></span>',
  host = (x) => new URL(x.url).hostname.replace(/^www\./, ""),
  matches = (x, i) => i == -2 || (i == -1 ? x.fav : x.g == i);
function menu(b) {
  document.querySelector("aside").classList.toggle("open", b);
  veil.hidden = !b;
}
function go(i) {
  filterIndex = 0;
  page = i;
  q.value = "";
  menu(false);
  render();
  animateCards();
}
function view(b) {
  localStorage.stashList = +b;
  cards.classList.toggle("list", b);
  document
    .querySelectorAll(".switch button")
    .forEach((el, i) => el.classList.toggle("on", !!i == b));
}
function mode(b) {
  document.body.classList.toggle("dark", b);
  theme.innerHTML = icon(b ? "sun" : "moon");
  localStorage.stashDark = +b;
}
theme.onclick = () => mode(!document.body.classList.contains("dark"));
mode(localStorage.stashDark === "1");
view(localStorage.stashList === "1");
// Only send a validated video ID to YouTube, never the full shared link.
function videoKey(raw) {
  try {
    const url = new URL(raw);
    const path = url.pathname.split("/").filter(Boolean);
    let id;
    if (["youtu.be", "www.youtu.be"].includes(url.hostname)) id = path[0];
    else if (
      [
        "youtube.com",
        "www.youtube.com",
        "m.youtube.com",
        "music.youtube.com",
        "www.youtube-nocookie.com",
      ].includes(url.hostname)
    ) {
      id = ["shorts", "embed", "live"].includes(path[0])
        ? path[1]
        : url.searchParams.get("v");
    }
    return /^[a-zA-Z0-9_-]{11}$/.test(id || "") ? id : "";
  } catch {
    return "";
  }
}
function showVideoImage(el, id, done) {
  const candidates = [
    "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg",
    "https://img.youtube.com/vi/" + id + "/mqdefault.jpg",
    "https://i.ytimg.com/vi/" + id + "/default.jpg",
  ];
  let index = 0;
  function next() {
    if (!el.isConnected) return;
    if (index === candidates.length) {
      el.hidden = true;
      done?.(false);
      return;
    }
    el.src = candidates[index++];
  }
  el.referrerPolicy = "no-referrer";
  el.onerror = next;
  el.onload = () => {
    if (index < 3 && el.naturalWidth <= 120) {
      next();
      return;
    }
    el.hidden = false;
    done?.(true);
  };
  next();
}

let filterIndex = 0;
function dayKey(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
function dateLabel(value) {
  if (value === dayKey()) return "Today";
  if (value === dayKey(1)) return "Tomorrow";
  return new Date(value + "T12:00:00").toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "2-digit",
  });
}
const filtersList = [
  ["All", "grid", () => true],
  ["Pinned", "pin", (x) => x.pinned],
  ["Videos", "play", (x) => playerInfo(x.url)],
  ["Notes", "note", (x) => x.note],
  ["Revisit", "clock", (x) => x.revisit],
];
function animateCards() {
  cards.classList.add("enter");
  clearTimeout(animateCards.timer);
  animateCards.timer = setTimeout(() => cards.classList.remove("enter"), 420);
}
function filterBy(i) {
  filterIndex = i;
  render();
  animateCards();
}
// Match the destination host, never text embedded in a query string.
const platforms = [
  [
    "YouTube",
    "#e42121",
    "▶",
    "youtube.com",
    "youtu.be",
    "youtube-nocookie.com",
  ],
  ["Instagram", "#c03380", "◎", "instagram.com", "instagr.am"],
  [
    "Pinterest",
    "#c90020",
    "P",
    "pinterest.com",
    "pin.it",
    "pinterest.co.uk",
    "pinterest.in",
    "pinterest.ca",
    "pinterest.de",
    "pinterest.fr",
    "pinterest.com.au",
  ],
  ["Spotify", "#167643", "♫", "spotify.com", "spotify.link"],
  ["Facebook", "#1870d6", "f", "facebook.com", "fb.watch", "fb.com"],
  ["GitHub", "#353442", "GH", "github.com", "github.io"],
  ["LinkedIn", "#0966bd", "in", "linkedin.com", "lnkd.in"],
  ["Reddit", "#d84610", "r", "reddit.com", "redd.it"],
  ["X", "#222", "X", "x.com", "twitter.com"],
  ["Vimeo", "#007b9d", "v", "vimeo.com"],
  ["TikTok", "#141414", "♪", "tiktok.com"],
  [
    "Amazon",
    "#9a5100",
    "a",
    "amazon.in",
    "amazon.com",
    "amzn.in",
    "amzn.to",
    "amazon.co.uk",
  ],
  ["Others", "#67697e", "…"],
];
function sourceFor(raw) {
  try {
    const host = new URL(raw).hostname.toLowerCase().replace(/\.$/, "");
    return (
      platforms.find((p) =>
        p
          .slice(3)
          .some((domain) => host === domain || host.endsWith("." + domain)),
      ) || platforms.at(-1)
    );
  } catch {
    return platforms.at(-1);
  }
}
function platformBadge(p) {
  return `<span class="brandIcon" aria-hidden="true" style="background:${p[1]}">${p[2]}</span>${p[0]}`;
}
function render() {
  let names = ["All saves", "Favorites", ...data.groups],
    items = data.items;
  let links = names.map((n, j) => {
    let i = j - 2;
    return (
      '<button onclick="go(' +
      i +
      ')" class="' +
      (page == i ? "active" : "") +
      '">' +
      (i < 0 ? icon(j ? "heart" : "box") : dot(i)) +
      esc(n) +
      "<small>" +
      items.filter((x) => matches(x, i)).length +
      "</small></button>"
    );
  });
  base.innerHTML = links.slice(0, 2).join("");
  folders.innerHTML = links.slice(2).join("");
  heading.textContent = names[page + 2];
  const f = data.folders[page];
  tools.innerHTML = f
    ? f.mine
      ? '<button onclick="settings()">Manage & share</button>' +
        (f.members.length
          ? "Shared with " + esc(f.members.join(", "))
          : "Private")
      : "Shared by " + esc(f.owner) + " · You can add links"
    : "";

  const due = items.filter(
    (x) => matches(x, page) && x.revisit && x.revisit <= dayKey(),
  ).length;
  filters.innerHTML = filtersList
    .map(
      ([name, sym], i) =>
        `<button aria-pressed="${i === filterIndex}" onclick="filterBy(${i})">${icon(sym)}${name}${i === 4 && due ? '<b title="Due today or earlier">' + due + "</b>" : ""}</button>`,
    )
    .join("");
  const search = makeSearch(q.value);
  let a = items.filter(
    (x) => matches(x, page) && search(x) && filtersList[filterIndex][2](x),
  );
  if (sort.selectedIndex === 3) a.sort(byPosition);
  if (sort.selectedIndex == 1) a.reverse();
  if (sort.selectedIndex == 2) a.sort((a, b) => a.title.localeCompare(b.title));
  if (filterIndex === 4 && sort.selectedIndex === 0)
    a.sort((a, b) => a.revisit.localeCompare(b.revisit));
  else if (sort.selectedIndex === 0) a.sort((a, b) => b.pinned - a.pinned);
  sort.options[0].textContent = filterIndex === 4 ? "Due first" : "Newest";
  num.textContent = a.length;
  // Stable grouping keeps pin order and sorting within each platform.
  const counts = new Map();
  if (page >= 0) {
    a.forEach((item) => {
      item.platform = sourceFor(item.url);
      counts.set(item.platform, (counts.get(item.platform) || 0) + 1);
    });
    a.sort(
      (a, b) => platforms.indexOf(a.platform) - platforms.indexOf(b.platform),
    );
  }
  let previous = null;
  cards.innerHTML =
    a
      .map((x) => {
        let h = host(x),
          c = colors[x.g % 5],
          p = x.p;
        const header =
          page >= 0 && previous !== x.platform
            ? `<h2 class="platformHead">${platformBadge(x.platform)}<small>${counts.get(x.platform)}</small></h2>`
            : "";
        previous = x.platform;
        return (
          header +
          `<article data-id="${x.id}" class="${x.pinned ? "pinned" : ""}"><div class=photo style="--x:${(p % 2) * 100}%;--y:${Math.floor(p / 2) * 50}%;${p != null && cards.classList.contains("list") ? "background-image:url(/static/photos.png)" : ""}">${x.cover ? '<img alt="" src="' + esc(x.cover) + '">' : p == null ? '<span class="siteCard"><b>' + esc(h[0].toUpperCase()) + "</b><small>" + esc(h) + "</small></span>" : "<i></i>"}</div><div class=info><div class="source row"><b style="background:${c}">${esc(h[0].toUpperCase())}</b>${esc(h)}</div><h3><a target=_blank rel=noopener href="${esc(x.url)}">${esc(x.title)}</a></h3>${x.revisit ? '<button class="dateChip ' + (x.revisit <= dayKey() ? "due" : "") + '" onclick="annotate(' + x.id + ')">' + icon("clock") + dateLabel(x.revisit) + "</button>" : ""}<div class="row cardActions"><span class=tag>${dot(x.g)}${esc(data.groups[x.g])}</span><button class="push edit pin" aria-label="Pin ${esc(x.title)}" aria-pressed="${!!x.pinned}" title="Pin to top" onclick="personalPin(${x.id})">${icon("pin")}</button><button class="edit note ${x.note || x.revisit ? "marked" : ""}" aria-label="Private note for ${esc(x.title)}" title="Private note and revisit date" onclick="annotate(${x.id})">${icon("note")}</button><button aria-label="Edit ${esc(x.title)}" class="edit" ${x.own || data.folders[x.g].mine ? "" : "hidden"} onclick="edit(${x.id})">${icon("more")}</button></div></div><button aria-label="Favorite ${esc(x.title)}" aria-pressed="${!!x.fav}" class="heart ${x.fav ? "liked" : ""}" onclick="favorite(${x.id})">${icon("heart")}</button></article>`
        );
      })
      .join("") ||
    "<p>" +
      (q.value
        ? "No matches. Try another search."
        : page == -1
          ? "Tap a heart to add a favorite."
          : "Save a link to start this category.") +
      "</p>";
  if (!a.length && !q.value && filterIndex)
    cards.innerHTML =
      '<div class="empty">' +
      icon(filtersList[filterIndex][1]) +
      "<h3>" +
      [
        "",
        "No pinned links",
        "No videos here",
        "No private notes",
        "Nothing scheduled",
      ][filterIndex] +
      "</h3><p>" +
      [
        "",
        "Use the pin on a card to keep it at the top.",
        "Save a YouTube or Vimeo link to see it here.",
        "Use the note icon to remember why you saved a link.",
        "Use the note icon on a card to choose a date.",
      ][filterIndex] +
      '</p><button onclick="filterBy(0)">Show all</button></div>';
  if (page >= 0 && a.length) {
    let section;
    for (const element of [...cards.children]) {
      if (element.matches(".platformHead")) {
        section = document.createElement("section");
        section.className = "platformGroup";
        const total = Number(element.querySelector("small").textContent);
        section.dataset.size = Math.min(total, 3);
        const toggle = document.createElement("button");
        toggle.type = "button";
        toggle.innerHTML = element.innerHTML;
        toggle.setAttribute("aria-expanded", "true");
        toggle.onclick = () => {
          const closed = toggle.closest("section").classList.toggle("closed");
          toggle.setAttribute("aria-expanded", String(!closed));
        };
        element.replaceChildren(toggle);
        cards.append(section);
      }
      section.append(element);
    }
  }
  orderControls(a);
  cards.querySelectorAll("article").forEach((card, index) => {
    const item = a[index],
      id = videoKey(item.url);
    if (playerInfo(item.url)) {
      const title = card.querySelector("h3 a");
      const play = document.createElement("button");
      play.className = "watchButton";
      play.textContent = item.title;
      play.setAttribute("aria-label", "Play " + item.title);
      play.onclick = () => playVideo(item);
      title.replaceWith(play);
      const badge = document.createElement("span");
      badge.setAttribute("aria-hidden", "true");
      badge.className = "watchBadge";
      badge.innerHTML = icon("play");
      card.querySelector(".photo").append(badge);
    }
    if (!id || item.p != null) return;
    const photo = card.querySelector(".photo");
    const saved = photo.querySelector("img");
    function fallback() {
      const image = new Image();
      image.alt = "";
      image.hidden = true;
      photo.append(image);
      showVideoImage(image, id);
    }
    if (!saved) fallback();
    else {
      saved.onerror = () => {
        saved.remove();
        fallback();
      };
      if (saved.complete && !saved.naturalWidth) saved.onerror();
    }
  });
}
function notify(message) {
  if (modal.open) {
    document.getElementById("error").textContent = message;
    return;
  }
  msg.textContent = message;
  msg.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => (msg.hidden = true), 3500);
}
async function api(path, body) {
  try {
    const r = await fetch(
      "/api/" + path,
      body
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Stash": "1" },
            body: JSON.stringify(body),
          }
        : {},
    );
    if (r.status === 401) {
      location.reload();
      return;
    }
    if (!r.ok) {
      notify((await r.json()).error);
      return;
    }
    return await r.json();
  } catch {
    notify("Cannot reach Stash. Check the server and try again.");
  }
}
function load(d, selected) {
  if (!d) return;
  const current = selected ?? data.folders[page]?.id;
  if (data.username !== d.username)
    sort.selectedIndex =
      localStorage.getItem("order:" + d.username) === "manual" ? 3 : 0;
  data = d;
  person.textContent = d.username;
  data.groups = d.folders.map((f) => f.name + (f.mine ? "" : " · " + f.owner));
  data.items.forEach(
    (x) => (x.g = d.folders.findIndex((f) => f.id === x.folder)),
  );
  if (current != null) {
    page = d.folders.findIndex((f) => f.id === current);
    if (page < 0) page = -2;
  }
  render();
}
async function logout() {
  if (await api("logout", {})) location.reload();
}
async function favorite(id) {
  load(await api("links", { action: "favorite", id }));
  cards.querySelector('[data-id="' + id + '"] .heart')?.classList.add("pulse");
}
async function personalPin(id) {
  const d = await api("personal", { id, action: "pin" });
  if (d) {
    load(d);
    const pinned = d.items.find((x) => x.id === id)?.pinned;
    if (pinned && filterIndex !== 4 && sort.selectedIndex !== 3) {
      sort.selectedIndex = 0;
      render();
    }
    cards.querySelector('[data-id="' + id + '"] .pin')?.classList.add("pulse");
    notify(pinned ? "Pinned" : "Unpinned");
  }
}
function annotate(id) {
  const x = data.items.find((x) => x.id === id);
  openForm(
    "Private note",
    `<p class="contextTitle">${esc(x.title)}</p>
 <label>Why did you save this?<textarea maxlength="1000" rows="4" name="memo" placeholder="A quote, a timestamp, an idea…">${esc(x.note)}</textarea></label>
 <label>Revisit on<input type="date" name="when" value="${esc(x.revisit)}"></label>
 <div class="row quick"><button type=button onclick="form.when.value=dayKey()">Today</button><button type=button onclick="form.when.value=dayKey(1)">Tomorrow</button><button type=button onclick="form.when.value=dayKey(7)">In a week</button><button type=button onclick="form.when.value=''">Clear</button></div>
 <p>Only you can see this. Due links appear in Revisit when you open Stash.</p>
 <div class="row">${cancel}<button class="primary push">Save note</button></div>`,
    async () => {
      const result = await api("personal", {
        id,
        action: "note",
        note: form.memo.value,
        revisit: form.when.value,
      });
      if (result) {
        modal.close();
        load(result);
        notify("Note updated");
      }
    },
  );
}
let seen = new Set();
function rediscover() {
  menu(false);
  if (!data.items.length) {
    notify("Save a link first.");
    return;
  }
  let pool = data.items.filter((x) => !seen.has(x.id));
  if (!pool.length) {
    const last = [...seen].pop();
    seen.clear();
    pool = data.items.filter((x) => x.id !== last || data.items.length === 1);
  }
  const due = pool.filter((x) => x.revisit && x.revisit <= dayKey());
  const older = due.length ? due : pool.slice(Math.floor(pool.length / 2));
  const x = older[Math.floor(Math.random() * older.length)];
  seen.add(x.id);
  const p = x.p;
  openForm(
    "Rediscover",
    `<div class="photo spotlight" style="--x:${(p % 2) * 100}%;--y:${Math.floor(p / 2) * 50}%">${x.cover ? '<img src="' + esc(x.cover) + '" alt="">' : p != null ? "<i></i>" : esc(host(x)[0].toUpperCase())}</div><p>${esc(host(x))} · ${esc(data.groups[x.g])}</p><h3 class=contextTitle>${esc(x.title)}</h3><p class=memoText>${esc(x.note)}</p><div class=row><button type=button onclick="modal.close()">Close</button>${data.items.length > 1 ? '<button type=button onclick="rediscover()">Another</button>' : ""}<a class="push primary" href="${esc(x.url)}" target="_blank" rel="noreferrer">Open link</a></div>`,
    () => {},
  );
  if (playerInfo(x.url)) {
    const action = form.querySelector("a.primary");
    const watch = document.createElement("button");
    watch.type = "button";
    watch.className = "push primary";
    watch.textContent = "Play";
    watch.onclick = () => playVideo(x);
    action.replaceWith(watch);
  }
  if (!x.cover && videoKey(x.url)) {
    const img = new Image();
    form.querySelector(".spotlight").append(img);
    showVideoImage(img, videoKey(x.url));
  }
}
const cancel = '<button type=button onclick="modal.close()">Cancel</button>';
function openForm(title, html, action) {
  menu(false);
  form.innerHTML =
    "<h2>" + title + "</h2>" + html + "<p id=error role=alert></p>";
  form.onsubmit = async (e) => {
    e.preventDefault();
    await action();
  };
  if (!modal.open) modal.showModal();
}
async function updateFolder(action, values = {}) {
  const result = await api("folders", {
    action,
    id: data.folders[page]?.id,
    ...values,
  });
  if (result) {
    modal.close();
    q.value = "";
    load(result, result.selected);
    notify("Category updated");
  }
}
function folder() {
  openForm(
    "New category",
    "<label>Name<input name=groupName required maxlength=22></label><div class=row>" +
      cancel +
      '<button class="primary push">Create</button></div>',
    () => updateFolder("create", { name: form.groupName.value }),
  );
}
function settings() {
  const f = data.folders[page];
  openForm(
    "Manage category",
    `
 <label>Name<input name=groupName maxlength=22 value="${esc(f.name)}"></label>
 <button type=button onclick="updateFolder('rename',{name:form.groupName.value})">Rename</button>
 <button type=button onclick="confirmDelete(this,()=>updateFolder('delete'))">Delete empty category</button>
 <h3>Collaborators</h3><p>Members on this computer can view all links and add their own. Removing access leaves their contributions in this category.</p>
 ${f.members.map((m, i) => "<div class=row>" + esc(m) + '<button type=button class=push onclick="revoke(' + i + ')">Remove</button></div>').join("")}
 <label>Stash username<input name=member required maxlength=24 placeholder="Another registered user"></label>
 <div class=row>${cancel}<button class="primary push">Share</button></div>`,
    () => updateFolder("share", { username: form.member.value }),
  );
}
function revoke(i) {
  updateFolder("revoke", { username: data.folders[page].members[i] });
}
function confirmDelete(button, fn) {
  if (button.textContent === "Confirm delete") fn();
  else button.textContent = "Confirm delete";
}
async function removeLink(id) {
  const r = await api("links", { action: "delete", id });
  if (r) {
    modal.close();
    load(r);
    notify("Bookmark deleted");
  }
}
function normalized() {
  const s = form.link.value.trim();
  return s.includes("://") ? s : "https://" + s;
}
function edit(id, initial = "") {
  const inbox = data.folders.findIndex(
    (f) => f.mine && !f.members.length && f.name.toLowerCase() === "inbox",
  );
  const x = data.items.find((item) => item.id === id) || {
    g: inbox,
    url: initial,
  };
  let chosen = id != null,
    suggestionVersion = 0,
    suggestionTimer;
  let cover = x.cover || "";
  let pending = null,
    revision = 0,
    generatedTitle = "",
    manual = false,
    saving = false;
  openForm(
    id == null ? "Save link" : "Edit link",
    `
 <label>Link<input type=text required maxlength=2048 name=link placeholder="https://example.com" value="${esc(x.url)}"></label>
 <section class=destination>
 <label>Which category should this go in?<select name=groupId required>${data.groups.map((n, i) => "<option " + (i === x.g ? "selected" : "") + ">" + esc(n) + (data.folders[i].members?.length ? " · Shared" : "") + "</option>").join("")}</select></label>
 <div class="row route"><span id=chosenName></span><span aria-hidden=true>›</span><span id=sourceBadge></span></div>
 <div id=recommendation role=status></div></section>
 <div class=row><button type=button id=fetchInfo>Fetch preview</button><button type=button id=smart>Suggest tags</button></div>
 <small>Pasting a link automatically contacts the public HTTPS page and its image host.</small>
 <p id=previewStatus role=status></p><p id=hint role=status></p>
 <label>Title<input name=labelText maxlength=200 placeholder="Defaults to website name" value="${esc(x.title || "")}"></label>
 <label>Tags<input name=tags maxlength=300 placeholder="e.g. summer, trip" value="${esc(x.tags || "")}"></label>
 <details ${cover ? "open" : ""}><summary>Cover image</summary><input name=imageFile type=file accept="image/png,image/jpeg,image/webp" aria-label="Choose cover"><img id=videoPreview alt="YouTube thumbnail" hidden><img id=coverPreview alt="Cover preview" hidden><button type=button id=clearCover>Remove cover</button></details>
 <br><div class=row>${id == null ? "" : '<button type=button style="color:#dc475d" onclick="confirmDelete(this,()=>removeLink(' + id + '))">Delete</button>'}<div class=push>${cancel}</div><button class=primary>Save</button></div>`,
    async () => {
      if (saving) return;
      saving = true;
      const btn = form.querySelector("button.primary");
      btn.disabled = true;
      try {
        while (pending) {
          btn.textContent = "Saving…";
          await pending;
        }
        if (!modal.open || form.link !== input) return;
        if (!chosen) {
          clearTimeout(suggestionTimer);
          await recommend();
        }
        if (
          !modal.open ||
          form.link !== input ||
          form.groupId.selectedIndex < 0
        ) {
          if (modal.open) notify("Choose a category before saving.");
          return;
        }
        let url = normalized(),
          title = form.labelText.value.trim();
        try {
          title = title || new URL(url).hostname;
        } catch {
          notify("Enter a valid link.");
          return;
        }
        const folder = data.folders[form.groupId.selectedIndex].id;
        const d = await api("links", {
          action: "save",
          id,
          title,
          url,
          cover,
          folder,
          tags: form.tags.value,
        });
        if (d) {
          modal.close();
          q.value = "";
          if (page === -1 || (page >= 0 && data.folders[page].id !== folder))
            page = -2;
          load(d);
          filterIndex = 0;
          render();
          notify(
            "Saved to " +
              data.groups[data.folders.findIndex((f) => f.id === folder)] +
              " › " +
              sourceFor(url)[0],
          );
        }
      } finally {
        saving = false;
        btn.disabled = false;
        btn.textContent = "Save";
      }
    },
  );
  const input = form.link,
    hint = document.getElementById("hint"),
    img = document.getElementById("coverPreview");
  const video = document.getElementById("videoPreview");
  function showCover(value) {
    if (value) video.hidden = true;
    cover = value;
    img.hidden = !cover;
    clearCover.hidden = !cover;
    if (cover) {
      img.src = value;
      form.querySelector("details").open = true;
    } else img.removeAttribute("src");
  }
  showCover(cover);
  if (!cover && id != null && videoKey(x.url)) {
    form.querySelector("details").open = true;
    showVideoImage(video, videoKey(x.url));
  }
  clearCover.onclick = () => {
    manual = true;
    showCover("");
    form.imageFile.value = "";
  };
  const statusLine = document.getElementById("previewStatus");
  const retry = document.getElementById("fetchInfo");
  const titleBox = form.labelText;
  const choice = form.groupId,
    recommendation = document.getElementById("recommendation");
  choice.selectedIndex = x.g;
  function route() {
    document.getElementById("chosenName").textContent =
      data.groups[choice.selectedIndex] || "Choose a category";
    document.getElementById("sourceBadge").innerHTML = input.value.trim()
      ? platformBadge(sourceFor(normalized()))
      : "Platform";
  }
  function defaults() {
    if (!chosen) choice.selectedIndex = inbox;
    recommendation.textContent = chosen
      ? "Your selection"
      : inbox >= 0
        ? "Default category · Inbox"
        : "Choose a category to continue";
    route();
  }
  choice.onchange = () => {
    chosen = true;
    defaults();
  };
  async function recommend(tagsOnly = false) {
    const text = [input.value, titleBox.value, form.tags.value]
      .join(" ")
      .trim()
      .slice(0, 2600);
    if (!text || (!tagsOnly && chosen)) return;
    const version = ++suggestionVersion;
    const r = await api("suggest", { text });
    if (
      !r ||
      version !== suggestionVersion ||
      input !== form.link ||
      !modal.open
    )
      return;
    if (tagsOnly) {
      form.tags.value = r.tags;
      return;
    }
    if (chosen) return;
    const i = data.folders.findIndex((f) => f.id === r.folder);
    if (i < 0) {
      defaults();
      return;
    }
    choice.selectedIndex = i;
    recommendation.textContent = "Recommended · " + data.groups[i];
    route();
  }
  function schedule() {
    ++suggestionVersion;
    clearTimeout(suggestionTimer);
    if (!chosen) suggestionTimer = setTimeout(() => recommend(), 180);
  }
  defaults();
  form.tags.oninput = schedule;
  titleBox.oninput = () => {
    schedule();
    generatedTitle = "";
  };
  function invalidate() {
    video.onload = video.onerror = null;
    video.hidden = true;
    video.removeAttribute("src");
    revision++;
    pending = null;
    retry.disabled = false;
    retry.textContent = "Fetch preview";
  }
  function track(task) {
    const job = task.finally(() => {
      if (pending === job) pending = null;
    });
    pending = job;
  }
  modal.addEventListener(
    "close",
    () => {
      invalidate();
      clearTimeout(suggestionTimer);
      suggestionVersion++;
    },
    { once: true },
  );
  input.oninput = (event) => {
    invalidate();
    if (titleBox.value === generatedTitle) titleBox.value = "";
    generatedTitle = "";
    defaults();
    schedule();
    hint.textContent = "";
    statusLine.textContent = "";
    if (!manual) showCover("");
    if (
      event.inputType === "insertFromPaste" ||
      event.inputType === "insertFromDrop" ||
      pasteIntent
    )
      startPreview();
    pasteIntent = false;
  };
  let pasteIntent = false;
  input.onpaste = () => {
    pasteIntent = true;
    setTimeout(() => (pasteIntent = false), 0);
  };
  async function resize(blob) {
    const bitmap = await createImageBitmap(blob);
    try {
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 800 / bitmap.width, 600 / bitmap.height);
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/jpeg", 0.82);
    } finally {
      bitmap.close();
    }
  }
  form.imageFile.onchange = () => {
    const file = form.imageFile.files[0];
    if (!file) return;
    invalidate();
    const current = revision;
    track(
      (async () => {
        try {
          if (file.size > 10000000) throw Error();
          const thumb = await resize(file);
          if (current !== revision) return;
          manual = true;
          showCover(thumb);
          statusLine.textContent = "Custom cover ready.";
        } catch {
          if (current === revision)
            notify("Choose a readable JPG, PNG or WebP image under 10 MB.");
        }
      })(),
    );
  };
  smart.onclick = () => recommend(true);
  function startPreview() {
    const url = normalized();
    try {
      const parsed = new URL(url);
      if (
        !/^https?:$/.test(parsed.protocol) ||
        !parsed.hostname.includes(".") ||
        parsed.username ||
        parsed.password
      )
        throw Error();
    } catch {
      statusLine.textContent = "Paste a valid web link.";
      return;
    }
    const current = ++revision;
    const valid = () =>
      current === revision &&
      input === form.link &&
      modal.open &&
      normalized() === url;
    retry.disabled = true;
    retry.textContent = "Fetching…";
    statusLine.textContent = "Looking for a thumbnail…";
    const key = videoKey(url);
    let remoteReady = false;
    if (key && !cover && !manual) {
      form.querySelector("details").open = true;
      showVideoImage(video, key, (ok) => {
        if (!valid() || manual || cover) {
          video.hidden = true;
          return;
        }
        remoteReady = ok;
        if (ok) statusLine.textContent = "YouTube thumbnail ready.";
      });
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), key ? 4500 : 10000);
    track(
      (async () => {
        try {
          const response = await fetch("/api/preview", {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Stash": "1" },
            body: JSON.stringify({ url }),
            signal: controller.signal,
          });
          if (!response.ok) throw Error();
          const r = await response.json();
          if (!valid()) return;
          if (!titleBox.value && r.title) {
            generatedTitle = r.title;
            titleBox.value = r.title;
            schedule();
          }
          if (r.cover && !manual) {
            const raw = atob(r.cover.split(",")[1]);
            const blob = new Blob(
              [Uint8Array.from(raw, (c) => c.charCodeAt(0))],
              { type: r.cover.slice(5, r.cover.indexOf(";")) },
            );
            const thumb = await resize(blob);
            if (!valid()) return;
            if (!manual) showCover(thumb);
          }
          statusLine.textContent =
            cover || remoteReady
              ? "Preview ready."
              : "No public thumbnail found. Add a cover below or save without one.";
        } catch {
          if (valid() && !remoteReady)
            statusLine.textContent =
              "Preview unavailable. Retry or add your own cover.";
        } finally {
          clearTimeout(timer);
          if (valid()) {
            retry.disabled = false;
            retry.textContent = "Retry preview";
          }
        }
      })(),
    );
  }
  retry.onclick = () => {
    manual = false;
    startPreview();
  };
  if (initial) {
    schedule();
    startPreview();
  }
}
q.oninput = render;
sort.onchange = () => {
  localStorage.setItem(
    "order:" + data.username,
    sort.selectedIndex === 3 ? "manual" : "auto",
  );
  render();
};
document.onkeydown = (e) => {
  if (
    e.key == "/" &&
    !cinema.open &&
    !modal.open &&
    document.activeElement !== q
  ) {
    e.preventDefault();
    q.focus();
  }
  if (e.key == "Escape") menu(false);
};
document.querySelector(".switch").addEventListener("click", render);
document.addEventListener("paste", (e) => {
  if (!cinema.open && !modal.open && document.activeElement !== q) {
    const link = e.clipboardData.getData("text").trim();
    if (/^https?:\/\//i.test(link)) {
      e.preventDefault();
      edit(undefined, link);
    }
  }
});
api("library").then((d) => { load(d); if(d)openIncoming(); });
window.addEventListener("focus", () => {
  if (!modal.open) api("library").then((d) => load(d));
});

// Interpret a few familiar phrases without sending the query to a service.
function makeSearch(raw) {
  const now = new Date();
  let month = null,
    favorites = false;
  const terms = raw
    .toLowerCase()
    .replace(/\b(last|this) month\b/g, (_, when) => {
      month = new Date(
        now.getFullYear(),
        now.getMonth() - (when === "last" ? 1 : 0),
        1,
      );
      return " ";
    })
    .replace(/\bfavou?rites?\b/g, () => {
      favorites = true;
      return " ";
    })
    .replace(/\b(that|the|i|my|saved|show|me|from|links|in)\b/g, " ")
    .trim()
    .split(/\s+/);
  return (x) => {
    if (favorites && !x.fav) return false;
    const date = new Date(x.created.replace(" ", "T") + "Z");
    if (
      month &&
      (date.getFullYear() !== month.getFullYear() ||
        date.getMonth() !== month.getMonth())
    )
      return false;
    const content = [
      x.title,
      x.url,
      data.groups[x.g],
      x.tags,
      x.note,
      sourceFor(x.url)[0],
    ]
      .join(" ")
      .toLowerCase();
    return terms.every((t) => content.includes(t));
  };
}

// Build a player URL from a validated ID. Never embed an arbitrary saved page.
function playerInfo(raw) {
  const u = new URL(raw);
  if (
    [
      "www.instagram.com",
      "instagram.com",
      "m.instagram.com",
      "instagr.am",
      "www.instagr.am",
    ].includes(u.hostname)
  ) {
    // A share token is not a Reel shortcode.
    const reel = u.pathname.match(
      /^\/(?:(?!share\/)[a-zA-Z0-9._]+\/)?reels?\/([A-Za-z0-9_-]{1,64})\/?$/,
    );
    if (
      reel &&
      !["audio", "explore", "create", "liked", "saved"].includes(reel[1])
    ) {
      return {
        provider: "Instagram",
        src: "https://www.instagram.com/reel/" + reel[1] + "/embed/",
      };
    }
  }
  const key = videoKey(raw);
  if (key) {
    const src = new URL("https://www.youtube-nocookie.com/embed/" + key);
    src.searchParams.set("autoplay", "1");
    src.searchParams.set("playsinline", "1");
    const t =
      u.searchParams.get("t") ||
      u.searchParams.get("start") ||
      new URLSearchParams(u.hash.slice(1)).get("t") ||
      "";
    const m = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/i);
    if (m) {
      const seconds = (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0);
      if (Number.isSafeInteger(seconds) && seconds > 0)
        src.searchParams.set("start", seconds);
    }
    return { provider: "YouTube", src: src.href };
  }
  if (["vimeo.com", "www.vimeo.com", "player.vimeo.com"].includes(u.hostname)) {
    const match = u.pathname.match(
      /^\/(?:video\/)?(\d+)(?:\/([a-zA-Z0-9]+))?\/?$/,
    );
    if (match) {
      const src = new URL("https://player.vimeo.com/video/" + match[1]);
      src.searchParams.set("autoplay", "1");
      const hash = match[2] || u.searchParams.get("h");
      if (hash && /^[a-zA-Z0-9]+$/.test(hash)) src.searchParams.set("h", hash);
      return { provider: "Vimeo", src: src.href };
    }
  }
  return null;
}

const cinema = document.getElementById("cinema");
const screenBox = document.getElementById("screenBox");
function playVideo(item) {
  const info = playerInfo(item.url);
  if (!info) return;
  if (modal.open) modal.close();
  document.getElementById("movieTitle").textContent = item.title;
  const original = document.getElementById("originalSite");
  original.textContent = "Open on " + info.provider;
  original.href = item.url;
  const isReel = info.provider === "Instagram";
  cinema.classList.toggle("reelMode", isReel);
  cinema.querySelector("small").textContent = isReel
    ? "Tap Play in the Reel. If unavailable, open Instagram."
    : "Video unavailable? Try the original site.";
  const player = document.createElement("iframe");
  player.title = info.provider + " player · " + item.title;
  player.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
  player.allowFullscreen = true;
  player.referrerPolicy = "strict-origin-when-cross-origin";
  player.src = info.src;
  cinema.showModal();
  screenBox.replaceChildren(player);
}
function stopVideo() {
  screenBox.replaceChildren();
  cinema.close();
}
document.getElementById("exitMovie").onclick = stopVideo;
cinema.onclose = () => {
  if (!cinema.open) screenBox.replaceChildren();
};
cinema.onclick = (e) => {
  if (e.target !== cinema) return;
  const box = cinema.getBoundingClientRect();
  if (
    e.clientX < box.left ||
    e.clientX > box.right ||
    e.clientY < box.top ||
    e.clientY > box.bottom
  )
    stopVideo();
};

// Maintain a single personal order. Moving filtered results only changes their slots.
let orderBusy = false;
function byPosition(a, b) {
  return (a.position ?? Infinity) - (b.position ?? Infinity) || b.id - a.id;
}
async function moveBookmark(group, from, to) {
  if (orderBusy || to === from || to < 0 || to >= group.length) return;
  const visible = new Set(group);
  const moved = group.slice();
  const id = moved.splice(from, 1)[0];
  moved.splice(to, 0, id);
  let i = 0;
  const ids = data.items
    .slice()
    .sort(byPosition)
    .map((x) => (visible.has(x.id) ? moved[i++] : x.id));
  orderBusy = true;
  try {
    const ok = await api("order", { ids });
    if (!ok) return;
    const positions = new Map(ids.map((id, i) => [id, i]));
    data.items.forEach((x) => (x.position = positions.get(x.id) ?? null));
    if (modal.open && form.querySelector("[name=slot]")) modal.close();
    render();
    const card = cards.querySelector('[data-id="' + id + '"]');
    card?.scrollIntoView({ block: "nearest" });
    card?.querySelector(".handle")?.focus({ preventScroll: true });
    notify("Moved to position " + (to + 1));
  } finally {
    orderBusy = false;
  }
}
function choosePosition(group, from, x) {
  const options = group
    .map(
      (id, i) =>
        '<option value="' +
        i +
        '" ' +
        (from === i ? "selected" : "") +
        ">" +
        (i + 1) +
        "</option>",
    )
    .join("");
  openForm(
    "Move bookmark",
    `<p class=contextTitle>${esc(x.title)}</p>
 <label>Position in ${page >= 0 ? sourceFor(x.url)[0] : "this view"}<select name=slot>${options}</select></label>
 <div class="row quick"><button type=button onclick="form.slot.selectedIndex=0">First</button><button type=button onclick="form.slot.selectedIndex=form.slot.length-1">Last</button></div>
 <p>Only your personal order changes.</p><div class=row>${cancel}<button class="primary push">Move</button></div>`,
    () => {
      const to = Number(form.slot.value);
      if (to === from) modal.close();
      else moveBookmark(group, from, to);
    },
  );
}
function orderControls(items) {
  const panel = document.getElementById("ordering");
  panel.hidden = sort.selectedIndex !== 3;
  if (panel.hidden) return;
  panel.textContent =
    "Drag a numbered handle or tap it to choose a position." +
    (page >= 0 ? " Reorder within each platform." : "");
  const groups = new Map();
  let dragging = null;
  cards.querySelectorAll("article").forEach((card, index) => {
    const x = items[index];
    const key = page >= 0 ? sourceFor(x.url)[0] : "all";
    if (!groups.has(key)) groups.set(key, []);
    const group = groups.get(key);
    const position = group.push(x.id) - 1;
    const handle = document.createElement("button");
    handle.className = "handle";
    handle.draggable = true;
    handle.textContent = String(position + 1);
    handle.title = "Move bookmark";
    handle.setAttribute(
      "aria-label",
      "Move " + x.title + ", position " + (position + 1),
    );
    handle.onclick = () => choosePosition(group, position, x);
    handle.ondragstart = (e) => {
      dragging = { key, position };
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", String(x.id));
      card.classList.add("moving");
    };
    handle.ondragend = () => {
      dragging = null;
      cards
        .querySelectorAll(".moving,.dropHere")
        .forEach((el) => el.classList.remove("moving", "dropHere"));
    };
    card.ondragover = (e) => {
      if (dragging?.key !== key) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      card.classList.add("dropHere");
    };
    card.ondragleave = (e) => {
      if (!card.contains(e.relatedTarget)) card.classList.remove("dropHere");
    };
    card.ondrop = (e) => {
      e.preventDefault();
      card.classList.remove("dropHere");
      if (dragging?.key === key)
        moveBookmark(group, dragging.position, position);
    };
    card.append(handle);
  });
}

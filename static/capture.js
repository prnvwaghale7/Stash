// Carry the draft through sign-in in the same tab. Never write a bookmark here.
if ("serviceWorker" in navigator && window.isSecureContext) {
  navigator.serviceWorker.register("/sw.js").catch(() => {});
}
function incomingLinks(fields) {
  const links = new Set();
  for (const field of fields) {
    for (const match of field.matchAll(
      /https?:\/\/[^\s<>"\u200B\u200C\u200D]+/gi,
    )) {
      let raw = match[0].replace(/[.,!;:'”’»]+$/u, "");
      for (const [left, right] of [
        ["(", ")"],
        ["[", "]"],
        ["{", "}"],
      ]) {
        while (
          raw.endsWith(right) &&
          raw.split(right).length > raw.split(left).length
        )
          raw = raw.slice(0, -1);
      }
      try {
        const url = new URL(raw);
        if (
          !url.username &&
          !url.password &&
          url.hostname.includes(".") &&
          url.href.length <= 2048
        )
          links.add(url.href);
      } catch {}
      if (links.size >= 10) return [...links];
    }
  }
  return [...links];
}
if (location.hash.startsWith("#capture=")) {
  const params = new URLSearchParams(location.hash.slice(1));
  const urls = incomingLinks(
    ["capture", "text", "title"].map((k) => params.get(k) || ""),
  );
  sessionStorage.setItem("incoming", JSON.stringify(urls));
  history.replaceState(null, "", "/");
}
function openIncoming() {
  const draft = sessionStorage.getItem("incoming");
  if (draft === null) return;
  sessionStorage.removeItem("incoming");
  const links = JSON.parse(draft);
  if (!links.length) {
    edit();
    notify(
      "No web link was shared. Choose Share link in the original app or paste a URL here.",
    );
  } else if (links.length === 1) {
    edit(undefined, links[0]);
  } else {
    openForm(
      "Choose a shared link",
      '<p>Pick one to review before saving.</p><div id="incomingChoices"></div><button type="button" onclick="modal.close()">Cancel</button>',
      () => {},
    );
    const choices = document.getElementById("incomingChoices");
    for (const link of links) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = link;
      btn.onclick = () => edit(undefined, link);
      choices.append(btn);
    }
  }
}

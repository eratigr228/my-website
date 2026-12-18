const $ = (selector) => document.querySelector(selector);
const paths = {
  back: "M15 3l-9 9 9 9",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6m0-10v.3",
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3",
  add: "M2 7V3a1 1 0 0 1 1-1h4m10 0h4a1 1 0 0 1 1 1v4M2 17v4a1 1 0 0 0 1 1h4m10 0h4a1 1 0 0 0 1-1v-4M5.8 5.8h4.4v4.4H5.8zM13.8 5.8h4.4v4.4h-4.4zM5.8 13.8h4.4v4.4H5.8zM14 16h4m-2-2v4",
  share:
    "M8 9H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-2M12 15V2M8.5 5.5 12 2l3.5 3.5",
  save: "M4 20h16M12 3v13m-6-6 6 6 6-6",
};
function icon(key, size = 22) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[key]}"/></svg>`;
}
function card(side) {
  return `<svg class="art" viewBox="0 0 110 78" aria-hidden="true">
 <g transform="rotate(-9 55 39)"><rect x="10" y="9" width="87" height="55" rx="9" fill="${side ? "#9caff9" : "#69cec1"}"/></g>
 <rect x="14" y="14" width="88" height="56" rx="9" fill="#fff"/>
 ${side ? '<path d="M14 25h88v12H14z" fill="#627fbb"/><path d="M25 47h60M25 55h34" stroke="#bfcff2" stroke-width="4" stroke-linecap="round"/>' : '<rect x="23" y="25" width="27" height="33" rx="6" fill="#d8f5ee"/><circle cx="36.5" cy="36" r="6" fill="#51bcae"/><path d="M26 54q1-18 21 0" fill="#51bcae"/><path d="M60 30h30M60 40h22M60 50h14" stroke="#91b4e8" stroke-width="4" stroke-linecap="round"/>'}
 <circle cx="95" cy="62" r="14" fill="#195ade"/><path d="M89 62h12M95 56v12" stroke="white" stroke-width="2.5" stroke-linecap="round"/></svg>`;
}
const docs = [
  "Удостоверение личности",
  "Паспорт",
  "Водительские права",
  "Другой документ",
].map((title) => ({ title, file: null }));
let doc = docs[0],
  details = false,
  busy = false;

const picker = $("#file"),
  statusEl = $("#status"),
  add = $("#add"),
  share = $("#share");
const tabs = [...document.querySelectorAll("nav button")];
$("#back").innerHTML = icon("back");
$("#help").innerHTML = icon("help", 21);
$("#lock").innerHTML = icon("lock", 16);
$("#help").onclick = () => $("dialog").showModal();
function list() {
  const rows = $("#rows");
  rows.replaceChildren();
  for (const item of docs.filter((d) =>
    d.title
      .toLowerCase()
      .includes($("input[type=search]").value.trim().toLowerCase()),
  )) {
    const btn = document.createElement("button");
    btn.innerHTML =
      card(0) +
      "<span>" +
      item.title +
      "<small>" +
      (item.file ? item.file.kind : "Выбрать файл") +
      "</small></span>" +
      icon("back", 18);
    btn.onclick = () => {
      doc = item;
      details = false;
      render();
    };
    rows.append(btn);
  }
  if (!rows.children.length) rows.textContent = "Ничего не найдено";
}
$("input[type=search]").oninput = list;
$("#back").onclick = () => {
  doc = null;
  $("input[type=search]").value = "";
  render();
};
tabs.forEach(
  (b, i) =>
    (b.onclick = () => {
      details = !!i;
      render();
    }),
);
function choose() {
  if (busy) return;
  picker.value = "";
  picker.click();
}
add.onclick = choose;
function release(f) {
  if (!f) return;
  URL.revokeObjectURL(f.url);
  f.pdf?.destroy();
}
function render() {
  $("#list").hidden = !!doc;
  $("#viewer").hidden = $("footer").hidden = $("#back").hidden = !doc;
  $("h1").textContent = doc ? "Удостоверение личности" : "Мои документы";
  $("header").style.gridTemplateColumns = doc ? "" : "1fr 42px";
  if (!doc) {
    list();
    return;
  }
  const f = doc.file,
    pages = $("#pages"),
    info = $("#details");
  tabs.forEach((btn, i) =>
    btn.setAttribute("aria-pressed", String(details === !!i)),
  );
  pages.hidden = details;
  info.hidden = !details;
  pages.replaceChildren();
  info.replaceChildren();
  $("#count").textContent = f?.kind || "";
  $("#category").textContent = doc.title + " ";
  if (!f) {
    const pick = document.createElement("button");
    pick.className = "pick";
    pick.innerHTML =
      card(0) + "<b>Выбрать фото или PDF</b><small>Один файл до 20 МБ</small>";
    pick.onclick = choose;
    pages.append(pick);
    info.textContent = "Файл ещё не выбран.";
  } else {
    f.view.className = "preview";
    pages.append(f.view);
    if (f.pdf && f.pdf.numPages > 1) {
      const pager = document.createElement("div");
      pager.className = "pager";
      pager.innerHTML =
        '<button aria-label="Предыдущая страница">' +
        icon("back", 18) +
        "</button><span>" +
        f.page +
        " / " +
        f.pdf.numPages +
        '</span><button aria-label="Следующая страница">' +
        icon("back", 18) +
        "</button>";
      pager.firstChild.disabled = f.page === 1 || busy;
      pager.lastChild.disabled = f.page === f.pdf.numPages || busy;
      pager.firstChild.onclick = () => turn(f, -1);
      pager.lastChild.onclick = () => turn(f, 1);
      pages.append(pager);
    }
    const line = document.createElement("article");
    line.innerHTML = card(0) + "<div><b></b><small></small></div>";
    line.querySelector("b").textContent = f.raw.name;
    line.querySelector("small").textContent =
      f.info + " · " + Math.ceil(f.raw.size / 1024) + " КБ";
    const clear = document.createElement("button");
    clear.textContent = "Убрать из просмотра";
    clear.disabled = busy;
    clear.onclick = () => {
      release(f);
      doc.file = null;
      details = false;
      render();
    };
    info.append(line, clear);
  }
  add.innerHTML = icon("add") + (f ? "Предъявить документ" : "Предъявить документ");
  add.disabled = busy;
  share.disabled = !f || busy;
  let native = false;
  try {
    native = !!(
      f &&
      navigator.share &&
      navigator.canShare?.({ files: [f.raw] })
    );
  } catch {}
  share.innerHTML =
    native || !f
      ? icon("share") + "Отправить файл"
      : icon("save") + "Скачать файл";
  share.onclick = async () => {
    if (!f) return;
    if (native) {
      try {
        await navigator.share({ files: [f.raw] });
        return;
      } catch (err) {
        if (err.name === "AbortError") return;
      }
    }
    const a = document.createElement("a");
    a.href = f.url;
    a.download = f.raw.name;
    document.body.append(a);
    a.click();
    a.remove();
  };
  statusEl.textContent = busy
    ? "Открываем файл…"
    : f
      ? "Выбран весь файл. После обновления он исчезнет из просмотра."
      : "Файл откроется на устройстве без загрузки на сервер.";
}
async function draw(pdf, n) {
  const page = await pdf.getPage(n);
  const base = page.getViewport({ scale: 1 });
  const scale = Math.min(1450 / base.width, 2300 / base.height, 4);
  const vp = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(vp.width);
  canvas.height = Math.ceil(vp.height);
  canvas.setAttribute("aria-label", "Страница " + n);
  await page.render({ canvasContext: canvas.getContext("2d"), viewport: vp })
    .promise;
  page.cleanup();
  return canvas;
}
async function turn(f, delta) {
  if (busy) return;
  busy = true;
  render();
  try {
    const n = f.page + delta;
    f.view = await draw(f.pdf, n);
    f.page = n;
    busy = false;
    render();
  } catch {
    busy = false;
    render();
    statusEl.textContent = "Не удалось открыть страницу.";
  }
}
async function prepare(raw) {
  if (raw.size > 20 * 1024 * 1024) throw Error("Выбери файл до 20 МБ.");
  const isPDF = raw.type === "application/pdf" || /\.pdf$/i.test(raw.name);
  if (
    !isPDF &&
    !/^image\/(jpeg|png|webp|heic|heif)$/.test(raw.type) &&
    !/^.*\.(jpe?g|png|webp|heic|heif)$/i.test(raw.name)
  )
    throw Error("Выбери фото или PDF.");
  const f = { raw, url: URL.createObjectURL(raw), page: 1 };
  let task;
  try {
    if (isPDF) {
      task = pdfjsLib.getDocument({
        data: new Uint8Array(await raw.arrayBuffer()),
        isEvalSupported: false,
        useSystemFonts: true,
        disableFontFace: true,
      });
      f.pdf = await task.promise;
      f.view = await draw(f.pdf, 1);
      f.kind = "PDF";
      f.info = "Страниц: " + f.pdf.numPages;
    } else {
      f.view = new Image();
      f.view.alt = "Выбранное изображение";
      f.view.src = f.url;
      await f.view.decode();
      f.kind = "Фото";
      f.info = f.view.naturalWidth + " × " + f.view.naturalHeight;
    }
    return f;
  } catch (err) {
    release(f);
    if (!f.pdf && task) task.destroy();
    throw Error(
      err.name === "PasswordException"
        ? "Нужен PDF без пароля."
        : isPDF
          ? "Не удалось прочитать PDF. Проверь файл."
          : "Не удалось открыть фото. Попробуй JPG или PNG.",
    );
  }
}
picker.onchange = async () => {
  const file = picker.files[0];
  if (!file || busy) return;
  const target = doc;
  busy = true;
  render();
  try {
    const result = await prepare(file);
    release(target.file);
    target.file = result;
    if (doc === target) details = false;
    busy = false;
    render();
  } catch (err) {
    busy = false;
    render();
    if (doc === target) statusEl.textContent = err.message;
  } finally {
    picker.value = "";
  }
};
render();

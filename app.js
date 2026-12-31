"use strict";
const $ = (s) => document.querySelector(s),
  main = $("main"),
  dlg = $("dialog"),
  nav = $("nav"),
  head = $("header");
const esc = (x) =>
  String(x ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const id = () => crypto.randomUUID(),
  local = (d) =>
    new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10),
  today = () => local(new Date()),
  shift = (s, n) => {
    let d = new Date(s + "T12:00");
    d.setDate(d.getDate() + n);
    return local(d);
  };
function month(s, n = 0) {
  let d = new Date(s.slice(0, 7) + "-01T12:00");
  d.setMonth(d.getMonth() + n);
  return local(d).slice(0, 7);
}
const date = (s) => (s ? esc(String(s).split("-").reverse().join(".")) : "—"),
  money = (n) =>
    (n / 100).toLocaleString("tr-TR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) + " ₺",
  sum = (a, fn = (x) => x.amount) => a.reduce((n, x) => n + fn(x), 0);
function check(ok, msg = "Bilgileri kontrol edin.") {
  if (!ok) throw Error(msg);
}
function cents(s) {
  s = String(s || 0).replace(",", ".");
  check(/^\d{1,10}(\.\d{1,2})?$/.test(s), "Tutarı 1250,50 biçiminde girin.");
  return Math.round(Number(s) * 100);
}
const paths = {
  home: "M3 10L12 3L21 10V21H15V14H9V21H3Z",
  users:
    "M16 21V19Q16 15 8.5 15T1 19V21 M12 7A3.5 3.5 0 1 1 5 7A3.5 3.5 0 1 1 12 7 M16 4Q23 7 16 11 M18 15Q23 16 23 21",
  cash: "M3 6L17 2V6 M3 6H21V21H3Z M21 11H15V16H21",
  chart: "M4 20V12 M12 20V4 M20 20V8",
  more: "M4 6H20 M4 12H20 M4 18H20",
  plus: "M12 4V20 M4 12H20",
  lock: "M5 10H19V21H5Z M8 10V7A4 4 0 0 1 16 7V10",
};
const ico = (k) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="' +
  paths[k] +
  '"/></svg>';
const brand = '<div class="brand"><img src="192.png" alt="">Denge Stüdyo</div>';
const btn = (t, a, c = "") =>
    '<button type="button" class="' +
    c +
    '" data-a="' +
    esc(a) +
    '">' +
    t +
    "</button>",
  card = (title, v) =>
    '<div class="card">' +
    (title ? "<h2>" + title + "</h2>" : "") +
    v +
    "</div>",
  row = (a, b) => '<div class="row">' + a + b + "</div>",
  actions = (...a) => '<div class="actions">' + a.join("") + "</div>",
  pair = (a, b) => '<div class="pair">' + a + b + "</div>",
  empty = (t) => '<div class="empty">' + t + "</div>",
  stat = (a, b) =>
    "<div><small>" + a + '</small><b class="stat">' + b + "</b></div>";
function field(n, t, v = "", type = "text", attrs = "required") {
  return (
    "<label>" +
    t +
    '<input name="' +
    n +
    '" type="' +
    type +
    '" value="' +
    esc(v) +
    '" ' +
    attrs +
    "></label>"
  );
}
const amt = (n, t, v = "") => field(n, t, v, "text", 'inputmode="decimal"'),
  num = (n, t, v = 0) =>
    field(n, t, v, "number", 'min="0" max="100000" required'),
  sel = (n, t, list, v) =>
    "<label>" +
    t +
    '<select required name="' +
    n +
    '">' +
    list
      .map((x) => {
        let [k, l] = Array.isArray(x) ? x : [x, x];
        return (
          '<option value="' +
          esc(k) +
          '" ' +
          (k === v ? "selected" : "") +
          ">" +
          esc(l) +
          "</option>"
        );
      })
      .join("") +
    "</select></label>";
let d,
  key,
  salt,
  db,
  rev = 0,
  tab = "home",
  mo = month(today()),
  demo = false,
  cloud = null,
  role = "admin",
  user = "Sahip",
  busy = false,
  timer,
  filter = "Tümü",
  q = "",
  last = Date.now(),
  cfg;
const blank = () => ({
  v: 1,
  studio: "Denge Stüdyo",
  students: [],
  bills: [],
  tx: [],
  log: [],
  closed: [],
  seq: 0,
});
function toast(t) {
  clearTimeout(timer);
  $("#toast").textContent = t;
  timer = setTimeout(() => ($("#toast").textContent = ""), 4200);
}
function modal(title, html, submit, label = "Kaydet") {
  dlg.innerHTML =
    row("<h2>" + esc(title) + "</h2>", btn("✕", "close")) +
    "<form>" +
    html +
    '<p class="bad" role="alert"></p>' +
    (submit ? '<button class="primary">' + label + "</button>" : "") +
    "</form>";
  dlg.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    if (submit) run(() => submit(Object.fromEntries(new FormData(e.target))));
  };
  dlg.showModal();
  dlg.scrollTop = 0;
}
async function run(fn) {
  if (busy) return;
  busy = true;
  try {
    await fn();
  } catch (e) {
    const el = dlg.open ? dlg.querySelector("[role=alert]") : null;
    if (el) {
      el.textContent = e.message;
      el.scrollIntoView({ block: "nearest" });
    } else toast(e.message);
  } finally {
    busy = false;
  }
}
const enc = new TextEncoder(),
  b64 = (a) => {
    let s = "";
    for (let i = 0; i < a.length; i += 8192)
      s += String.fromCharCode(...a.subarray(i, i + 8192));
    return btoa(s);
  },
  un = (s) => Uint8Array.from(atob(s), (x) => x.charCodeAt(0));
async function derive(pass, s) {
  const base = await crypto.subtle.importKey(
    "raw",
    enc.encode(pass),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: un(s), iterations: 600000, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
async function seal(data) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return {
    salt,
    iv: b64(iv),
    body: b64(
      new Uint8Array(
        await crypto.subtle.encrypt(
          { name: "AES-GCM", iv },
          key,
          enc.encode(JSON.stringify(data)),
        ),
      ),
    ),
  };
}
async function openBox(box, k) {
  try {
    return JSON.parse(
      new TextDecoder().decode(
        await crypto.subtle.decrypt(
          { name: "AES-GCM", iv: un(box.iv) },
          k,
          un(box.body),
        ),
      ),
    );
  } catch {
    throw Error("Parola yanlış veya yedek bozuk.");
  }
}
function read(k) {
  return new Promise((resolve, reject) => {
    let r = db.transaction("vault").objectStore("vault").get(k);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
function write(box) {
  return new Promise((resolve, reject) => {
    let t = db.transaction("vault", "readwrite"),
      s = t.objectStore("vault"),
      r = s.get("main");
    r.onsuccess = () => {
      if ((r.result?.rev || 0) !== rev) {
        t.abort();
        return;
      }
      let day = today();
      s.put({ box, rev: rev + 1 }, "main");
      s.put(box, "backup" + day);
      let keys = s.getAllKeys();
      keys.onsuccess = () =>
        keys.result
          .filter(
            (x) => x.startsWith("backup") && x < "backup" + shift(day, -29),
          )
          .forEach((x) => s.delete(x));
    };
    t.oncomplete = resolve;
    t.onabort = () =>
      reject(
        Error(
          "Yazılamadı. Depolama alanını ve diğer açık sekmeleri kontrol edip yeniden açın.",
        ),
      );
  });
}
async function api(path, body) {
  let r = await fetch(cfg.url + path, {
    signal: AbortSignal.timeout(20000),
    method: "POST",
    headers: {
      apikey: cfg.pub,
      "Content-Type": "application/json",
      ...(cloud ? { Authorization: "Bearer " + cloud.token } : {}),
    },
    body: JSON.stringify(body),
  });
  check(
    r.ok,
    "Bulut işlemi başarısız. Bağlantı, oturum, yetki veya sürüm çakışmasını kontrol edin. Yeniden giriş yapın.",
  );
  return r.json();
}
const rpc = (name, args = {}) => api("/rest/v1/rpc/" + name, args);
async function commit(msg, fn, admin = false) {
  check(
    role !== "viewer" && (!admin || role === "admin"),
    "Bu işlem için yetkiniz yok.",
  );
  let next = structuredClone(d);
  fn(next);
  validate(next);
  next.log.push({ time: new Date().toISOString(), who: user, msg });
  if (!demo) {
    let box = await seal(next);
    if (cloud)
      await rpc("denge_save", {
        expected: rev,
        payload: box,
        action_name: msg.split(" · ")[0],
      });
    else await write(box);
    rev++;
  }
  d = next;
  dlg.close();
  render();
  toast(demo ? "Deneme kaydı • Geçici" : msg);
}
function validate(x) {
  check(
    x.v === 1 &&
      Array.isArray(x.log) &&
      Array.isArray(x.closed) &&
      Number.isSafeInteger(x.seq),
    "Geçersiz yedek",
  );
  const ids = new Set();
  for (let list of [x.students, x.bills, x.tx])
    for (let a of list) {
      check(/^[\w-]+$/.test(a.id) && !ids.has(a.id));
      ids.add(a.id);
    }
  for (let a of x.students)
    check(
      typeof a.name === "string" &&
        a.name &&
        /^\d{4}-\d\d-\d\d$/.test(a.start) &&
        (!a.end || /^\d{4}-\d\d-\d\d$/.test(a.end)) &&
        Number.isSafeInteger(a.lessons) &&
        a.lessons >= 0,
    );
  for (let a of [...x.bills, ...x.tx])
    check(
      Number.isSafeInteger(a.amount) &&
        a.amount >= 0 &&
        /^\d{4}-\d\d-\d\d$/.test(a.date) &&
        (!a.sid || x.students.some((s) => s.id === a.sid)),
    );
  for (let t of x.tx)
    check(
      Number.isSafeInteger(t.no) &&
        Number.isSafeInteger(t.cash) &&
        Number.isSafeInteger(t.pos) &&
        t.cash >= 0 &&
        t.pos >= 0 &&
        t.cash + t.pos <= t.amount &&
        Number.isSafeInteger(t.lessons ?? 0) &&
        ["Ders", "Gelir", "Gider", "Tahsilat", "İade"].includes(t.type),
      "İşlem biçimi geçersiz.",
    );
  for (let t of x.tx)
    check(
      !t.bid || x.bills.some((b) => b.id === t.bid && b.sid === t.sid),
      "Taksit eşleşmiyor.",
    );
  for (let s of x.students)
    check(
      sum(
        active(x).filter((t) => t.sid === s.id),
        net,
      ) >= 0,
      "Önce ilişkili iadeyi iptal edin.",
    );
  for (let s of x.students)
    check(
      remaining(s, x) >= 0,
      "Bu dersler kullanıldı. Önce ilgili ders işlemini düzeltin.",
    );
}
let previewSource = null;
function login() {
  previewSource = null;
  mo = month(today());
  last = Date.now();
  d = key = cloud = salt = null;
  rev = 0;
  demo = false;
  role = "admin";
  user = "Sahip";
  tab = "home";
  q = "";
  filter = "Tümü";
  head.innerHTML = nav.innerHTML = $("#paper").innerHTML = "";
  dlg.close();
  dlg.innerHTML = "";
  main.innerHTML =
    '<div class="login">' +
    brand +
    '<div class="hero"><small>STÜDYO YÖNETİMİ</small><h1>Güne hazır.</h1><p>Üyelikler, dersler ve kasa tek ekranda.</p></div><div class="card" id="gate">Hazırlanıyor…</div>' +
    btn("Ödeme Takip yedeğini dene", "preview", "primary") +
    "<small>JSON dosyanı yalnızca bu cihazda açar. Mevcut kasa değişmez.</small>" +
    btn("Örnek verilerle keşfet", "demo", "soft") +
    "</div>";
  gate();
}
async function gate() {
  let exists = await read("main");
  cfg = JSON.parse(localStorage.getItem("denge-config") || "null");
  if (!$("#gate")) return;
  $("#gate").innerHTML =
    '<form id="local"><h2>' +
    (exists ? "Kasayı aç" : "Cihaz kasası oluştur") +
    "</h2>" +
    field("pass", "Kasa parolası", "", "password", 'minlength="8" required') +
    (exists
      ? ""
      : field("again", "Parola tekrar", "", "password") +
        "<small>En az 8 karakter. Parola kurtarılamaz. Bu cihazda şifreli saklanır. Düzenli harici yedek alın.</small>") +
    '<button class="primary">' +
    (exists ? "Giriş yap" : "Başla") +
    "</button></form><details " +
    (cfg ? "open" : "") +
    '><summary>Bulut hesabı</summary><form id="remote">' +
    field("url", "Supabase proje adresi", cfg?.url, "url") +
    field("pub", "Yayımlanabilir API anahtarı", cfg?.pub) +
    field("email", "E-posta", "", "email") +
    field("password", "Hesap parolası", "", "password") +
    field(
      "pass",
      "Ortak kasa parolası",
      "",
      "password",
      'minlength="8" required',
    ) +
    '<button class="primary">Buluta bağlan</button></form><small>Önce Supabase kurulumu gerekir. Cihaz ve bulut kasaları ayrıdır.</small></details>';
  for (let f of document.querySelectorAll("#gate form"))
    f.onsubmit = (e) => {
      e.preventDefault();
      run(async () => {
        let a = Object.fromEntries(new FormData(f)),
          cur = await read("main");
        cloud = null;
        user = "Sahip";
        role = "admin";
        if (f.id === "remote") {
          check(
            /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(a.url) &&
              (a.pub.startsWith("sb_publishable_") ||
                (a.pub.startsWith("eyJ") &&
                  JSON.parse(
                    atob(
                      a.pub.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"),
                    ),
                  ).role === "anon")),
            "Proje adresi veya anahtar hatalı.",
          );
          cfg = { url: a.url, pub: a.pub };
          let res = await api("/auth/v1/token?grant_type=password", {
            email: a.email,
            password: a.password,
          });
          cloud = { token: res.access_token };
          user = res.user.email;
          cur = await rpc("denge_load");
          role = cur.role;
          check(cur.box || role === "admin", "Önce yönetici kasa oluşturmalı.");
          localStorage.setItem("denge-config", JSON.stringify(cfg));
        } else if (!cur) check(a.pass === a.again, "Parolalar eşleşmiyor.");
        salt =
          cur?.box?.salt || b64(crypto.getRandomValues(new Uint8Array(16)));
        key = await derive(a.pass, salt);
        rev = cur?.rev || 0;
        let data = cur?.box ? await openBox(cur.box, key) : blank();
        validate(data);
        d = data;
        last = Date.now();
        if (!rev) {
          try {
            await commit("Kasa oluşturuldu", () => {});
          } catch (err) {
            login();
            throw err;
          }
        } else render();
      });
    };
}
function sample() {
  demo = true;
  role = "admin";
  user = "Deneme";
  cloud = null;
  d = blank();
  last = Date.now();
  [
    "Ece Kaya",
    "Deniz Akın",
    "Selin Yılmaz",
    "Ada Can",
    "Melis Er",
    "Can Aras",
  ].forEach((name, i) => {
    let sid = id(),
      bid = id(),
      date = shift(today(), i - 3);
    d.students.push({
      id: sid,
      name,
      status: "Aktif",
      start: month(today()) + "-01",
      end: shift(today(), i * 5 + 1),
      plan: i % 2 ? "Reformer" : "Mat Pilates",
      lessons: i + 1,
      trainer: "Derya",
      phone: "",
      price: 400000,
    });
    d.bills.push({ id: bid, sid, date, amount: 400000, note: "Aylık paket" });
    if (i < 3)
      d.tx.push({
        id: id(),
        sid,
        bid,
        type: "Tahsilat",
        date: today(),
        amount: i === 1 ? 150000 : 400000,
        cash: 0,
        pos: 0,
        no: ++d.seq,
        note: "Paket ödemesi",
        who: user,
      });
  });
  for (let i = 0; i < 6; i++)
    for (let type of ["Gelir", "Gider"])
      d.tx.push({
        id: id(),
        type,
        date: month(today(), -i) + "-01",
        amount:
          (type === "Gelir" ? [26, 32, 24, 29, 19, 22] : [9, 14, 7, 13, 8, 6])[
            i
          ] * 100000,
        no: ++d.seq,
        cash: 0,
        pos: 0,
        note: type === "Gider" ? "Kira" : "Atölye",
        who: user,
      });
  render();
}
const active = (x = d) => x.tx.filter((t) => !t.void),
  sign = (t) => (["Gider", "İade"].includes(t.type) ? -1 : 1),
  net = (t) => sign(t) * t.amount,
  student = (sid) => d.students.find((s) => s.id === sid),
  remaining = (s, x = d) =>
    s.lessons +
    sum(
      active(x).filter((t) => t.sid === s.id),
      (t) => t.lessons || 0,
    );
function dues(sid, x = d) {
  const list = x.bills
    .filter((b) => b.sid === sid)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((b) => ({ ...b, left: b.amount }));
  let credit = 0;
  for (let t of active(x).filter((t) => t.sid === sid && !t.legacy)) {
    let b = list.find((b) => b.id === t.bid);
    if (b) b.left -= net(t);
    else credit += net(t);
  }
  for (let b of list)
    if (b.left < 0) {
      credit -= b.left;
      b.left = 0;
    }
  for (let b of [...list].reverse()) {
    if (credit >= 0) break;
    let n = Math.min(-credit, b.amount - b.left);
    b.left += n;
    credit += n;
  }
  for (let b of list) {
    let n = Math.min(b.left, Math.max(0, credit));
    b.left -= n;
    credit -= n;
  }
  return { list, credit, balance: sum(list, (b) => b.left) - credit };
}
function allBills() {
  return d.students.flatMap((s) => dues(s.id).list);
}
function status(b) {
  return !b.left
    ? "Ödendi"
    : b.date < today()
      ? "Gecikmiş"
      : b.left < b.amount
        ? "Kısmi"
        : b.date === today()
          ? "Bugün"
          : "Bekliyor";
}
const monthInput = () =>
    '<input aria-label="Dönem" style="width:166px" type="month" id="month" value="' +
    mo +
    '">',
  title = (t) => row("<h1>" + t + "</h1>", monthInput()),
  avatar = (s) =>
    s.photo && /^data:image\/jpeg;base64,/.test(s.photo)
      ? '<img class="avatar" src="' + esc(s.photo) + '" alt="">'
      : '<span class="avatar">' +
        esc(
          s.name
            .split(/\s+/)
            .slice(0, 2)
            .map((x) => x[0])
            .join("")
            .toLocaleUpperCase("tr"),
        ) +
        "</span>",
  entry = (name, hint, value, a = "", pre = "") => {
    let html =
      pre +
      '<span class="grow"><b>' +
      esc(name) +
      "</b><small>" +
      esc(hint) +
      "</small></span>" +
      value;
    return a ? btn(html, a, "entry") : '<div class="entry">' + html + "</div>";
  },
  billLine = (b) =>
    entry(
      student(b.sid).name,
      b.note + " · " + date(b.date),
      "<div><b>" +
        money(b.left) +
        '</b><small class="' +
        (b.date < today() && b.left ? "bad" : "") +
        '">' +
        status(b) +
        (b.left && b.left < b.amount ? " · Kısmi" : "") +
        " / " +
        money(b.amount) +
        "</small></div>",
      b.left ? "pay:" + b.sid + ":" + b.id : "detail:" + b.sid,
    ),
  person = (s) => {
    let { balance } = dues(s.id);
    return entry(
      s.name,
      (s.plan || "Paketsiz") + " · " + remaining(s) + " ders · " + s.status,
      '<div class="tag ' +
        (balance > 0 ? "bad" : "") +
        '">' +
        (balance
          ? money(Math.abs(balance)) + (balance < 0 ? " alacak" : "")
          : "Dengede") +
        "</div>",
      "detail:" + s.id,
      avatar(s),
    );
  },
  txLine = (t) =>
    entry(
      student(t.sid)?.name || t.source || t.note || t.cat || t.type,
      date(t.date) + " · " + t.type + " #" + t.no + (t.void ? " · İptal" : ""),
      '<b class="' +
        (net(t) < 0 ? "bad" : "good") +
        '">' +
        (t.void
          ? "—"
          : t.type === "Ders"
            ? t.lessons + " ders"
            : money(net(t))) +
        "</b>",
      "tx:" + t.id,
    ),
  lines = (arr, fn, none = "Kayıt bulunmuyor.") =>
    arr.map(fn).join("") || empty(none),
  byDate = (a, b) => b.date.localeCompare(a.date) || b.no - a.no,
  period = (m) =>
    active()
      .filter((t) => t.date.startsWith(m))
      .sort(byDate),
  totals = (a) => ({
    income: sum(
      a.filter((t) => t.type === "Tahsilat" || t.type === "Gelir"),
      net,
    ),
    expense: sum(a.filter((t) => t.type === "Gider")),
    refund: sum(a.filter((t) => t.type === "İade")),
    total: sum(a, net),
  });
function home() {
  let a = totals(period(mo)),
    now = totals(period(today())),
    bs = allBills(),
    due = bs.filter((b) => b.date.startsWith(mo)),
    expected = sum(due),
    collected = expected - sum(due, (b) => b.left),
    ratio = expected ? Math.round((collected / expected) * 100) : 0;
  return (
    title("Genel bakış") +
    '<div class="grid"><div class="hero">' +
    row(
      "<small>AYLIK NET NAKİT AKIŞI</small>",
      btn("+ Tahsilat", "pay", "btn"),
    ) +
    "<strong>" +
    money(a.total) +
    "</strong>" +
    pair(
      stat("Gelir", money(a.income)),
      stat("Gider ve iade", money(a.expense + a.refund)),
    ) +
    "</div>" +
    card(
      "Tahsilat durumu",
      row(
        '<b class="stat">%' + ratio + "</b>",
        "<small>Vadesi bu ay olanlar</small>",
      ) +
        '<div class="bar"><i style="width:' +
        ratio +
        '%"></i></div>' +
        pair(
          stat("Ödenen", money(collected)),
          stat("Kalan", money(expected - collected)),
        ) +
        "<small>Planlanan " +
        money(expected) +
        "</small>",
    ) +
    "</div>" +
    actions(
      btn(ico("plus") + " Öğrenci", "student"),
      btn("Gelir ekle", "income"),
      btn("Gider ekle", "expense"),
    ) +
    (d.legacyInfo ? legacyOverview() : "") +
    card(
      "Bugün · " + date(today()),
      pair(
        stat("Giriş", money(now.income)),
        stat("Çıkış", money(now.expense + now.refund)),
      ),
    ) +
    '<div class="grid">' +
    card(
      "Takip listesi",
      [
        "Gecikmiş",
        "Bugün",
        "Kısmi",
        "Paketi bitiyor",
        "Son iki ders",
        "Alacaklı",
      ]
        .map((f) =>
          entry(
            f,
            "",
            '<span class="tag">' + people(f).length + " kişi ›</span>",
            "filter:" + f,
          ),
        )
        .join(""),
    ) +
    card(
      "Yaklaşan ve geçen vadeler",
      lines(
        bs
          .filter((b) => b.left && b.date <= shift(today(), 30))
          .sort((a, b) => a.date.localeCompare(b.date))
          .slice(0, 6),
        billLine,
        "Önümüzdeki 30 gün için açık vade yok.",
      ),
    ) +
    "</div>" +
    card("Son hareketler", lines(active().sort(byDate).slice(0, 5), txLine))
  );
}
function people(f) {
  return d.students
    .filter((s) => {
      const { list, balance } = dues(s.id);
      switch (f) {
        case "Tümü":
          return s.status !== "Arşiv";
        case "Alacaklı":
          return balance < 0;
        case "Paketi bitiyor":
          return s.status === "Aktif" && s.end && s.end <= shift(today(), 7);
        case "Son iki ders":
          return (
            s.status === "Aktif" &&
            (s.lessons > 0 ||
              active().some((t) => t.sid === s.id && t.lessons > 0)) &&
            remaining(s) <= 2
          );
        case "Kısmi":
          return list.some((b) => b.left && b.left < b.amount);
        case "Gecikmiş":
        case "Bugün":
        case "Bekliyor":
          return list.some((b) => status(b) === f);
        case "Ödendi":
          return (
            list.some((b) => b.date.startsWith(mo)) &&
            list.every((b) => !b.date.startsWith(mo) || !b.left)
          );
        default:
          return s.status === f;
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name, "tr"));
}
const states = ["Aktif", "Pasif", "Donduruldu", "Arşiv"];
function users() {
  return (
    row("<h1>Öğrenciler</h1>", btn("+ Öğrenci", "student", "primary")) +
    pair(
      field(
        "search",
        "Öğrenci ara",
        q,
        "search",
        'placeholder="Ad veya telefon"',
      ),
      sel(
        "filter",
        "Görünüm",
        [
          "Tümü",
          ...states,
          "Gecikmiş",
          "Bugün",
          "Kısmi",
          "Ödendi",
          "Bekliyor",
          "Paketi bitiyor",
          "Son iki ders",
          "Alacaklı",
        ],
        filter,
      ),
    ) +
    '<div class="card" id="people">' +
    results() +
    "</div>"
  );
}
function results() {
  return lines(
    people(filter).filter((s) =>
      (s.name + " " + s.phone)
        .toLocaleLowerCase("tr")
        .includes(q.toLocaleLowerCase("tr")),
    ),
    person,
    "Bu görünümde öğrenci yok.",
  );
}
function detail(sid) {
  let s = student(sid),
    { list, balance } = dues(sid),
    history = d.tx.filter((t) => t.sid === sid).sort(byDate);
  modal(
    s.name,
    "<small>" +
      esc([s.status, s.phone, s.trainer, s.plan].filter(Boolean).join(" · ")) +
      "</small><p>" +
      date(s.start) +
      " – " +
      date(s.end) +
      "</p>" +
      pair(
        stat(balance < 0 ? "Alacak" : "Açık bakiye", money(Math.abs(balance))),
        stat("Ders hakkı", remaining(s)),
      ) +
      actions(
        btn("Tahsil et", "pay:" + sid, "primary"),
        btn("Ders kullan", "lesson:" + sid),
        btn("Ders ekle", "addlesson:" + sid),
        btn("Paket yenile", "renew:" + sid),
        btn("Borç / Taksit", "bill:" + sid),
        list.length ? btn("Vade düzenle", "revise:" + sid) : "",
        btn("İade", "refund:" + sid),
        btn("Düzenle", "student:" + sid),
        btn("WhatsApp", "wa:" + sid),
        btn("Ekstre", "print"),
      ) +
      pair(
        stat(
          "Toplam net ödeme",
          money(
            sum(
              history.filter((t) => !t.void),
              net,
            ),
          ),
        ),
        stat(
          "Dönem • " + mo,
          money(
            sum(
              history.filter((t) => !t.void && t.date.startsWith(mo)),
              net,
            ),
          ),
        ),
      ) +
      (s.imported ? entry("Ücret", s.plan, money(s.price)) : "") +
      (s.oldInstallments?.length
        ? "<h3>Eski taksit geçmişi</h3>" +
          lines(s.oldInstallments, (b) =>
            entry(
              b.note,
              date(b.date) +
                " · " +
                (b.paid ? "Ödendi " + date(b.paidDate) : "Devreden"),
              money(b.amount),
            ),
          )
        : "") +
      "<h3>Ödeme planı</h3>" +
      lines(list, billLine) +
      "<h3>Hesap hareketleri</h3>" +
      lines(history, txLine) +
      "<h3>Paket geçmişi</h3>" +
      lines(s.plans || [], (p) =>
        entry(
          p.plan,
          date(p.start) +
            " – " +
            date(p.end) +
            " · " +
            p.lessons +
            " ders" +
            (p.discount
              ? " · " + (p.campaign || "İndirim") + " −" + money(p.discount)
              : ""),
          money(p.price),
        ),
      ) +
      "<p>" +
      esc(s.note) +
      "</p>",
  );
}
function cash() {
  let a = period(mo),
    b = totals(a);
  return (
    title("Kasa") +
    card("Net hareket · " + money(b.total), channels(a)) +
    actions(
      btn("Tahsilat", "pay", "primary"),
      btn("+ Gelir", "income"),
      btn("− Gider", "expense"),
      btn("Gün sonu", "closing"),
    ) +
    card(
      "İşlemler",
      lines(d.tx.filter((t) => t.date.startsWith(mo)).sort(byDate), txLine),
    ) +
    card(
      "Açık taksit ve borçlar",
      lines(
        allBills()
          .filter((b) => b.left)
          .sort((a, b) => a.date.localeCompare(b.date)),
        billLine,
      ),
    )
  );
}
function channels(a) {
  return ["Nakit", "Kart", "Banka", "Eski • bilinmiyor"]
    .map((v, i) =>
      entry(
        v,
        "",
        money(
          sum(
            a,
            (t) =>
              sign(t) *
              (t.legacy
                ? [0, 0, 0, t.amount]
                : [t.cash, t.pos, t.amount - t.cash - t.pos, 0])[i],
          ),
        ),
      ),
    )
    .join("");
}
function render() {
  head.innerHTML =
    brand +
    row(
      '<span class="tag">' +
        (demo ? "Deneme" : cloud ? "Bulut" : "Cihaz") +
        "</span>",
      btn(ico("lock") + " Çık", "lock"),
    );
  nav.innerHTML = Object.entries({
    home: "Özet",
    users: "Öğrenciler",
    cash: "Kasa",
    chart: "Rapor",
    more: "Ayarlar",
  })
    .map(([k, t]) => btn(ico(k) + t, "go:" + k, tab === k ? "active" : ""))
    .join("");
  main.innerHTML =
    (previewSource
      ? card(
          "Yedek denemesi",
          "<small>Değişiklikler geçici. Kayıt sırasında yalnızca ilk yüklediğiniz veriler alınır.</small>" +
            actions(btn("Orijinali kasaya kaydet", "keep", "primary")),
        )
      : demo
        ? "<small>Örnek kasa • Değişiklikler çıkışta silinir.</small>"
        : "") + { home, users, cash, chart: reports, more: settings }[tab]();
  if ($("#month"))
    $("#month").onchange = (e) => {
      if (e.target.value) {
        mo = e.target.value;
        render();
      }
    };
  if ($("[name=search]")) {
    $("[name=search]").oninput = (e) => {
      q = e.target.value;
      $("#people").innerHTML = results();
    };
    $("[name=filter]").onchange = (e) => {
      filter = e.target.value;
      $("#people").innerHTML = results();
    };
  }
}
function planForm(s = {}) {
  return (
    field("plan", "Paket", s.plan || "Aylık") +
    pair(
      field("start", "Başlangıç", today(), "date"),
      field(
        "end",
        "Bitiş",
        shift(
          month(today(), 1) + "-01",
          Math.min(
            Number(today().slice(-2)) - 1,
            Number(shift(month(today(), 2) + "-01", -1).slice(-2)),
          ) - 1,
        ),
        "date",
        "",
      ),
    ) +
    pair(
      amt("price", "Toplam ücret ₺", (s.price || 0) / 100),
      amt("discount", "İndirim ₺", 0),
    ) +
    field("campaign", "Kampanya adı", "", "text", "") +
    num("lessons", "Ders sayısı") +
    schedule()
  );
}
function schedule() {
  return (
    pair(
      field("due", "İlk vade", today(), "date"),
      field("count", "Aylık taksit", 1, "number", 'min="1" max="60" required'),
    ) +
    "<small>Tutar taksitlere eşit bölünür. Sonraki vadeler ayın son gününü geçmez.</small>"
  );
}
function split(x, sid, a, amount, note) {
  const n = Number(a.count);
  check(
    n > 0 && n <= 60 && Number.isInteger(n) && amount >= n,
    "Her taksit en az 1 kuruş olmalı.",
  );
  for (let i = 0; i < n; i++) {
    let m = month(a.due, i),
      lastDay = shift(month(m, 1) + "-01", -1);
    x.bills.push({
      id: id(),
      sid,
      date: [m + "-" + a.due.slice(-2), lastDay].sort()[0],
      amount: Math.floor(amount / n) + (i < amount % n ? 1 : 0),
      note: note + (n > 1 ? " " + (i + 1) + "/" + n : ""),
    });
  }
}
async function photo(file) {
  if (!file?.size) return;
  check(file.size < 12000000, "Fotoğraf 12 MB altında olmalı.");
  let img = await createImageBitmap(file),
    c = document.createElement("canvas"),
    w = Math.min(img.width, img.height);
  c.width = c.height = 160;
  c.getContext("2d").drawImage(
    img,
    (img.width - w) / 2,
    (img.height - w) / 2,
    w,
    w,
    0,
    0,
    160,
    160,
  );
  return c.toDataURL("image/jpeg", 0.78);
}
function studentForm(sid, renew = false) {
  let s = student(sid) || {};
  modal(
    renew ? "Paket yenile" : sid ? "Öğrenci düzenle" : "Yeni öğrenci",
    (renew
      ? ""
      : field("name", "Ad soyad", s.name) +
        pair(
          field("phone", "Telefon", s.phone, "tel", ""),
          field("trainer", "Eğitmen", s.trainer, "text", ""),
        ) +
        sel("status", "Üyelik", states, s.status) +
        field("photo", "Profil fotoğrafı", "", "file", 'accept="image/*"') +
        field("note", "Not", s.note, "text", "")) +
      (!sid || renew
        ? planForm(s)
        : pair(
            field("start", "Başlangıç", s.start, "date"),
            field("end", "Bitiş", s.end, "date", ""),
          ) + "<small>Dondurma ve arşivleme mevcut borçları silmez.</small>"),
    async (a) => {
      let pic = await photo(a.photo);
      check(!a.end || a.end >= a.start, "Bitiş tarihini kontrol edin.");
      return commit(
        (renew
          ? "Paket yenilendi"
          : sid
            ? "Üyelik güncellendi"
            : "Öğrenci eklendi") +
          " · " +
          (a.name || s.name),
        (x) => {
          let obj = x.students.find((z) => z.id === sid);
          if (!obj) {
            obj = { id: id(), lessons: 0, plans: [] };
            x.students.push(obj);
          }
          if (!renew) {
            check(a.name.trim());
            if (a.status === "Arşiv" && obj.status !== "Arşiv")
              obj.leftAt = today();
            if (a.status !== "Arşiv") delete obj.leftAt;
            Object.assign(obj, {
              name: a.name.trim(),
              phone: a.phone,
              trainer: a.trainer,
              status: a.status,
              note: a.note,
              photo: pic || s.photo,
            });
          }
          obj.start = a.start;
          obj.end = a.end;
          if (!sid || renew) {
            let price = cents(a.price) - cents(a.discount);
            check(price >= 0, "İndirim ücreti aşamaz.");
            let p = {
              plan: a.plan,
              start: a.start,
              end: a.end,
              price,
              discount: cents(a.discount),
              campaign: a.campaign,
              lessons: +a.lessons,
            };
            obj.plans ??= [];
            obj.plans.push(p);
            obj.plan = p.plan;
            delete obj.rhythm;
            obj.price = price;
            obj.lessons += p.lessons;
            if (renew) obj.status = "Aktif";
            if (price) split(x, obj.id, a, price, p.plan);
          }
        },
      );
    },
  );
}
function unlocked(x, day) {
  check(
    !x.closed.some((c) => c.date === day),
    "Bu gün kapalı. Önce yönetici günü yeniden açmalı.",
  );
}
function post(x, t) {
  unlocked(x, t.date);
  check(t.date <= today(), "Gelecek tarihli kasa hareketi yapılamaz.");
  x.tx.push({
    cash: 0,
    pos: 0,
    ...t,
    id: id(),
    who: user,
    no: ++x.seq,
    at: new Date().toISOString(),
  });
}
function payment(type, sid, bid, old) {
  const member = ["Tahsilat", "İade"].includes(type),
    s = student(sid),
    income = type === "Gelir",
    spend = type === "Gider";
  if (member && !s) {
    if (!d.students.length) return studentForm();
    return modal(
      "Öğrenci seç",
      lines(d.students, (st) => entry(st.name, st.plan, "›", "pay:" + st.id)),
    );
  }
  let t = old || {},
    bs = s ? dues(sid).list : [],
    selected = bs.find((b) => b.id === bid),
    amount =
      t.amount || selected?.left || (s ? Math.max(0, dues(sid).balance) : 0);
  let method =
    t.cash === t.amount && old
      ? "Nakit"
      : t.pos === t.amount && old
        ? "Kart"
        : t.pos || t.cash
          ? "Karma"
          : old
            ? "Banka"
            : "Nakit";
  modal(
    (old ? "Düzelt · " : "") + type + (s ? " · " + s.name : ""),
    (s && type === "Tahsilat"
      ? sel(
          "bid",
          "Ödeme dağılımı",
          [
            ["auto", "Otomatik · en eski borçtan başla"],
            ...bs
              .filter((b) => b.left || b.id === bid)
              .map((b) => [
                b.id,
                b.note + " • " + date(b.date) + " • " + money(b.left),
              ]),
          ],
          bid,
        )
      : "") +
      pair(
        amt("amount", "Tutar ₺", amount ? amount / 100 : ""),
        field("date", "İşlem tarihi", t.date || today(), "date"),
      ) +
      (income || spend
        ? field(
            "cat",
            "Kategori",
            t.cat || "",
            "text",
            'required list="categories"',
          ) +
          '<datalist id="categories">' +
          [
            ...new Set([
              ...(spend
                ? ["Kira", "Personel", "Fatura", "Malzeme"]
                : ["Atölye", "Ürün"]),
              ...d.tx
                .filter((z) => z.type === type)
                .map((z) => z.cat || z.note),
            ]),
          ]
            .map((c) => "<option>" + esc(c) + "</option>")
            .join("") +
          "</datalist>"
        : "") +
      sel(
        "method",
        "Ödeme yöntemi",
        ["Nakit", "Kart", "Banka", "Karma"],
        method,
      ) +
      '<div id="mix">' +
      pair(
        amt("cash", "Nakit ₺", (t.cash || 0) / 100),
        amt("pos", "Kart ₺", (t.pos || 0) / 100),
      ) +
      "<small>Kalan tutar bankaya yazılır.</small></div>" +
      (type === "Tahsilat"
        ? num("lessons", "Ek ders hakkı", t.lessons || 0) +
          "<small>Paket dersleri zaten tanımlandıysa 0 bırakın. Fazla ödeme öğrenciye alacak yazılır.</small>"
        : "") +
      field(
        "note",
        "Açıklama",
        t.note,
        "text",
        type === "İade" ? "required" : "",
      ) +
      (old ? field("reason", "Düzeltme nedeni") : "") +
      "<small>İşlemi yapan · " +
      esc(user) +
      "</small>",
    (a) => {
      let amount = cents(a.amount);
      check(amount > 0, "Pozitif tutar girin.");
      let cash =
          a.method === "Karma"
            ? cents(a.cash)
            : a.method === "Nakit"
              ? amount
              : 0,
        pos =
          a.method === "Karma"
            ? cents(a.pos)
            : a.method === "Kart"
              ? amount
              : 0;
      check(cash + pos <= amount, "Dağılım toplam tutarı aşıyor.");
      return commit(
        (old ? "Düzeltme" : "İşlem") +
          " · " +
          type +
          " #" +
          (d.seq + 1) +
          " · " +
          money(amount),
        (x) => {
          if (old) cancelTx(x, old.id, a.reason);
          if (type === "İade")
            check(
              amount <=
                sum(
                  active(x).filter((z) => z.sid === sid),
                  net,
                ),
              "İade net tahsilatı aşamaz.",
            );
          post(x, {
            sid,
            bid: a.bid === "auto" ? undefined : a.bid,
            type,
            amount,
            cash,
            pos,
            date: a.date,
            lessons: +a.lessons || 0,
            note: a.note || a.cat || "",
            cat: a.cat,
            previous: old?.no,
            plan: s?.plan,
          });
        },
        !!old,
      );
    },
  );
  let m = $("[name=method]");
  m.onchange = () => ($("#mix").hidden = m.value !== "Karma");
  m.onchange();
  if ($("[name=bid]") && !old)
    $("[name=bid]").onchange = (e) => {
      $("[name=amount]").value =
        (bs.find((b) => b.id === e.target.value)?.left ??
          Math.max(0, dues(sid).balance)) / 100;
    };
}
function cancelTx(x, tid, reason) {
  let t = x.tx.find((t) => t.id === tid);
  unlocked(x, t.date);
  check(!t.void && reason.trim());
  t.void = { reason, who: user, at: new Date().toISOString() };
}
function receipt(t) {
  let s = student(t.sid);
  modal(
    "İşlem #" + t.no,
    "<h3>" +
      esc(d.studio) +
      "</h3><small>" +
      date(t.date) +
      " · " +
      esc(t.who) +
      " · " +
      esc(t.type) +
      "</small><h2>" +
      esc(s?.name || t.cat) +
      "</h2>" +
      stat("Tutar", money(net(t))) +
      channels([t]) +
      "<p>" +
      esc(t.note) +
      " " +
      (t.lessons ? t.lessons + " ders" : "") +
      "</p>" +
      (t.void
        ? '<p class="bad">İptal · ' +
          esc(t.void.reason) +
          " · " +
          esc(t.void.who) +
          "</p>"
        : "") +
      "<small>Bilgi fişidir. Mali belge değildir.</small>" +
      actions(
        btn("Yazdır / PDF", "print"),
        s ? btn("Mesaj", "wa:" + s.id + ":" + t.id) : "",
        t.void || t.legacy
          ? ""
          : (t.type === "Ders" ? "" : btn("Düzelt", "edit:" + t.id)) +
              btn("İptal et", "void:" + t.id, "bad"),
      ),
  );
}
function closing(day = today()) {
  let a = period(day),
    z = d.closed.find((c) => c.date === day);
  modal(
    "Gün sonu",
    field("day", "Tarih", day, "date", 'required max="' + today() + '"') +
      channels(a) +
      stat("Net", money(totals(a).total)) +
      (z
        ? "<p>Kapatan · " + esc(z.who) + "</p>" + field("reason", "Açma nedeni")
        : "<p>Kapattığınız güne yeni işlem eklenemez.</p>"),
    (a) =>
      commit(
        (z ? "Gün açıldı" : "Gün kapatıldı") +
          " · " +
          day +
          " " +
          (a.reason || ""),
        (x) => {
          check(day === a.day && day <= today());
          if (z) x.closed = x.closed.filter((c) => c.date !== day);
          else x.closed.push({ date: day, who: user });
        },
        !!z,
      ),
    z ? "Yeniden aç" : "Günü kapat",
  );
  $("[name=day]").onchange = (e) => {
    if (e.target.value) closing(e.target.value);
  };
}
function message(sid, tid) {
  let s = student(sid),
    b = dues(sid).list.find((b) => b.left),
    t = d.tx.find((t) => t.id === tid);
  let texts = {
    Vade: b
      ? date(b.date) +
        " vadeli " +
        money(b.left) +
        " ödemenizi hatırlatmak istedik."
      : "Açık taksitiniz bulunmuyor.",
    Gecikme: b
      ? "Vadesi " +
        date(b.date) +
        " olan " +
        money(b.left) +
        " tutarındaki ödemeniz açık görünüyor."
      : "Açık taksitiniz bulunmuyor.",
    Paket: "Paketinizin bitiş tarihi " + date(s.end) + ".",
    Ders: remaining(s) + " ders hakkınız kaldı.",
    Makbuz: t
      ? date(t.date) +
        " tarihli " +
        money(t.amount) +
        " tutarındaki " +
        t.type.toLowerCase() +
        " işleminiz kaydedildi. Teşekkürler."
      : "Ödemeniz için teşekkürler.",
  };
  modal(
    "WhatsApp taslağı",
    field("tel", "Telefon", s.phone, "tel") +
      sel("kind", "Mesaj", Object.keys(texts), t ? "Makbuz" : "Vade") +
      '<textarea rows="6" name="body"></textarea><small>Mesajı kontrol edin. Gönderme işlemi WhatsApp içinde yapılır.</small>',
    (a) => {
      let tel = a.tel.replace(/\D/g, "").replace(/^0/, "");
      if (tel.length === 10) tel = "90" + tel;
      check(tel.length >= 11 && tel.length <= 15, "Telefonu kontrol edin.");
      window.open(
        "https://wa.me/" + tel + "?text=" + encodeURIComponent(a.body),
        "_blank",
        "noopener,noreferrer",
      );
    },
    "WhatsApp’ta aç",
  );
  let k = $("[name=kind]");
  k.onchange = () =>
    ($("[name=body]").value =
      "Merhaba " + s.name + ", " + texts[k.value] + " İyi günler. " + d.studio);
  k.onchange();
}
function reports() {
  let a = period(mo),
    r = totals(a),
    prev = totals(period(month(mo, -1))),
    bs = allBills(),
    due = bs.filter((b) => b.date.startsWith(mo)),
    expected = sum(due),
    future = bs.filter(
      (b) => b.date >= today() && b.date <= shift(today(), 30) && b.left,
    ),
    paid = a.filter((t) => t.sid && t.type !== "Ders"),
    count = new Set(paid.map((t) => t.sid)).size;
  let groups = (list, f) => {
    let map = new Map();
    for (let t of list) map.set(f(t), (map.get(f(t)) || 0) + t.amount);
    return lines(
      [...map].sort((a, b) => b[1] - a[1]),
      ([k, v]) => entry(k, "", money(v)),
    );
  };
  let pack = paid.map((t) => ({ ...t, amount: net(t) }));
  return (
    title("Raporlar") +
    actions(
      btn("Excel indir", "excel", "primary"),
      btn("Aylık PDF / Yazdır", "print"),
    ) +
    card(
      "Aylık özet",
      entry("Gelir", "Geçen ay " + money(prev.income), money(r.income)) +
        entry("Gider", "İadeler hariç", money(r.expense)) +
        entry("İade", "", money(r.refund)) +
        entry(
          "Net hareket",
          "Önceki aya göre " + money(r.total - prev.total),
          money(r.total),
        ) +
        entry(
          "Ödeyen başına net",
          "" + count + " öğrenci",
          money(count ? Math.round(sum(paid, net) / count) : 0),
        ) +
        entry(
          "Vade tahsilat oranı",
          "Dönem borcu " + money(expected),
          expected
            ? Math.round(100 * (1 - sum(due, (b) => b.left) / expected)) + "%"
            : "—",
        ) +
        entry(
          "Yeni / Ayrılan",
          "İlk paket ve arşiv kayıtları",
          d.students.filter(
            (s) =>
              !s.imported && (s.plans?.[0]?.start || s.start).startsWith(mo),
          ).length +
            " / " +
            d.students.filter((s) => s.leftAt?.startsWith(mo)).length,
        ),
    ) +
    card(
      "Gelir ve çıkışlar",
      sel("scale", "Grafik dönemi", ["Aylık", "Günlük", "Haftalık", "Yıllık"]) +
        '<div id="graph">' +
        graph("Aylık") +
        "</div>",
    ) +
    '<div class="grid">' +
    card(
      "Diğer gelir kaynakları",
      groups(
        a.filter((t) => t.type === "Gelir"),
        (t) => t.source || t.cat || t.note,
      ),
    ) +
    card(
      "Gider dağılımı",
      groups(
        a.filter((t) => t.type === "Gider"),
        (t) => t.cat || t.note,
      ),
    ) +
    card(
      "Paketlere göre net tahsilat",
      groups(
        pack,
        (t) =>
          d.bills.find((b) => b.id === t.bid)?.note.replace(/ \d+\/\d+$/, "") ||
          t.plan ||
          "Dağıtılmamış / genel",
      ),
    ) +
    "</div>" +
    card(
      "30 günlük alacak · " + money(sum(future, (b) => b.left)),
      lines(future, billLine),
    ) +
    card("Muhasebe dökümü", channels(a) + lines(a, txLine))
  );
}
function graph(scale) {
  let items = Array.from(
      { length: scale === "Yıllık" ? 5 : scale === "Günlük" ? 7 : 6 },
      (_, i) => {
        let end =
            mo === month(today()) ? today() : shift(month(mo, 1) + "-01", -1),
          day = shift(end, -i * (scale === "Haftalık" ? 7 : 1));
        let k =
          scale === "Yıllık"
            ? String(+mo.slice(0, 4) - i)
            : scale === "Aylık"
              ? month(mo, -i)
              : day;
        let a =
            scale === "Haftalık"
              ? active().filter(
                  (t) => t.date >= shift(day, -6) && t.date <= day,
                )
              : period(k),
          r = totals(a);
        return [
          k.length === 4
            ? k
            : k.length === 7
              ? k.slice(-2) + "/" + k.slice(2, 4)
              : date(k).slice(0, 5),
          r.income,
          r.expense + r.refund,
        ];
      },
    ).reverse(),
    max = Math.max(1, ...items.flatMap((x) => x.slice(1)));
  return (
    '<div class="chart">' +
    items
      .map(
        ([k, a, b]) =>
          '<div><i style="height:' +
          (a * 115) / max +
          'px"></i><i style="height:' +
          (b * 115) / max +
          'px"></i><small>' +
          k +
          "</small></div>",
      )
      .join("") +
    "</div><small>🟢 Gelir · 🟠 Gider ve iadeler " +
    (scale === "Haftalık" ? "· Hafta bitişi" : "") +
    "</small><details><summary>Tutarları göster</summary>" +
    items
      .map(([k, a, b]) => entry(k, "", money(a) + " / " + money(b)))
      .join("") +
    "</details>"
  );
}
function download(name, body, type = "application/json") {
  let link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([body], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
function excel() {
  let rows = [
    [
      "No",
      "Tarih",
      "İşlem",
      "Öğrenci",
      "Kategori",
      "Açıklama",
      "Net TL",
      "Nakit",
      "Kart",
      "Banka",
      "Personel",
    ],
    ...period(mo).map((t) => [
      t.no,
      t.date,
      t.type,
      student(t.sid)?.name,
      t.cat,
      t.note,
      net(t) / 100,
      (sign(t) * t.cash) / 100,
      (sign(t) * t.pos) / 100,
      t.legacy ? "Bilinmiyor" : (sign(t) * (t.amount - t.cash - t.pos)) / 100,
      t.who,
    ]),
  ];
  let xml =
    '<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Kasa"><Table>' +
    rows
      .map(
        (r) =>
          "<Row>" +
          r
            .map(
              (x) =>
                '<Cell><Data ss:Type="' +
                (typeof x === "number" ? "Number" : "String") +
                '">' +
                esc(x) +
                "</Data></Cell>",
            )
            .join("") +
          "</Row>",
      )
      .join("") +
    "</Table></Worksheet></Workbook>";
  download("Kasa-" + mo + ".xml", xml, "application/vnd.ms-excel");
}
function settings() {
  return (
    "<h1>Ayarlar</h1>" +
    card(
      esc(d.studio),
      entry(
        user,
        cloud ? "Supabase • " + role : demo ? "Deneme" : "Şifreli cihaz kasası",
        "",
        "rename",
      ) +
        actions(btn("Kilitle", "lock"), cloud ? btn("Eşitle", "sync") : "") +
        "<small>10 dakika işlem yapılmadığında otomatik kilitlenir.</small>",
    ) +
    card(
      "Yedekler",
      "<p>" +
        (demo
          ? "Denemede yedekleme kapalı."
          : cloud
            ? "Bulutta son 30 günün işlem yapılan günlerine ait şifreli kopyalar saklanır."
            : "Bu cihazda son 30 günün işlem yapılan günlerine ait şifreli kopyalar saklanır. Tarayıcı verileri silinirse bu kopyalar da silinir.") +
        "</p>" +
        (demo
          ? ""
          : actions(
              btn("Şifreli indir", "export", "primary"),
              btn("Geri yükle", "import"),
              btn("Geçmiş", "backups"),
              btn("Eski uygulamadan aktar", "legacy"),
            )) +
        "<small>Ayrı bir konuma düzenli yedek indirin. Dosyayı açmak için kasa parolası gerekir. Excel ve PDF çıktıları şifreli değildir.</small>",
    ) +
    card(
      "Telefona ekle",
      "<p>iPhone’da Safari → Paylaş → Ana Ekrana Ekle. Android’de Chrome → ⋮ → Ana ekrana ekle.</p><small>iPhone’da kayıt girmeden önce ana ekran simgesinden açın. Tarayıcı ve simge farklı depolama alanları kullanabilir.</small>",
    ) +
    card(
      "İşlem geçmişi",
      lines(d.log.slice(-100).reverse(), (l) =>
        entry(
          l.msg,
          new Date(l.time).toLocaleString("tr-TR") + " · " + l.who,
          "",
        ),
      ),
    )
  );
}
async function backupList() {
  let dates = cloud
    ? await rpc("denge_dates")
    : await new Promise((ok, no) => {
        let r = db.transaction("vault").objectStore("vault").getAllKeys();
        r.onsuccess = () =>
          ok(
            r.result
              .filter((k) => k.startsWith("backup"))
              .map((k) => k.slice(6))
              .reverse(),
          );
        r.onerror = no;
      });
  modal(
    "Günlük kopyalar",
    lines(dates || [], (day) =>
      entry(date(day), "Günün son kayıtlı sürümü", "İndir", "backup:" + day),
    ),
  );
}
function restore() {
  modal(
    "Şifreli yedeği aç",
    field("file", "Denge yedeği", "", "file") +
      field("pass", "Yedeğin kasa parolası", "", "password"),
    async (a) => {
      let box = JSON.parse(await a.file.text()),
        data = await openBox(box, await derive(a.pass, box.salt));
      validate(data);
      modal(
        "Geri yüklemeyi onayla",
        "<p>" +
          data.students.length +
          " öğrenci, " +
          data.tx.length +
          " hareket. Mevcut kasa değiştirilecek. Önce güncel yedeğinizi indirin.</p>" +
          field("confirm", "Onay için YÜKLE yazın"),
        async (c) => {
          check(c.confirm === "YÜKLE");
          let log = d.log;
          await commit(
            "Yedek geri yüklendi",
            (x) => {
              Object.assign(x, data);
              x.log = [...data.log, ...log];
              x.seq = Math.max(d.seq, data.seq);
            },
            true,
          );
        },
        "Kasayı değiştir",
      );
    },
    "Yedeği incele",
  );
}
async function sync() {
  let cur = await rpc("denge_load");
  role = cur.role;
  if (cur.rev !== rev) {
    let data = await openBox(cur.box, key);
    validate(data);
    d = data;
    rev = cur.rev;
    render();
  }
  toast("Bulut güncel");
}
async function action(code) {
  let [a, k, b] = code.split(":"),
    s = d && student(k),
    t = d?.tx.find((x) => x.id === k);
  switch (a) {
    case "go":
      if (k === "users") {
        filter = "Tümü";
        q = "";
      }
      tab = k;
      render();
      scrollTo(0, 0);
      break;
    case "close":
      dlg.close();
      break;
    case "lock":
      login();
      break;
    case "demo":
      sample();
      break;
    case "student":
      studentForm(k);
      break;
    case "renew":
      studentForm(k, true);
      break;
    case "filter":
      filter = k;
      q = "";
      tab = "users";
      render();
      scrollTo(0, 0);
      break;
    case "detail":
      detail(k);
      break;
    case "pay":
      payment("Tahsilat", k, b);
      break;
    case "expense":
      payment("Gider");
      break;
    case "income":
      payment("Gelir");
      break;
    case "refund":
      payment("İade", k);
      break;
    case "tx":
      receipt(t);
      break;
    case "edit":
      payment(t.type, t.sid, t.bid, t);
      break;
    case "void":
      modal(
        "İşlem iptali",
        field("reason", "İptal nedeni"),
        (v) =>
          commit("İptal · #" + t.no, (x) => cancelTx(x, k, v.reason), true),
        "İptal et",
      );
      break;
    case "lesson":
    case "addlesson":
      modal(
        a === "lesson" ? "Ders kullan" : "Ders ekle",
        num("n", "Ders", 1),
        (v) =>
          commit("Ders · " + s.name, (x) => {
            check(+v.n > 0);
            post(x, {
              sid: k,
              type: "Ders",
              date: today(),
              amount: 0,
              lessons: (a === "lesson" ? -1 : 1) * v.n,
            });
          }),
      );
      break;
    case "revise":
      reviseBill(k);
      break;
    case "bill":
      modal(
        "Borç planı",
        field("note", "Açıklama") + amt("amount", "Toplam ₺") + schedule(),
        (v) =>
          commit("Borç planı · " + s.name, (x) =>
            split(x, k, v, cents(v.amount), v.note),
          ),
      );
      break;
    case "wa":
      message(k, b);
      break;
    case "closing":
      closing();
      break;
    case "rename":
      modal("İşletme", field("name", "Stüdyo adı", d.studio), (v) =>
        commit("Stüdyo adı değişti", (x) => (x.studio = v.name), true),
      );
      break;
    case "excel":
      excel();
      break;
    case "print": {
      let opened = dlg.open,
        src = opened ? dlg : main;
      $("#paper").innerHTML = src.innerHTML;
      if (opened) dlg.close();
      window.print();
      $("#paper").innerHTML = "";
      if (opened) dlg.showModal();
      break;
    }
    case "sync":
      await sync();
      break;
    case "export":
    case "backup": {
      let box = k
        ? cloud
          ? await rpc("denge_backup", { day_key: k })
          : await read("backup" + k)
        : await seal(d);
      download("Denge-" + (k || today()) + ".json", JSON.stringify(box));
      break;
    }
    case "preview":
      legacyImport(true);
      break;
    case "keep":
      keepPreview();
      break;
    case "legacy":
      legacyImport();
      break;
    case "backups":
      await backupList();
      break;
    case "import":
      restore();
      break;
  }
}
document.addEventListener("click", (e) => {
  let el = e.target.closest("[data-a]");
  if (el) run(() => action(el.dataset.a));
});
document.addEventListener("change", (e) => {
  if (e.target.name === "scale") $("#graph").innerHTML = graph(e.target.value);
});
for (let event of ["pointerdown", "keydown"])
  document.addEventListener(event, () => {
    last = Date.now();
  });
function idleLock() {
  if (d && !busy && Date.now() - last > 600000) login();
}
setInterval(idleLock, 5000);
document.addEventListener("visibilitychange", idleLock);
document.addEventListener("pointerdown", idleLock, true);
document.addEventListener("keydown", idleLock, true);
setInterval(() => {
  if (d && cloud && !busy && !dlg.open && !document.hidden)
    run(async () => {
      let cur = await rpc("denge_load");
      if (cur.rev !== rev) await sync();
    });
}, 45000);
let request = indexedDB.open("denge-studyo-v1", 1);
request.onupgradeneeded = () => request.result.createObjectStore("vault");
request.onsuccess = () => {
  db = request.result;
  login();
};
request.onerror = () =>
  (main.textContent =
    "Güvenli depolama açılamadı. Normal tarayıcı penceresinde açın.");
if ("serviceWorker" in navigator && location.protocol !== "file:")
  navigator.serviceWorker.register("./sw.js");

// Import prior cash history separately so it cannot settle today's opening balances.
function migrate(old) {
  check(
    Array.isArray(old.students) && Array.isArray(old.payments),
    "Ödeme Takip JSON yedeği seçin.",
  );
  let out = blank(),
    map = new Map(),
    flags = [];
  for (const a of old.students) {
    check(
      a.id && !map.has(a.id) && typeof a.name === "string" && a.name.trim(),
      "Eksik veya tekrarlı öğrenci kaydı.",
    );
    let sid = id();
    map.set(a.id, sid);
    out.students.push({
      id: sid,
      name: a.name,
      phone: a.phone || "",
      imported: true,
      rhythm: a.rhythm || "aylik",
      plan:
        a.rhythm === "paket"
          ? "Paket"
          : a.rhythm === "taksit"
            ? "Taksitli"
            : "Aylık",
      oldInstallments: [],
      originalLessons: a.packageTotal ?? null,
      status: "Aktif",
      start: today(),
      end: "",
      price: cents(a.price),
      lessons: Number(a.packageRemaining ?? a.packageTotal ?? 0),
      trainer: "",
      plans: [],
      note: [a.note, a.lessonDay].filter(Boolean).join(" · "),
    });
    if (cents(a.debt))
      out.bills.push({
        id: id(),
        sid,
        amount: cents(a.debt),
        date: a.debtDate || today(),
        note: "Devreden borç",
      });
  }
  const currentCount = out.students.length;
  for (const r of old.payments) {
    if (map.has(r.studentId)) continue;
    check(r.studentId, "Öğrenci kimliği eksik.");
    const sid = id();
    map.set(r.studentId, sid);
    out.students.push({
      id: sid,
      imported: true,
      name: String(
        r.studentName ||
          "Arşiv kaydı " + (out.students.length - currentCount + 1),
      ),
      status: "Arşiv",
      price: 0,
      plan: "Geçmiş ödeme",
      start: r.date,
      lessons: 0,
      plans: [],
      note: "Eski kayıtta yalnızca ödeme geçmişi var.",
    });
  }
  const cats = new Map((old.expenseCats || []).map((c) => [c.key, c.label]));
  out.legacyInfo = {
    active: currentCount,
    archived: out.students.length - currentCount,
    flags,
  };
  for (const i of old.installments || []) {
    let sid = map.get(i.studentId);
    const owner = out.students.find((s) => s.id === sid);
    check(owner?.oldInstallments, "Öğrencisi olmayan taksit var.");
    owner.oldInstallments.push({
      note: i.note || "Taksit",
      date: i.dueDate,
      amount: cents(i.amount),
      paid: !!i.paid,
      paidDate: i.paidDate,
    });
    let paid = sum(
      old.payments.filter(
        (p) => p.installmentId === i.id && p.studentId === i.studentId,
      ),
      (p) => cents(p.amount),
    );
    if ((i.paid && paid !== cents(i.amount)) || (!i.paid && paid))
      flags.push(
        studentName(sid) +
          " · " +
          date(String(i.dueDate)) +
          " · Taksit " +
          money(cents(i.amount)) +
          " / Bağlı ödeme " +
          money(paid),
      );
    if (!i.paid)
      out.bills.push({
        id: id(),
        sid,
        amount: cents(i.amount),
        date: i.dueDate,
        note: i.note || "Devreden taksit",
      });
  }
  function studentName(sid) {
    return out.students.find((s) => s.id === sid).name;
  }
  for (let [list, type] of [
    [old.payments, "Tahsilat"],
    [old.expenses || [], "Gider"],
    [old.otherIncomes || [], "Gelir"],
  ])
    for (let r of list) {
      check(
        r.amount != null && String(r.amount).trim() !== "",
        "Tutarı eksik hareket var.",
      );
      let sid = type === "Tahsilat" ? map.get(r.studentId) : undefined;
      out.tx.push({
        id: id(),
        no: ++out.seq,
        legacy: true,
        sid,
        type,
        amount: cents(r.amount),
        cash: 0,
        pos: 0,
        date: r.date || (r.month && r.month + "-01"),
        who: "Aktarım",
        note: [r.studentName, r.note || r.desc || r.title]
          .filter(Boolean)
          .join(" · "),
        cat: String(
          cats.get(r.category) || r.category || r.source || "Aktarım",
        ),
        source: String(r.source || ""),
        plan: out.students.find((s) => s.id === sid)?.plan,
        debtApplied: cents(r.debtApplied),
        at: r.createdAt,
      });
    }
  validate(out);
  return { out, flags };
}
function legacyOverview() {
  const tx = period(mo),
    members = d.students.filter(
      (s) => s.rhythm === "aylik" && s.status === "Aktif",
    );
  const paid = (s) =>
    sum(
      tx.filter((t) => t.sid === s.id),
      net,
    );
  return card(
    "Ödeme Takip · " + mo,
    entry(
      "Öğrenci tahsilatı",
      "İadeler düşüldü",
      money(
        sum(
          tx.filter((t) => t.sid),
          net,
        ),
      ),
    ) +
      entry(
        "Diğer gelirler",
        "",
        money(sum(tx.filter((t) => t.type === "Gelir"))),
      ) +
      entry("Giderler", "", money(totals(tx).expense)) +
      "<details><summary>Aylık ücretler · " +
      money(sum(members, (s) => s.price)) +
      "</summary><small>Güncel tarife ile seçili ayın ödemeleri karşılaştırılır. Farklar otomatik borç yazılmaz.</small>" +
      lines(members, (s) =>
        entry(
          s.name,
          "Ücret " +
            money(s.price) +
            " · " +
            (paid(s) === 0
              ? "Ödeme yok"
              : paid(s) < s.price
                ? "Eksik"
                : paid(s) > s.price
                  ? "Fazla"
                  : "Tam"),
          money(paid(s)),
          "detail:" + s.id,
        ),
      ) +
      "</details>" +
      "<details><summary>Aktarım özeti ve kontroller</summary>" +
      importSummary(d) +
      "</details>",
  );
}
function importSummary(out) {
  const rows = out.tx.filter((t) => t.legacy),
    info = out.legacyInfo;
  return (
    "<p>" +
    info.active +
    " aktif · " +
    info.archived +
    " arşiv · " +
    rows.length +
    " hareket</p>" +
    ["Tahsilat", "Gelir", "Gider"]
      .map((type) => {
        const a = rows.filter((t) => t.type === type);
        return entry(
          type === "Gelir" ? "Diğer gelir" : type,
          a.length + " kayıt",
          money(sum(a)),
        );
      })
      .join("") +
    entry("Geçmiş net hareket", "", money(totals(rows).total)) +
    entry("Devreden açık tutar", "İlk yüklemede", money(info.opening)) +
    "<small>Geçmiş ödemeler açık tutardan tekrar düşülmez. Eski ödeme yöntemleri bilinmiyor olarak gösterilir. Arşivdekiler aktif üye sayılmaz.</small>" +
    (info.flags.length
      ? '<p class="bad">Taksit ve ödeme tutarları uyuşmuyor. Kontrol edin.</p>' +
        info.flags.map((f) => "<p>" + esc(f) + "</p>").join("")
      : "")
  );
}
function legacyImport(preview = false) {
  check(
    preview || (!d.students.length && !d.tx.length && !d.bills.length),
    "Kalıcı aktarım için boş kasa gerekir. Çıkış yaparak yedeği geçici olarak deneyebilirsiniz.",
  );
  modal(
    preview ? "Yedekle dene" : "Eski uygulamadan aktar",
    field("old", "Ödeme Takip JSON yedeği", "", "file") +
      "<p>Eski uygulamanız değişmez. " +
      (preview
        ? "Dosya bu cihazın belleğinde açılır."
        : "Açık borç ve taksitler ayrı devredilir.") +
      "</p>",
    async (a) => {
      let raw;
      try {
        raw = JSON.parse((await a.old.text()).replace(/^\uFEFF/, ""));
      } catch {
        throw Error("Geçerli bir JSON yedeği seçin.");
      }
      const { out } = migrate(raw);
      out.legacyInfo.opening = sum(out.bills);
      const latest = out.tx
        .map((t) => t.date)
        .sort()
        .at(-1);
      modal(
        "Aktarım kontrolü",
        importSummary(out) +
          (preview ? "" : field("ok", "Onay için AKTAR yazın")),
        (v) => {
          if (preview) {
            previewSource = structuredClone(out);
            d = out;
            demo = true;
            cloud = null;
            role = "admin";
            user = "Deneme";
            last = Date.now();
            mo = month(latest || today());
            tab = "home";
            dlg.close();
            render();
            scrollTo(0, 0);
            return;
          }
          check(v.ok === "AKTAR", "Onay için AKTAR yazın.");
          return commit(
            "Eski kayıtlar aktarıldı",
            (x) => {
              const studio = x.studio,
                log = x.log;
              Object.assign(x, out, { studio, log });
            },
            true,
          );
        },
        preview ? "Geçici kasada dene" : "Boş kasaya aktar",
      );
    },
    "İncele",
  );
}
function keepPreview() {
  check(previewSource && demo);
  modal(
    "Cihaz kasasına kaydet",
    importSummary(previewSource) +
      "<p>Deneme sırasında yaptığınız değişiklikler alınmaz. Yalnızca boş bir cihaz kasasına kaydedilir. Yeni parola kurtarılamaz.</p>" +
      field(
        "pass",
        "Cihaz kasası parolası",
        "",
        "password",
        'minlength="8" required',
      ) +
      field("again", "Parola tekrar", "", "password"),
    async (a) => {
      check(a.pass === a.again, "Parolalar eşleşmiyor.");
      let cur = await read("main"),
        newSalt =
          cur?.box.salt || b64(crypto.getRandomValues(new Uint8Array(16))),
        newKey = await derive(a.pass, newSalt);
      let original = cur ? await openBox(cur.box, newKey) : blank();
      validate(original);
      check(
        !original.students.length &&
          !original.bills.length &&
          !original.tx.length &&
          !original.closed.length &&
          !original.legacyInfo,
        "Mevcut kasa dolu. Kayıtlar korunuyor.",
      );
      let data = structuredClone(previewSource);
      data.studio = original.studio;
      data.log = original.log;
      data.log.push({
        msg: "Ödeme Takip aktarıldı",
        who: "Sahip",
        time: new Date().toISOString(),
      });
      validate(data);
      salt = newSalt;
      key = newKey;
      rev = cur?.rev || 0;
      await write(await seal(data));
      rev++;
      demo = false;
      previewSource = null;
      d = data;
      user = "Sahip";
      tab = "home";
      dlg.close();
      dlg.innerHTML = "";
      render();
      toast("Şifreli cihaz kasasına kaydedildi.");
    },
    "Şifreli kaydet",
  );
}
function reviseBill(sid) {
  const list = dues(sid).list;
  check(list.length, "Düzenlenecek vade yok.");
  modal(
    "Vade düzenle",
    sel(
      "bid",
      "Vade",
      list.map((b) => [
        b.id,
        date(b.date) + " · " + b.note + " · " + money(b.amount),
      ]),
    ) +
      field("day", "Yeni vade", "", "date") +
      amt("value", "Yeni tutar ₺") +
      field("reason", "Değişiklik nedeni") +
      "<small>Tutarı sıfırlamak kalemi kapatır. Fazla ödeme diğer borçlara, kalanı öğrenci alacağına aktarılır.</small>",
    (v) => {
      const prior = list.find((b) => b.id === v.bid),
        value = cents(v.value);
      check(v.value.trim());
      return commit(
        "Vade düzeltildi · " +
          student(sid).name +
          " · " +
          prior.date +
          " " +
          money(prior.amount) +
          " → " +
          v.day +
          " " +
          money(value) +
          " · " +
          v.reason,
        (x) => {
          let bill = x.bills.find((b) => b.id === prior.id);
          bill.amount = value;
          bill.date = v.day;
        },
        true,
      );
    },
  );
  let pick = $("[name=bid]");
  pick.onchange = () => {
    let b = list.find((o) => o.id === pick.value);
    $("[name=day]").value = b.date;
    $("[name=value]").value = b.amount / 100;
  };
  pick.onchange();
}

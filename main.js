/* ===== EDIT HERE ===== */
const COUNT_TO = 2027;
const COUNT_SECONDS = 3.2;
const EMAIL = "designwithsrisanth@gmail.com";
/* Mailing list: the number of your Kit form (kit.com). Sign-ups then land in your Kit list by themselves.
   Contact form: your Formspree address, e.g. "https://formspree.io/f/abcdwxyz".
   While either is empty, that form opens the visitor's email app instead. */
const KIT_FORM_ID = "10340926";
const HELLO_ENDPOINT = "";

window.started = true;
if (document.documentElement.classList.contains("counting")) history.scrollRestoration = "manual";
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const canHover = matchMedia("(hover: hover)").matches;
const CREAM = "#FFF9EB", ORANGE = "#FF6700";

/* ---------- liquid lettering: cream letters, filled with orange you can stir ---------- */
const N = 96;                       // columns of liquid across the word
class Liquid {
  constructor(canvas) {
    this.c = canvas;
    this.x = canvas.getContext("2d");
    this.text = canvas.dataset.text;
    this.seated = "seats" in canvas.dataset;       // numbers keep fixed seats while counting
    this.rest = this.seated ? 0.6 : 0.5;           // how full it sits
    this.level = new Float32Array(N).fill(this.rest);
    this.speed = new Float32Array(N);
    this.goal = new Float32Array(N).fill(this.rest);
    this.shown = this.text;
    this.on = false;
    new IntersectionObserver(([e]) => { this.on = e.isIntersecting; if (this.on) this.run(); }).observe(canvas);
    canvas.parentElement.addEventListener("pointermove", (e) => this.stir(e));
  }
  ink(t) {
    this.x.font = "200px Boldonse";
    const m = this.x.measureText(t);
    return { left: m.actualBoundingBoxLeft / 200, width: (m.actualBoundingBoxLeft + m.actualBoundingBoxRight) / 200 };
  }
  size() {
    const w = this.c.clientWidth;
    if (!w) return;
    if (this.seated) {
      const inks = [...this.text].map((d) => this.ink(d).width);
      const sum = inks.reduce((a, b) => a + b);
      const gap = 0.07;
      const maxTall = innerWidth < 900 ? innerHeight * 0.4 : innerHeight * 0.45;
      this.fs = Math.min(w / (sum + gap * 3), maxTall / 1.24);
      const space = (w - sum * this.fs) / 3;
      let x = 0;
      this.seats = inks.map((i) => { const s = { x, w: i * this.fs }; x += s.w + space; return s; });
    } else {
      this.word = this.ink(this.text);
      this.fs = w / this.word.width;
    }
    this.w = w;
    this.h = Math.round(this.fs * 1.24);
    const dpr = Math.min(devicePixelRatio || 1, 2);
    this.c.width = w * dpr;
    this.c.height = this.h * dpr;
    this.c.style.height = this.h + "px";
    this.dpr = dpr;
    this.onsize?.();
    this.draw(0);
  }
  stir(e) {
    const r = this.c.getBoundingClientRect();
    const i = Math.round(((e.clientX - r.left) / r.width) * (N - 1));
    if (i < 0 || i >= N || e.clientY < r.top - 60) return;
    const push = Math.max(-0.05, Math.min(0.05, (-(e.movementY || 0) - Math.abs(e.movementX || 0) * 0.35) / r.height));
    for (let d = -4; d <= 4; d++) if (this.speed[i + d] !== undefined) this.speed[i + d] += push * (1 - Math.abs(d) / 5);
  }
  fill(to) { this.goal.fill(to); }
  splash(power = 0.05) { for (let i = 0; i < N; i++) this.speed[i] += Math.sin(i * 0.33) * power; }
  step(times) {
    const { level: y, speed: v, goal: g } = this;
    for (let k = 0; k < times; k++) {
      for (let i = 0; i < N; i++) {
        const a = y[i ? i - 1 : 0], b = y[i < N - 1 ? i + 1 : i];
        v[i] = (v[i] + (g[i] - y[i]) * 0.006 + (a + b - 2 * y[i]) * 0.16) * 0.975;
      }
      for (let i = 0; i < N; i++) y[i] = Math.max(-0.05, Math.min(1.05, y[i] + v[i]));
    }
  }
  draw(t) {
    const { x, w, h, fs, dpr } = this;
    if (!h) return;
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.globalCompositeOperation = "source-over";
    x.clearRect(0, 0, w, h);
    x.fillStyle = CREAM;
    const base = fs * 1.215;
    if (this.seated) {
      [...this.shown].forEach((d, i) => {
        const ink = (this.inks ??= {})[d] ??= this.ink(d), seat = this.seats[i];
        const squeeze = Math.min(1, seat.w / (ink.width * fs));     // wide numbers squeeze to fit the seat
        x.save();
        x.font = `${fs}px Boldonse`;
        x.translate(seat.x + (seat.w - ink.width * fs * squeeze) / 2, base);
        x.scale(squeeze, 1);
        x.fillText(d, ink.left * fs, 0);
        x.restore();
      });
    } else {
      x.font = `${fs}px Boldonse`;
      x.fillText(this.text, this.word.left * fs, base);
    }
    x.globalCompositeOperation = "source-atop";
    x.fillStyle = ORANGE;
    x.beginPath();
    x.moveTo(0, h);
    for (let i = 0; i < N; i++) {
      const swell = calm ? 0 : Math.sin(i * 0.11 + t * 0.0013) * 0.022 + Math.sin(i * 0.23 - t * 0.0009) * 0.012;
      x.lineTo((i / (N - 1)) * w, h * (1 - this.level[i] - (this.level[i] > 0.02 && this.level[i] < 0.99 ? swell : 0)));
    }
    x.lineTo(w, h);
    x.fill();
  }
  run() {
    if (this.going || calm) return;
    this.going = true;
    let last = 0, owed = 0;
    const tick = (t) => {
      if (!this.on) { this.going = false; return; }
      owed = Math.min(owed + (last ? t - last : 16) / 8, 120);   // 125 steps a second on every screen
      last = t;
      this.step(Math.floor(owed));
      owed %= 1;
      this.draw(t);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}
const [hero, foot] = $$(".liquid").map((c) => new Liquid(c));

/* each number in the hero is a door: line the links up with the digits */
const doors = $$(".doors a");
hero.onsize = () => {
  $(".doors").style.setProperty("--tall", hero.h + "px");
  doors.forEach((a, i) => {
    const next = hero.seats[i + 1];
    a.style.flex = `0 0 ${(next ? next.x : hero.w) - hero.seats[i].x}px`;
  });
};
/* pointing at a number pours the orange into it */
const pour = (i) => {
  for (let k = 0; k < N; k++) {
    const px = (k / (N - 1)) * hero.w, s = hero.seats[i];
    hero.goal[k] = px > s.x - 12 && px < s.x + s.w + 12 ? 1.04 : 0.3;
  }
};
doors.forEach((a, i) => {
  if (canHover) {
    a.addEventListener("pointerenter", () => pour(i));
    a.addEventListener("pointerleave", () => hero.fill(hero.rest));
  }
  a.addEventListener("focus", () => a.matches(":focus-visible") && pour(i));
  a.addEventListener("blur", () => hero.fill(hero.rest));
});

/* ---------- the counter: 0000 → 2027, filling up as it goes ---------- */
function count() {
  let t0, done = false;
  root.classList.add("counting");
  scrollTo({ top: 0, behavior: "instant" });
  hero.level.fill(0); hero.speed.fill(0); hero.fill(0);
  const open = () => {
    if (done) return;
    done = true;
    hero.shown = hero.text;
    hero.level.fill(1.02);
    hero.fill(hero.rest);
    hero.splash(0.03);
    hero.c.style.transform = "";
    root.classList.remove("counting");
    removeEventListener("pointerdown", open);
    removeEventListener("keydown", open);
    hero.size();
    where();
  };
  addEventListener("pointerdown", open);            // anyone in a hurry can tap or press a key to skip
  addEventListener("keydown", open);
  setTimeout(open, COUNT_SECONDS * 1000 + 1500);    // opens even if the browser pauses animation
  const step = (t) => {
    if (done) return;
    t0 ??= t;
    const p = Math.min(1, (t - t0) / (COUNT_SECONDS * 1000));
    const e = p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
    hero.shown = String(Math.round(COUNT_TO * e)).padStart(4, "0");
    hero.fill(e * 1.02);
    for (let i = 0; i < N; i++) hero.level[i] += (e * 1.02 - hero.level[i]) * 0.2;
    hero.c.style.transform = `scale(${0.14 + 0.86 * e})`;
    p < 1 ? requestAnimationFrame(step) : setTimeout(open, 300);
  };
  requestAnimationFrame(step);
}

const fonts = Promise.all(["100px Boldonse", "100px 'Lemon Melon'", "16px Parkinsans"].map((f) => document.fonts.load(f, "2027")));
Promise.race([fonts, new Promise((r) => setTimeout(r, 2500))]).catch(() => {}).then(() => {
  hero.size();
  foot.size();
  if (root.classList.contains("counting")) count();
  else if (location.hash.length > 1) $(location.hash)?.scrollIntoView({ behavior: "instant" });
});
let lastW = innerWidth;
addEventListener("resize", () => {
  if (innerWidth === lastW && innerWidth < 900) return;   // phones: ignore the address bar sliding away
  lastW = innerWidth;
  hero.size();
  foot.size();
});
$(".again").addEventListener("click", () => (calm ? scrollTo(0, 0) : count()));

/* ---------- headings fill with orange when you reach them ---------- */
const fillIn = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add("in"); fillIn.unobserve(e.target); }
}), { rootMargin: "0px 0px -18% 0px" });
$$("h2 .o").forEach((el) => fillIn.observe(el));

/* ---------- top bar, menu, reading line ---------- */
const menu = $(".menu"), menuBtn = $(".menu-btn"), links = $$(".menu a");
const sections = $$("main > section");
const toggle = (open) => {
  menu.classList.toggle("open", open);
  menuBtn.setAttribute("aria-expanded", open);
  menuBtn.textContent = open ? "Close" : "Menu";
  document.body.style.overflow = open ? "hidden" : "";
};
menuBtn.addEventListener("click", () => toggle(!menu.classList.contains("open")));
menu.addEventListener("click", (e) => e.target.closest("a") && toggle(false));
addEventListener("keydown", (e) => e.key === "Escape" && menu.classList.contains("open") && (toggle(false), menuBtn.focus()));
matchMedia("(min-width: 900px)").addEventListener("change", () => toggle(false));
function where() {
  root.style.setProperty("--read", Math.min(1, scrollY / Math.max(1, root.scrollHeight - innerHeight)));
  const now = sections.findLast((s) => s.getBoundingClientRect().top <= innerHeight * 0.4) || sections[0];
  links.forEach((a) => a.classList.toggle("on", a.hash === "#" + now.id));
}
addEventListener("scroll", where, { passive: true });
where();

/* ---------- RuiYarn viewer ---------- */
$$(".viewer").forEach((v) => {
  const img = $("img", v), picks = $$(".picks button", v);
  let at = 0;
  const mark = () => picks.forEach((b, j) => {
    b.classList.toggle("on", at === j);
    b.setAttribute("aria-pressed", at === j);
  });
  const set = (i) => {
    at = i;
    mark();
    const p = `img/${picks[i].dataset.img}`;
    img.srcset = `${p}-800.webp 800w, ${p}-1280.webp 1280w, ${p}-1920.webp 1920w`;
    img.src = `${p}-1280.webp`;
    img.alt = picks[i].dataset.alt;
  };
  mark();
  picks.forEach((b, i) => b.addEventListener("click", () => set(i)));
  $(".stage", v).addEventListener("click", () => set((at + 1) % picks.length));
});

/* ---------- NutsBowl before / after ---------- */
$(".compare input").addEventListener("input", (e) => e.target.parentElement.style.setProperty("--x", e.target.value + "%"));


/* ---------- drawings ---------- */
const pic = $(".big-pic");
$$(".seven button").forEach((b) => b.addEventListener("click", () => {
  $("img", pic).src = b.dataset.full;
  $("img", pic).alt = $("img", b).alt;
  $("p", pic).textContent = b.dataset.title;
  pic.showModal();
}));
pic.addEventListener("click", () => pic.close());

/* ---------- booking calendar: only loads when you get near it ---------- */
const cal = $(".cal iframe");
new IntersectionObserver(([e], o) => {
  if (e.isIntersecting) { cal.src = cal.dataset.src; o.disconnect(); }
}, { rootMargin: "600px" }).observe(cal);

/* ---------- forms ---------- */
function wire(form, endpoint, subject, body, thanks) {
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const say = $("[role=status]", form), data = new FormData(form);
    if (!endpoint) {
      location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject(data))}&body=${encodeURIComponent(body(data))}`;
      say.textContent = `Your email app should open with everything filled in. Press send there. Nothing opened? Write to ${EMAIL}.`;
      return;
    }
    try {
      const r = await fetch(endpoint, { method: "POST", headers: { Accept: "application/json" }, body: data });
      if (!r.ok) throw 0;
      const reply = await r.json().catch(() => ({}));
      if (reply.status === "failed") throw 0;
      if (reply.status === "quarantined" && reply.url) { location.href = reply.url; return; }   // Kit wants an "I'm human" check
      form.reset();
      say.textContent = thanks;
    } catch {
      say.textContent = `That didn’t go through. Try again, or write to ${EMAIL}.`;
    }
  });
}
$(".join input").name = KIT_FORM_ID ? "email_address" : "email";      // the name Kit expects
wire($(".join"), KIT_FORM_ID && `https://app.kit.com/forms/${KIT_FORM_ID}/subscriptions`, () => "Add me to your design list", (d) => `Please add me: ${d.get("email")}`, "Almost there. Open the email I just sent you to confirm.");
wire($(".hello"), HELLO_ENDPOINT, (d) => `${d.get("need")}: hello from ${d.get("name")}`,
  (d) => `${d.get("message")}\n\n${d.get("name")}\n${d.get("email")}`, "Got it. I’ll write back by email.");

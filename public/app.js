// Only event names leave the game. A blocked request must never interrupt a spin.
function track(event) {
  if (location.origin !== "https://wwfot.github.io") return;
  fetch("https://beeline-gifts-metrics.lily-bennett-9593.chatgpt.site/event", {
    method: "POST",
    body: event,
    credentials: "omit",
    referrerPolicy: "no-referrer",
    keepalive: true,
  }).catch(() => {});
}

const $ = (selector) => document.querySelector(selector);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, reduced.matches ? 50 : ms));
const cardIndex = 5;
const bonusIndex = 1;
const emptyIndex = 2;
const empty = ["cross", "Ничего"];
const offers = [
  ["globe_with_meridians", "100 ГБ", "интернета"],
  empty,
  ["discount", "100 ₽", "скидка"],
  empty,
  ["coin", "200 ₽", "на баланс"],
  empty,
  ["discount", "300 ₽", "скидка"],
  empty,
];

function makeWheel(winner, index) {
  const wheel = document.createElement("div");
  wheel.className = "wheel";
  wheel.setAttribute("aria-hidden", "true");
  const prizes = offers.map((item, i) => (i === index ? winner : item));
  // Place an empty sector immediately before the bonus on the opening wheel.
  if (index === bonusIndex) {
    [prizes[emptyIndex], prizes[3]] = [prizes[3], prizes[emptyIndex]];
    prizes[cardIndex] = ["orange", "Апельсин"];
  }
  const slices = prizes
    .map(
      ([image, label, caption], i) => `
    <div class="slice ${image === "orange" ? "win orange-prize" : i === index ? "win" : ""}" style="transform:rotate(${i * 45}deg)">
      <img src="assets/${image}.${image === "orange" ? "webp" : image === "cross" || image === "discount" ? "svg" : "png"}" alt="">
      <b>${label}</b>${caption ? `<span>${caption}</span>` : ""}
    </div>`,
    )
    .join("");
  const lights = Array.from(
    { length: 32 },
    (_, i) => `<i style="transform:rotate(${i * 11.25}deg) translateY(-2355%)"></i>`,
  ).join("");
  wheel.innerHTML = `
    ${lights}
    <div class="disc" style="--angle:${index * 45 - 22.5}deg">${slices}</div>
    <div class="hub"><img src="bee.svg" alt=""></div>
    <div class="pin"></div>`;
  wheel.dataset.index = index;
  return wheel;
}

const first = makeWheel(["gift", "БОНУС"], bonusIndex);
const tariff = makeWheel(["gift", "ХИТ"], 5);
const sim = makeWheel(["mobile_phone", "0 ₽"], 3);
$("#first").append(first);
$("#bonus .pair").append(tariff, sim);

$("#card-terms").insertAdjacentHTML("beforeend", $("#cashback").innerHTML);
const dialog = $("dialog");
function explain(rules) {
  $("#modal-title").textContent = rules ? "Условия акции" : "Как играть?";
  $("#how").hidden = rules;
  $("#details").hidden = !rules;
  dialog.showModal();
  if (rules) track("rules");
}
$("#help").onclick = () => explain(false);
$("#rules").onclick = () => explain(true);
$("#close").onclick = () => dialog.close();
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close();
};

let audio;
const sound = $("#sound");
sound.onclick = () => {
  audio ??= new AudioContext();
  audio.resume();
  sound.ariaPressed = String(sound.ariaPressed !== "true");
  tick();
};
function tick(freq = 650, duration = 0.045) {
  if (!audio || sound.ariaPressed !== "true") return;
  const tone = audio.createOscillator();
  const gain = audio.createGain();
  tone.frequency.value = freq;
  gain.gain.setValueAtTime(0.09, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
  tone.connect(gain).connect(audio.destination);
  tone.start();
  tone.stop(audio.currentTime + duration);
}

function celebrate() {
  tick(1150, 0.45);
  if (reduced.matches) return;
  for (let i = 0; i < 80; i++) {
    const bit = document.createElement("i");
    bit.className = "bit";
    bit.style.left = Math.random() * 100 + "%";
    bit.style.background = ["#fa3559", "#9650fb", "#fff", "#191818", "#26bbff"][i % 5];
    document.body.append(bit);
    bit.animate(
      [
        { transform: "none" },
        { transform: `translate(${Math.random() * 240 - 120}px,110vh) rotate(${i * 35}deg) rotateY(540deg)` },
      ],
      { duration: 1000 + Math.random() * 1200, delay: Math.random() * 450 },
    ).onfinish = () => bit.remove();
  }
}

async function rotate(wheel, duration, audible = true, start = 0) {
  const disc = wheel.querySelector(".disc");
  const angle = 1800 - 45 * Number(wheel.dataset.index);
  const end = `rotate(${angle}deg)`;
  if (reduced.matches) {
    disc.style.transform = end;
    return;
  }
  wheel.classList.add("spinning");
  // The opening wheel coasts to the boundary, then snaps half a sector to the centre.
  const snap = wheel === first && Number(wheel.dataset.index) !== emptyIndex;
  const approach = snap ? angle - 22.5 : angle;
  const edge = `rotate(${approach}deg)`;
  const animation = disc.animate([{ transform: `rotate(${start}deg)` }, { transform: edge }], {
    duration,
    easing: "cubic-bezier(.23,0,.13,1)",
  });
  let previous = start / 45;
  function clicks() {
    const progress = animation.effect.getComputedTiming().progress;
    if (progress === null) return;
    const sector = Math.round((start + progress * (approach - start)) / 45);
    if (sector !== previous) tick();
    previous = sector;
    requestAnimationFrame(clicks);
  }
  if (audible) clicks();
  await animation.finished;
  if (snap) {
    if (audible && previous !== angle / 45) tick();
    await disc.animate([{ transform: edge }, { transform: end }], {
      duration: 230,
      easing: "cubic-bezier(.14,.72,.24,1)",
    }).finished;
  }
  disc.style.transform = end;
  wheel.classList.remove("spinning");
  wheel.classList.add("landed");
}

function show(selector) {
  document
    .querySelectorAll("main section")
    .forEach((section) => (section.hidden = !section.matches(selector)));
  window.scrollTo(0, 0);
  if (!dialog.open) $(selector + " h2")?.focus({ preventScroll: true });
}

const spin = $("#spin");
const codeKey = "beeline-gifts:coupon";
const outcomeKey = "beeline-gifts:outcome";
function save(key, value) {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // Keep playing without persistence if storage is blocked.
  }
}

function offerRetry() {
  first.dataset.index = emptyIndex;
  first.querySelector(".disc").style.transform = `rotate(${-45 * emptyIndex}deg)`;
  $("#home .tag").textContent = "Выпало «Ничего»";
  $("#home h1").innerHTML = "Ещё один<br><span>шанс!</span>";
  $("#spin span").textContent = "Крутить ещё раз";
  spin.disabled = false;
  spin.onclick = () => play(Math.random() < 0.5 ? "APL" : "HIT", "retry");
  if (!dialog.open) spin.focus({ preventScroll: true });
}

async function play(outcome, source = "first") {
  const start = source === "retry" ? -45 * emptyIndex : 0;
  track(source === "decline" ? "decline" : `${source}_${outcome}`);
  save(outcomeKey, outcome);
  const card = outcome === "APL";
  spin.disabled = true;
  if (start) $("#home .tag").textContent = "Приз гарантирован";
  $("#spin span").textContent = "Крутим…";
  first.classList.remove("landed");
  first.dataset.index = { EMPTY: emptyIndex, APL: cardIndex, HIT: bonusIndex }[outcome];
  const disc = first.querySelector(".disc");
  disc.style.transform = `rotate(${start}deg)`;
  disc.style.setProperty("--angle", (first.dataset.index * 45 - 22.5) + "deg");
  show("#home");
  await rotate(first, 5050, true, start);
  if (outcome === "EMPTY") {
    offerRetry();
    return;
  }
  $("#spin span").textContent = card ? "Апельсин!" : "БОНУС!";
  celebrate();
  await pause(950);
  if (card) {
    show("#orange");
    return;
  }
  show("#bonus");
  await pause(450);
  await Promise.all([rotate(tariff, 3850, false), rotate(sim, 4500)]);
  revealBonus(true);
  celebrate();
  if (!dialog.open) $("#claim").focus({ preventScroll: true });
}

function revealBonus(animate) {
  // Keep the wheels in place as the result panel enters the layout.
  const pair = $("#bonus .pair");
  const before = pair.getBoundingClientRect().top;
  $("#bonus h2").textContent = "Твои бонусы";
  $("#bonus p").hidden = true;
  $("#results").hidden = false;
  if (animate && !reduced.matches) {
    const shift = before - pair.getBoundingClientRect().top;
    pair.animate([{ transform: `translateY(${shift}px)` }, { transform: "none" }], {
      duration: 480,
      easing: "cubic-bezier(.22,1,.36,1)",
    });
  }
}

spin.onclick = () => {
  const draw = Math.random();
  return play(draw < 0.10 ? "EMPTY" : draw < 0.55 ? "APL" : "HIT");
};

const confirmRetry = $("#confirm-retry");
$("#retry").onclick = () => {
  confirmRetry.returnValue = "";
  confirmRetry.showModal();
};
confirmRetry.onclose = () => {
  if (confirmRetry.returnValue === "spin") play("HIT", "decline");
  else track("keep");
};

// A reference for in-person fulfilment, not an activation credential.
function newCode(prefix) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const id = Array.from(bytes, (n) => alphabet[n % alphabet.length]).join("");
  return `${prefix}-${id.slice(0, 4)}-${id.slice(4)}`;
}

function displayCode(code) {
  const card = code.startsWith("APL-");
  $("#card-terms").hidden = !card;
  $("#terms").hidden = card;
  $(".price").hidden = card;
  $("#coupon > p").textContent = card
    ? "Покажи промокод сотруднику билайна при оформлении карты"
    : "Покажи промокод сотруднику билайна при подключении";
  $("#copy strong").textContent = code;
  show("#coupon");
}

function claim(prefix) {
  const code = newCode(prefix);
  save(codeKey, code);
  displayCode(code);
  track(`claim_${prefix}`);
}
$("#claim").onclick = () => claim("HIT");
$("#claim-card").onclick = () => claim("APL");

function restore() {
  let code, outcome;
  try {
    code = sessionStorage.getItem(codeKey);
    outcome = sessionStorage.getItem(outcomeKey);
  } catch {
    return;
  }
  if (/^(HIT|APL)-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/.test(code)) {
    displayCode(code);
  } else if (outcome === "EMPTY") {
    offerRetry();
  } else if (outcome === "APL") {
    show("#orange");
  } else if (outcome === "HIT") {
    show("#bonus");
    for (const wheel of [tariff, sim]) {
      wheel.querySelector(".disc").style.transform = `rotate(${-45 * wheel.dataset.index}deg)`;
    }
    revealBonus(false);
  }
}
restore();

$("#copy").onclick = async () => {
  const code = $("#copy strong");
  try {
    await navigator.clipboard.writeText(code.textContent);
    track("copied");
    $("#status").textContent = "Промокод скопирован";
  } catch {
    window.getSelection().selectAllChildren(code);
    $("#status").textContent = "Скопируй выделенный код";
  }
};

// Light snow behind the game. Negative delays distribute flakes on the first frame.
const sky = $(".snow");
for (let i = 0; i < 54; i++) {
  const flake = document.createElement("i");
  flake.style.left = Math.random() * 100 + "%";
  flake.style.width = 2 + Math.random() * 4 + "px";
  flake.style.opacity = 0.25 + Math.random() * 0.65;
  flake.style.animationDuration = 10 + Math.random() * 12 + "s";
  flake.style.animationDelay = -Math.random() * 22 + "s";
  sky.append(flake);
}

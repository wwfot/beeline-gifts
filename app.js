const $ = (selector) => document.querySelector(selector);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, reduced.matches ? 50 : ms));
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
  if (index === 1) [prizes[2], prizes[3]] = [prizes[3], prizes[2]];
  const slices = prizes
    .map(
      ([image, label, caption], i) => `
    <div class="slice ${i === index ? "win" : ""}" style="transform:rotate(${i * 45}deg)">
      <img src="assets/${image}.${image === "cross" || image === "discount" ? "svg" : "png"}" alt="">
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

const first = makeWheel(["gift", "БОНУС"], 1);
const tariff = makeWheel(["gift", "ХИТ"], 5);
const sim = makeWheel(["mobile_phone", "0 ₽"], 3);
$("#first").append(first);
$("#bonus .pair").append(tariff, sim);

const dialog = $("dialog");
function explain(rules) {
  $("#modal-title").textContent = rules ? "Условия акции" : "Как играть?";
  $("#how").hidden = rules;
  $("#details").hidden = !rules;
  dialog.showModal();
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

async function rotate(wheel, duration, audible = true) {
  const disc = wheel.querySelector(".disc");
  const angle = 1800 - 45 * Number(wheel.dataset.index);
  const end = `rotate(${angle}deg)`;
  if (reduced.matches) {
    disc.style.transform = end;
    return;
  }
  wheel.classList.add("spinning");
  const stop = wheel === first ? angle - 45 : angle;
  const initialEnd = `rotate(${stop}deg)`;
  const animation = disc.animate([{ transform: "rotate(0)" }, { transform: initialEnd }], {
    duration,
    easing: "cubic-bezier(.23,0,.13,1)",
  });
  let previous = 0;
  function clicks() {
    const progress = animation.effect.getComputedTiming().progress;
    if (progress === null) return;
    const sector = Math.round((progress * stop) / 45);
    if (sector !== previous) tick();
    previous = sector;
    requestAnimationFrame(clicks);
  }
  if (audible) clicks();
  await animation.finished;
  if (wheel === first) {
    disc.style.transform = initialEnd;
    await pause(460);
    const nudge = disc.animate(
      [
        { transform: initialEnd, easing: "cubic-bezier(.42,0,.2,1)" },
        { transform: `rotate(${angle + 1.5}deg)`, offset: 0.82, easing: "ease-in-out" },
        { transform: end },
      ],
      { duration: 1050 },
    );
    await pause(375);
    tick();
    await nudge.finished;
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
spin.onclick = async () => {
  spin.disabled = true;
  $("#spin span").textContent = "Крутим…";
  await rotate(first, 4350);
  $("#spin span").textContent = "БОНУС!";
  celebrate();
  await pause(950);
  show("#bonus");
  await pause(450);
  await Promise.all([rotate(tariff, 3850, false), rotate(sim, 4500)]);
  // Keep the wheels in place as the result panel enters the layout.
  const pair = $("#bonus .pair");
  const before = pair.getBoundingClientRect().top;
  $("#bonus h2").textContent = "Твои бонусы";
  $("#bonus p").hidden = true;
  $("#results").hidden = false;
  if (!reduced.matches) {
    const shift = before - pair.getBoundingClientRect().top;
    pair.animate([{ transform: `translateY(${shift}px)` }, { transform: "none" }], {
      duration: 480,
      easing: "cubic-bezier(.22,1,.36,1)",
    });
  }
  celebrate();
  if (!dialog.open) $("#claim").focus({ preventScroll: true });
};
// A reference for in-person fulfilment, not an activation credential.
const codeKey = "beeline-gifts:coupon";
function newCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const id = Array.from(bytes, (n) => alphabet[n % alphabet.length]).join("");
  return `HIT-${id.slice(0, 4)}-${id.slice(4)}`;
}

function displayCode(code) {
  $("#copy strong").textContent = code;
  show("#coupon");
}

$("#claim").onclick = () => {
  const code = newCode();
  try {
    sessionStorage.setItem(codeKey, code);
  } catch {
    // The coupon still works on this page if browser storage is disabled.
  }
  displayCode(code);
};

try {
  const saved = sessionStorage.getItem(codeKey);
  if (/^HIT-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/.test(saved)) displayCode(saved);
} catch {
  // Start a new game when storage is disabled.
}

$("#copy").onclick = async () => {
  const code = $("#copy strong");
  try {
    await navigator.clipboard.writeText(code.textContent);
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

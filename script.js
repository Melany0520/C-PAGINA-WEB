"use strict";

const KEYS = {
  words: "senas-conecta:custom-words",
  wordOverrides: "senas-conecta:word-overrides",
  favorites: "senas-conecta:favorites",
  scores: "senas-conecta:game-scores"
};
const LETTERS = [..."ABCDEFGHIJKLMNÑOPQRSTUVWXYZ"];
const REFERENCE_COMMON_WORDS = [
  "Hola", "Adiós", "Por favor", "Gracias", "Perdón", "Sí", "No", "¿Cómo estás?", "Bien", "Mal",
  "Ayuda", "Casa", "Escuela", "Amigo/a", "Familia", "Comer", "Beber", "Agua", "Baño", "Te quiero"
];
const REFERENCE_DAILY_WORDS = [
  "Mamá", "Papá", "Médico/a", "Hospital", "Trabajo", "Dinero", "Autobús", "Frío", "Calor", "Hambre",
  "Sed", "Mañana", "Tarde", "Noche", "Estudiante", "Profesor/a", "Computadora", "Teléfono", "Emergencia", "Policía"
];
const REFERENCE_WORDS = [...REFERENCE_COMMON_WORDS, ...REFERENCE_DAILY_WORDS];
const EDUCATIONAL_ILLUSTRATIONS = new Map([
  ["hola", "💬"], ["adios", "🚪➡️"], ["por-favor", "💬❓"], ["gracias", "💐"], ["perdon", "😔"],
  ["si", "✅"], ["no", "❌"], ["como-estas", "🙂❓"], ["bien", "😄"], ["mal", "😟"],
  ["ayuda", "🆘"], ["casa", "🏠"], ["escuela", "🏫"], ["amigo-a", "👫"], ["familia", "👪"],
  ["comer", "🍽️"], ["beber", "🥤"], ["agua", "💧"], ["bano", "🚻"], ["te-quiero", "❤️"],
  ["mama", "👩‍👧"], ["papa", "👨‍👧"], ["medico-a", "🩺"], ["hospital", "🏥"], ["trabajo", "💼"],
  ["dinero", "💵"], ["autobus", "🚌"], ["frio", "🥶"], ["calor", "🥵"], ["hambre", "🍔"],
  ["sed", "🥤"], ["manana", "🌅"], ["tarde", "🌇"], ["noche", "🌙"], ["estudiante", "📚"],
  ["profesor-a", "👩‍🏫"], ["computadora", "💻"], ["telefono", "📱"], ["emergencia", "🚨"], ["policia", "🚓"]
]);
const REFERENCE_WORD_IMAGES = new Map([
  ...REFERENCE_COMMON_WORDS.map((word) => [slug(word), `assets/referencias-lengua-senas/recortes/vocabulario-comun/${slug(word)}.png`]),
  ...REFERENCE_DAILY_WORDS.map((word) => [slug(word), `assets/referencias-lengua-senas/recortes/vocabulario-diario/${slug(word)}.png`])
]);
REFERENCE_WORD_IMAGES.set("amigo", "assets/referencias-lengua-senas/recortes/vocabulario-comun/amigo-a.png");
REFERENCE_WORD_IMAGES.set("medico", "assets/referencias-lengua-senas/recortes/vocabulario-diario/medico-a.png");
REFERENCE_WORD_IMAGES.set("profesor", "assets/referencias-lengua-senas/recortes/vocabulario-diario/profesor-a.png");
const MAX_IMAGE_BYTES = 1024 * 1024;
const LETTER_PRONUNCIATIONS = {
  A: "a", B: "be", C: "ce", D: "de", E: "e", F: "efe", G: "ge", H: "hache", I: "i",
  J: "jota", K: "ka", L: "ele", M: "eme", N: "ene", Ñ: "eñe", O: "o", P: "pe",
  Q: "cu", R: "erre", S: "ese", T: "te", U: "u", V: "uve", W: "uve doble", X: "equis",
  Y: "ye", Z: "zeta"
};
const SMALL_NUMBER_NAMES = [
  "cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve",
  "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete",
  "dieciocho", "diecinueve", "veinte", "veintiuno", "veintidós", "veintitrés",
  "veinticuatro", "veinticinco", "veintiséis", "veintisiete", "veintiocho", "veintinueve"
];
const NUMBER_TENS = ["", "", "", "treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"];
let speechUnavailableNotified = false;
let speechRequestId = 0;
let feedbackAudioContext = null;
const state = {
  words: REFERENCE_WORDS.map((word) => ({
    word,
    category: "Palabras",
    explanation: "Selecciona esta palabra para consultar su imagen de referencia.",
    image: null,
    verified: false
  })),
  resources: { letters: {}, numbers: {} },
  view: "inicio",
  query: "",
  numberRange: "0-20",
  game: "clue",
  gameState: null,
  activeDetail: null,
  toastTimer: null,
  unavailableImages: new Set()
};

function stored(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (error) {
    console.error(`No se pudo leer ${key} desde localStorage.`, error);
    return fallback;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`No se pudo guardar ${key} en localStorage.`, error);
    toast("No se pudo guardar. Puede que el almacenamiento del navegador esté lleno.");
    return false;
  }
}

function slug(value) {
  return normalize(value).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function normalize(value) {
  return String(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es").trim();
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function toast(message) {
  const element = document.getElementById("toast");
  element.textContent = message;
  element.classList.add("visible");
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => element.classList.remove("visible"), 3200);
}

function numberName(value) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 0 || number > 100) {
    throw new RangeError("La voz de números admite valores enteros entre 0 y 100.");
  }
  if (number <= 29) return SMALL_NUMBER_NAMES[number];
  if (number === 100) return "cien";
  const tens = Math.floor(number / 10);
  const units = number % 10;
  return units ? `${NUMBER_TENS[tens]} y ${SMALL_NUMBER_NAMES[units]}` : NUMBER_TENS[tens];
}

function spanishVoice() {
  const voices = window.speechSynthesis?.getVoices() || [];
  const spanishVoices = voices.filter((voice) => /^es(?:[-_]|$)/i.test(voice.lang));
  const candidates = spanishVoices.length ? spanishVoices : voices;
  const feminineHints = /female|femenina|mujer|woman|monica|m[oó]nica|paulina|sabina|helena|elena|luc[ií]a|sofia|camila|laura|ximena|marisol/i;
  const naturalHints = /natural|online|premium/i;
  return candidates
    .map((voice) => ({
      voice,
      score: (/^es(?:[-_]|$)/i.test(voice.lang) ? 100 : 0) +
        (feminineHints.test(voice.name) ? 20 : 0) +
        (naturalHints.test(voice.name) ? 10 : 0) +
        (voice.default ? 1 : 0)
    }))
    .sort((first, second) => second.score - first.score)[0]?.voice || null;
}

function speakText(text) {
  const synthesis = window.speechSynthesis;
  if (!synthesis || typeof SpeechSynthesisUtterance === "undefined") {
    if (!speechUnavailableNotified) {
      toast("Este navegador no es compatible con la voz del aprendizaje.");
      speechUnavailableNotified = true;
    }
    return;
  }
  const content = String(text).trim();
  if (!content) return;
  const requestId = ++speechRequestId;
  synthesis.cancel();
  const startSpeech = () => {
    if (requestId !== speechRequestId) return;
    const voice = spanishVoice();
    const utterance = new SpeechSynthesisUtterance(content);
    utterance.voice = voice;
    utterance.lang = voice?.lang || "es-ES";
    utterance.rate = 0.88;
    utterance.pitch = 1.06;
    utterance.onerror = (event) => {
      if (event.error === "interrupted" || event.error === "canceled") return;
      console.error("No se pudo reproducir la voz del aprendizaje.", event.error);
      toast("No se pudo reproducir la voz. Comprueba el sonido de tu navegador.");
    };
    synthesis.speak(utterance);
  };
  if (synthesis.getVoices().length) {
    startSpeech();
    return;
  }
  let timeoutId;
  const startWhenReady = () => {
    window.clearTimeout(timeoutId);
    synthesis.removeEventListener("voiceschanged", startWhenReady);
    startSpeech();
  };
  synthesis.addEventListener("voiceschanged", startWhenReady, { once: true });
  timeoutId = window.setTimeout(startWhenReady, 500);
}

function stopSpeech() {
  speechRequestId++;
  window.speechSynthesis?.cancel();
}

function speakGameQuestion(includeInstructions = false) {
  const game = state.gameState;
  if (!game || state.view !== "juegos") return;
  if (game.question >= game.questionCount) {
    speakText(`Reto terminado. ¡Buen trabajo! Tu resultado: ${game.correct} de ${game.questionCount} respuestas correctas.`);
    return;
  }
  const isCompleteGame = game.game === "complete";
  const questionTitle = isCompleteGame ? "Completa la palabra." : "¿Qué palabra es?";
  const instructions = includeInstructions && !game.instructionsSpoken
    ? isCompleteGame
      ? "Instrucción: observa la palabra y elige la letra que falta."
      : "Instrucción: observa la ilustración y elige la palabra correcta."
    : "";
  game.instructionsSpoken = true;
  speakText(`${instructions} Pregunta ${game.question + 1} de ${game.questionCount}. ${questionTitle}`);
}

function announce(message) {
  document.getElementById("dictionaryResults").setAttribute("aria-label", message);
}

function favoriteRecords() {
  const records = stored(KEYS.favorites, []);
  if (!Array.isArray(records)) return [];
  return records.map((entry) => typeof entry === "string"
    ? { type: "word", id: `w:${slug(entry)}`, label: entry }
    : entry).filter((entry) => entry && ["word", "letter", "number"].includes(entry.type));
}

function scoreRecords() {
  const result = stored(KEYS.scores, { correct: 0, attempts: 0 });
  return { correct: Number(result.correct) || 0, attempts: Number(result.attempts) || 0 };
}

async function loadAppData() {
  const vocabularyUrl = new URL("./data/vocabulario.json", document.baseURI);
  const resourcesUrl = new URL("./data/recursos-verificados.json", document.baseURI);
  try {
    const [vocabularyResponse, resourcesResponse] = await Promise.all([
      fetch(vocabularyUrl, { cache: "no-store" }),
      fetch(resourcesUrl, { cache: "no-store" })
    ]);
    if (!vocabularyResponse.ok || !resourcesResponse.ok) {
      throw new Error(`No se pudieron leer ${vocabularyUrl.pathname} (HTTP ${vocabularyResponse.status}) ni ${resourcesUrl.pathname} (HTTP ${resourcesResponse.status}).`);
    }
    const [vocabulary, resources] = await Promise.all([vocabularyResponse.json(), resourcesResponse.json()]);
    if (!Array.isArray(vocabulary.words) || vocabulary.words.length === 0 || !Array.isArray(vocabulary.categories) ||
        !resources.letters || !resources.numbers) {
      throw new Error("Los archivos JSON no tienen el formato esperado.");
    }
    const additions = stored(KEYS.words, []);
    const overrides = stored(KEYS.wordOverrides, {});
    state.words = vocabulary.words.map((word) => ({ ...word, ...(overrides[wordId(word)] || {}) }))
      .concat(Array.isArray(additions) ? additions : []);
    state.words = state.words.filter((word, index, list) =>
      list.findIndex((other) => wordId(other) === wordId(word)) === index);
    state.resources = resources;
    renderHomeCount();
    renderLetters();
    renderNumbers();
    renderDictionary();
    renderFavorites();
    renderGame();
    updateGameScore();
    if (state.view === "juegos") speakGameQuestion(true);
  } catch (error) {
    console.error("No se pudieron cargar los datos de SEÑAS CONECTA.", error);
    const message = error instanceof TypeError
      ? location.protocol === "file:"
        ? "Los datos JSON necesitan un servidor local. Abre index.html con Live Server; no lo abras como archivo."
        : `${error.message} Comprueba que ${vocabularyUrl.pathname} y ${resourcesUrl.pathname} existan y se sirvan desde el mismo origen.`
      : error.message;
    const serverHint = location.protocol === "file:"
      ? ""
      : " Abre el proyecto con Live Server y revisa los archivos de la carpeta data.";
    document.getElementById("appMain").insertAdjacentHTML("afterbegin",
      `<div class="load-error" role="alert">${escapeHTML(message)}${serverHint}</div>`);
  }
}

function wordId(word) {
  return slug(word.word);
}

function navigate(view) {
  if (!document.getElementById(`view-${view}`)) return;
  stopSpeech();
  state.view = view;
  document.body.classList.toggle("galaxy-home", view === "inicio");
  document.querySelectorAll("[data-view]").forEach((section) => {
    const active = section.dataset.view === view;
    section.hidden = !active;
    section.classList.toggle("active", active);
  });
  document.querySelectorAll(".nav-link[data-nav]").forEach((button) => {
    const active = button.dataset.nav === view;
    button.classList.toggle("active", active);
    if (active) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  const names = { inicio: "Inicio", alfabeto: "Alfabeto", numeros: "Números", diccionario: "Palabras", juegos: "Juegos", favoritos: "Mis favoritos" };
  document.getElementById("currentPageName").textContent = names[view];
  document.getElementById("sidebar").classList.remove("mobile-open");
  document.getElementById("menuToggle").setAttribute("aria-expanded", "false");
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (view === "juegos") speakGameQuestion(true);
}

function toggleFavorite(type, value, { notify = true } = {}) {
  const id = `${type === "word" ? "w" : type === "letter" ? "l" : "n"}:${type === "word" ? slug(value) : value}`;
  const records = favoriteRecords();
  const index = records.findIndex((record) => record.id === id);
  if (index >= 0) records.splice(index, 1);
  else records.push({ type, id, label: String(value) });
  if (!save(KEYS.favorites, records)) return;
  renderFavorites();
  if (state.activeDetail?.type === type && String(state.activeDetail.value) === String(value)) {
    renderDetail(state.activeDetail.type, state.activeDetail.value);
  }
  if (type === "letter") renderLetters();
  if (type === "number") renderNumbers();
  if (notify) toast(index >= 0 ? "Se eliminó de favoritos." : "Se guardó en tus favoritos.");
}

function isFavorite(type, value) {
  const prefix = type === "word" ? "w" : type === "letter" ? "l" : "n";
  const idValue = type === "word" ? slug(value) : String(value);
  return favoriteRecords().some((record) => record.id === `${prefix}:${idValue}`);
}

function resourceImage(item, kind, value) {
  if (kind === "word") return item?.image && isLocalImage(item.image) ? item.image : "";
  const entry = state.resources[kind]?.[String(value)];
  return entry?.verified === true && entry.image && isLocalImage(entry.image) ? entry.image : "";
}

function referenceImage(kind, value) {
  const base = "assets/referencias-lengua-senas/recortes";
  if (kind === "letters") {
    const letter = String(value).toLocaleUpperCase("es");
    return LETTERS.includes(letter) ? `${base}/alfabeto/${letter === "Ñ" ? "ene" : letter.toLowerCase()}.png` : "";
  }
  if (kind === "numbers") {
    const number = Number(value);
    if (!Number.isInteger(number) || number < 0 || number > 100) return "";
    if (number === 37) return `${base}/numeros/ejemplo-37-compuesto.png`;
    if (number <= 9 || (number >= 10 && number <= 90 && number % 10 === 0) || number === 100) {
      return `${base}/numeros/numero-${number}.png`;
    }
    return "";
  }
  if (kind === "word") return REFERENCE_WORD_IMAGES.get(slug(value)) || "";
  return "";
}

function isLocalImage(image) {
  return typeof image === "string" &&
    (/^assets\/(?:alfabeto|numeros|vocabulario)\/[a-z0-9ñ-]+\.(?:png|jpe?g|webp)$/i.test(image) ||
      /^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(image));
}

function pendingImage(label, kind = "vocabulary") {
  const icon = kind === "letter" ? "Aa" : kind === "number" ? "123" : "✳";
  return `<div class="image-pending" role="img" aria-label="Imagen pendiente de incorporación para ${escapeHTML(label)}"><span>${icon}</span><strong>Imagen pendiente de incorporación</strong><small>Recurso verificado aún no disponible</small></div>`;
}

function safeImageMarkup(image, label, className = "", verified = true) {
  const description = verified ? "Imagen verificada" : "Imagen local pendiente de validación";
  return `<img class="${className}" src="${escapeHTML(image)}" alt="${description}: ${escapeHTML(label)}" data-safe-image>`;
}

function educationalIllustration(word) {
  const palettes = ["#eeeaff", "#e7f7fb", "#e4f7f0", "#fff4d8", "#fcebea"];
  const id = wordId(word);
  const icon = EDUCATIONAL_ILLUSTRATIONS.get(id);
  if (!icon) throw new Error(`Falta una ilustración educativa para “${word.word}”.`);
  const color = palettes[id.length % palettes.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160"><rect width="240" height="160" rx="22" fill="${color}"/><circle cx="120" cy="78" r="52" fill="#fff" opacity=".82"/><text x="120" y="82" text-anchor="middle" dominant-baseline="middle" font-family="Segoe UI Emoji, Noto Color Emoji, sans-serif" font-size="62">${icon}</text><circle cx="47" cy="36" r="4" fill="#fff" opacity=".9"/><circle cx="195" cy="122" r="6" fill="#fff" opacity=".8"/></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function referenceImageMarkup(image, label) {
  return `<span class="reference-card-image"><img src="${escapeHTML(image)}" alt="Referencia visual ${escapeHTML(label)}" data-reference-image></span>`;
}

function applyImageFallbacks(root = document) {
  root.querySelectorAll("img[data-safe-image]").forEach((image) => {
    image.addEventListener("error", () => {
      const wrapper = image.closest(".image-frame, .letter-card, .number-card");
      const label = image.alt.replace(/^(Imagen verificada|Imagen local pendiente de validación|Recurso verificado):\s*/, "");
      if (wrapper?.classList.contains("number-card")) {
        state.unavailableImages.add(new URL(image.getAttribute("src"), document.baseURI).href);
        renderNumbers();
        return;
      }
      if (wrapper?.classList.contains("image-frame")) {
        wrapper.innerHTML = pendingImage(label);
        const status = document.querySelector("#detailContent .verified-label");
        status?.classList.remove("verified");
        if (status) status.innerHTML = "<i></i>Imagen pendiente de incorporación";
        return;
      }
      if (wrapper?.classList.contains("letter-card") || wrapper?.classList.contains("number-card")) {
        const placeholder = document.createElement("div");
        placeholder.innerHTML = pendingImage(label);
        image.replaceWith(placeholder.firstElementChild);
        const status = wrapper.querySelector(".card-status");
        if (status) status.textContent = "Imagen pendiente";
        return;
      }
      const card = image.closest(".vocabulary-card");
      if (card) {
        const placeholder = document.createElement("div");
        placeholder.innerHTML = pendingImage(label);
        image.closest(".vocabulary-image")?.replaceChildren(placeholder.firstElementChild);
        const status = card.querySelector("small");
        if (status) status.textContent = "Imagen pendiente de incorporación";
        return;
      }
      image.replaceWith(Object.assign(document.createElement("span"), { textContent: "Imagen pendiente de incorporación" }));
    }, { once: true });
  });
  root.querySelectorAll("img[data-reference-image]").forEach((image) => {
    image.addEventListener("error", () => {
      const wrapper = image.closest(".reference-card-image");
      if (!wrapper) return;
      const card = image.closest(".letter-card, .number-card, .vocabulary-card");
      if (card?.classList.contains("number-card")) {
        state.unavailableImages.add(new URL(image.getAttribute("src"), document.baseURI).href);
        renderNumbers();
        return;
      }
      const detail = image.closest("#detailContent");
      const message = document.createElement("span");
      message.className = "reference-image-unavailable";
      message.setAttribute("role", "img");
      message.textContent = "Referencia visual no disponible";
      wrapper.replaceWith(message);
      const status = card?.querySelector(".card-status, small");
      if (status) status.textContent = "Referencia visual no disponible";
      const detailStatus = detail?.querySelector(".verified-label");
      if (detailStatus) detailStatus.textContent = "Referencia visual no disponible";
    });
  });
}

function renderHomeCount() {
  document.getElementById("vocabularyCount").textContent = listedWords().length;
}

function renderLetters() {
  const rawQuery = document.getElementById("letterSearch").value.trim();
  const query = normalize(rawQuery);
  const exactLetter = LETTERS.includes(rawQuery.toLocaleUpperCase("es")) ? rawQuery.toLocaleUpperCase("es") : "";
  const letters = LETTERS.filter((letter) => !query || (exactLetter ? letter === exactLetter : normalize(`${letter} ${letter === "Ñ" ? "eñe" : ""}`).includes(query)));
  const grid = document.getElementById("letterGrid");
  grid.innerHTML = letters.length ? letters.map((letter) => {
    const image = resourceImage(null, "letters", letter);
    const reference = image ? "" : referenceImage("letters", letter);
    const imageMarkup = image ? safeImageMarkup(image, `letra ${letter}`)
      : reference ? referenceImageMarkup(reference, `letra ${letter}`)
        : pendingImage(`letra ${letter}`, "letter");
    return `<button type="button" class="letter-card${isFavorite("letter", letter) ? " is-favorite" : ""}" data-letter="${escapeHTML(letter)}" aria-label="Ver letra ${escapeHTML(letter)}">
      <span class="letter-glyph">${escapeHTML(letter)}</span><span class="letter-name">${letter === "Ñ" ? "eñe" : `letra ${escapeHTML(letter.toLocaleLowerCase("es"))}`}</span>
      ${imageMarkup}
      <span class="card-star" aria-hidden="true">${isFavorite("letter", letter) ? "★" : "☆"}</span>
    </button>`;
  }).join("") : '<p class="empty-state">No encontramos esa letra.</p>';
  grid.querySelectorAll("[data-letter]").forEach((button) => button.addEventListener("click", () => openDetail("letter", button.dataset.letter)));
  applyImageFallbacks(grid);
}

function availableNumbers() {
  return Array.from({ length: 101 }, (_, index) => index).filter((number) => {
    const image = resourceImage(null, "numbers", number) || referenceImage("numbers", number);
    return image && !state.unavailableImages.has(new URL(image, document.baseURI).href);
  });
}

function renderNumbers() {
  const query = document.getElementById("numberSearch").value.trim();
  const available = availableNumbers();
  document.getElementById("numberAvailableCount").textContent = available.length;
  const numbers = available.filter((number) => {
    const inRange = state.numberRange === "all" ||
      (state.numberRange === "0-20" ? number <= 20 : number >= 21);
    return inRange && (!query || String(number).includes(query));
  });
  const grid = document.getElementById("numberGrid");
  grid.innerHTML = numbers.length ? numbers.map((number) => {
    const image = resourceImage(null, "numbers", number);
    const reference = image ? "" : referenceImage("numbers", number);
    const imageMarkup = image ? safeImageMarkup(image, `número ${number}`)
      : reference ? referenceImageMarkup(reference, `número ${number}`) : "";
    return `<button class="number-card${isFavorite("number", number) ? " is-favorite" : ""}" type="button" data-number="${number}" aria-label="Ver número ${number}">
      <span class="number-value">${number}</span>${imageMarkup}
      <span class="card-star" aria-hidden="true">${isFavorite("number", number) ? "★" : "☆"}</span>
    </button>`;
  }).join("") : '<p class="empty-state">No hay números con imagen disponible en esta búsqueda o rango.</p>';
  grid.querySelectorAll("[data-number]").forEach((button) => button.addEventListener("click", () => openDetail("number", Number(button.dataset.number))));
  applyImageFallbacks(grid);
}

function listedWords() {
  const wordsById = new Map(state.words.map((word) => [wordId(word), word]));
  return [...REFERENCE_COMMON_WORDS, ...REFERENCE_DAILY_WORDS]
    .map((label) => wordsById.get(slug(label)))
    .filter(Boolean);
}

function filteredWords() {
  const query = normalize(state.query);
  return listedWords().filter((word) => !query || normalize(word.word).includes(query));
}

function renderDictionary() {
  const words = filteredWords();
  const grid = document.getElementById("dictionaryResults");
  if (!words.length) {
    grid.innerHTML = '<li class="word-list-empty">No encontramos esa palabra.</li>';
    return;
  }
  grid.innerHTML = words.map((word) => {
    const image = `assets/vocabulario/tarjeta-${slug(word.word)}.png`;
    return `<li><button type="button" class="word-list-item" data-word="${escapeHTML(word.word)}" aria-label="Abrir ficha de ${escapeHTML(word.word)}"><img class="word-card-crop" src="${image}" alt="" loading="lazy" decoding="async"></button></li>`;
  }).join("");
  grid.querySelectorAll("[data-word]").forEach((button) => button.addEventListener("click", () => openDetail("word", button.dataset.word)));
}

function getDetailData(type, value) {
  if (type === "letter") {
    const verifiedImage = resourceImage(null, "letters", value);
    const reference = verifiedImage ? "" : referenceImage("letters", value);
    return {
      title: value,
      subtitle: value === "Ñ" ? "eñe · Alfabeto español" : `letra ${String(value).toLocaleLowerCase("es")} · Alfabeto español`,
      image: verifiedImage || reference,
      verified: Boolean(verifiedImage),
      isReference: Boolean(reference),
      explanation: "",
      category: "Alfabeto",
      itemId: String(value)
    };
  }
  if (type === "number") {
    const verifiedImage = resourceImage(null, "numbers", value);
    const reference = verifiedImage ? "" : referenceImage("numbers", value);
    return {
      title: String(value),
      subtitle: `Número · Referencia del 0 al 100`,
      image: verifiedImage || reference,
      verified: Boolean(verifiedImage),
      isReference: Boolean(reference),
      explanation: "",
      category: "Números",
      itemId: String(value)
    };
  }
  const item = state.words.find((word) => wordId(word) === slug(value));
  if (!item) return null;
  const verifiedImage = resourceImage(item, "word", item.word);
  const reference = verifiedImage ? "" : referenceImage("word", item.word);
  return {
    title: item.word,
    subtitle: item.category,
    image: verifiedImage || reference,
    verified: verifiedImage ? item.verified === true : false,
    isReference: Boolean(reference),
    explanation: item.explanation,
    category: item.category,
    itemId: item.word,
    item
  };
}

function openDetail(type, value) {
  state.activeDetail = { type, value };
  speakText(type === "letter"
    ? LETTER_PRONUNCIATIONS[String(value).toLocaleUpperCase("es")]
    : type === "number" ? numberName(value) : String(value));
  renderDetail(type, value);
  const dialog = document.getElementById("detailDialog");
  if (!dialog.open) dialog.showModal();
}

function renderDetail(type, value) {
  const data = getDetailData(type, value);
  if (!data) return;
  const content = document.getElementById("detailContent");
  if (type === "word") {
    const favorite = isFavorite(type, data.itemId);
    const wordImage = data.image
      ? safeImageMarkup(data.image, data.title, "word-detail-image", data.verified !== false)
      : `<div class="word-detail-pending">${pendingImage(data.title)}</div>`;
    content.innerHTML = `<div class="word-detail">${wordImage}<button class="word-detail-favorite${favorite ? " is-favorite" : ""}" type="button" data-toggle-favorite aria-label="${favorite ? "Quitar" : "Agregar"} ${escapeHTML(data.title)} ${favorite ? "de" : "a"} favoritos" title="${favorite ? "Quitar de favoritos" : "Agregar a favoritos"}">${favorite ? "★" : "☆"}</button></div>`;
    content.querySelector("[data-toggle-favorite]").addEventListener("click", () => {
      toggleFavorite(type, data.itemId, { notify: false });
      content.querySelector("[data-toggle-favorite]")?.focus();
    });
    applyImageFallbacks(content);
    return;
  }
  const imageMarkup = data.isReference
    ? referenceImageMarkup(data.image, data.title)
    : safeImageMarkup(data.image, data.title, "detail-image", data.verified !== false);
  const image = data.image
    ? `<div class="image-frame">${imageMarkup}<button class="zoom-image" type="button" data-zoom aria-label="Ampliar imagen">⤢ Ampliar imagen</button></div>`
    : `<div class="image-frame">${pendingImage(data.title, type === "letter" ? "letter" : type === "number" ? "number" : "vocabulary")}</div>`;
  let navigation = "";
  if (type === "number") {
    const numbers = availableNumbers();
    const currentIndex = numbers.indexOf(Number(value));
    const previous = numbers[currentIndex - 1];
    const next = numbers[currentIndex + 1];
    navigation = `<div class="detail-navigation"><button type="button" data-detail-nav="${previous ?? ""}" ${previous === undefined ? "disabled" : ""}>← Anterior</button><button type="button" data-detail-nav="${next ?? ""}" ${next === undefined ? "disabled" : ""}>Siguiente →</button></div>`;
  }
  const upload = type === "word" ? `<div class="image-upload-box"><label for="detailImageUpload">Agregar o reemplazar imagen local</label><input id="detailImageUpload" type="file" accept="image/png,image/jpeg,image/webp"><label class="check-label"><input id="detailVerified" type="checkbox" ${data.item.verified && data.image ? "checked" : ""}><span>Confirmo que esta imagen es adecuada para el aprendizaje.</span></label><button class="button button-secondary" type="button" data-save-image>Guardar imagen</button></div>` : "";
  const explanation = data.explanation ? `<p>${escapeHTML(data.explanation)}</p>` : "";
  content.innerHTML = `<div class="detail-heading"><span class="eyebrow">${escapeHTML(data.category)}</span><h2>${escapeHTML(data.title)}</h2><p>${escapeHTML(data.subtitle)}</p></div>
    <div class="detail-body">${image}<div class="detail-info">${explanation}
      <button class="button ${isFavorite(type, data.itemId) ? "button-secondary" : "button-primary"}" type="button" data-toggle-favorite>${isFavorite(type, data.itemId) ? "★ Quitar de favoritos" : "☆ Guardar en favoritos"}</button>${upload}${navigation}</div></div>`;
  content.querySelector("[data-toggle-favorite]").addEventListener("click", () => toggleFavorite(type, data.itemId));
  content.querySelector("[data-zoom]")?.addEventListener("click", () => showZoom(data.image, data.title));
  content.querySelectorAll("[data-detail-nav]").forEach((button) => button.addEventListener("click", () => {
    state.activeDetail.value = Number(button.dataset.detailNav);
    speakText(numberName(state.activeDetail.value));
    renderDetail(type, state.activeDetail.value);
  }));
  content.querySelector("[data-save-image]")?.addEventListener("click", () => saveExistingWordImage(data.item, content));
  applyImageFallbacks(content);
}

function showZoom(image, label) {
  const dialog = document.getElementById("detailDialog");
  const content = document.getElementById("detailContent");
  content.innerHTML = `<div class="zoom-view"><img src="${escapeHTML(image)}" alt="${escapeHTML(label)}"><p>${escapeHTML(label)}</p><button class="button button-secondary" type="button" data-back-detail>Volver a la ficha</button></div>`;
  content.querySelector("[data-back-detail]").addEventListener("click", () => {
    if (state.activeDetail) renderDetail(state.activeDetail.type, state.activeDetail.value);
  });
}

async function imageAsDataURL(file) {
  if (!file) return null;
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) throw new Error("Elige una imagen PNG, JPG o WebP.");
  if (file.size > MAX_IMAGE_BYTES) throw new Error("La imagen debe pesar 1 MB o menos para guardarse localmente.");
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(reader.result));
    reader.addEventListener("error", () => reject(new Error("No se pudo leer el archivo de imagen.")));
    reader.readAsDataURL(file);
  });
}

async function saveExistingWordImage(word, container) {
  const file = container.querySelector("#detailImageUpload").files[0];
  if (!file && !word.image) {
    showInlineUploadError(container, "Selecciona una imagen antes de guardarla.");
    return;
  }
  try {
    const image = file ? await imageAsDataURL(file) : word.image;
    const verified = container.querySelector("#detailVerified").checked;
    const updates = stored(KEYS.wordOverrides, {});
    updates[wordId(word)] = { image, verified };
    if (!save(KEYS.wordOverrides, updates)) return;
    word.image = image;
    word.verified = verified;
    renderDictionary();
    renderHomeCount();
    renderDetail("word", word.word);
    toast(verified ? "Imagen guardada como recurso verificado." : "Imagen guardada; no se usará en los juegos hasta verificarla.");
  } catch (error) {
    showInlineUploadError(container, error.message);
  }
}

function showInlineUploadError(container, message) {
  let error = container.querySelector(".image-upload-error");
  if (!error) {
    error = document.createElement("p");
    error.className = "image-upload-error";
    error.setAttribute("role", "alert");
    container.querySelector(".image-upload-box")?.append(error);
  }
  if (error) error.textContent = message;
}

function renderFavorites() {
  const records = favoriteRecords();
  const groups = { letter: [], number: [], word: [] };
  records.forEach((record) => groups[record.type].push(record));
  document.getElementById("favoriteCount").textContent = records.length;
  const targets = { letter: "favoriteLetters", number: "favoriteNumbers", word: "favoriteWords" };
  Object.entries(groups).forEach(([type, items]) => {
    const element = document.getElementById(targets[type]);
    element.innerHTML = items.length ? items.map((record) =>
      `<div class="favorite-item"><button type="button" data-open-favorite="${escapeHTML(record.id)}" data-favorite-type="${type}" data-favorite-value="${escapeHTML(record.label)}"><span>${escapeHTML(record.label)}</span><small>${type === "letter" ? "Alfabeto" : type === "number" ? "Número" : escapeHTML(state.words.find((word) => wordId(word) === slug(record.label))?.category || "Palabras")}</small></button><button class="remove-favorite" type="button" data-remove-favorite="${escapeHTML(record.id)}" aria-label="Quitar ${escapeHTML(record.label)} de favoritos">×</button></div>`
    ).join("") : `<div class="favorite-empty"><span>${type === "letter" ? "Aa" : type === "number" ? "123" : "⌕"}</span><p>Aún no has guardado ${type === "letter" ? "letras" : type === "number" ? "números" : "palabras"}.</p></div>`;
    element.querySelectorAll("[data-open-favorite]").forEach((button) => button.addEventListener("click", () => openDetail(button.dataset.favoriteType, button.dataset.favoriteValue)));
    element.querySelectorAll("[data-remove-favorite]").forEach((button) => button.addEventListener("click", () => removeFavorite(button.dataset.removeFavorite)));
  });
}

function removeFavorite(id) {
  const next = favoriteRecords().filter((record) => record.id !== id);
  if (save(KEYS.favorites, next)) {
    renderFavorites();
    renderLetters();
    renderNumbers();
    renderDictionary();
    if (state.activeDetail) renderDetail(state.activeDetail.type, state.activeDetail.value);
    toast("Se eliminó de favoritos.");
  }
}

function updateGameScore(correct = null, attempts = null) {
  if (correct !== null && attempts !== null) {
    const current = scoreRecords();
    save(KEYS.scores, { correct: current.correct + correct, attempts: current.attempts + attempts });
  }
  const total = scoreRecords();
  document.getElementById("gameScore").textContent = total.attempts
    ? `Puntuación acumulada: ${total.correct} aciertos de ${total.attempts} intentos.`
    : "Aún no hay partidas registradas.";
}

function shuffle(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const random = Math.floor(Math.random() * (index + 1));
    [result[index], result[random]] = [result[random], result[index]];
  }
  return result;
}

function playFeedbackSound(isCorrect) {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    console.error("Este navegador no permite reproducir los sonidos de respuesta.");
    return;
  }
  try {
    feedbackAudioContext ||= new AudioContextConstructor();
    const context = feedbackAudioContext;
    if (context.state === "suspended") {
      context.resume().catch((error) => console.error("No se pudo activar el sonido del juego.", error));
    }
    const notes = isCorrect
      ? [{ frequency: 660, delay: 0, duration: 0.14 }, { frequency: 880, delay: 0.12, duration: 0.2 }]
      : [{ frequency: 220, delay: 0, duration: 0.16 }, { frequency: 145, delay: 0.13, duration: 0.2 }];
    notes.forEach(({ frequency, delay, duration }) => {
      const start = context.currentTime + delay;
      const oscillator = context.createOscillator();
      const volume = context.createGain();
      oscillator.type = isCorrect ? "sine" : "sawtooth";
      oscillator.frequency.setValueAtTime(frequency, start);
      volume.gain.setValueAtTime(0.0001, start);
      volume.gain.exponentialRampToValueAtTime(0.12, start + 0.015);
      volume.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(volume);
      volume.connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + duration);
    });
  } catch (error) {
    console.error("No se pudo reproducir el sonido de respuesta.", error);
  }
}

function showFallingStars() {
  const colors = ["#f5c84c", "#9b85ee", "#62cdb8", "#72c9e6", "#f18fbd"];
  const layer = document.createElement("div");
  layer.className = "star-rain";
  layer.setAttribute("aria-hidden", "true");
  for (let index = 0; index < 24; index++) {
    const star = document.createElement("span");
    star.textContent = "★";
    star.style.left = `${Math.random() * 100}%`;
    star.style.color = colors[index % colors.length];
    star.style.setProperty("--star-delay", `${Math.random() * 0.55}s`);
    star.style.setProperty("--star-duration", `${1.4 + Math.random() * 0.8}s`);
    star.style.setProperty("--star-drift", `${Math.round(Math.random() * 140 - 70)}px`);
    star.style.setProperty("--star-size", `${14 + Math.round(Math.random() * 16)}px`);
    layer.append(star);
  }
  document.body.append(layer);
  window.setTimeout(() => layer.remove(), 2500);
}

function renderGame() {
  document.querySelectorAll(".game-tab").forEach((tab) => {
    const active = tab.dataset.game === state.game;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
  });
  startQuiz(state.game);
}

function startQuiz(type) {
  const pool = listedWords();
  if (pool.length < 4) {
    document.getElementById("gamePanel").innerHTML = '<div class="game-empty"><h2>No hay suficientes palabras</h2><p>Agrega al menos cuatro palabras al vocabulario para iniciar este reto.</p></div>';
    return;
  }
  const previousIds = state.gameState?.game === type
    ? new Set(state.gameState.questionOrder.map(wordId))
    : new Set();
  const newWords = pool.filter((word) => !previousIds.has(wordId(word)));
  const roundPool = newWords.length >= 4 ? newWords : pool;
  const questionCount = Math.min(10, roundPool.length);
  state.gameState = { game: type, pool: roundPool, questionOrder: shuffle(roundPool).slice(0, questionCount), question: 0, correct: 0, attempts: 0, answered: false, questionCount };
  renderQuiz();
}

function renderQuiz() {
  const game = state.gameState;
  if (game.question >= game.questionCount) {
    document.getElementById("gamePanel").innerHTML = `<div class="quiz-complete"><span class="eyebrow">RETO TERMINADO</span><h2>¡Buen trabajo!</h2><p>Tu resultado: <strong>${game.correct} de ${game.questionCount}</strong> respuestas correctas.</p><button class="button button-primary" type="button" data-play-again>Volver a jugar ↻</button></div>`;
    if (!game.scored) {
      game.scored = true;
      updateGameScore(game.correct, game.questionCount);
    }
    document.querySelector("[data-play-again]").addEventListener("click", () => {
      startQuiz(game.game);
      speakGameQuestion(true);
    });
    return;
  }
  const target = game.questionOrder[game.question];
  const isCompleteGame = game.game === "complete";
  const questionLabel = isCompleteGame ? "JUEGO 2 · ORTOGRAFÍA" : "JUEGO 1 · COMPRENSIÓN";
  const questionTitle = isCompleteGame ? "Completa la palabra" : "¿Qué palabra es?";
  const prompt = isCompleteGame ? "Elige la letra que falta para completar la palabra." : "Observa la ilustración y elige la palabra que la representa.";
  let answerOptions;
  let promptContent;
  let correctAnswer;
  if (isCompleteGame) {
    const characters = Array.from(target.word);
    const letterIndexes = characters.map((character, index) => /^\p{L}$/u.test(character) ? index : -1).filter((index) => index >= 0);
    const blankIndex = letterIndexes[Math.floor(Math.random() * letterIndexes.length)];
    const answer = characters[blankIndex].toLocaleLowerCase("es");
    correctAnswer = answer;
    const masked = characters.map((character, index) => index === blankIndex ? "＿" : character).join("");
    const alphabet = Array.from("abcdefghijklmnñopqrstuvwxyzáéíóú");
    answerOptions = shuffle([answer, ...shuffle(alphabet.filter((letter) => letter !== answer)).slice(0, 3)])
      .map((letter) => ({ value: letter, label: letter.toLocaleUpperCase("es") }));
    promptContent = `<div class="quiz-visual-card"><img class="quiz-illustration" src="${escapeHTML(educationalIllustration(target))}" alt="Ilustración educativa; no representa una seña"><span class="clue-category">${escapeHTML(target.category)}</span><strong class="masked-word">${escapeHTML(masked)}</strong><p>${escapeHTML(target.explanation)}</p></div>`;
  } else {
    answerOptions = shuffle([target, ...shuffle(game.pool.filter((word) => wordId(word) !== wordId(target))).slice(0, 3)])
      .map((word) => ({ value: word.word, label: word.word }));
    promptContent = `<div class="quiz-visual-card"><img class="quiz-illustration" src="${escapeHTML(educationalIllustration(target))}" alt="Ilustración educativa; no representa una seña"><span class="clue-category">${escapeHTML(target.category)}</span><p>Observa la imagen y elige la palabra que mejor la representa.</p></div>`;
  }
  game.target = target;
  game.correctAnswer = correctAnswer || target.word;
  document.getElementById("gamePanel").innerHTML = `<div class="quiz-topline"><span class="eyebrow">${questionLabel}</span><span class="question-count">PREGUNTA ${game.question + 1} / ${game.questionCount}</span></div><h2>${questionTitle}</h2><p class="quiz-instruction">${prompt}</p>${promptContent}<div class="quiz-options">${answerOptions.map((option) => `<button class="quiz-option" type="button" data-quiz-answer="${escapeHTML(option.value)}">${escapeHTML(option.label)}</button>`).join("")}</div><div class="game-feedback" id="quizFeedback" aria-live="polite"></div><div class="game-actions"><button class="button button-primary" type="button" data-next-question hidden>Siguiente pregunta →</button></div>`;
  const panel = document.getElementById("gamePanel");
  panel.querySelectorAll("[data-quiz-answer]").forEach((button) => button.addEventListener("click", () => {
    if (game.answered) return;
    game.answered = true;
    game.attempts++;
    const correct = button.dataset.quizAnswer === game.correctAnswer;
    if (correct) game.correct++;
    playFeedbackSound(correct);
    if (correct) showFallingStars();
    panel.querySelectorAll("[data-quiz-answer]").forEach((option) => {
      option.disabled = true;
      if (option.dataset.quizAnswer === game.correctAnswer) option.classList.add("correct");
      else if (option === button) option.classList.add("incorrect");
    });
    const correctLabel = isCompleteGame ? game.correctAnswer.toLocaleUpperCase("es") : target.word;
    panel.querySelector("#quizFeedback").textContent = correct ? "¡Correcto! Muy bien." : `La respuesta correcta es ${correctLabel}.`;
    speakText(correct
      ? "¡Correcto! Muy bien. ¡Sigue así!"
      : `No pasa nada. La respuesta correcta es ${correctLabel}. ¡Sigue intentándolo!`);
    const next = panel.querySelector("[data-next-question]");
    next.hidden = false;
    next.addEventListener("click", () => {
      game.question++;
      game.answered = false;
      renderQuiz();
      speakGameQuestion();
    }, { once: true });
  }));
}

function attachEvents() {
  document.querySelectorAll("[data-nav]").forEach((button) => button.addEventListener("click", () => navigate(button.dataset.nav)));
  document.getElementById("menuToggle").addEventListener("click", () => {
    const sidebar = document.getElementById("sidebar");
    const open = !sidebar.classList.contains("mobile-open");
    sidebar.classList.toggle("mobile-open", open);
    document.getElementById("menuToggle").setAttribute("aria-expanded", String(open));
  });
  document.querySelectorAll("[data-search-form]").forEach((form) => form.addEventListener("submit", (event) => {
    event.preventDefault();
    const input = form.querySelector("[data-search-input]");
    state.query = input.value.trim();
    document.getElementById("dictionarySearch").value = state.query;
    renderDictionary();
    navigate("diccionario");
    if (!filteredWords().length) toast(`No encontramos “${state.query}”. Prueba otra palabra.`);
  }));
  document.querySelectorAll("[data-search-input]").forEach((input) => input.addEventListener("input", () => {
    state.query = input.value.trim();
    const otherInput = [...document.querySelectorAll("[data-search-input]")].find((item) => item !== input);
    if (otherInput) otherInput.value = input.value;
    renderDictionary();
  }));
  document.getElementById("letterSearch").addEventListener("input", renderLetters);
  document.getElementById("numberSearch").addEventListener("input", renderNumbers);
  document.querySelector(".range-switch").addEventListener("click", (event) => {
    const button = event.target.closest("[data-number-range]");
    if (!button) return;
    state.numberRange = button.dataset.numberRange;
    document.querySelectorAll("[data-number-range]").forEach((option) => {
      const active = option === button;
      option.classList.toggle("active", active);
      option.setAttribute("aria-pressed", String(active));
    });
    renderNumbers();
  });
  document.querySelectorAll(".game-tab").forEach((tab) => tab.addEventListener("click", () => {
    state.game = tab.dataset.game;
    state.gameState = null;
    renderGame();
    speakGameQuestion(true);
  }));
  document.getElementById("detailDialog").addEventListener("click", (event) => {
    if (event.target === event.currentTarget) event.currentTarget.close();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") document.getElementById("sidebar").classList.remove("mobile-open");
  });
}

attachEvents();
renderDictionary();
loadAppData();

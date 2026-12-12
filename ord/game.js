const wordLists = [
  ["apa", "bil", "bok", "boll", "båt", "bär", "dörr", "eld", "fisk", "fot", "gran", "gris", "hund", "hus", "katt", "ko", "löv", "moln", "mus", "pil", "ris", "räv", "sko", "sol", "tåg", "ull", "vas", "ägg", "äpple", "öra"],
  ["banan", "blomma", "borste", "byxor", "cykel", "flaska", "fågel", "förkläde", "groda", "gurka", "hjärta", "kanel", "kanin", "keps", "kudde", "lampa", "mössa", "nyckel", "penna", "päron", "raket", "robot", "skola", "sköld", "snigel", "spade", "stjärna", "tomat", "trumma", "vante", "väska", "öken"],
  ["ballong", "björnbär", "brevlåda", "drake", "dusch", "eldfluga", "fiskmås", "fjäril", "fotboll", "gräshoppa", "glasspinne", "handduk", "hasselnöt", "jordgubbe", "kikare", "klocka", "luftballong", "myrstack", "paraply", "pingvin", "regnbåge", "rullskridsko", "sjöstjärna", "sköldpadda", "snögubbe", "staket", "tandborste", "timglas", "vattenkanna", "väckarklocka", "örngott"],
  ["akvarium", "ambulans", "brandbil", "chokladtårta", "dinosaurie", "fjärrkontroll", "fladdermus", "flygplats", "fågelskrämma", "fyrverkeri", "gräsklippare", "helikopter", "igelkott", "jordglob", "karusell", "kassapparat", "krokodil", "körsbär", "lavendel", "mikroskop", "näbbdjur", "observatorium", "orienteringskarta", "persika", "regnmätare", "segelflygplan", "sjukhus", "skyskrapa", "snöskoter", "strålkastare", "termometer", "tunnelbana", "åskmoln", "äventyrspark"]
];

const modes = {
  paperSpeed: { instruction: "Skriv av så fort du kan på papper", measureTime: true },
  speed: { instruction: "Skriv av så fort du kan", typing: true, measureTime: true },
  paper: { instruction: "Skriv av så fint du kan på papper" },
  draw: { instruction: "Rita på papper", seconds: 45 }
};

const settings = document.querySelector("#settings");
const settingsStatus = document.querySelector("#settings-status");
const start = document.querySelector("#start");
const game = document.querySelector("#game");
const instruction = document.querySelector("#instruction");
const prompt = document.querySelector("#prompt");
const timer = document.querySelector("#timer");
const typing = document.querySelector("#typing");
const answer = document.querySelector("#answer");
const resultEmoji = document.querySelector("#result-emoji");
const resultMessage = document.querySelector("#result-message");
const resultTime = document.querySelector("#result-time");
const advance = document.querySelector("#advance");
const back = document.querySelector("#back");
const preciseTime = new Intl.NumberFormat("sv-SE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nextEmoji = makePicker(["🌟", "🎉", "👏", "✨", "🙌"]);

let nextWord;
let nextMode;
let uppercase;
let round;
let timerInterval;

function makePicker(items) {
  let remaining = [];
  let previous;

  return () => {
    if (!remaining.length) remaining = [...items];
    const available = remaining.length > 1 ? remaining.filter(item => item !== previous) : remaining;
    const item = available[Math.floor(Math.random() * available.length)];
    remaining.splice(remaining.indexOf(item), 1);
    previous = item;
    return item;
  };
}

function updateSettings() {
  start.disabled = !settings.querySelector('input[name="mode"]:checked');
  settingsStatus.hidden = !start.disabled;
}

function updateTimer() {
  const elapsed = (performance.now() - round.startedAt) / 1000;
  const remaining = (round.mode.seconds ?? Infinity) - elapsed;

  if (remaining <= 0) {
    timer.textContent = "0 s";
    finishRound("Tiden är slut!");
    return;
  }

  const seconds = round.mode.seconds ? Math.ceil(remaining) : Math.floor(elapsed);
  const label = `${seconds} s`;
  if (timer.textContent !== label) timer.textContent = label;
}

function startRound() {
  const mode = modes[nextMode()];
  const word = nextWord();
  round = {
    mode,
    word: uppercase ? word.toLocaleUpperCase("sv-SE") : word,
    finished: false,
    startedAt: performance.now()
  };

  instruction.textContent = mode.instruction;
  prompt.textContent = round.word;
  prompt.style.setProperty("--word-length", round.word.length);
  resultEmoji.textContent = "";
  resultMessage.textContent = "";
  resultTime.hidden = true;
  resultTime.textContent = "";
  answer.value = "";
  answer.disabled = !mode.typing;
  answer.setAttribute("autocapitalize", uppercase ? "characters" : "off");
  typing.hidden = !mode.typing;
  timer.hidden = !mode.seconds && !mode.measureTime;
  advance.textContent = mode.typing ? "Hoppa över" : mode.measureTime ? "Klar" : "Nästa ord";

  if (!timer.hidden) {
    updateTimer();
    timerInterval = setInterval(updateTimer, 100);
  }

  (mode.typing ? answer : instruction).focus();
}

function finishRound(message, elapsed) {
  clearInterval(timerInterval);
  round.finished = true;
  answer.disabled = true;
  if (elapsed !== undefined) {
    resultEmoji.textContent = nextEmoji();
    resultTime.textContent = `${preciseTime.format(elapsed)} sekunder`;
    resultTime.hidden = false;
  }
  resultMessage.textContent = message;
  advance.textContent = "Nästa ord";
  advance.focus();
}

function finishTimedRound() {
  const elapsed = (performance.now() - round.startedAt) / 1000;
  timer.hidden = true;
  finishRound(round.mode.typing ? "Rätt!" : "Bra jobbat!", elapsed);
}

function checkAnswer(event) {
  if (!round || round.finished || event.isComposing) return;
  if (answer.value.normalize("NFC") === round.word) finishTimedRound();
}

settings.addEventListener("change", updateSettings);
settings.addEventListener("submit", event => {
  event.preventDefault();
  const options = new FormData(settings);
  const selectedModes = options.getAll("mode");
  if (!selectedModes.length) return;

  nextWord = makePicker(wordLists[options.get("age")]);
  nextMode = makePicker(selectedModes);
  uppercase = options.get("letterCase") === "upper";
  settings.hidden = true;
  game.hidden = false;
  startRound();
});

answer.addEventListener("input", checkAnswer);
answer.addEventListener("compositionend", checkAnswer);
typing.addEventListener("submit", event => event.preventDefault());

advance.addEventListener("click", () => {
  if (!round.finished && round.mode === modes.paperSpeed) {
    finishTimedRound();
    return;
  }

  clearInterval(timerInterval);
  startRound();
});

back.addEventListener("click", () => {
  clearInterval(timerInterval);
  round = undefined;
  game.hidden = true;
  settings.hidden = false;
  start.focus();
});

updateSettings();

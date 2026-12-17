"use strict";

const words = [
  { en: "apple", zh: "蘋果", icon: "🍎", sentence: "I have an apple.", translation: "我有一顆蘋果。" },
  { en: "book", zh: "書", icon: "📘", sentence: "This is my book.", translation: "這是我的書。" },
  { en: "cat", zh: "貓", icon: "🐈", sentence: "I see a cat.", translation: "我看到一隻貓。" },
];
const questions = [
  { answer: 2, options: [1, 2, 0] },
  { answer: 0, options: [2, 1, 0] },
  { answer: 1, options: [1, 0, 2], sentence: true },
];

const game = document.querySelector("#game");
const hints = document.querySelector("#hints");
let chinese = true;
let stage = "learn";
let step = 0;
let feedback = "";

function bilingual(english, translation) {
  return `<span lang="en">${english}</span>${chinese ? `<span> · ${translation}</span>` : ""}`;
}

function render(moveFocus = false) {
  if (stage === "done") {
    game.innerHTML = `
      <div class="center">
        <div class="illustration" aria-hidden="true">🏮</div>
        <h2 id="step-title" tabindex="-1">${bilingual("You lit the lantern!", "你點亮了燈籠！")}</h2>
        <p>${bilingual("3 of 3 matched", "配對成功 3／3")}</p>
      </div>
      <div class="actions"><button data-action="restart">${bilingual("Play again", "再玩一次")}</button></div>`;
  } else if (stage === "learn") {
    const word = words[step];
    game.innerHTML = `
      <div class="center">
        <p class="status">${bilingual("Meet the words", "認識單字")} · ${step + 1} / ${words.length}</p>
        <div class="illustration" aria-hidden="true">${word.icon}</div>
        <h2 class="word" id="step-title" tabindex="-1" lang="en">${word.en}</h2>
        ${chinese ? `<p class="translation">${word.zh}</p>` : ""}
        <p class="example" lang="en">${word.sentence}</p>
        ${chinese ? `<p>${word.translation}</p>` : ""}
      </div>
      <div class="actions">
        ${step > 0 ? `<button class="quiet" data-action="previous">${bilingual("Previous", "上一個字")}</button>` : ""}
        ${audioButton()}
        <button data-action="next">${step === words.length - 1 ? bilingual("Start matching", "開始配對") : bilingual("Next word", "下一個字")}</button>
      </div>
      <p id="audio-status" class="center" role="status"></p>`;
  } else {
    const question = questions[step];
    const word = words[question.answer];
    const prompt = question.sentence ? word.sentence : word.en;
    game.innerHTML = `
      <div class="center">
        <p class="status">${question.sentence ? bilingual("Read and pick", "讀句選圖") : bilingual("Pick the picture", "看字選圖")} · ${step + 1} / ${questions.length}</p>
        <h2 class="word" id="step-title" tabindex="-1" lang="en">${prompt}</h2>
      </div>
      <div class="choices" role="group" aria-label="圖片選項">
        ${question.options.map((option) => {
          const choice = words[option];
          const label = choice.en === "apple" ? "紅色的水果" : choice.en === "book" ? "藍色的讀物" : "有尾巴的小動物";
          return `<button class="pick${feedback === "correct" && option === question.answer ? " correct" : ""}" data-option="${option}" aria-label="${label}" ${feedback === "correct" ? "disabled" : ""}>${choice.icon}</button>`;
        }).join("")}
      </div>
      <p class="feedback center" role="status">${feedback === "correct"
        ? `${bilingual("You found it!", "答對了！")} ${bilingual(prompt, question.sentence ? word.translation : word.zh)}`
        : feedback === "retry" ? bilingual("Look closely. Try again.", "再看看圖片，試一次。") : ""}</p>
      <div class="actions">
        ${audioButton()}
        ${feedback === "correct" ? `<button data-action="next">${step === questions.length - 1 ? bilingual("Finish", "完成") : bilingual("Next question", "下一題")}</button>` : ""}
      </div>
      <p id="audio-status" class="center" role="status"></p>`;
  }
  if (moveFocus) game.querySelector("#step-title").focus();
}

function audioButton() {
  return `<button class="quiet" data-action="speak">${bilingual("Listen", "聽發音")}</button>`;
}

function speak() {
  const status = document.querySelector("#audio-status");
  const voice = window.speechSynthesis?.getVoices().find(
    (item) => item.localService && item.lang.toLowerCase().startsWith("en")
  );
  if (!voice) {
    status.innerHTML = bilingual("English audio is unavailable on this device.", "這個裝置目前無法播放英文語音。");
    return;
  }
  const question = questions[step];
  const word = stage === "learn" ? words[step] : words[question.answer];
  const text = stage === "learn" ? `${word.en}. ${word.sentence}` : question.sentence ? word.sentence : word.en;
  const speech = new SpeechSynthesisUtterance(text);
  speech.voice = voice;
  speech.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(speech);
}

hints.addEventListener("click", () => {
  chinese = !chinese;
  hints.setAttribute("aria-pressed", String(chinese));
  render();
});

game.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.option !== undefined && stage === "quiz" && feedback !== "correct") {
    feedback = Number(button.dataset.option) === questions[step].answer ? "correct" : "retry";
    render();
    const focusTarget = feedback === "correct" ? '[data-action="next"]' : `[data-option="${button.dataset.option}"]`;
    game.querySelector(focusTarget).focus();
    return;
  }
  const { action } = button.dataset;
  if (action === "speak") {
    speak();
    return;
  }
  if (!action) return;
  window.speechSynthesis?.cancel();
  if (action === "previous") step -= 1;
  if (action === "restart") {
    stage = "learn";
    step = 0;
  }
  if (action === "next") {
    step += 1;
    if (stage === "learn" && step === words.length) {
      stage = "quiz";
      step = 0;
    } else if (stage === "quiz" && step === questions.length) {
      stage = "done";
    }
  }
  feedback = "";
  render(true);
});

render();

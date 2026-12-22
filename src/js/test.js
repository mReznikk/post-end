import { QUIZ } from './quiz-data.js';

const questionBox = document.getElementById('question');
const resultBox = document.getElementById('result');
const quizTitle = document.getElementById('quiz-title');
const quizIntro = document.getElementById('quiz-intro');
const questionText = document.getElementById('question-text');
const answersBox = document.getElementById('answers');
const colony = document.getElementById('colony');
const resultName = document.getElementById('result-name');
const resultText = document.getElementById('result-text');
const resultWeak = document.getElementById('result-weak');
const resultMatch = document.getElementById('result-match');
const resultShare = document.getElementById('result-share');
const resultImg = document.getElementById('result-img');
const restartButton = document.getElementById('restart');
const leave = document.getElementById('leave');

let step = 0;
let scores = {};

if (checkElements()) {
  startQuiz();
  restartButton.addEventListener('click', startQuiz);
}

function checkElements() {
  return questionBox && resultBox;
}

function startQuiz() {
  step = 0;
  scores = Object.fromEntries(Object.keys(QUIZ.results).map((key) => [key, 0]));

  quizTitle.textContent = QUIZ.title;
  quizIntro.textContent = QUIZ.intro;
  leave.textContent = 'Выйти из теста';
  document.body.classList.add('light');
  resultBox.hidden = true;
  questionBox.hidden = false;
  showQuestion();
}

function showQuestion() {
  const question = QUIZ.questions[step];
  // headings break the line instead of using a full stop
  questionText.textContent = question.text.split(/\.\s+/).join('\n');
  quizIntro.hidden = step > 0;

  answersBox.replaceChildren(...question.answers.map((answer) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'answer';
    button.textContent = answer.text;
    button.addEventListener('click', () => pickAnswer(answer.result));
    return button;
  }));

  growColony();
  // otherwise keyboard focus jumps to the top after the buttons are replaced
  if (step > 0) questionText.focus();
}

function pickAnswer(key) {
  scores[key] += 1;
  step += 1;

  if (step < QUIZ.questions.length) {
    showQuestion();
  } else {
    showResult();
  }
}

function growColony() {
  const grow = 0.2 + (0.8 * step) / QUIZ.questions.length;
  colony.style.setProperty('--grow', grow);
}

function showResult() {
  // on a tie the first result in quiz-data.js wins
  const winner = Object.keys(scores).reduce((best, key) => (scores[key] > scores[best] ? key : best));
  const result = QUIZ.results[winner];

  resultName.textContent = result.name;
  resultText.textContent = result.text;
  resultWeak.textContent = result.weak;
  resultMatch.textContent = result.match;
  resultShare.textContent = result.share;
  resultImg.alt = `Карточка результата: ты ${result.name}`;
  resultImg.src = result.image;

  questionBox.hidden = true;
  resultBox.hidden = false;
  document.body.classList.remove('light');
  leave.textContent = 'Все тесты';
  scrollTo(0, 0);
}

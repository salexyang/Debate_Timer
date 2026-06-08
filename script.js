const segments = [
  { label: 'For - Round 1', seconds: 3 * 60 },
  { label: 'Against - Round 1', seconds: 3 * 60 },
  { label: 'For - Round 2', seconds: 2 * 60 },
  { label: 'Against - Round 2', seconds: 2 * 60 },
  { label: 'For - Round 3', seconds: 1 * 60 },
  { label: 'Against - Round 3', seconds: 1 * 60 },
  { label: 'Final Q&A / Cross Talk', seconds: 4 * 60 }
];

const segmentNameEl = document.getElementById('segment-name');
const segmentTimeEl = document.getElementById('segment-time');
const nextNameEl = document.getElementById('next-name');
const topicSelectEl = document.getElementById('topic-select');
const selectedTopicEl = document.getElementById('selected-topic');
const startPauseBtn = document.getElementById('start-pause-btn');
const nextBtn = document.getElementById('next-btn');
const resetBtn = document.getElementById('reset-btn');
const agendaList = document.getElementById('agenda-list');

let currentIndex = 0;
let remainingSeconds = segments[0].seconds;
let timer = null;
let isRunning = false;
let audioCtx = null;
let isAlerting = false;

function renderSelectedTopic() {
  const topic = topicSelectEl.value.trim();
  selectedTopicEl.textContent = topic;
}

function ensureAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

function playAlarm() {
  const ctx = ensureAudioContext();
  if (!ctx) return 0;

  const now = ctx.currentTime;
  const beepDuration = 0.35;
  const gap = 0.12;
  const beepCount = 4;

  for (let i = 0; i < beepCount; i += 1) {
    const start = now + i * (beepDuration + gap);
    const end = start + beepDuration;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(880, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.55, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(end);
  }

  return Math.ceil((beepCount * beepDuration + (beepCount - 1) * gap) * 1000);
}

function formatTime(totalSeconds) {
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function renderAgenda() {
  agendaList.innerHTML = '';
  segments.forEach((segment, index) => {
    const li = document.createElement('li');
    li.textContent = `${segment.label} (${formatTime(segment.seconds)})`;

    if (index < currentIndex) {
      li.classList.add('done');
    } else if (index === currentIndex) {
      li.classList.add('current');
    }

    agendaList.appendChild(li);
  });
}

function updateColorByTime() {
  segmentTimeEl.classList.remove('warning', 'danger');

  if (remainingSeconds <= 10) {
    segmentTimeEl.classList.add('danger');
  } else if (remainingSeconds <= 30) {
    segmentTimeEl.classList.add('warning');
  }
}

function render() {
  const current = segments[currentIndex];
  segmentNameEl.textContent = current.label;
  segmentTimeEl.textContent = formatTime(remainingSeconds);
  updateColorByTime();

  if (currentIndex < segments.length - 1) {
    nextNameEl.textContent = segments[currentIndex + 1].label;
  } else {
    nextNameEl.textContent = 'No next segment';
  }

  startPauseBtn.textContent = isRunning ? 'Pause' : 'Start';
  renderAgenda();
}

function stopTimer() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  isRunning = false;
}

function advanceSegment() {
  stopTimer();

  if (currentIndex < segments.length - 1) {
    currentIndex += 1;
    remainingSeconds = segments[currentIndex].seconds;
  } else {
    remainingSeconds = 0;
  }

  render();
}

function tick() {
  if (remainingSeconds > 0) {
    remainingSeconds -= 1;
    render();
  }

  if (remainingSeconds === 0 && !isAlerting) {
    isAlerting = true;
    stopTimer();
    render();

    const alarmMs = playAlarm();
    setTimeout(() => {
      isAlerting = false;
      advanceSegment();
    }, alarmMs);
  }
}

startPauseBtn.addEventListener('click', () => {
  if (isAlerting) return;
  ensureAudioContext();

  if (isRunning) {
    stopTimer();
    render();
    return;
  }

  isRunning = true;
  timer = setInterval(tick, 1000);
  render();
});

nextBtn.addEventListener('click', () => {
  if (isAlerting) return;
  advanceSegment();
});

resetBtn.addEventListener('click', () => {
  stopTimer();
  currentIndex = 0;
  remainingSeconds = segments[0].seconds;
  render();
});

topicSelectEl.addEventListener('change', renderSelectedTopic);

renderSelectedTopic();
render();

"use strict";

const STORAGE_KEY = "aiVoiceEvaluatorHistory";

const samples = [
  {
    id: "support-call",
    title: "Customer support greeting",
    accent: "American English",
    duration: "0:12",
    reference: "Thank you for calling. I can help you update your billing address today.",
    model: "Thank you for calling. I can help you update your billing address today.",
    defaults: { accuracy: 94, fluency: 88, naturalness: 82, pronunciation: 90 }
  },
  {
    id: "product-demo",
    title: "Product demo narration",
    accent: "British English",
    duration: "0:18",
    reference: "Our dashboard turns raw customer feedback into clear weekly priorities for your team.",
    model: "Our dashboard turns raw customer feedback into clear weekly priority for your team.",
    defaults: { accuracy: 84, fluency: 86, naturalness: 78, pronunciation: 88 }
  },
  {
    id: "travel-assistant",
    title: "Travel assistant response",
    accent: "International English",
    duration: "0:15",
    reference: "Your flight leaves at seven forty five, so please arrive at the airport two hours early.",
    model: "Your flight leaves at seven forty five, so please arrive at the airport two hour early.",
    defaults: { accuracy: 81, fluency: 76, naturalness: 72, pronunciation: 80 }
  },
  {
    id: "news-reader",
    title: "News reader clip",
    accent: "American English",
    duration: "0:20",
    reference: "Officials said the new transit plan will reduce travel time across the city by twenty percent.",
    model: "Officials said the new transit plan will reduce travel time across the city by twenty percent.",
    defaults: { accuracy: 96, fluency: 92, naturalness: 86, pronunciation: 94 }
  },
  {
    id: "language-lesson",
    title: "Language lesson prompt",
    accent: "Learner English",
    duration: "0:10",
    reference: "Please repeat the sentence slowly, then say it again at a natural speed.",
    model: "Please repeat the sentence slowly, then say it again at natural speed.",
    defaults: { accuracy: 78, fluency: 70, naturalness: 66, pronunciation: 74 }
  }
];

const rubric = [
  {
    key: "accuracy",
    label: "Accuracy",
    weight: 0.35,
    help: "How closely the transcript and meaning match the reference text."
  },
  {
    key: "fluency",
    label: "Fluency",
    weight: 0.25,
    help: "Pacing, pauses, smoothness, and whether speech flows without awkward breaks."
  },
  {
    key: "naturalness",
    label: "Naturalness",
    weight: 0.2,
    help: "Intonation, rhythm, emotion, and whether the voice sounds human."
  },
  {
    key: "pronunciation",
    label: "Pronunciation",
    weight: 0.2,
    help: "Clarity of sounds, stress, and ease of understanding each word."
  }
];

const state = {
  sample: samples[0],
  scores: { ...samples[0].defaults },
  chartType: "radar",
  fileName: "",
  recording: false,
  playing: false,
  seconds: 0,
  timerId: null
};

const els = {};

function byId(id) {
  return document.getElementById(id);
}

function clampScore(value) {
  return Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
}

function overallScore() {
  const total = rubric.reduce((sum, item) => sum + state.scores[item.key] * item.weight, 0);
  return clampScore(total);
}

function verdictFor(score) {
  if (score >= 90) return ["Excellent quality", "Ready for production with only minor polish."];
  if (score >= 80) return ["Strong quality", "Clear and natural, with small areas to refine."];
  if (score >= 70) return ["Good quality", "Clear overall, with room to improve naturalness."];
  if (score >= 55) return ["Needs improvement", "Understandable, but errors or pacing affect quality."];
  return ["Poor quality", "Needs a new take or major model and audio fixes."];
}

function formatTime(seconds) {
  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  return mins + ":" + secs;
}

function buildSamples() {
  els.sampleSelect.innerHTML = samples
    .map((sample) => '<option value="' + sample.id + '">' + sample.title + "</option>")
    .join("");
  els.sampleSelect.value = state.sample.id;
}

function buildSliders() {
  els.sliders.innerHTML = rubric.map((item) => {
    return [
      '<div class="slider-row">',
      '  <div class="slider-top">',
      '    <label for="score-' + item.key + '">' + item.label + " (" + Math.round(item.weight * 100) + "%)</label>",
      '    <span class="slider-value" id="value-' + item.key + '">' + state.scores[item.key] + "</span>",
      "  </div>",
      '  <p class="slider-help">' + item.help + "</p>",
      '  <input type="range" min="0" max="100" step="1" id="score-' + item.key + '" data-key="' + item.key + '" value="' + state.scores[item.key] + '" />',
      '  <div class="scale"><span>0 Poor</span><span>50 Fair</span><span>100 Excellent</span></div>',
      "</div>"
    ].join("");
  }).join("");

  rubric.forEach((item) => {
    byId("score-" + item.key).addEventListener("input", (event) => {
      state.scores[item.key] = clampScore(event.target.value);
      updateAll();
    });
  });
}

function buildWaveform() {
  const heights = [28, 46, 62, 38, 74, 54, 88, 42, 66, 96, 58, 36, 70, 84, 48, 92, 60, 34, 76, 52, 68, 44, 82, 56, 30, 64, 78, 40, 58, 72];
  els.waveform.innerHTML = heights
    .map((height, index) => '<span style="height:' + height + "%;animation-delay:" + index * 35 + 'ms"></span>')
    .join("");
}

function renderSample() {
  els.referenceText.textContent = state.sample.reference;
  els.modelText.textContent = state.sample.model;
  els.sampleMeta.textContent = state.sample.accent + " | Duration " + state.sample.duration;
  const refWords = state.sample.reference.split(/\s+/).filter(Boolean).length;
  const modelWords = state.sample.model.split(/\s+/).filter(Boolean).length;
  els.wordMeta.textContent = refWords + " reference words | " + modelWords + " transcript words";
}

function renderScores() {
  rubric.forEach((item) => {
    const input = byId("score-" + item.key);
    const value = byId("value-" + item.key);
    if (input) input.value = state.scores[item.key];
    if (value) value.textContent = state.scores[item.key];
  });

  const score = overallScore();
  const verdict = verdictFor(score);
  els.overallScore.textContent = score;
  els.scoreRing.style.setProperty("--score", score);
  els.verdict.textContent = verdict[0];
  els.verdictNote.textContent = verdict[1];
}

function summaryText() {
  const score = overallScore();
  const verdict = verdictFor(score)[0];
  const notes = els.notes.value.trim() || "No notes added.";
  const source = state.fileName || state.sample.title;
  return [
    "AI Voice Evaluation Summary",
    "Sample: " + source,
    "Accent: " + state.sample.accent,
    "Reference: " + state.sample.reference,
    "Model transcript: " + state.sample.model,
    "Accuracy: " + state.scores.accuracy + "/100",
    "Fluency: " + state.scores.fluency + "/100",
    "Naturalness: " + state.scores.naturalness + "/100",
    "Pronunciation: " + state.scores.pronunciation + "/100",
    "Overall: " + score + "/100 (" + verdict + ")",
    "Notes: " + notes
  ].join("\n");
}

function renderSummary() {
  els.summaryPreview.value = summaryText();
}

function drawChart() {
  const canvas = els.chart;
  const ctx = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;
  ctx.clearRect(0, 0, width, height);

  if (state.chartType === "bar") {
    drawBarChart(ctx, width, height);
  } else {
    drawRadarChart(ctx, width, height);
  }
}

function drawBarChart(ctx, width, height) {
  const padding = 54;
  const chartWidth = width - padding * 2;
  const chartHeight = height - 110;
  const barWidth = 76;
  const gap = (chartWidth - barWidth * rubric.length) / (rubric.length - 1);

  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.fillStyle = "rgba(255,255,255,0.62)";
  ctx.font = "600 13px Inter, sans-serif";
  ctx.lineWidth = 1;

  [0, 25, 50, 75, 100].forEach((tick) => {
    const y = 36 + chartHeight - (tick / 100) * chartHeight;
    ctx.beginPath();
    ctx.moveTo(padding, y);
    ctx.lineTo(width - padding, y);
    ctx.stroke();
    ctx.fillText(String(tick), 18, y + 4);
  });

  rubric.forEach((item, index) => {
    const value = state.scores[item.key];
    const x = padding + index * (barWidth + gap);
    const barHeight = (value / 100) * chartHeight;
    const y = 36 + chartHeight - barHeight;
    const gradient = ctx.createLinearGradient(0, y, 0, y + barHeight);
    gradient.addColorStop(0, "#5eead4");
    gradient.addColorStop(1, "#818cf8");
    ctx.fillStyle = gradient;
    roundRect(ctx, x, y, barWidth, barHeight, 14);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 18px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(String(value), x + barWidth / 2, y - 10);
    ctx.fillStyle = "rgba(255,255,255,0.78)";
    ctx.font = "700 14px Inter, sans-serif";
    ctx.fillText(item.label, x + barWidth / 2, height - 34);
    ctx.textAlign = "left";
  });
}

function drawRadarChart(ctx, width, height) {
  const centerX = width / 2;
  const centerY = height / 2 + 8;
  const radius = 138;
  const pointsFor = (values) => values.map((value, index) => {
    const angle = -Math.PI / 2 + index * (Math.PI * 2 / rubric.length);
    const distance = radius * (value / 100);
    return [centerX + Math.cos(angle) * distance, centerY + Math.sin(angle) * distance];
  });

  [25, 50, 75, 100].forEach((ring) => {
    const points = pointsFor(rubric.map(() => ring));
    ctx.beginPath();
    points.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point[0], point[1]);
      else ctx.lineTo(point[0], point[1]);
    });
    ctx.closePath();
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.stroke();
  });

  rubric.forEach((item, index) => {
    const angle = -Math.PI / 2 + index * (Math.PI * 2 / rubric.length);
    const x = centerX + Math.cos(angle) * radius;
    const y = centerY + Math.sin(angle) * radius;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(x, y);
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.stroke();

    const labelX = centerX + Math.cos(angle) * (radius + 42);
    const labelY = centerY + Math.sin(angle) * (radius + 30);
    ctx.fillStyle = "rgba(255,255,255,0.86)";
    ctx.font = "800 14px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(item.label, labelX, labelY);
    ctx.fillStyle = "#5eead4";
    ctx.font = "900 16px Inter, sans-serif";
    ctx.fillText(String(state.scores[item.key]), labelX, labelY + 20);
  });

  const points = pointsFor(rubric.map((item) => state.scores[item.key]));
  ctx.beginPath();
  points.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point[0], point[1]);
    else ctx.lineTo(point[0], point[1]);
  });
  ctx.closePath();
  ctx.fillStyle = "rgba(94, 234, 212, 0.28)";
  ctx.fill();
  ctx.strokeStyle = "#5eead4";
  ctx.lineWidth = 3;
  ctx.stroke();

  points.forEach((point) => {
    ctx.beginPath();
    ctx.arc(point[0], point[1], 6, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.strokeStyle = "#818cf8";
    ctx.lineWidth = 3;
    ctx.stroke();
  });
  ctx.textAlign = "left";
}

function roundRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height);
  ctx.lineTo(x, y + height);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function getHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

function setHistory(history) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderHistory() {
  const history = getHistory();
  els.historyEmpty.style.display = history.length ? "none" : "block";
  els.historyList.innerHTML = history.map((entry) => {
    const date = new Date(entry.createdAt).toLocaleString();
    return [
      '<article class="history-item">',
      '  <div class="history-score">' + entry.overall + "</div>",
      "  <div>",
      "    <h4>" + escapeHtml(entry.sampleTitle) + " | " + escapeHtml(entry.verdict) + "</h4>",
      "    <p>Accuracy " + entry.scores.accuracy + " | Fluency " + entry.scores.fluency +
        " | Naturalness " + entry.scores.naturalness + " | Pronunciation " + entry.scores.pronunciation + "</p>",
      "    <p>" + escapeHtml(entry.notes || "No notes added.") + "</p>",
      "    <small>" + escapeHtml(date) + "</small>",
      "  </div>",
      '  <button class="delete-btn" type="button" data-delete="' + entry.id + '">Delete</button>',
      "</article>"
    ].join("");
  }).join("");

  els.historyList.querySelectorAll("[data-delete]").forEach((button) => {
    button.addEventListener("click", () => {
      const next = getHistory().filter((entry) => String(entry.id) !== button.dataset.delete);
      setHistory(next);
      renderHistory();
      setFeedback("Evaluation removed from history.");
    });
  });
}

function setFeedback(message) {
  els.feedback.textContent = message;
  window.clearTimeout(setFeedback.timeoutId);
  setFeedback.timeoutId = window.setTimeout(() => {
    els.feedback.textContent = "";
  }, 3600);
}

function updateAll() {
  renderSample();
  renderScores();
  renderSummary();
  drawChart();
}

function saveEvaluation() {
  const score = overallScore();
  const entry = {
    id: Date.now(),
    createdAt: new Date().toISOString(),
    sampleId: state.sample.id,
    sampleTitle: state.fileName || state.sample.title,
    accent: state.sample.accent,
    reference: state.sample.reference,
    modelTranscript: state.sample.model,
    scores: { ...state.scores },
    overall: score,
    verdict: verdictFor(score)[0],
    notes: els.notes.value.trim()
  };
  const history = [entry, ...getHistory()].slice(0, 30);
  setHistory(history);
  renderHistory();
  setFeedback("Saved. Overall score " + score + "/100 added to history.");
}

async function copySummary() {
  const text = summaryText();
  try {
    await navigator.clipboard.writeText(text);
    setFeedback("Summary copied to clipboard.");
  } catch (error) {
    els.summaryPreview.focus();
    els.summaryPreview.select();
    document.execCommand("copy");
    setFeedback("Summary selected and copied.");
  }
}

function exportJson() {
  const payload = {
    exportedAt: new Date().toISOString(),
    sample: state.sample,
    fileName: state.fileName || null,
    scores: state.scores,
    overall: overallScore(),
    verdict: verdictFor(overallScore())[0],
    notes: els.notes.value.trim(),
    summary: summaryText(),
    history: getHistory()
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "ai-voice-evaluation.json";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  setFeedback("JSON export downloaded.");
}

function stopTimer() {
  if (state.timerId) window.clearInterval(state.timerId);
  state.timerId = null;
}

function toggleRecording() {
  state.recording = !state.recording;
  els.recordBtn.classList.toggle("recording", state.recording);
  els.recordLabel.textContent = state.recording ? "Stop recording" : "Record placeholder";
  els.audioStatus.textContent = state.recording ? "Recording placeholder" : "Sample loaded";
  els.waveform.classList.toggle("playing", state.recording);

  if (state.recording) {
    state.seconds = 0;
    els.timer.textContent = formatTime(state.seconds);
    stopTimer();
    state.timerId = window.setInterval(() => {
      state.seconds += 1;
      els.timer.textContent = formatTime(state.seconds);
    }, 1000);
  } else {
    stopTimer();
    setFeedback("Recording placeholder stopped at " + formatTime(state.seconds) + ".");
  }
}

function togglePlay() {
  state.playing = !state.playing;
  els.playBtn.textContent = state.playing ? "Pause preview" : "Play preview";
  els.waveform.classList.toggle("playing", state.playing || state.recording);
  els.audioStatus.textContent = state.playing ? "Playing preview" : "Sample loaded";
}

function handleFile(file) {
  if (!file) return;
  state.fileName = file.name;
  els.fileName.textContent = "Selected file: " + file.name + " (" + Math.max(1, Math.round(file.size / 1024)) + " KB). Demo mode does not upload it.";
  els.audioStatus.textContent = "File selected";
  updateAll();
  setFeedback("Audio file selected for this demo evaluation.");
}

function bindEvents() {
  els.sampleSelect.addEventListener("change", () => {
    const next = samples.find((sample) => sample.id === els.sampleSelect.value) || samples[0];
    state.sample = next;
    state.scores = { ...next.defaults };
    state.fileName = "";
    els.fileName.textContent = "No file selected. Using a built in sample.";
    els.audioStatus.textContent = "Sample loaded";
    updateAll();
  });

  els.dropzone.addEventListener("click", () => els.audioInput.click());
  els.dropzone.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      els.audioInput.click();
    }
  });
  els.audioInput.addEventListener("change", () => handleFile(els.audioInput.files[0]));

  ["dragenter", "dragover"].forEach((name) => {
    els.dropzone.addEventListener(name, (event) => {
      event.preventDefault();
      els.dropzone.classList.add("dragging");
    });
  });
  ["dragleave", "drop"].forEach((name) => {
    els.dropzone.addEventListener(name, (event) => {
      event.preventDefault();
      els.dropzone.classList.remove("dragging");
    });
  });
  els.dropzone.addEventListener("drop", (event) => {
    handleFile(event.dataTransfer.files[0]);
  });

  els.recordBtn.addEventListener("click", toggleRecording);
  els.playBtn.addEventListener("click", togglePlay);
  els.notes.addEventListener("input", renderSummary);
  els.saveBtn.addEventListener("click", saveEvaluation);
  els.copyBtn.addEventListener("click", copySummary);
  els.exportBtn.addEventListener("click", exportJson);
  els.resetScores.addEventListener("click", () => {
    state.scores = { ...state.sample.defaults };
    updateAll();
    setFeedback("Scores reset to the sample defaults.");
  });
  els.clearHistory.addEventListener("click", () => {
    setHistory([]);
    renderHistory();
    setFeedback("Evaluation history cleared.");
  });

  document.querySelectorAll("[data-chart]").forEach((button) => {
    button.addEventListener("click", () => {
      state.chartType = button.dataset.chart;
      document.querySelectorAll("[data-chart]").forEach((item) => {
        item.classList.toggle("active", item === button);
      });
      drawChart();
    });
  });

  document.querySelectorAll("[data-note]").forEach((button) => {
    button.addEventListener("click", () => {
      const current = els.notes.value.trim();
      els.notes.value = current ? current + " " + button.dataset.note : button.dataset.note;
      renderSummary();
      els.notes.focus();
    });
  });
}

function init() {
  [
    "sampleSelect", "referenceText", "modelText", "sampleMeta", "wordMeta", "sliders",
    "overallScore", "scoreRing", "verdict", "verdictNote", "chart", "notes",
    "summaryPreview", "feedback", "historyList", "historyEmpty", "dropzone",
    "audioInput", "fileName", "audioStatus", "recordBtn", "recordLabel",
    "playBtn", "timer", "waveform", "saveBtn", "copyBtn", "exportBtn",
    "resetScores", "clearHistory"
  ].forEach((id) => {
    els[id] = byId(id);
  });

  buildSamples();
  buildSliders();
  buildWaveform();
  bindEvents();
  updateAll();
  renderHistory();
}

document.addEventListener("DOMContentLoaded", init);

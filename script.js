"use strict";

const samples = [
  {
    id: "INTENT-001",
    text: "Can you tell me what time customer support opens?",
    channel: "Chat",
  },
  {
    id: "INTENT-002",
    text: "Please cancel my subscription before the next billing date.",
    channel: "Email",
  },
  {
    id: "INTENT-003",
    text: "I have been waiting for three days and nobody has replied.",
    channel: "Chat",
  },
  {
    id: "INTENT-004",
    text: "The new dashboard is much easier to use than the old one.",
    channel: "Survey",
  },
  {
    id: "INTENT-005",
    text: "Hello, I hope you are doing well today.",
    channel: "Chat",
  },
  {
    id: "INTENT-006",
    text: "Please send me a copy of my latest invoice.",
    channel: "Email",
  },
  {
    id: "INTENT-007",
    text: "Why was my payment declined?",
    channel: "Chat",
  },
  {
    id: "INTENT-008",
    text: "I want to close my account, but I also need my transaction history first.",
    channel: "Email",
  },
  {
    id: "INTENT-009",
    text: "The app keeps crashing whenever I try to upload a file.",
    channel: "Support Ticket",
  },
  {
    id: "INTENT-010",
    text: "Thank you for resolving my issue so quickly.",
    channel: "Survey",
  },
];

let currentSampleIndex = 0;
let selectedIntent = "";
let classifications = loadClassifications();

const sampleList = document.getElementById("sampleList");
const sampleId = document.getElementById("sampleId");
const sampleText = document.getElementById("sampleText");
const sampleChannel = document.getElementById("sampleChannel");
const sampleStatus = document.getElementById("sampleStatus");
const queueCount = document.getElementById("queueCount");

const sidebarProgressText = document.getElementById("sidebarProgressText");
const sidebarProgressFill = document.getElementById("sidebarProgressFill");
const sidebarReviewed = document.getElementById("sidebarReviewed");
const sidebarRemaining = document.getElementById("sidebarRemaining");

const confidenceInput = document.getElementById("confidence");
const confidenceValue = document.getElementById("confidenceValue");
const multiIntentCheckbox = document.getElementById("multiIntent");
const ambiguousCheckbox = document.getElementById("ambiguous");
const reviewNotes = document.getElementById("reviewNotes");

const statusMessage = document.getElementById("statusMessage");
const submitButton = document.getElementById("submitButton");
const skipButton = document.getElementById("skipButton");
const clearHistoryButton = document.getElementById("clearHistoryButton");

const ambiguousCount = document.getElementById("ambiguousCount");
const multiIntentCount = document.getElementById("multiIntentCount");
const historyTableBody = document.getElementById("historyTableBody");
const intentButtons = document.querySelectorAll(".intent-button");

const navItems = document.querySelectorAll(".nav-item");
const workspaceViews = document.querySelectorAll(".workspace-view");
const completedList = document.getElementById("completedList");
const flaggedList = document.getElementById("flaggedList");

function loadClassifications() {
  try {
    const saved = localStorage.getItem("intentLabClassifications");
    return saved ? JSON.parse(saved) : [];
  } catch (error) {
    console.error("Unable to load saved classifications:", error);
    return [];
  }
}

function saveClassifications() {
  try {
    localStorage.setItem(
      "intentLabClassifications",
      JSON.stringify(classifications),
    );
  } catch (error) {
    console.error("Unable to save classifications:", error);
  }
}

function displayCurrentSample() {
  enableControls();

  if (currentSampleIndex >= samples.length) {
    showCompletionState();
    return;
  }

  const sample = samples[currentSampleIndex];

  sampleId.textContent = sample.id;
  sampleText.textContent = sample.text;
  sampleChannel.textContent = sample.channel;

  sampleStatus.textContent = "Pending";
  sampleStatus.className = "status-pill pending";

  resetDecisionForm();
  renderSampleList();
  updateDashboard();
}

function renderSampleList() {
  sampleList.innerHTML = "";

  samples.forEach((sample, index) => {
    const button = document.createElement("button");
    const title = document.createElement("strong");
    const preview = document.createElement("span");

    button.type = "button";
    button.className = "sample-item";

    if (index === currentSampleIndex) {
      button.classList.add("active");
    }

    const existingRecord = classifications.find(
      (record) => record.sampleId === sample.id,
    );

    if (existingRecord) {
      button.classList.add("completed");
    }

    title.textContent = sample.id;
    preview.textContent = sample.text;

    button.append(title, preview);

    button.addEventListener("click", () => {
      currentSampleIndex = index;
      displayCurrentSample();
      loadExistingDecision(sample.id);
    });

    sampleList.appendChild(button);
  });
}

function loadExistingDecision(sampleIdentifier) {
  const record = classifications.find(
    (item) => item.sampleId === sampleIdentifier,
  );

  if (!record) {
    return;
  }

  selectedIntent = record.intent;
  confidenceInput.value = String(record.confidence);
  confidenceValue.textContent = String(record.confidence);
  multiIntentCheckbox.checked = record.multiIntent;
  ambiguousCheckbox.checked = record.ambiguous;
  reviewNotes.value = record.notes;

  intentButtons.forEach((button) => {
    const isSelected = button.dataset.intent === selectedIntent;

    button.classList.toggle("active", isSelected);
    button.setAttribute("aria-pressed", String(isSelected));
  });

  sampleStatus.textContent = "Completed";
  sampleStatus.className = "status-pill completed";
}

function switchView(viewName) {
  navItems.forEach((item) => {
    item.classList.toggle("active", item.dataset.view === viewName);
  });

  workspaceViews.forEach((view) => {
    view.classList.remove("active-view");
  });

  const selectedView = document.getElementById(`${viewName}View`);

  if (selectedView) {
    selectedView.classList.add("active-view");
  }

  if (viewName === "completed") {
    renderCompletedView();
  }

  if (viewName === "flags") {
    renderFlaggedView();
  }
}

function renderCompletedView() {
  completedList.innerHTML = "";

  if (classifications.length === 0) {
    completedList.innerHTML = "<p>No completed classifications yet.</p>";
    return;
  }

  classifications.forEach((record) => {
    const article = document.createElement("article");
    article.className = "completed-record";

    article.innerHTML = `
      <h3>${record.sampleId}</h3>
      <p><strong>Intent:</strong> ${record.intent}</p>
      <p><strong>Confidence:</strong> ${record.confidence}/5</p>
      <p>${record.text}</p>
    `;

    completedList.appendChild(article);
  });
}

function renderFlaggedView() {
  flaggedList.innerHTML = "";

  const flaggedRecords = classifications.filter(
    (record) => record.ambiguous || record.multiIntent,
  );

  if (flaggedRecords.length === 0) {
    flaggedList.innerHTML = "<p>No quality flags yet.</p>";
    return;
  }

  flaggedRecords.forEach((record) => {
    const article = document.createElement("article");
    article.className = "flagged-record";

    const flags = [];

    if (record.ambiguous) {
      flags.push("Ambiguous");
    }

    if (record.multiIntent) {
      flags.push("Multi-intent");
    }

    article.innerHTML = `
      <h3>${record.sampleId}</h3>
      <p><strong>Intent:</strong> ${record.intent}</p>
      <p><strong>Flags:</strong> ${flags.join(", ")}</p>
      <p>${record.text}</p>
    `;

    flaggedList.appendChild(article);
  });
}

function selectIntent(event) {
  selectedIntent = event.currentTarget.dataset.intent;

  intentButtons.forEach((button) => {
    const isSelected = button.dataset.intent === selectedIntent;

    button.classList.toggle("active", isSelected);
    button.setAttribute("aria-pressed", String(isSelected));
  });

  showStatus(`${selectedIntent} selected.`, "success");
}

function submitDecision() {
  if (currentSampleIndex >= samples.length) {
    showStatus("All messages have been reviewed.", "warning");
    return;
  }

  if (!selectedIntent) {
    showStatus("Select an intent label before submitting.", "error");
    return;
  }

  const sample = samples[currentSampleIndex];

  const record = {
    sampleId: sample.id,
    text: sample.text,
    channel: sample.channel,
    intent: selectedIntent,
    confidence: Number(confidenceInput.value),
    ambiguous: ambiguousCheckbox.checked,
    multiIntent: multiIntentCheckbox.checked,
    notes: reviewNotes.value.trim(),
    reviewedAt: new Date().toISOString(),
  };

  const existingIndex = classifications.findIndex(
    (item) => item.sampleId === sample.id,
  );

  if (existingIndex >= 0) {
    classifications[existingIndex] = record;
  } else {
    classifications.push(record);
  }

  saveClassifications();

  sampleStatus.textContent = "Completed";
  sampleStatus.className = "status-pill completed";

  showStatus("Decision saved successfully.", "success");

  currentSampleIndex = findNextPendingSample(currentSampleIndex);

  window.setTimeout(() => {
    displayCurrentSample();
  }, 450);
}

function findNextPendingSample(startIndex) {
  for (let index = startIndex + 1; index < samples.length; index += 1) {
    const isCompleted = classifications.some(
      (record) => record.sampleId === samples[index].id,
    );

    if (!isCompleted) {
      return index;
    }
  }

  for (let index = 0; index < startIndex; index += 1) {
    const isCompleted = classifications.some(
      (record) => record.sampleId === samples[index].id,
    );

    if (!isCompleted) {
      return index;
    }
  }

  return samples.length;
}

function skipSample() {
  if (samples.length === 0) {
    return;
  }

  currentSampleIndex = (currentSampleIndex + 1) % samples.length;
  displayCurrentSample();
  loadExistingDecision(samples[currentSampleIndex].id);
  showStatus("Message skipped.", "warning");
}

function resetDecisionForm() {
  selectedIntent = "";
  confidenceInput.value = "3";
  confidenceValue.textContent = "3";
  multiIntentCheckbox.checked = false;
  ambiguousCheckbox.checked = false;
  reviewNotes.value = "";

  intentButtons.forEach((button) => {
    button.classList.remove("active");
    button.setAttribute("aria-pressed", "false");
  });

  clearStatus();
}

function updateConfidenceValue() {
  confidenceValue.textContent = confidenceInput.value;
}

function updateDashboard() {
  const reviewed = classifications.length;
  const remaining = Math.max(samples.length - reviewed, 0);
  const percentage =
    samples.length === 0 ? 0 : (reviewed / samples.length) * 100;

  const ambiguousTotal = classifications.filter(
    (record) => record.ambiguous,
  ).length;

  const multiIntentTotal = classifications.filter(
    (record) => record.multiIntent,
  ).length;

  sidebarReviewed.textContent = reviewed;
  sidebarRemaining.textContent = remaining;
  sidebarProgressText.textContent = `${reviewed} of ${samples.length} completed`;
  sidebarProgressFill.style.width = `${percentage}%`;

  ambiguousCount.textContent = ambiguousTotal;
  multiIntentCount.textContent = multiIntentTotal;
  queueCount.textContent = `${remaining} ${remaining === 1 ? "item" : "items"}`;

  renderHistory();
}

function renderHistory() {
  historyTableBody.innerHTML = "";

  if (classifications.length === 0) {
    const row = document.createElement("tr");

    row.innerHTML = `
      <td colspan="4">No classifications submitted yet.</td>
    `;

    historyTableBody.appendChild(row);
    return;
  }

  const recentRecords = [...classifications].reverse().slice(0, 8);

  recentRecords.forEach((record) => {
    const row = document.createElement("tr");

    const sampleCell = document.createElement("td");
    const intentCell = document.createElement("td");
    const confidenceCell = document.createElement("td");
    const flagsCell = document.createElement("td");

    const flags = [];

    if (record.ambiguous) {
      flags.push("Ambiguous");
    }

    if (record.multiIntent) {
      flags.push("Multi-intent");
    }

    sampleCell.textContent = record.sampleId;
    intentCell.textContent = record.intent;
    confidenceCell.textContent = `${record.confidence}/5`;
    flagsCell.textContent = flags.length > 0 ? flags.join(", ") : "None";

    row.append(sampleCell, intentCell, confidenceCell, flagsCell);

    historyTableBody.appendChild(row);
  });
}

function clearHistory() {
  const confirmed = window.confirm(
    "Are you sure you want to remove all saved classifications?",
  );

  if (!confirmed) {
    return;
  }

  classifications = [];
  currentSampleIndex = 0;

  localStorage.removeItem("intentLabClassifications");

  displayCurrentSample();
  showStatus("Classification history cleared.", "success");
}

function showCompletionState() {
  sampleId.textContent = "COMPLETE";
  sampleText.textContent =
    "All messages in this dataset have been reviewed. Clear the history to restart the workflow.";
  sampleChannel.textContent = "N/A";

  sampleStatus.textContent = "Completed";
  sampleStatus.className = "status-pill completed";

  submitButton.disabled = true;
  skipButton.disabled = true;

  intentButtons.forEach((button) => {
    button.disabled = true;
  });

  renderSampleList();
  updateDashboard();
  showStatus("Dataset review completed.", "success");
}

function enableControls() {
  submitButton.disabled = false;
  skipButton.disabled = false;

  intentButtons.forEach((button) => {
    button.disabled = false;
  });
}

function showStatus(message, type) {
  statusMessage.textContent = message;
  statusMessage.className = `status-message ${type}`;
}

function clearStatus() {
  statusMessage.textContent = "";
  statusMessage.className = "status-message";
}

navItems.forEach((item) => {
  item.addEventListener("click", () => {
    switchView(item.dataset.view);
  });
});

intentButtons.forEach((button) => {
  button.setAttribute("aria-pressed", "false");
  button.addEventListener("click", selectIntent);
});

confidenceInput.addEventListener("input", updateConfidenceValue);
submitButton.addEventListener("click", submitDecision);
skipButton.addEventListener("click", skipSample);
clearHistoryButton.addEventListener("click", clearHistory);

displayCurrentSample();
loadExistingDecision(samples[currentSampleIndex].id);

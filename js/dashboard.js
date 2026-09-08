const diseaseName = document.getElementById("diseaseName");
const infectionLevel = document.getElementById("infectionLevel");
const confidenceScore = document.getElementById("confidenceScore");
const sprayStatus = document.getElementById("sprayStatus");
const recommendationBox = document.getElementById("recommendationBox");
const historyList = document.getElementById("historyList");
const pumpStatus = document.getElementById("pumpStatus");
const pumpNote = document.getElementById("pumpNote");
const startSprayButton = document.getElementById("startSprayButton");
const stopSprayButton = document.getElementById("stopSprayButton");

function buildHistoryItem(result) {
  const item = document.createElement("div");
  item.className = "history-item";
  item.innerHTML = `
    <div><strong>${result.disease_name}</strong></div>
    <div>${result.infection_level}% infection • ${result.confidence}% confidence</div>
    ${result.detected_at ? `<div class="history-timestamp">${result.detected_at}</div>` : ""}
  `;
  return item;
}

function updatePumpStatus(data) {
  pumpStatus.textContent = `${data.pump_status} • ${data.last_action}`;
  if (data.pump_status && data.pump_status.toUpperCase() === "ON") {
    pumpStatus.style.color = "#2e7d32";
  } else {
    pumpStatus.style.color = "#59735a";
  }
}

function showPumpNote(message, isError = false) {
  if (!pumpNote) return;
  pumpNote.textContent = message;
  pumpNote.style.color = isError ? "#c62828" : "#476b53";
}

function updateDetection(result) {
  diseaseName.textContent = result.disease_name;
  infectionLevel.textContent = `${result.infection_level}%`;
  confidenceScore.textContent = `${result.confidence}%`;
  sprayStatus.textContent = result.spray_status;

  const rec = result.recommendation || {};
  recommendationBox.innerHTML = `
    <h4>AI Recommendation</h4>
    <p><strong>Pesticide:</strong> ${rec.pesticide || "Not available"}</p>
    <p><strong>Dosage:</strong> ${rec.dosage || "-"}</p>
    <p><strong>Precautions:</strong> ${rec.precautions || "-"}</p>
    <p>${result.infection_level >= 65 ? "High infection detected. Activate spray and monitor until recovery." : "Low infection risk. Continue monitoring and keep irrigation steady."}</p>
  `;

  const record = buildHistoryItem(result);
  if (historyList && historyList.querySelector(".history-empty")) {
    historyList.innerHTML = "";
  }
  if (historyList) {
    historyList.prepend(record);
  }
}

function fetchPump() {
  fetch("/pump-status")
    .then((response) => response.json())
    .then((data) => {
      if (data.error) {
        showPumpNote(data.error, true);
        return;
      }
      updatePumpStatus(data);
    })
    .catch(() => {
      updatePumpStatus({ pump_status: "UNAVAILABLE", last_action: "Check ESP32 connection" });
      showPumpNote("Unable to reach ESP32 service.", true);
    });
}

function sendPumpAction(action) {
  fetch("/pump-action", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action }),
  })
    .then((response) => response.json())
    .then((data) => {
      if (data.error) {
        showPumpNote(data.error, true);
        return;
      }
      updatePumpStatus(data);
      showPumpNote(`Pump ${action === "ON" ? "started" : "stopped"} successfully.`);
    })
    .catch(() => {
      showPumpNote("Pump command failed. Verify ESP32 URL and connectivity.", true);
    });
}

function submitDetection(imageDataUrl) {
  const formData = new FormData();
  fetch(imageDataUrl)
    .then((res) => res.blob())
    .then((blob) => {
      formData.append("image", blob, "capture.jpg");
      return fetch("/upload-detection", {
        method: "POST",
        body: formData,
      });
    })
    .then((response) => response.json())
    .then((result) => {
      if (result.error) {
        alert(result.error);
        return;
      }
      updateDetection(result);
      fetchPump();
    })
    .catch(() => {
      alert("Detection request failed. Please try again.");
    });
}

if (startSprayButton) {
  startSprayButton.addEventListener("click", () => sendPumpAction("ON"));
}

if (stopSprayButton) {
  stopSprayButton.addEventListener("click", () => sendPumpAction("OFF"));
}

fetchPump();
setInterval(fetchPump, 30000);

// Realtime date/time display
const liveDate = document.getElementById("liveDate");
const liveDay = document.getElementById("liveDay");

function updateDateTime() {
  if (!liveDate || !liveDay) return;
  const now = new Date();
  const options = { weekday: "long", month: "long", day: "numeric", year: "numeric" };
  liveDate.textContent = now.toLocaleDateString(undefined, options);
  liveDay.textContent = now.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}
updateDateTime();
setInterval(updateDateTime, 1000);

// Disease chart rendering using Chart.js
const diseaseChart = document.getElementById("diseaseChart");
if (diseaseChart && typeof Chart !== "undefined") {
  const ctx = diseaseChart.getContext("2d");
  const chartData = diseaseChart.dataset.chart ? JSON.parse(diseaseChart.dataset.chart) : [];
  const labels = chartData.map((i) => i.name || "Unknown");
  const data = chartData.map((i) => i.value || 0);
  const colors = ["#4caf50", "#f44336", "#ff9800", "#2196f3", "#9c27b0"];

  new Chart(ctx, {
    type: "doughnut",
    data: {
      labels,
      datasets: [
        {
          data,
          backgroundColor: colors,
          borderColor: "#fff",
          borderWidth: 2,
        },
      ],
    },
    options: {
      cutout: "65%",
      responsive: true,
      plugins: {
        legend: { position: "bottom" },
      },
    },
  });
}

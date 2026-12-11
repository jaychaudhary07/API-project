// ===== Analytics: charts and cards for one match =====
// Property names come from the real /oversGraph response:
// overs[] -> score, wickets, inningsid, overnum, runs, wicketover,
//            runrate, requiredrunrate, batteamid, winpercent{...}

const matchId = getMatchIdFromUrl();

let allOvers = [];      // every over of every innings
let matchInfo = null;   // used only to show team names
const charts = {};      // keeps the charts so we can redraw them

// Colours from our palette
const colors = ["#22C55E", "#38BDF8", "#F59E0B", "#A78BFA"];

// ---- Small helper functions ----

// "47.6" means the 48th over is finished, so we round up for the label
function getOverLabel(overnum) {
  return Math.ceil(overnum);
}

// osummary looks like "1 1 1 6 1 4 ". This turns it into a list: ["1","1","1","6","1","4"]
function splitBalls(osummary) {
  const balls = [];
  if (osummary === undefined || osummary === null) {
    return balls;
  }
  const parts = String(osummary).split(" ");
  for (let i = 0; i < parts.length; i++) {
    if (parts[i] !== "") {
      balls.push(parts[i]);
    }
  }
  return balls;
}

// A list of innings numbers, like [1, 2]
function getInningsList() {
  const list = [];
  for (let i = 0; i < allOvers.length; i++) {
    const id = allOvers[i].inningsid;
    if (list.includes(id) === false) {
      list.push(id);
    }
  }
  return list;
}

// Only the overs of one innings
function getOversOfInnings(inningsId) {
  const result = [];
  for (let i = 0; i < allOvers.length; i++) {
    if (allOvers[i].inningsid === inningsId) {
      result.push(allOvers[i]);
    }
  }
  return result;
}

// Find the team name for an innings. Falls back to "Innings 1", "Innings 2"...
function getTeamName(inningsId) {
  const overs = getOversOfInnings(inningsId);
  if (matchInfo !== null && overs.length > 0) {
    const teamId = overs[0].batteamid;
    if (matchInfo.team1 !== undefined && matchInfo.team1.teamid === teamId) {
      return matchInfo.team1.teamname;
    }
    if (matchInfo.team2 !== undefined && matchInfo.team2.teamid === teamId) {
      return matchInfo.team2.teamname;
    }
  }
  return "Innings " + inningsId;
}

// Draws (or redraws) one chart
function drawChart(canvasId, type, labels, datasets) {
  if (charts[canvasId] !== undefined) {
    charts[canvasId].destroy(); // remove the old chart first
  }
  charts[canvasId] = new Chart(document.getElementById(canvasId), {
    type: type,
    data: { labels: labels, datasets: datasets },
    options: { responsive: true, maintainAspectRatio: false }
  });
}

// ---- Cards: one summary card for each innings ----
function showSummaryCards() {
  const inningsList = getInningsList();
  let html = "";

  for (let i = 0; i < inningsList.length; i++) {
    const overs = getOversOfInnings(inningsList[i]);
    const last = overs[overs.length - 1]; // last over = final score

    // Find the best over (most runs) and count overs with wickets
    let bestRuns = 0;
    let bestOver = 0;
    let wicketOvers = 0;
    let fours = 0;
    let sixes = 0;
    for (let j = 0; j < overs.length; j++) {
      const balls = splitBalls(overs[j].osummary);
      for (let k = 0; k < balls.length; k++) {
        if (balls[k] === "4") {
          fours = fours + 1;
        }
        if (balls[k] === "6") {
          sixes = sixes + 1;
        }
      }
      if (overs[j].runs > bestRuns) {
        bestRuns = overs[j].runs;
        bestOver = getOverLabel(overs[j].overnum);
      }
      if (overs[j].wicketover > 0) {
        wicketOvers = wicketOvers + 1;
      }
    }

    html += `
      <div class="col-md-6 col-lg-3">
        <div class="cv-card stat-box">
          <small class="muted">Innings ${inningsList[i]}</small>
          <h5>${getTeamName(inningsList[i])}</h5>
          <div class="number">${last.score}/${last.wickets}</div>
          <small class="muted">after ${last.overnum} overs</small>
          <hr style="border-color:#22304a">
          <small class="muted d-block">Run rate: <strong style="color:var(--text)">${last.runrate}</strong></small>
          <small class="muted d-block">Best over: <strong style="color:var(--text)">${bestRuns} runs (over ${bestOver})</strong></small>
          <small class="muted d-block">Fours / Sixes: <strong style="color:var(--text)">${fours} / ${sixes}</strong></small>
          <small class="muted d-block">Overs with a wicket: <strong style="color:var(--text)">${wicketOvers}</strong></small>
        </div>
      </div>`;
  }

  document.getElementById("summaryCards").innerHTML = html;
}

// ---- Over-by-over summary cards for ONE innings ----
// Every over is a small card with its ball-by-ball result (from osummary)
function showOverSummary(inningsId) {
  const overs = getOversOfInnings(inningsId);
  let html = "";

  for (let i = 0; i < overs.length; i++) {
    const over = overs[i];
    const balls = splitBalls(over.osummary);

    // One round chip for every ball. 4 is blue, 6 is green.
    let chips = "";
    for (let j = 0; j < balls.length; j++) {
      let chipClass = "";
      if (balls[j] === "4") {
        chipClass = " ball-four";
      } else if (balls[j] === "6") {
        chipClass = " ball-six";
      }
      chips += `<span class="ball-chip${chipClass}">${balls[j]}</span>`;
    }

    // Red badge if a wicket fell in this over
    let wicketBadge = "";
    if (over.wicketover > 0) {
      wicketBadge = `<span class="badge bg-danger ms-1">${over.wicketover} wkt</span>`;
    }

    html += `
      <div class="col-6 col-md-4 col-lg-3">
        <div class="over-card">
          <div class="d-flex justify-content-between">
            <strong>Over ${getOverLabel(over.overnum)}</strong>
            <span>${over.runs} runs${wicketBadge}</span>
          </div>
          <div class="my-2">${chips}</div>
          <small class="muted">Score: ${over.score}/${over.wickets}</small>
        </div>
      </div>`;
  }

  document.getElementById("overSummary").innerHTML = html;
}

// ---- Charts for ONE innings: runs, wickets, run rate ----
function drawInningsCharts(inningsId) {
  const overs = getOversOfInnings(inningsId);
  const labels = [];
  const runs = [];
  const wickets = [];
  const runRates = [];
  const required = [];
  let hasRequired = false;

  for (let i = 0; i < overs.length; i++) {
    labels.push(getOverLabel(overs[i].overnum));
    runs.push(overs[i].runs);
    wickets.push(overs[i].wicketover);
    runRates.push(overs[i].runrate);
    required.push(overs[i].requiredrunrate);
    if (overs[i].requiredrunrate > 0) {
      hasRequired = true;
    }
  }

  drawChart("runsChart", "bar", labels, [
    { label: "Runs", data: runs, backgroundColor: colors[1] }
  ]);

  drawChart("wicketsChart", "bar", labels, [
    { label: "Wickets", data: wickets, backgroundColor: "#ef4444" }
  ]);

  const runRateDatasets = [
    { label: "Run rate", data: runRates, borderColor: colors[0], tension: 0.3 }
  ];
  // Show required run rate only when the data has it (chasing innings)
  if (hasRequired === true) {
    runRateDatasets.push({ label: "Required run rate", data: required, borderColor: colors[2], tension: 0.3 });
  }
  drawChart("runRateChart", "line", labels, runRateDatasets);

  // The over summary cards follow the same selected innings
  showOverSummary(inningsId);
}

// ---- Innings buttons ----
function showInningsButtons() {
  const inningsList = getInningsList();
  let html = '<span class="muted me-2">Show innings:</span>';

  for (let i = 0; i < inningsList.length; i++) {
    let activeClass = "";
    if (i === 0) {
      activeClass = "active";
    }
    html += `<button class="btn btn-outline-blue innings-btn me-2 mb-2 ${activeClass}" data-innings="${inningsList[i]}">
               ${getTeamName(inningsList[i])} (Inn ${inningsList[i]})
             </button>`;
  }
  document.getElementById("inningsButtons").innerHTML = html;

  const buttons = document.querySelectorAll(".innings-btn");
  buttons.forEach(function (button) {
    button.addEventListener("click", function () {
      buttons.forEach(function (b) { b.classList.remove("active"); });
      button.classList.add("active");
      drawInningsCharts(Number(button.dataset.innings));
    });
  });
}

// ---- Comparison charts (all innings together) ----
function drawComparisonCharts() {
  const inningsList = getInningsList();

  // 1. Score progression: one line for each innings
  let longest = 0;
  for (let i = 0; i < inningsList.length; i++) {
    const count = getOversOfInnings(inningsList[i]).length;
    if (count > longest) {
      longest = count;
    }
  }

  const labels = [];
  for (let i = 1; i <= longest; i++) {
    labels.push(i);
  }

  const scoreDatasets = [];
  for (let i = 0; i < inningsList.length; i++) {
    const overs = getOversOfInnings(inningsList[i]);
    const scores = [];
    for (let j = 0; j < overs.length; j++) {
      scores.push(overs[j].score);
    }
    scoreDatasets.push({
      label: getTeamName(inningsList[i]) + " (Inn " + inningsList[i] + ")",
      data: scores,
      borderColor: colors[i % colors.length],
      tension: 0.3,
      pointRadius: 0
    });
  }
  drawChart("scoreChart", "line", labels, scoreDatasets);

  // 2. Momentum: win probability after every over
  const winLabels = [];
  const team1 = [];
  const team2 = [];
  const draw = [];
  let hasDraw = false;

  for (let i = 0; i < allOvers.length; i++) {
    const over = allOvers[i];
    winLabels.push("Inn " + over.inningsid + " Ov " + getOverLabel(over.overnum));

    if (over.winpercent !== undefined) {
      team1.push(over.winpercent.team1percent);
      team2.push(over.winpercent.team2percent);
      draw.push(over.winpercent.drawtiepercent);
      if (over.winpercent.drawtiepercent > 0) {
        hasDraw = true;
      }
    } else {
      team1.push(null);
      team2.push(null);
      draw.push(null);
    }
  }

  let team1Name = "Team 1";
  let team2Name = "Team 2";
  if (matchInfo !== null) {
    if (matchInfo.team1 !== undefined) {
      team1Name = matchInfo.team1.teamname;
    }
    if (matchInfo.team2 !== undefined) {
      team2Name = matchInfo.team2.teamname;
    }
  }

  const winDatasets = [
    { label: team1Name + " win %", data: team1, borderColor: colors[0], pointRadius: 0, tension: 0.3 },
    { label: team2Name + " win %", data: team2, borderColor: colors[1], pointRadius: 0, tension: 0.3 }
  ];
  if (hasDraw === true) {
    winDatasets.push({ label: "Draw / tie %", data: draw, borderColor: colors[2], pointRadius: 0, tension: 0.3 });
  }
  drawChart("winChart", "line", winLabels, winDatasets);
}

// ---- Start ----
async function loadAnalytics() {
  const status = document.getElementById("analyticsStatus");

  if (matchId === null) {
    showEmpty(status, "No match selected. Open a match from the Live or Recent page, then click Analytics.");
    return;
  }
  if (typeof Chart === "undefined") {
    showError(status, "Chart.js did not load. Check your internet connection.");
    return;
  }

  document.getElementById("matchLink").href = "match-details.html?id=" + matchId;
  showLoading(status);

  // One after another to protect the API limit
  const oversData = await getOversGraph(matchId);
  matchInfo = await getMatchInfo(matchId); // only for team names; may be null

  if (oversData === null) {
    showError(status, "Could not load the over-by-over data for this match.");
    return;
  }

  if (oversData.overs === undefined || oversData.overs.length === 0) {
    showEmpty(status, "No over-by-over data is available for this match yet.");
    return;
  }

  allOvers = oversData.overs;

  // Show the content first, because charts need a visible page to draw on
  status.innerHTML = "";
  document.getElementById("analyticsContent").style.display = "block";

  showSummaryCards();
  showInningsButtons();
  drawInningsCharts(getInningsList()[0]);
  drawComparisonCharts();

  document.getElementById("debugBox").innerHTML = getDebugHtml("debugBox", oversData);
}

if (typeof Chart !== "undefined") {
  Chart.defaults.color = "#94A3B8";
  Chart.defaults.borderColor = "#22304a";
}
loadAnalytics();

// ===== Match Centre: shows cards for one match =====
// Property names below come from the real API responses.
const matchId = getMatchIdFromUrl();

// ---- Card 1: match information ----
function createInfoCard(info) {
  // Show "Team 1 vs Team 2" only if both teams exist
  let teamsHtml = "";
  if (info.team1 !== undefined && info.team2 !== undefined) {
    teamsHtml = `<h3 class="my-3">${info.team1.teamname} vs ${info.team2.teamname}</h3>`;
  }

  return `
    <div class="col-12">
      <div class="cv-card">
        <div class="d-flex justify-content-between">
          <span class="badge bg-info text-dark">${info.matchformat}</span>
          <span class="badge bg-secondary">${info.state}</span>
        </div>
        ${teamsHtml}
        <p class="muted mb-1">${info.seriesname} • ${info.matchdesc}</p>
        <p class="mb-1" style="color: var(--green)">${info.status}</p>
        <small class="muted">🕒 ${formatDate(info.startdate)}</small>
      </div>
    </div>`;
}

// ---- Card 2: batting table for one innings ----
function createBattingCard(innings) {
  let rows = "";

  if (innings.batsman !== undefined) {
    for (let i = 0; i < innings.batsman.length; i++) {
      const b = innings.batsman[i];

      // outdec is the "how out" text. It can be empty.
      let outText = "-";
      if (b.outdec !== undefined && b.outdec !== "") {
        outText = b.outdec;
      }

      rows += `
        <tr>
          <td>${b.name}<br><small class="muted">${outText}</small></td>
          <td>${b.runs}</td>
          <td>${b.balls}</td>
          <td>${b.fours}</td>
          <td>${b.sixes}</td>
          <td>${b.strkrate}</td>
        </tr>`;
    }
  }

  return `
    <div class="col-lg-6">
      <div class="cv-card">
        <h5>Batting: Innings ${innings.inningsid}</h5>
        <div class="table-responsive">
          <table class="table table-cv mb-0">
            <thead><tr><th>Batter</th><th>R</th><th>B</th><th>4s</th><th>6s</th><th>SR</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>
    </div>`;
}

// ---- Card 3: partnerships for one innings ----
function createPartnershipCard(item) {
  let list = "";
  const partnerships = item.partnershipDataDTO;

  if (partnerships !== undefined) {
    for (let i = 0; i < partnerships.length; i++) {
      const p = partnerships[i];
      list += `
        <li class="list-group-item bg-transparent text-light border-secondary">
          ${p.bat1Name} <strong>${p.bat1Runs}</strong> (${p.bat1balls})
          &amp;
          ${p.bat2Name} <strong>${p.bat2Runs}</strong> (${p.bat2balls})
        </li>`;
    }
  }

  return `
    <div class="col-lg-6">
      <div class="cv-card">
        <h5>${item.batTeamName}: Innings ${item.inningsID}</h5>
        <ul class="list-group list-group-flush">${list}</ul>
      </div>
    </div>`;
}

// ---- Loaders: one function for each section ----
async function loadInfo() {
  const box = document.getElementById("matchInfo");
  showLoading(box);
  const data = await getMatchInfo(matchId);

  if (data === null) {
    showError(box, "Could not load match information.");
    return;
  }
  box.innerHTML = createInfoCard(data) + getDebugHtml("matchInfo", data);
}

async function loadScorecard() {
  const box = document.getElementById("scorecard");
  showLoading(box);
  const data = await getScorecard(matchId);

  if (data === null) {
    showError(box, "Could not load the scorecard.");
    return;
  }

  let html = "";
  if (data.scorecard !== undefined) {
    for (let i = 0; i < data.scorecard.length; i++) {
      html += createBattingCard(data.scorecard[i]);
    }
  }
  if (html === "") {
    showEmpty(box, "Scorecard is not available for this match yet.");
    return;
  }
  box.innerHTML = html + getDebugHtml("scorecard", data);
}

async function loadPartnerships() {
  const box = document.getElementById("partnerships");
  showLoading(box);
  const data = await getPartnershipGraph(matchId);

  if (data === null) {
    showError(box, "Could not load partnerships.");
    return;
  }

  let html = "";
  for (let i = 0; i < data.length; i++) {
    html += createPartnershipCard(data[i]);
  }
  if (html === "") {
    showEmpty(box, "Partnership data is not available for this match.");
    return;
  }
  box.innerHTML = html + getDebugHtml("partnerships", data);
}

// ---- Start ----
async function loadMatchCentre() {
  if (matchId === null) {
    showEmpty(document.getElementById("matchInfo"), "No match selected. Open a match card from the Live or Recent page.");
    return;
  }

  document.getElementById("analyticsLink").href = "analytics.html?id=" + matchId;

  // One after another to protect the API limit
  await loadInfo();
  await loadScorecard();
  await loadPartnerships();
}

loadMatchCentre();

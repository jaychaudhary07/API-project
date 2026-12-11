// ===== Players page =====
// Without ?id=...  -> search page
// With    ?id=8733 -> player profile (info, batting, bowling, career)
// The search result is still shown as a "data structure" box,
// because we have not seen its property names yet.

const playerId = getIdFromUrl();

// ---- Search ----
// Response shape: { player: [ { id, name, teamName, faceImageId, dob } ], category }

// Turns "1988-11-05" into "5 Nov 1988". If it is not a valid date, shows it as it is.
function formatBirthDate(dob) {
  const date = new Date(dob);
  if (isNaN(date.getTime())) {
    return dob;
  }
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

// One clickable card for one player
function createSearchCard(player) {
  // Same photo address pattern as the player info response uses (based on the id).
  // If the photo does not load, the cricket emoji behind it stays visible.
  const imageUrl = "http://i.cricketcb.com/stats/img/faceImages/" + player.id + ".jpg";

  let dobHtml = "";
  if (player.dob !== undefined && player.dob !== "") {
    dobHtml = `<small class="muted d-block">Born: ${formatBirthDate(player.dob)}</small>`;
  }

  return `
    <div class="col-md-6 col-lg-4">
      <a class="match-link" href="players.html?id=${player.id}">
        <div class="match-card text-center">
          <div style="position:relative; width:90px; height:90px; margin:0 auto 12px;">
            <div class="player-avatar" style="width:90px; height:90px; margin:0;">🏏</div>
            <img src="${imageUrl}" alt="${player.name}" class="rounded-circle"
                 style="position:absolute; top:0; left:0; width:90px; height:90px; object-fit:cover; border:2px solid var(--green)"
                 onerror="this.style.display='none'">
          </div>
          <h5 class="mb-1">${player.name}</h5>
          <p class="mb-1" style="color: var(--green)">${player.teamName}</p>
          ${dobHtml}
          <span class="btn btn-sm btn-outline-blue mt-3">View Profile</span>
        </div>
      </a>
    </div>`;
}

async function searchForPlayer() {
  const name = document.getElementById("searchBox").value.trim();
  const results = document.getElementById("searchResults");

  if (name === "") {
    showEmpty(results, "Please type a player name first.");
    return;
  }

  showLoading(results);
  const data = await searchPlayers(name);

  if (data === null) {
    showError(results, "Could not search players. Open the Console (F12) to see why.");
    return;
  }

  if (data.player === undefined || data.player.length === 0) {
    showEmpty(results, "No players found for \"" + escapeHtml(name) + "\". Try another spelling.");
    return;
  }

  let html = "";
  for (let i = 0; i < data.player.length; i++) {
    html += createSearchCard(data.player[i]);
  }
  results.innerHTML = html;
}

// ---- Open a profile by id ----
function openPlayerById() {
  const id = document.getElementById("idBox").value.trim();
  if (id === "") {
    return;
  }
  window.location.href = "players.html?id=" + id;
}

// ---- Card 1: player info ----
// Property names come from the real response: name, role, image, intlTeam,
// DoB, birthPlace, height, bat, bowl, teams, bio
function createInfoCard(info) {
  // "teams" is one long text like "India, Delhi, Asia XI". Make a badge for each team.
  let teamsHtml = "";
  if (info.teams !== undefined && info.teams !== "") {
    const teamList = info.teams.split(", ");
    for (let i = 0; i < teamList.length; i++) {
      teamsHtml += `<span class="badge bg-secondary me-1 mb-1">${teamList[i]}</span>`;
    }
  }

  // Short biography inside a "Read more" box
  let bioHtml = "";
  if (info.bio !== undefined && info.bio !== "") {
    bioHtml = `
      <details class="mt-3">
        <summary style="cursor:pointer; color: var(--blue)">Read biography</summary>
        <p class="muted mt-2 mb-0" style="white-space: pre-line">${escapeHtml(info.bio)}</p>
      </details>`;
  }

  return `
    <div class="col-12">
      <div class="cv-card">
        <div class="row g-4 align-items-center">
          <div class="col-md-3 text-center">
            <img src="${info.image}" alt="${info.name}" class="rounded-circle"
                 style="width:150px; height:150px; object-fit:cover; border:3px solid var(--green)"
                 onerror="this.style.display='none'">
          </div>
          <div class="col-md-9">
            <h2 class="mb-1">${info.name}</h2>
            <p class="mb-3" style="color: var(--green)">${info.role} • ${info.intlTeam}</p>
            <div class="row g-3">
              <div class="col-6 col-lg-3"><small class="muted d-block">Born</small>${info.DoB}</div>
              <div class="col-6 col-lg-3"><small class="muted d-block">Birth place</small>${info.birthPlace}</div>
              <div class="col-6 col-lg-3"><small class="muted d-block">Height</small>${info.height}</div>
              <div class="col-6 col-lg-3"><small class="muted d-block">Batting style</small>${info.bat}</div>
              <div class="col-6 col-lg-3"><small class="muted d-block">Bowling style</small>${info.bowl}</div>
            </div>
            <div class="mt-3">${teamsHtml}</div>
            ${bioHtml}
          </div>
        </div>
      </div>
    </div>`;
}

// ---- Card 2 and 3: statistics table + chart (batting and bowling) ----
// Response shape: headers = column names, values = rows, each row has values = cells
// The first header is "ROWHEADER", which is the name column (Matches, Runs...)
const statCharts = {};

function createStatsHtml(title, key, data) {
  let headHtml = "";
  for (let i = 0; i < data.headers.length; i++) {
    let text = data.headers[i];
    if (text === "ROWHEADER") {
      text = "Stat";
    }
    headHtml += `<th>${text}</th>`;
  }

  let rowsHtml = "";
  let optionsHtml = "";
  for (let r = 0; r < data.values.length; r++) {
    const cells = data.values[r].values;
    rowsHtml += "<tr>";
    for (let c = 0; c < cells.length; c++) {
      if (c === 0) {
        rowsHtml += `<td><strong>${cells[c]}</strong></td>`;
      } else {
        rowsHtml += `<td>${cells[c]}</td>`;
      }
    }
    rowsHtml += "</tr>";
    optionsHtml += `<option value="${r}">${cells[0]}</option>`;
  }

  return `
    <div class="col-12">
      <div class="cv-card">
        <h5>${title}</h5>
        <div class="table-responsive">
          <table class="table table-cv">
            <thead><tr>${headHtml}</tr></thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
        <div class="row g-2 align-items-center mt-3">
          <div class="col-auto"><span class="muted">Chart this stat:</span></div>
          <div class="col-md-4"><select id="${key}Select" class="form-select">${optionsHtml}</select></div>
        </div>
        <div class="chart-box mt-3"><canvas id="${key}Chart"></canvas></div>
      </div>
    </div>`;
}

// Draws a bar chart of one row (for example "Matches") across all formats
function drawStatChart(key, data, rowIndex, color) {
  if (typeof Chart === "undefined") {
    return;
  }

  const cells = data.values[rowIndex].values;
  const labels = [];
  const numbers = [];

  for (let c = 1; c < cells.length; c++) {
    labels.push(data.headers[c]);
    // Text like "-" is not a number, so we leave a gap
    if (cells[c] === "" || isNaN(Number(cells[c]))) {
      numbers.push(null);
    } else {
      numbers.push(Number(cells[c]));
    }
  }

  if (statCharts[key] !== undefined) {
    statCharts[key].destroy(); // remove the old chart first
  }
  statCharts[key] = new Chart(document.getElementById(key + "Chart"), {
    type: "bar",
    data: { labels: labels, datasets: [{ label: cells[0], data: numbers, backgroundColor: color }] },
    options: { responsive: true, maintainAspectRatio: false }
  });
}

function showStats(containerId, title, key, data, color) {
  const box = document.getElementById(containerId);

  if (data === null) {
    showError(box, "Could not load " + title + ".");
    return;
  }
  if (data.headers === undefined || data.values === undefined || data.values.length === 0) {
    showEmpty(box, "No " + title + " available for this player.");
    return;
  }

  box.innerHTML = createStatsHtml(title, key, data);
  drawStatChart(key, data, 0, color);

  // Change the chart when another stat is selected
  document.getElementById(key + "Select").addEventListener("change", function (event) {
    drawStatChart(key, data, Number(event.target.value), color);
  });
}

// ---- Card 4: career (debut and last match in every format) ----
function createCareerCards(data) {
  let html = "";

  for (let i = 0; i < data.values.length; i++) {
    const format = data.values[i];
    html += `
      <div class="col-md-6 col-lg-3">
        <div class="cv-card">
          <span class="badge bg-info text-dark mb-2">${String(format.name).toUpperCase()}</span>
          <small class="muted d-block">Debut</small>
          <p class="mb-2">${format.debut}</p>
          <small class="muted d-block">Last played</small>
          <p class="mb-0">${format.lastPlayed}</p>
        </div>
      </div>`;
  }
  return html;
}

// ---- Profile: one section after another to protect the API limit ----
async function loadProfile() {
  // 1. Info
  const infoBox = document.getElementById("playerInfo");
  showLoading(infoBox);
  const info = await getPlayerInfo(playerId);
  if (info === null) {
    showError(infoBox, "Could not load the player profile.");
  } else {
    infoBox.innerHTML = createInfoCard(info);
  }

  // 2. Batting
  const batting = await getPlayerBatting(playerId);
  showStats("playerBatting", "Batting Statistics", "batting", batting, "#22C55E");

  // 3. Bowling
  const bowling = await getPlayerBowling(playerId);
  showStats("playerBowling", "Bowling Statistics", "bowling", bowling, "#38BDF8");

  // 4. Career
  const careerBox = document.getElementById("playerCareer");
  showLoading(careerBox);
  const career = await getPlayerCareer(playerId);
  if (career === null) {
    showError(careerBox, "Could not load the career details.");
  } else if (career.values === undefined || career.values.length === 0) {
    showEmpty(careerBox, "No career details available.");
  } else {
    careerBox.innerHTML = createCareerCards(career);
  }
}

// ---- Start ----
if (playerId === null) {
  // Show the search part
  document.getElementById("searchButton").addEventListener("click", searchForPlayer);
  document.getElementById("searchBox").addEventListener("keypress", function (event) {
    if (event.key === "Enter") {
      searchForPlayer();
    }
  });
  document.getElementById("idButton").addEventListener("click", openPlayerById);
} else {
  // Show the profile part
  document.getElementById("searchSection").style.display = "none";
  document.getElementById("profileSection").style.display = "block";
  loadProfile();
}

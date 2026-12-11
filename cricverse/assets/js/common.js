// ===== Shared code used by every page =====

// "" on index.html, "../" for pages inside the pages folder
const root = document.body.dataset.root;
// Name of the current page, used to highlight the navbar link
const currentPage = document.body.dataset.page;

// Developer view (raw data structure boxes). Keep false for a clean website.
// Set to true only when we need to inspect a NEW endpoint.
const SHOW_DEVELOPER_VIEW = false;

// ---- Navbar ----
function loadNavbar() {
  const links = [
    { name: "home", text: "Home", url: root + "index.html" },
    { name: "live", text: "Live", url: root + "pages/live.html" },
    { name: "recent", text: "Recent", url: root + "pages/recent.html" },
    { name: "upcoming", text: "Upcoming", url: root + "pages/upcoming.html" },
    { name: "match", text: "Match Centre", url: root + "pages/match-details.html" },
    { name: "analytics", text: "Analytics", url: root + "pages/analytics.html" },
    { name: "players", text: "Players", url: root + "pages/players.html" },
    { name: "venues", text: "Venues", url: root + "pages/venues.html" },
    { name: "about", text: "About", url: root + "pages/about.html" }
  ];

  let linksHtml = "";
  for (let i = 0; i < links.length; i++) {
    let activeClass = "";
    if (links[i].name === currentPage) {
      activeClass = "active";
    }
    linksHtml += `<li class="nav-item"><a class="nav-link ${activeClass}" href="${links[i].url}">${links[i].text}</a></li>`;
  }

  document.getElementById("navbar").innerHTML = `
    <nav class="navbar navbar-expand-lg navbar-custom">
      <div class="container">
        <a class="navbar-brand logo-text" href="${root}index.html">🏏 Cric<span>Verse</span></a>
        <button class="navbar-toggler navbar-dark" type="button" data-bs-toggle="collapse" data-bs-target="#menu">
          <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" id="menu">
          <ul class="navbar-nav ms-auto">${linksHtml}</ul>
        </div>
      </div>
    </nav>`;
}

// ---- Footer ----
function loadFooter() {
  document.getElementById("footer").innerHTML = `
    <footer class="footer text-center">
      <div class="logo-text">🏏 Cric<span>Verse</span></div>
      <p class="muted mb-1">Beyond the Score. Inside the Game.</p>
      <small class="muted">© 2026 CricVerse. Learning project.</small>
    </footer>`;
}

// ---- Loading / error / empty messages ----
function showLoading(container) {
  container.innerHTML = `
    <div class="state-box">
      <div class="spinner-border text-success" role="status"></div>
      <p class="mt-2 mb-0">Loading...</p>
    </div>`;
}

function showError(container, message) {
  const lowerError = lastApiError.toLowerCase();

  // Explain the reason in simple words
  if (lowerError.includes("quota") || lowerError.includes("monthly")) {
    message = message + " Your API quota for this plan is finished. Check the usage page on RapidAPI. It resets on your plan's reset date, or you can upgrade the plan.";
  } else if (lastApiError.includes("429")) {
    message = message + " The API speed limit was reached. Wait about a minute and press Try again.";
  }

  // Show the technical detail from the API, if there is one
  let detail = "";
  if (lastApiError !== "") {
    detail = `<small class="muted d-block mt-2">Detail: ${escapeHtml(lastApiError)}</small>`;
  }

  container.innerHTML = `
    <div class="error-box">
      ⚠️ ${message}
      ${detail}
      <div class="mt-2"><button class="btn btn-sm btn-green" onclick="window.location.reload()">Try again</button></div>
    </div>`;
}

function showEmpty(container, message) {
  container.innerHTML = `<div class="state-box">${message}</div>`;
}

// ---- Step 1: turn the API response into a simple list of matches ----
// Response shape: typeMatches > seriesMatches > seriesAdWrapper > matches
function getMatchesFromResponse(data) {
  const matches = [];
  const typeMatches = data.typeMatches;

  if (typeMatches === undefined) {
    return matches;
  }

  for (let i = 0; i < typeMatches.length; i++) {
    const seriesMatches = typeMatches[i].seriesMatches;
    if (seriesMatches === undefined) {
      continue;
    }

    for (let j = 0; j < seriesMatches.length; j++) {
      const wrapper = seriesMatches[j].seriesAdWrapper;
      // Some items are not real series (for example ads), so we skip them
      if (wrapper === undefined || wrapper.matches === undefined) {
        continue;
      }

      for (let k = 0; k < wrapper.matches.length; k++) {
        matches.push(wrapper.matches[k]);
      }
    }
  }
  return matches;
}

// ---- Step 2: small helper functions ----

// Example result: "294/6 (89.6)". Test matches can have up to 4 innings.
function formatScore(teamScore) {
  if (teamScore === undefined) {
    return "-";
  }

  const inningsNames = ["inngs1", "inngs2", "inngs3", "inngs4"];
  const parts = [];

  for (let i = 0; i < inningsNames.length; i++) {
    const innings = teamScore[inningsNames[i]];
    if (innings !== undefined) {
      let text = String(innings.runs);
      if (innings.wickets !== undefined) {
        text = text + "/" + innings.wickets;
      }
      if (innings.overs !== undefined) {
        text = text + " (" + innings.overs + ")";
      }
      parts.push(text);
    }
  }

  if (parts.length === 0) {
    return "-";
  }
  return parts.join(" & ");
}

// startDate comes as milliseconds in a string, like "1796782800000"
function formatDate(milliseconds) {
  const date = new Date(Number(milliseconds));
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit"
  });
}

// ---- Step 3: build one match card ----
// cardType is "live", "recent" or "upcoming"
function createMatchCard(match, cardType) {
  const info = match.matchInfo;
  const score = match.matchScore;

  // Scores (upcoming matches have no matchScore)
  let team1Score = "-";
  let team2Score = "-";
  if (score !== undefined) {
    team1Score = formatScore(score.team1Score);
    team2Score = formatScore(score.team2Score);
  }

  // Venue line (some responses have no venueInfo, so we check first)
  let venueHtml = "";
  if (info.venueInfo !== undefined) {
    venueHtml = `<small class="muted">📍 ${info.venueInfo.ground}, ${info.venueInfo.city}</small><br>`;
  }

  // Badge
  let badge = "";
  if (cardType === "live") {
    badge = '<span class="badge badge-live">● LIVE</span>';
  } else if (cardType === "recent") {
    badge = '<span class="badge bg-secondary">RESULT</span>';
  } else if (cardType === "state") {
    // Show the match state from the API as it is (for example "Complete")
    badge = '<span class="badge bg-secondary">' + info.state + '</span>';
  } else {
    badge = '<span class="badge bg-info text-dark">UPCOMING</span>';
  }

  return `
    <div class="col-md-6 col-lg-4">
      <a class="match-link" href="${root}pages/match-details.html?id=${info.matchId}">
      <div class="match-card">
        <div class="d-flex justify-content-between mb-1">
          ${badge}
          <small class="muted">${info.matchFormat}</small>
        </div>
        <small class="muted">${info.seriesName}</small><br>
        <small class="muted">${info.matchDesc}</small>
        <div class="team-row mt-3"><span>${info.team1.teamName}</span><span>${team1Score}</span></div>
        <div class="team-row"><span>${info.team2.teamName}</span><span>${team2Score}</span></div>
        <hr style="border-color:#22304a">
        <small style="color: var(--green)">${info.status}</small><br>
        ${venueHtml}
        <small class="muted">🕒 ${formatDate(info.startDate)}</small>
      </div>
      </a>
    </div>`;
}

// ---- Step 4: show a list of matches inside a container ----
function showMatches(container, matches, cardType) {
  if (matches.length === 0) {
    showEmpty(container, "No matches available right now.");
    return;
  }

  let html = "";
  for (let i = 0; i < matches.length; i++) {
    html += createMatchCard(matches[i], cardType);
  }
  container.innerHTML = html;
}

// ---- Step 5: filter buttons (All, TEST, ODI, T20) ----
// Works only on pages that have buttons with the class "filter-btn"
function setupFilters(container, matches, cardType) {
  const buttons = document.querySelectorAll(".filter-btn");

  buttons.forEach(function (button) {
    button.addEventListener("click", function () {
      // Move the "active" look to the clicked button
      buttons.forEach(function (b) { b.classList.remove("active"); });
      button.classList.add("active");

      const format = button.dataset.format;
      if (format === "ALL") {
        showMatches(container, matches, cardType);
        return;
      }

      const filtered = [];
      for (let i = 0; i < matches.length; i++) {
        if (matches[i].matchInfo.matchFormat === format) {
          filtered.push(matches[i]);
        }
      }
      showMatches(container, filtered, cardType);
    });
  });
}

// ---- Load one match section: used by Home, Live, Recent, Upcoming ----
// containerId = id of the div on the page
// apiFunction = getLiveMatches, getRecentMatches or getUpcomingMatches
// cardType    = "live", "recent" or "upcoming"
// limit       = (optional) maximum number of cards, used on the Home page
async function loadMatchSection(containerId, apiFunction, cardType, limit) {
  const container = document.getElementById(containerId);
  showLoading(container);

  const data = await apiFunction();

  if (data === null) {
    showError(container, "Could not load matches. Open the Console (F12) to see why.");
    return;
  }

  let matches = getMatchesFromResponse(data);
  if (limit !== undefined && matches.length > limit) {
    matches = matches.slice(0, limit);
  }

  showMatches(container, matches, cardType);
  setupFilters(container, matches, cardType);
}

// ---- Read the match id from the page address: match-details.html?id=151217 ----
function getMatchIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get("id"); // null if there is no id
}

// Makes text from the API safe to show inside HTML
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

// ---- Read a plain "id" from the page address: players.html?id=8733 ----
function getIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get("id"); // null if there is no id
}

// ---- Debug helper: keeps only the FIRST item of every list ----
// The API sends very long lists. We only need the first item to learn the
// property names, so this function cuts every list down to one item.
function cutArrays(value) {
  if (Array.isArray(value)) {
    if (value.length === 0) {
      return [];
    }
    return [cutArrays(value[0])];
  }

  if (value !== null && typeof value === "object") {
    const result = {};
    for (const key in value) {
      result[key] = cutArrays(value[key]);
    }
    return result;
  }

  return value; // numbers, text, true/false
}

// Returns a small collapsed box with the short structure and a Copy button
// force = true shows the box even when SHOW_DEVELOPER_VIEW is false
function getDebugHtml(id, data, force) {
  if (SHOW_DEVELOPER_VIEW === false && force !== true) {
    return "";
  }
  let openAttribute = "";
  if (force === true) {
    openAttribute = "open";
  }
  const text = JSON.stringify(cutArrays(data), null, 2);
  const preId = id + "Text";
  return `
    <div class="col-12">
      <details class="debug-box" ${openAttribute}>
        <summary>🔧 Developer view: data structure (click to open)</summary>
        <button class="btn btn-sm btn-green mt-2" onclick="copyText('${preId}')">Copy</button>
        <pre id="${preId}">${text}</pre>
      </details>
    </div>`;
}

// Shows only the debug box (used while a page has no cards yet)
function showDebug(container, data) {
  container.innerHTML = getDebugHtml(container.id, data, true);
}

function copyText(elementId) {
  const text = document.getElementById(elementId).textContent;
  navigator.clipboard.writeText(text);
  alert("Copied! Now paste it in the chat.");
}

// ---- Load one raw-data section (used while we inspect new endpoints) ----
async function loadDebugSection(containerId, apiFunction) {
  const container = document.getElementById(containerId);
  showLoading(container);

  const data = await apiFunction();
  console.log(containerId, data);

  if (data === null) {
    showError(container, "Could not load this data. Open the Console (F12) to see why.");
    return;
  }
  showDebug(container, data);
}

loadNavbar();
loadFooter();

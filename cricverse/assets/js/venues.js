// ===== Venues page =====
// Without ?id=...  -> enter a venue id
// With    ?id=45   -> venue info, statistics and previous matches

const venueId = getIdFromUrl();

// ---- Card 1: venue information ----
// Property names: ground, city, country, capacity, timezone, homeTeam, ends, imageUrl
function createVenueInfoCard(info) {
  return `
    <div class="col-12">
      <div class="cv-card">
        <div class="row g-4 align-items-center">
          <div class="col-md-5">
            <div class="player-avatar" style="width:100%; height:220px; border-radius:12px; font-size:4rem; position:relative;">
              🏟️
              <img src="${info.imageUrl}" alt="${info.ground}"
                   style="position:absolute; top:0; left:0; width:100%; height:100%; object-fit:cover; border-radius:12px;"
                   onerror="this.style.display='none'">
            </div>
          </div>
          <div class="col-md-7">
            <h2 class="mb-1">${info.ground}</h2>
            <p class="mb-3" style="color: var(--green)">📍 ${info.city}, ${info.country}</p>
            <div class="row g-3">
              <div class="col-6"><small class="muted d-block">Capacity</small>${info.capacity}</div>
              <div class="col-6"><small class="muted d-block">Home team</small>${info.homeTeam}</div>
              <div class="col-6"><small class="muted d-block">Timezone</small>${info.timezone}</div>
              <div class="col-6"><small class="muted d-block">Ends</small>${info.ends}</div>
            </div>
          </div>
        </div>
      </div>
    </div>`;
}

// ---- Card 2: statistics. Response: venueStats = [ { key, value } ] ----
function createStatCards(data) {
  let html = "";
  for (let i = 0; i < data.venueStats.length; i++) {
    const stat = data.venueStats[i];
    html += `
      <div class="col-6 col-md-4 col-lg-3">
        <div class="cv-card stat-box">
          <div class="number">${stat.value}</div>
          <small class="muted">${stat.key}</small>
        </div>
      </div>`;
  }
  return html;
}

// ---- Card 3: previous matches, grouped by series ----
// Response: matchDetails[] -> matchDetailsMap { key, match[] } -> matchInfo
function createMatchGroups(data) {
  let html = "";

  for (let i = 0; i < data.matchDetails.length; i++) {
    const group = data.matchDetails[i].matchDetailsMap;
    if (group === undefined || group.match === undefined) {
      continue;
    }

    // Series name as a heading
    html += `<div class="col-12"><h5 class="mt-3 mb-0" style="color: var(--blue)">${group.key}</h5></div>`;

    for (let j = 0; j < group.match.length; j++) {
      // "state" shows the real match state (Complete, Upcoming...)
      html += createMatchCard(group.match[j], "state");
    }
  }
  return html;
}

// ---- Open a venue by id ----
function openVenueById() {
  const id = document.getElementById("venueIdBox").value.trim();
  if (id === "") {
    return;
  }
  window.location.href = "venues.html?id=" + id;
}

// ---- Load the venue: one section after another to protect the API limit ----
async function loadVenue() {
  // 1. Info
  const infoBox = document.getElementById("venueInfo");
  showLoading(infoBox);
  const info = await getVenueInfo(venueId);
  if (info === null) {
    showError(infoBox, "Could not load the venue information.");
  } else {
    infoBox.innerHTML = createVenueInfoCard(info);
  }

  // 2. Stats
  const statsBox = document.getElementById("venueStats");
  showLoading(statsBox);
  const stats = await getVenueStats(venueId);
  if (stats === null) {
    showError(statsBox, "Could not load the venue statistics.");
  } else if (stats.venueStats === undefined || stats.venueStats.length === 0) {
    showEmpty(statsBox, "No statistics available for this venue.");
  } else {
    statsBox.innerHTML = createStatCards(stats);
  }

  // 3. Matches
  const matchesBox = document.getElementById("venueMatches");
  showLoading(matchesBox);
  const matches = await getVenueMatches(venueId);
  if (matches === null) {
    showError(matchesBox, "Could not load the matches.");
  } else if (matches.matchDetails === undefined || matches.matchDetails.length === 0) {
    showEmpty(matchesBox, "No matches found for this venue.");
  } else {
    matchesBox.innerHTML = createMatchGroups(matches);
  }
}

// ---- Start ----
if (venueId === null) {
  document.getElementById("venueButton").addEventListener("click", openVenueById);
  document.getElementById("venueIdBox").addEventListener("keypress", function (event) {
    if (event.key === "Enter") {
      openVenueById();
    }
  });
} else {
  document.getElementById("chooseSection").style.display = "none";
  document.getElementById("venueSection").style.display = "block";
  loadVenue();
}

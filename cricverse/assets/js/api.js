// ===== API functions =====
// Uses the settings from config.js

// ===== Settings for saving, spacing and retrying (you can change these numbers) =====
const MIN_GAP_MS = 1200;    // wait at least this long between two real API calls
const MAX_RETRIES = 2;      // how many times to try again after a failure
const RETRY_WAIT_MS = 2000; // first wait before a retry (it doubles each time)

let lastCallTime = 0;       // time of the last real API call
let lastApiError = "";      // text of the last error, used for friendly messages
const pendingRequests = {}; // requests that are running right now
let quotaFinished = false;  // becomes true when the API says the plan quota is used up

// RapidAPI explains a 429 error in the response body. This reads that message.
async function readApiMessage(response) {
  try {
    const text = await response.text();
    try {
      const json = JSON.parse(text);
      if (json.message !== undefined) {
        return String(json.message);
      }
    } catch (parseError) {
      // not JSON, we will return the plain text below
    }
    return text.slice(0, 200);
  } catch (error) {
    return "";
  }
}

// Waits for some milliseconds (a tiny helper for pausing)
function sleep(ms) {
  return new Promise(function (resolve) {
    setTimeout(resolve, ms);
  });
}

// How long a saved copy is fresh. Longer time = fewer API calls = less chance of 429.
function getCacheSeconds(endpoint) {
  if (endpoint === ENDPOINTS.live) {
    return 60;            // live scores: 1 minute
  }
  if (endpoint === ENDPOINTS.recent || endpoint === ENDPOINTS.upcoming) {
    return 600;           // recent and upcoming lists: 10 minutes
  }
  if (endpoint.startsWith(MATCH_PATH)) {
    return 300;           // match details, scorecard, overs: 5 minutes
  }
  return 86400;           // players and venues: 24 hours (they change slowly)
}

// ---- Saved copies (kept in the browser, so they survive page refresh) ----
function readCache(endpoint) {
  try {
    const saved = localStorage.getItem("cv_" + endpoint);
    if (saved === null) {
      return null;
    }
    return JSON.parse(saved); // { time: ..., data: ... }
  } catch (error) {
    return null;
  }
}

function clearCache() {
  const keysToDelete = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key.startsWith("cv_")) {
      keysToDelete.push(key);
    }
  }
  for (let i = 0; i < keysToDelete.length; i++) {
    localStorage.removeItem(keysToDelete[i]);
  }
}

function saveCache(endpoint, data) {
  const item = JSON.stringify({ time: Date.now(), data: data });
  try {
    localStorage.setItem("cv_" + endpoint, item);
  } catch (error) {
    // Storage is full: remove our old copies and try one more time
    try {
      clearCache();
      localStorage.setItem("cv_" + endpoint, item);
    } catch (error2) {
      console.log("Could not save a copy (this is okay)");
    }
  }
}

// ---- Talks to the API. Retries when the API says "too many requests" ----
async function downloadWithRetry(endpoint, oldCopy) {
  // The quota is already finished, so more calls are useless. Use the old copy if we have one.
  if (quotaFinished === true) {
    if (oldCopy !== null) {
      return oldCopy.data;
    }
    return null;
  }

  const url = API_BASE_URL + endpoint;
  const options = {
    method: "GET",
    headers: {
      "x-rapidapi-key": API_KEY,
      "x-rapidapi-host": API_HOST,
      "CB-Loc": CB_LOC,
      "CB-TZ": CB_TZ
    }
  };

  let errorText = "";

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    // Keep a small gap between API calls so we do not hit the speed limit
    const waitTime = MIN_GAP_MS - (Date.now() - lastCallTime);
    if (waitTime > 0) {
      await sleep(waitTime);
    }
    lastCallTime = Date.now();

    try {
      const response = await fetch(url, options);

      if (response.ok === true) {
        const data = await response.json();
        saveCache(endpoint, data);
        return data;
      }

      errorText = "API error. Status code: " + response.status;

      if (response.status === 429) {
        // Read the reason given by the API
        const apiMessage = await readApiMessage(response);
        if (apiMessage !== "") {
          errorText = errorText + ". " + apiMessage;
        }

        // A finished plan quota will not fix itself in a few seconds, so stop trying
        const lowerMessage = apiMessage.toLowerCase();
        if (lowerMessage.includes("quota") || lowerMessage.includes("monthly")) {
          quotaFinished = true;
          break;
        }
      }

      // Only 429 (too many requests) and server errors (500+) are worth retrying.
      // 401, 403 or 404 will not fix themselves, so we stop.
      if (response.status !== 429 && response.status < 500) {
        break;
      }
    } catch (error) {
      errorText = "Network problem: " + error.message;
    }

    // Wait a little longer before every new try
    if (attempt < MAX_RETRIES) {
      await sleep(RETRY_WAIT_MS * (attempt + 1));
    }
  }

  console.error("Could not get data from " + url + ". " + errorText);

  // If we have an older saved copy, show it instead of an error
  if (oldCopy !== null) {
    console.warn("Showing an older saved copy of " + endpoint);
    return oldCopy.data;
  }

  lastApiError = errorText;
  return null; // pages check for null and show an error message
}

// ---- The one function every page uses ----
async function fetchFromApi(endpoint) {
  // 1. Use the saved copy if it is still fresh (no API call at all)
  const saved = readCache(endpoint);
  if (saved !== null) {
    const ageInMs = Date.now() - saved.time;
    if (ageInMs < getCacheSeconds(endpoint) * 1000) {
      return saved.data;
    }
  }

  // 2. If the same data is already being downloaded, wait for that one
  if (pendingRequests[endpoint] !== undefined) {
    return await pendingRequests[endpoint];
  }

  // 3. Download it (the old copy is kept as a backup if the API fails)
  pendingRequests[endpoint] = downloadWithRetry(endpoint, saved);
  const data = await pendingRequests[endpoint];
  delete pendingRequests[endpoint];
  return data;
}

// Three simple functions, one for each endpoint
async function getRecentMatches() {
  return await fetchFromApi(ENDPOINTS.recent);
}

async function getLiveMatches() {
  return await fetchFromApi(ENDPOINTS.live);
}

async function getUpcomingMatches() {
  return await fetchFromApi(ENDPOINTS.upcoming);
}

// ===== Match Centre functions (they need a matchId) =====
async function getMatchInfo(matchId) {
  return await fetchFromApi(MATCH_PATH + matchId);
}

async function getScorecard(matchId) {
  return await fetchFromApi(MATCH_PATH + matchId + MATCH_PARTS.scorecard);
}

async function getOversGraph(matchId) {
  return await fetchFromApi(MATCH_PATH + matchId + MATCH_PARTS.overs);
}

async function getPartnershipGraph(matchId) {
  return await fetchFromApi(MATCH_PATH + matchId + MATCH_PARTS.partnership);
}

// ===== Player functions =====
async function searchPlayers(name) {
  // encodeURIComponent makes spaces and special letters safe inside a URL
  return await fetchFromApi(PLAYER_SEARCH_PATH + encodeURIComponent(name));
}

async function getPlayerInfo(playerId) {
  return await fetchFromApi(PLAYER_PATH + playerId);
}

async function getPlayerBatting(playerId) {
  return await fetchFromApi(PLAYER_PATH + playerId + "/batting");
}

async function getPlayerBowling(playerId) {
  return await fetchFromApi(PLAYER_PATH + playerId + "/bowling");
}

async function getPlayerCareer(playerId) {
  return await fetchFromApi(PLAYER_PATH + playerId + "/career");
}

// ===== Venue functions =====
async function getVenueInfo(venueId) {
  return await fetchFromApi(VENUE_INFO_PATH + venueId);
}

async function getVenueMatches(venueId) {
  return await fetchFromApi(VENUE_INFO_PATH + venueId + "/matches");
}

async function getVenueStats(venueId) {
  return await fetchFromApi(VENUE_STATS_PATH + venueId);
}

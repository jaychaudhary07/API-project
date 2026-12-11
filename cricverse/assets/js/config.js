// ===== API settings =====
// WARNING: anything in this file can be seen by website visitors.
// Never upload your real key to GitHub. This is a learning project only.

const API_KEY = "fada7d2de5msh6039ca07a0471c2p114bd8jsnf2613a046f60";          // your own RapidAPI key
const API_HOST = "cricbuzz-cricket.p.rapidapi.com"; // host only
const API_BASE_URL = "https://" + API_HOST;         // do NOT add paths here

// Extra headers required by this API
const CB_LOC = "IN";
const CB_TZ = "+0530";

// Endpoint paths from your RapidAPI docs
const ENDPOINTS = {
  live: "/matches/v1/live",
  recent: "/matches/v1/recent",
  upcoming: "/matches/v1/upcoming"
};

// Match Centre paths (the match id goes in the middle)
// Example: /mcenter/v1/151217/scard
const MATCH_PATH = "/mcenter/v1/";
const MATCH_PARTS = {
  scorecard: "/scard",
  overs: "/oversGraph",
  partnership: "/partnershipGraph"
  // match info uses only MATCH_PATH + matchId, with nothing at the end
};

// Players and Venues paths (an id or a name is added at the end)
const PLAYER_PATH = "/stats/v1/player/";                 // + playerId, then /batting, /bowling or /career
const PLAYER_SEARCH_PATH = "/stats/v1/player/search?plrN="; // + player name
const VENUE_INFO_PATH = "/venues/v1/";                   // + venueId, then /matches
const VENUE_STATS_PATH = "/stats/v1/venue/";             // + venueId

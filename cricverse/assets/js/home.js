// ===== Home page: preview of 3 matches in each section =====
// Sections load one after another to protect the API limit.
async function loadHome() {
  await loadMatchSection("liveMatches", getLiveMatches, "live", 3);
  await loadMatchSection("recentMatches", getRecentMatches, "recent", 3);
  await loadMatchSection("upcomingMatches", getUpcomingMatches, "upcoming", 3);
}

loadHome();

API project


# 🏏 CricVerse

**Beyond the Score. Inside the Game.**

CricVerse is a frontend-only cricket intelligence website built as a learning project. It shows live, recent and upcoming matches, full match details, over-by-over analytics, player profiles and venue information, using real data from the Cricbuzz Cricket API on RapidAPI.

## Features

- **Live, Recent and Upcoming matches** with match cards and Test / ODI / T20 filters
- **Match Centre**: match information, batting scorecard and partnerships
- **Analytics** (Chart.js):
  - Runs per over and wickets per over
  - Run rate and required run rate
  - Score progression of both innings
  - Match momentum (win probability)
  - Innings summary cards and an over-by-over ball summary
- **Players**: search by name, then view a profile with batting and bowling statistics tables, a chart for any stat, and career details
- **Venues**: stadium information, statistics and previous matches
- Dark, responsive dashboard design (mobile, tablet and desktop)
- Loading, error and "no data" messages on every page

## Tech Stack

- HTML5
- CSS3
- Bootstrap 5
- Vanilla JavaScript (Fetch API, async/await, try/catch)
- Chart.js
- Cricbuzz Cricket API (RapidAPI)

No frameworks, no Node.js and no backend.

## Project Structure

```text
cricverse/
├── index.html
├── pages/
│   ├── live.html
│   ├── recent.html
│   ├── upcoming.html
│   ├── match-details.html
│   ├── analytics.html
│   ├── players.html
│   ├── venues.html
│   └── about.html
├── assets/
│   ├── css/   style.css, components.css, responsive.css
│   ├── js/    config.js, api.js, common.js, home.js, live.js, recent.js,
│   │          upcoming.js, match-details.js, analytics.js, players.js, venues.js
│   └── images/
└── README.md
```

- `config.js` holds the API settings (key, host, endpoint paths).
- `api.js` holds all API calls in one place and keeps a 60-second cache to avoid rate-limit errors.
- `common.js` holds the shared navbar, footer, match cards and helper functions.
- Each page has its own JS file that builds that page's cards and charts.

## API Endpoints Used

| Feature | Endpoint |
|---|---|
| Live / Recent / Upcoming matches | `/matches/v1/live`, `/matches/v1/recent`, `/matches/v1/upcoming` |
| Match info, scorecard, partnerships, overs | `/mcenter/v1/{matchId}`, `/scard`, `/partnershipGraph`, `/oversGraph` |
| Players | `/stats/v1/player/search?plrN={name}`, `/stats/v1/player/{id}`, `/batting`, `/bowling`, `/career` |
| Venues | `/venues/v1/{id}`, `/venues/v1/{id}/matches`, `/stats/v1/venue/{id}` |

## Getting Started

1. Clone or download this repository.
2. Create a free account on [RapidAPI](https://rapidapi.com) and subscribe to the **Cricbuzz Cricket** API.
3. Create `assets/js/config.js` and add your own key:

   ```js
   const API_KEY = "YOUR_RAPIDAPI_KEY";
   const API_HOST = "cricbuzz-cricket.p.rapidapi.com";
   const API_BASE_URL = "https://" + API_HOST;
   ```

   Also add the other constants used by the code: `CB_LOC`, `CB_TZ`, `ENDPOINTS`, `MATCH_PATH`, `MATCH_PARTS`, `PLAYER_PATH`, `PLAYER_SEARCH_PATH`, `VENUE_INFO_PATH` and `VENUE_STATS_PATH`.
4. Open the project folder in VS Code.
5. Install the **Live Server** extension, right-click `index.html` and choose **Open with Live Server**.

## ⚠️ Security Note

This is a frontend-only learning project. Any API key used in browser JavaScript can be seen by visitors through developer tools.

- Never commit your real key to GitHub (`config.js` is listed in `.gitignore`).
- Use a limited plan and regenerate the key if it leaks.
- Do not use this setup for a public production website. A real project should call the API from a backend.

## Known Limitations

- Free API plans have request limits (HTTP 429). Avoid refreshing pages repeatedly.
- The Match Centre does not show the bowling scorecard yet.
- The Home page "Top Players" and "News" sections are not connected yet.
- The Venues page opens by venue id, since no venue list endpoint is used.
- Fours and sixes on the Analytics page are counted from the over summary, so they are approximate.

## Roadmap

- Bowling scorecard
- Player news
- Clickable venue links from match cards
- Final responsive testing


URL :- https://drive.google.com/file/d/16zte5KhvdfpuoepmzjAfWOh6dSGNJHKk/view?usp=sharing

## Author

Your Name – add your contact or portfolio link here.

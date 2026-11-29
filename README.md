# Urban Infrastructure Risk Dashboard

Explore how age, traffic, rainfall and flood exposure affect the estimated risk of a road or bridge. The dashboard explains each assessment, suggests maintenance actions and includes a searchable map of Puducherry and nearby Tamil Nadu.

## Run locally

Install Node.js 18 or later. Open a terminal in the folder containing `package.json` and run the following commands.

```sh
npm ci
npm start
```

Open [the dashboard](http://127.0.0.1:8001) in your browser. The Express server serves both the dashboard and its API. The main app needs no database or API key. The OpenStreetMap view and Google Fonts use the internet.

## Try an assessment

1. Enter a city, select Road or Bridge, and fill in the asset and weather details.
2. Run the assessment to see the score, risk drivers and recommended maintenance actions.
3. Ask the built-in assistant about the result. Use the map search or bridge selector to explore a listed place. For example, select **Chunnambar Bridge (Nonankuppam)** to centre the map on its approximate location.

## How it works

The JavaScript backend uses scoring rules and predefined assistant responses. Trend data and confidence values are simulated. Scores illustrate how the rules respond to your inputs and should not be used to certify infrastructure safety.

## Project files

| Location | Purpose |
| --- | --- |
| `public/` | HTML dashboard, browser logic and CSS |
| `server.js` | Express server for assessments, chat, maintenance suggestions and sample trends |
| `test-api.js` | API checks. With the server running, run `npm test` in a second terminal. |
| `python-reference/` | Separate FastAPI and SQLAlchemy source files from the project. The Python launcher references an app.main module that was absent from the supplied files. |
| `archive/script-updated.js` | Earlier Leaflet frontend script retained for reference |

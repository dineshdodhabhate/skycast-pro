# SkyCast Pro

SkyCast Pro helps you choose a time for a walk, run, bike ride or photography outing. Pick a city, activity and duration to see two recommended windows in the next 24 hours. Each result shows a suitability score, peak rain chance and peak wind.

## Download and run

1. On this repository's GitHub page, select **Code → Download ZIP**.
2. Extract the entire ZIP. Open the extracted project folder.
3. Open **dist/index.html** in a modern browser. Keep **style.css** and **app.js** beside it.
4. Connect to the internet for live forecasts and city search. Search for a city, select the matching location, then choose an activity and duration.

In Windows PowerShell, from the extracted project folder, you can also run:

```powershell
Start-Process .\dist\index.html
```

The app runs directly in the browser. The initial city is Bengaluru. If the first request fails, the dashboard labels the bundled example as **Sample forecast**. If a later request fails, the status message identifies the forecast still on screen. Use **Refresh weather** to retry.

## Try the planner

Choose **Cycling** and **2 hours**. Open **How the score works** and note the 40% weight for wind. Switch to **Photography** and look for the 55% weight for light. Changing the activity can change either recommended window. Live results depend on the forecast.

![SkyCast Pro dashboard with the built-in sample forecast](docs/screenshots/overview.png)

[Two-hour cycling example](docs/screenshots/cycling.png) · [Two-hour photography example](docs/screenshots/photo.png)

## How the project works

| File | Role |
| --- | --- |
| dist/index.html | City search, forecast sections and activity controls |
| dist/style.css | Responsive layout, typography and weather illustration |
| dist/app.js | City lookup, forecast requests, unit conversion and time-window ranking |

Open-Meteo supplies current conditions, hourly values and seven-day forecasts. JavaScript checks for updates every 15 minutes while the page is visible. The planner averages the hourly scores for one, two or three consecutive hours. It returns the highest-scoring window and the best remaining window that does not overlap it. The score measures fit to the project's fixed preferences. It does not estimate the probability of good weather.

## Documentation

- [Project report (PDF)](docs/SkyCast-Pro-Report.pdf)
- [Editable report (Word)](docs/SkyCast-Pro-Report.docx)
- [Project presentation (PowerPoint)](docs/SkyCast-Pro-Presentation.pptx)

## Project references

- [Open-Meteo Weather Forecast API](https://open-meteo.com/en/docs)
- [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api)
- The source files and the screenshots in this repository document the implemented planner. Screenshots use the built-in fictional weather example for a repeatable demonstration.

## Author

Dinesh Dodhabhate  
[GitHub profile](https://github.com/dineshdodhabhate) · LinkedIn: Dinesh Dodhabhate · Email: dineshdudhbhated@gmail.com

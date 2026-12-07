"use strict";

function el(id) {
  return document.getElementById(id);
}

const initial = { name: "Bengaluru", latitude: 12.97, longitude: 77.59 };
// Each activity has an ideal temperature and four weights adding up to 100.
const profiles = {
  Walking:     { ideal: 21, rain: 40, wind: 20, heat: 25, light: 15 },
  Running:     { ideal: 15, rain: 25, wind: 15, heat: 50, light: 10 },
  Cycling:     { ideal: 19, rain: 35, wind: 40, heat: 15, light: 10 },
  Photography: { ideal: 20, rain: 25, wind: 10, heat: 10, light: 55 }
};

let place = initial;
let sample = true;
let fahrenheit = false;
let forecastRequest = 0;
let searchRequest = 0;

function sampleForecast() {
  const hourly = {
    time: [], temperature_2m: [], wind_speed_10m: [],
    precipitation_probability: [], weather_code: [], is_day: []
  };
  const daily = {
    time: [], sunrise: [], sunset: [],
    temperature_2m_max: [28, 29, 28, 27, 27, 29, 30],
    temperature_2m_min: [18, 19, 18, 18, 17, 18, 19],
    weather_code: [61, 2, 3, 61, 2, 1, 1]
  };
  for (let day = 0; day < 7; day++) {
    const date = new Date(Date.UTC(2026, 11, 6 + day)).toISOString().slice(0, 10);
    daily.time.push(date);
    daily.sunrise.push(date + "T06:30");
    daily.sunset.push(date + "T17:50");
    for (let hour = 0; hour < 24; hour++) {
      const wave = Math.sin((hour - 8) * Math.PI / 12);
      const rainy = hour >= 13 && hour < 17;
      hourly.time.push(date + "T" + String(hour).padStart(2, "0") + ":00");
      hourly.temperature_2m.push(23 + 5 * wave);
      hourly.wind_speed_10m.push(9 + 6 * wave);
      hourly.precipitation_probability.push(rainy ? 65 : 10);
      hourly.weather_code.push(rainy ? 61 : 2);
      hourly.is_day.push(hour >= 6 && hour < 18 ? 1 : 0);
    }
  }
  const current = {
    time: hourly.time[8], temperature_2m: 23, relative_humidity_2m: 71,
    wind_speed_10m: 9, apparent_temperature: 24, weather_code: 2, is_day: 1
  };
  return { current: current, hourly: hourly, daily: daily };
}

let forecast = sampleForecast();

function temp(value) {
  if (!Number.isFinite(value)) return "—";
  if (fahrenheit) value = value * 1.8 + 32;
  return Math.round(value) + "°";
}

function reading(value, unit) {
  if (!Number.isFinite(value)) return "—";
  return value + unit;
}

function sky(code, daylight) {
  if (code === 0 && daylight) return ["☀", "Clear sky"];
  if (code === 0) return ["☾", "Clear night"];
  if (code === 1 || code === 2) return [daylight ? "⛅" : "☁", "Partly cloudy"];
  if (code === 3) return ["☁", "Overcast"];
  if (code === 45 || code === 48) return ["≋", "Fog"];
  if (code >= 95) return ["ϟ", "Thunderstorms"];
  if ([71, 73, 75, 77, 85, 86].includes(code)) return ["❄", "Snow"];
  if (code >= 51 && code <= 57) return ["☂", "Drizzle"];
  if (code >= 58 && code <= 82) return ["☂", "Rain"];
  return ["·", "Unavailable"];
}

function clockTime(time) {
  return time.slice(11, 16);
}

function dateLabel(time, longDate) {
  const date = new Date(time.slice(0, 10) + "T12:00:00Z");
  if (longDate) {
    return date.toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
  }
  return date.toLocaleDateString("en", { weekday: "short", timeZone: "UTC" });
}

function nearSunriseOrSunset(time, daily) {
  const day = daily.time.indexOf(time.slice(0, 10));
  if (day < 0) return false;
  // All three times are in the forecast city's local time.
  const hour = Date.parse(time + "Z");
  const sunrise = Date.parse(daily.sunrise[day] + "Z");
  const sunset = Date.parse(daily.sunset[day] + "Z");
  return Math.abs(hour - sunrise) <= 3600000 || Math.abs(hour - sunset) <= 3600000;
}

function scoreHour(hourly, index, activity) {
  const profile = profiles[activity];
  const rain = hourly.precipitation_probability[index];
  const wind = hourly.wind_speed_10m[index];
  const temperature = hourly.temperature_2m[index];
  let light = hourly.is_day[index];
  if (!Number.isFinite(rain) || !Number.isFinite(wind) ||
      !Number.isFinite(temperature) || !Number.isFinite(light)) return null;

  if (activity === "Photography") {
    light = light * 0.55;
    if (nearSunriseOrSunset(hourly.time[index], forecast.daily)) light = 1;
  }
  const rainPoints = profile.rain * (1 - rain / 100);
  const windPoints = profile.wind * Math.max(0, 1 - wind / 45);
  const difference = Math.abs(temperature - profile.ideal);
  const temperaturePoints = profile.heat * Math.max(0, 1 - difference / 18);
  return rainPoints + windPoints + temperaturePoints + profile.light * light;
}

function rankWindows(hourly, first) {
  const activity = el("activity").value;
  const duration = Number(el("duration").value);
  const limit = Math.min(first + 24, hourly.time.length - 1);
  const windows = [];

  for (let start = first; start + duration <= limit; start++) {
    let total = 0;
    let peakRain = 0;
    let peakWind = 0;
    let complete = true;
    for (let hour = start; hour < start + duration; hour++) {
      const points = scoreHour(hourly, hour, activity);
      if (points === null) {
        complete = false;
        break;
      }
      total += points;
      peakRain = Math.max(peakRain, hourly.precipitation_probability[hour]);
      peakWind = Math.max(peakWind, hourly.wind_speed_10m[hour]);
    }
    if (complete) {
      windows.push({ start: start, end: start + duration, score: Math.round(total / duration),
                     peakRain: peakRain, peakWind: peakWind });
    }
  }
  if (windows.length === 0) return [];
  windows.sort(function (a, b) { return b.score - a.score; });
  const best = windows[0];
  for (let i = 1; i < windows.length; i++) {
    const other = windows[i];
    if (other.end <= best.start || other.start >= best.end) return [best, other];
  }
  return [best];
}

function tile(label, code, value, detail, daylight) {
  const weather = sky(code, daylight);
  return '<div class="tile"><span>' + label + '</span>' +
    '<i role="img" aria-label="' + weather[1] + '" title="' + weather[1] + '">' + weather[0] + '</i>' +
    '<strong>' + value + '</strong><small>' + detail + '</small></div>';
}

function showCurrent() {
  const current = forecast.current;
  el("source").textContent = sample ? "SAMPLE FORECAST" : "CURRENT CONDITIONS";
  el("city").textContent = place.name;
  el("date").textContent = dateLabel(current.time, true) + " · " + clockTime(current.time) + " local";
  el("temp").textContent = temp(current.temperature_2m) + (fahrenheit ? "F" : "C");
  el("condition").textContent = sky(current.weather_code, current.is_day)[1];
  el("metrics").innerHTML =
    "<div>Feels like<b>" + temp(current.apparent_temperature) + "</b></div>" +
    "<div>Humidity<b>" + reading(current.relative_humidity_2m, "%") + "</b></div>" +
    "<div>Wind<b>" + reading(current.wind_speed_10m, " km/h") + "</b></div>";
}

function showPlanner(first) {
  const times = forecast.hourly.time;
  const windows = rankWindows(forecast.hourly, first);
  let html = "";
  for (let i = 0; i < windows.length; i++) {
    const slot = windows[i];
    const start = times[slot.start];
    const label = i === 0 ? "Best fit" : "Alternative";
    html += '<div class="window"><b>' + slot.score + '/100</b><strong>' +
      dateLabel(start) + ' ' + clockTime(start) + '–' + clockTime(times[slot.end]) +
      '</strong><small>' + label + ' · Rain up to ' + slot.peakRain +
      '% · Wind up to ' + Math.round(slot.peakWind) + ' km/h</small></div>';
  }
  if (windows.length === 0) html = "Insufficient hourly data for this duration.";
  el("windows").innerHTML = html;
  const profile = profiles[el("activity").value];
  el("method").textContent = "Each hour earns points for low rain chance (" + profile.rain +
    "%), light wind (" + profile.wind + "%), temperature near " + temp(profile.ideal) +
    (fahrenheit ? "F" : "C") + " (" + profile.heat + "%), and light (" + profile.light +
    "%). Photography favors times within an hour of sunrise or sunset. Scores are averaged over your duration. The two highest non-overlapping windows are shown in city time.";
}

function render() {
  showCurrent();
  const hourly = forecast.hourly;
  const daily = forecast.daily;
  let first = 0;
  while (first < hourly.time.length && hourly.time[first] < forecast.current.time) first++;
  let hours = "";
  for (let i = first; i < first + 24 && i < hourly.time.length; i++) {
    hours += tile(clockTime(hourly.time[i]), hourly.weather_code[i], temp(hourly.temperature_2m[i]),
                  reading(hourly.precipitation_probability[i], "% rain"), hourly.is_day[i]);
  }
  el("hours").innerHTML = hours;
  let days = "";
  for (let i = 0; i < daily.time.length; i++) {
    days += tile(dateLabel(daily.time[i]), daily.weather_code[i], temp(daily.temperature_2m_max[i]),
                 "Low " + temp(daily.temperature_2m_min[i]), 1);
  }
  el("days").innerHTML = days;
  showPlanner(first);
  el("unit").textContent = fahrenheit ? "°F / °C" : "°C / °F";
}

async function getData(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error("Request failed");
  return response.json();
}

async function load(city) {
  forecastRequest++;
  const request = forecastRequest;
  el("status").textContent = "Fetching forecast for " + city.name + "…";
  try {
    const url = "https://api.open-meteo.com/v1/forecast?latitude=" + city.latitude +
      "&longitude=" + city.longitude + "&timezone=auto&forecast_days=7" +
      "&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m" +
      "&hourly=temperature_2m,precipitation_probability,weather_code,wind_speed_10m,is_day" +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset";
    const data = await getData(url);
    // A later search may have finished before this request.
    if (request !== forecastRequest) return;
    if (!data.current || !data.current.time || !data.hourly || !data.hourly.time ||
        !data.hourly.time.length || !data.daily || !data.daily.time || !data.daily.time.length) {
      throw new Error("Missing forecast");
    }
    forecast = data;
    place = city;
    sample = false;
    render();
    el("status").textContent = "Forecast updated · Checks every 15 minutes";
  } catch (error) {
    if (request !== forecastRequest) return;
    const source = sample ? "sample data" : "the last forecast";
    el("status").textContent = "Weather unavailable for " + city.name + ". Showing " + source + " for " + place.name + ".";
  }
}

async function searchCities(event) {
  event.preventDefault();
  searchRequest++;
  const request = searchRequest;
  const results = el("results");
  results.textContent = "Searching…";
  try {
    const name = encodeURIComponent(el("query").value.trim());
    const data = await getData("https://geocoding-api.open-meteo.com/v1/search?name=" + name + "&count=5&language=en");
    if (request !== searchRequest) return;
    results.textContent = "";
    if (!data.results || data.results.length === 0) {
      results.textContent = "No matching cities.";
      return;
    }
    for (let i = 0; i < data.results.length; i++) {
      const city = data.results[i];
      const button = document.createElement("button");
      let label = city.name;
      if (city.admin1) label += ", " + city.admin1;
      if (city.country_code) label += ", " + city.country_code;
      button.textContent = label;
      button.onclick = function () {
        results.textContent = "";
        el("query").value = "";
        load(city);
      };
      results.appendChild(button);
    }
  } catch (error) {
    if (request === searchRequest) results.textContent = "City search unavailable. Try again.";
  }
}

el("search").onsubmit = searchCities;
el("query").oninput = function () {
  searchRequest++;
  el("results").textContent = "";
};
el("unit").onclick = function () {
  fahrenheit = !fahrenheit;
  render();
};
el("activity").onchange = render;
el("duration").onchange = render;
el("refresh").onclick = function () { load(place); };

render();
load(initial);
setInterval(function () {
  if (!document.hidden) load(place);
}, 15 * 60 * 1000);

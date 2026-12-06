const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const searchButton = document.getElementById("searchButton");
const statusMessage = document.getElementById("status");
const weatherContent = document.getElementById("weatherContent");
const currentCard = document.getElementById("currentCard");
const forecastContainer = document.getElementById("forecast");

// Convert Open-Meteo weather codes into a readable label and icon.
const weatherInfo = {
  0:  { label: "Clear sky", icon: "☀️" },
  1:  { label: "Mainly clear", icon: "🌤️" },
  2:  { label: "Partly cloudy", icon: "⛅" },
  3:  { label: "Overcast", icon: "☁️" },
  45: { label: "Fog", icon: "🌫️" },
  48: { label: "Depositing rime fog", icon: "🌫️" },
  51: { label: "Light drizzle", icon: "🌦️" },
  53: { label: "Moderate drizzle", icon: "🌦️" },
  55: { label: "Dense drizzle", icon: "🌧️" },
  61: { label: "Slight rain", icon: "🌧️" },
  63: { label: "Moderate rain", icon: "🌧️" },
  65: { label: "Heavy rain", icon: "🌧️" },
  71: { label: "Slight snow", icon: "🌨️" },
  73: { label: "Moderate snow", icon: "🌨️" },
  75: { label: "Heavy snow", icon: "❄️" },
  80: { label: "Rain showers", icon: "🌦️" },
  81: { label: "Moderate showers", icon: "🌧️" },
  82: { label: "Violent showers", icon: "⛈️" },
  95: { label: "Thunderstorm", icon: "⛈️" },
  96: { label: "Thunderstorm with hail", icon: "⛈️" },
  99: { label: "Thunderstorm with heavy hail", icon: "⛈️" }
};

function getWeatherInfo(code) {
  return weatherInfo[code] || { label: "Weather unavailable", icon: "🌡️" };
}

// Find the city's latitude and longitude using the geocoding API.
async function findCity(cityName) {
  const url =
    "https://geocoding-api.open-meteo.com/v1/search?count=1&name=" +
    encodeURIComponent(cityName);

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("The city search service is not responding.");
  }

  const data = await response.json();

  if (!data.results || data.results.length === 0) {
    throw new Error("City not found. Check the spelling and try again.");
  }

  const city = data.results[0];

  return {
    name: city.name,
    country: city.country || "",
    latitude: city.latitude,
    longitude: city.longitude
  };
}

// Get current conditions and five days of forecast data.
async function getWeather(latitude, longitude) {
  const url =
    "https://api.open-meteo.com/v1/forecast" +
    "?latitude=" + latitude +
    "&longitude=" + longitude +
    "&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min" +
    "&forecast_days=5&timezone=auto";

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Could not load weather data. Please try again.");
  }

  return await response.json();
}

function showCurrentWeather(city, weather) {
  const current = weather.current;
  const info = getWeatherInfo(current.weather_code);
  const today = new Date(current.time).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long"
  });

  // Use textContent for user-provided city text.
  currentCard.replaceChildren();

  const top = document.createElement("div");
  top.className = "current-top";

  const cityDetails = document.createElement("div");
  const cityTitle = document.createElement("h2");
  cityTitle.className = "city-name";
  cityTitle.textContent = city.name + ", " + city.country;

  const dateText = document.createElement("p");
  dateText.className = "current-date";
  dateText.textContent = today;

  cityDetails.append(cityTitle, dateText);

  const icon = document.createElement("div");
  icon.className = "weather-symbol";
  icon.textContent = info.icon;
  icon.setAttribute("aria-label", info.label);

  top.append(cityDetails, icon);

  const temperature = document.createElement("p");
  temperature.className = "temperature";
  temperature.textContent = Math.round(current.temperature_2m) + "°C";

  const condition = document.createElement("p");
  condition.className = "condition";
  condition.textContent = info.label;

  const details = document.createElement("div");
  details.className = "weather-details";

  details.append(
    createDetail("Feels like", Math.round(current.apparent_temperature) + "°C"),
    createDetail("Humidity", current.relative_humidity_2m + "%"),
    createDetail("Wind speed", current.wind_speed_10m + " km/h")
  );

  currentCard.append(top, temperature, condition, details);
}

function createDetail(label, value) {
  const detail = document.createElement("div");
  detail.className = "detail";

  const labelText = document.createElement("span");
  labelText.textContent = label;

  const valueText = document.createElement("strong");
  valueText.textContent = value;

  detail.append(labelText, valueText);
  return detail;
}

function showForecast(weather) {
  forecastContainer.replaceChildren();

  const daily = weather.daily;

  for (let index = 0; index < daily.time.length; index++) {
    const date = new Date(daily.time[index] + "T12:00:00");
    const dayName = date.toLocaleDateString("en-IN", {
      weekday: "short"
    });
    const info = getWeatherInfo(daily.weather_code[index]);

    const card = document.createElement("article");
    card.className = "forecast-card";

    const day = document.createElement("p");
    day.className = "forecast-day";
    day.textContent = dayName;

    const icon = document.createElement("div");
    icon.className = "forecast-icon";
    icon.textContent = info.icon;
    icon.setAttribute("aria-label", info.label);

    const condition = document.createElement("p");
    condition.className = "forecast-condition";
    condition.textContent = info.label;

    const temperatures = document.createElement("p");
    temperatures.className = "forecast-temps";
    temperatures.textContent =
      Math.round(daily.temperature_2m_max[index]) + "° ";
    const minimum = document.createElement("span");
    minimum.textContent =
      Math.round(daily.temperature_2m_min[index]) + "°";
    temperatures.append(minimum);

    card.append(day, icon, condition, temperatures);
    forecastContainer.append(card);
  }
}

async function searchWeather(cityName) {
  const cleanedName = cityName.trim();

  if (!cleanedName) {
    statusMessage.textContent = "Please enter a city name.";
    statusMessage.className = "status error";
    weatherContent.hidden = true;
    return;
  }

  searchButton.disabled = true;
  statusMessage.className = "status";
  statusMessage.textContent = "Loading weather...";
  weatherContent.hidden = true;

  try {
    const city = await findCity(cleanedName);
    const weather = await getWeather(city.latitude, city.longitude);

    showCurrentWeather(city, weather);
    showForecast(weather);

    weatherContent.hidden = false;
    statusMessage.textContent = "Weather updated successfully.";
    localStorage.setItem("lastCity", city.name);
  } catch (error) {
    statusMessage.textContent =
      error instanceof TypeError
        ? "Network problem. Check your internet connection and try again."
        : error.message;

    statusMessage.className = "status error";
    weatherContent.hidden = true;
  } finally {
    searchButton.disabled = false;
  }
}

searchForm.addEventListener("submit", function (event) {
  event.preventDefault();
  searchWeather(cityInput.value);
});

// Restore the previous city when the page opens.
const lastCity = localStorage.getItem("lastCity");
if (lastCity) {
  cityInput.value = lastCity;
  searchWeather(lastCity);
}
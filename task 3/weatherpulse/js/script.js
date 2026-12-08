const BASE = 'https://api.openweathermap.org';
let unit = 'metric';
let lastData = null;
let lastCoords = null;

const $ = id => document.getElementById(id);

function iconUrl(code) { return `https://openweathermap.org/img/wn/${code}@2x.png`; }
function fallbackIcon() { return 'https://openweathermap.org/img/wn/01d@2x.png'; }

async function getCityCoordinates(city) {
  const url = `${BASE}/geo/1.0/direct?q=${encodeURIComponent(city)}&limit=1&appid=${API_KEY}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Network error');
  const data = await res.json();
  if (!Array.isArray(data) || data.length === 0) throw new Error('City not found');
  return data[0];
}

async function getCurrentWeather(lat, lon) {
  const url = `${BASE}/data/2.5/weather?lat=${lat}&lon=${lon}&units=${unit}&appid=${API_KEY}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Weather request failed');
  return res.json();
}

async function getWeatherForecast(lat, lon) {
  const url = `${BASE}/data/2.5/forecast?lat=${lat}&lon=${lon}&units=${unit}&appid=${API_KEY}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Forecast request failed');
  return res.json();
}

async function fetchWeatherData(city) {
  showLoading();
  clearError();
  try {
    const coord = await getCityCoordinates(city);
    const { lat, lon } = coord;
    lastCoords = { lat, lon, city: coord.name, country: coord.country };
    const [current, forecast] = await Promise.all([getCurrentWeather(lat, lon), getWeatherForecast(lat, lon)]);
    lastData = { current, forecast, coord };
    displayCurrentWeather(current, coord);
    displayForecast(forecast);
    displayHourly(forecast);
    updateWeatherMetrics(current);
    updateWeatherBackground(current);
    updateInsights(current);
    saveRecent(coord.name);
    renderRecent();
  } catch (e) {
    showError(mapError(e));
  } finally {
    hideLoading();
  }
}

function mapError(e) {
  const m = e.message || '';
  if (m.includes('City not found')) return 'City not found. Please check the spelling.';
  if (m.includes('401')) return 'Invalid API key. Please verify your configuration.';
  if (m.includes('429')) return 'API rate limit exceeded. Try again later.';
  if (m.includes('Network') || m.includes('Failed to fetch')) return 'Unable to connect. Check your internet connection.';
  return 'Weather service is temporarily unavailable.';
}

function showLoading() {
  $('loading').hidden = false;
  $('searchBtn').disabled = true;
}
function hideLoading() {
  $('loading').hidden = true;
  $('searchBtn').disabled = false;
}
function showError(msg) {
  $('errorBox').textContent = msg;
}
function clearError() { $('errorBox').textContent = ''; }
function clearPreviousWeather() {
  $('weather').hidden = true;
}

function displayCurrentWeather(current, coord) {
  $('cityName').textContent = coord.name;
  $('countryName').textContent = coord.country;
  $('dateTime').textContent = new Date().toLocaleString();
  $('temperature').textContent = Math.round(current.main.temp);
  $('tempUnit').textContent = unit === 'metric' ? '°C' : '°F';
  $('condition').textContent = current.weather[0].description;
  $('tempMax').textContent = Math.round(current.main.temp_max) + (unit === 'metric' ? '°C' : '°F');
  $('tempMin').textContent = Math.round(current.main.temp_min) + (unit === 'metric' ? '°C' : '°F');
  $('feelsLike').textContent = Math.round(current.main.feels_like) + (unit === 'metric' ? '°C' : '°F');
  const img = $('weatherIcon');
  img.src = iconUrl(current.weather[0].icon);
  img.onerror = () => { img.src = fallbackIcon(); };
  img.alt = current.weather[0].description;
  $('weather').hidden = false;
}

function updateWeatherMetrics(current) {
  const metrics = [
    { label: 'Humidity', value: current.main.humidity + '%' },
    { label: 'Wind Speed', value: (unit === 'metric' ? Math.round(current.wind.speed * 3.6) : Math.round(current.wind.speed * 2.237)) + ' km/h' },
    { label: 'Pressure', value: current.main.pressure + ' hPa' },
    { label: 'Visibility', value: (current.visibility / 1000).toFixed(1) + ' km' },
    { label: 'Cloud Coverage', value: current.clouds.all + '%' },
    { label: 'Sunrise', value: new Date(current.sys.sunrise * 1000).toLocaleTimeString() },
    { label: 'Sunset', value: new Date(current.sys.sunset * 1000).toLocaleTimeString() },
  ];
  const container = $('metrics');
  container.innerHTML = '';
  metrics.forEach(m => {
    const div = document.createElement('div');
    div.className = 'card metric';
    div.innerHTML = `<div class="label">${m.label}</div><div class="value">${m.value}</div>`;
    container.appendChild(div);
  });
}

function updateInsights(current) {
  const items = [
    ['Feels like', Math.round(current.main.feels_like) + (unit === 'metric' ? '°C' : '°F')],
    ['Description', current.weather[0].description],
    ['Cloud coverage', current.clouds.all + '%'],
    ['Visibility', (current.visibility / 1000).toFixed(1) + ' km'],
    ['Sunrise', new Date(current.sys.sunrise * 1000).toLocaleTimeString()],
    ['Sunset', new Date(current.sys.sunset * 1000).toLocaleTimeString()],
  ];
  const container = $('insights');
  container.innerHTML = '';
  items.forEach(([k, v]) => {
    const div = document.createElement('div');
    div.className = 'insight';
    div.innerHTML = `<span>${k}</span><span>${v}</span>`;
    container.appendChild(div);
  });
}

function displayForecast(forecast) {
  const byDate = {};
  forecast.list.forEach(entry => {
    const d = new Date(entry.dt * 1000);
    const key = d.toLocaleDateString();
    if (!byDate[key]) byDate[key] = [];
    byDate[key].push({ entry, d });
  });
  const days = Object.keys(byDate).slice(0, 5);
  const grid = $('forecastGrid');
  grid.innerHTML = '';
  days.forEach(key => {
    const entries = byDate[key];
    const temps = entries.map(e => e.entry.main.temp);
    const max = Math.round(Math.max(...temps));
    const min = Math.round(Math.min(...temps));
    const noonEntry = entries.find(e => e.d.getHours() >= 12) || entries[0];
    const icon = noonEntry.entry.weather[0].icon;
    const cond = noonEntry.entry.weather[0].description;
    const card = document.createElement('div');
    card.className = 'card forecast-card';
    card.innerHTML = `
      <div class="day">${entries[0].d.toLocaleDateString('en-US', { weekday: 'short' })}</div>
      <div class="date">${entries[0].d.toLocaleDateString()}</div>
      <img src="${iconUrl(icon)}" alt="${cond}" onerror="this.src='${fallbackIcon()}'" />
      <div class="cond">${cond}</div>
      <div class="temps">${max}° / ${min}°</div>
    `;
    grid.appendChild(card);
  });
}

function updateWeatherBackground(current) {
  const code = current.weather[0].main.toLowerCase();
  const icon = current.weather[0].icon;
  const isNight = icon.endsWith('n');
  document.body.classList.remove('theme-sunny','theme-cloudy','theme-rainy','theme-snowy','theme-thunder','theme-night');
  let theme = 'theme-cloudy';
  if (isNight) theme = 'theme-night';
  else if (code.includes('thunder')) theme = 'theme-thunder';
  else if (code.includes('snow')) theme = 'theme-snowy';
  else if (code.includes('rain') || code.includes('drizzle')) theme = 'theme-rainy';
  else if (code.includes('clear')) theme = 'theme-sunny';
  else if (code.includes('cloud')) theme = 'theme-cloudy';
  document.body.classList.add(theme);
}

function convertTemperature() {
  unit = unit === 'metric' ? 'imperial' : 'metric';
  $('unitToggle').textContent = unit === 'metric' ? '°C' : '°F';
  if (lastCoords) fetchWeatherData(lastCoords.city);
}

function saveRecent(city) {
  let list = JSON.parse(localStorage.getItem('recent') || '[]');
  list = list.filter(c => c !== city);
  list.unshift(city);
  list = list.slice(0, 5);
  localStorage.setItem('recent', JSON.stringify(list));
}
function renderRecent() {
  const list = JSON.parse(localStorage.getItem('recent') || '[]');
  const container = $('recent');
  container.innerHTML = '';
  list.forEach(c => {
    const b = document.createElement('button');
    b.textContent = c;
    b.onclick = () => fetchWeatherData(c);
    container.appendChild(b);
  });
  if (list.length) {
    const clear = document.createElement('button');
    clear.textContent = 'Clear';
    clear.className = 'clear';
    clear.onclick = () => { localStorage.removeItem('recent'); renderRecent(); };
    container.appendChild(clear);
  }
}

function displayHourly(forecast) {
  const grid = $('hourlyGrid');
  grid.innerHTML = '';
  const next = forecast.list.slice(0, 8);
  next.forEach(e => {
    const d = new Date(e.dt * 1000);
    const card = document.createElement('div');
    card.className = 'card forecast-card';
    card.innerHTML = `
      <div class="day">${d.getHours()}:00</div>
      <img src="${iconUrl(e.weather[0].icon)}" alt="${e.weather[0].description}" onerror="this.src='${fallbackIcon()}'" />
      <div class="temps">${Math.round(e.main.temp)}°</div>
    `;
    grid.appendChild(card);
  });
}

$('geoBtn').addEventListener('click', () => {
  if (!navigator.geolocation) { showError('Geolocation not supported.'); return; }
  navigator.geolocation.getCurrentPosition(async pos => {
    const { latitude: lat, longitude: lon } = pos.coords;
    showLoading();
    try {
      const res = await fetch(`${BASE}/geo/1.0/reverse?lat=${lat}&lon=${lon}&limit=1&appid=${API_KEY}`);
      const data = await res.json();
      const city = data[0]?.name || 'Current Location';
      await fetchWeatherData(city);
    } catch (e) { showError('Unable to get location weather.'); } finally { hideLoading(); }
  }, () => showError('Location permission denied.'));
});

$('searchForm').addEventListener('submit', e => {
  e.preventDefault();
  const city = $('cityInput').value.trim();
  if (!city) { showError('Please enter a city name.'); return; }
  fetchWeatherData(city);
});
$('unitToggle').addEventListener('click', convertTemperature);
$('themeToggle').addEventListener('click', () => {
  document.documentElement.classList.toggle('light');
});

renderRecent();
fetchWeatherData('London');

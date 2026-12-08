# WeatherPulse

Real-time weather dashboard using OpenWeatherMap API.

## Features
- Search any city worldwide
- Current weather, metrics, 5-day forecast
- Dynamic backgrounds & icons
- Celsius/Fahrenheit toggle
- Recent searches (localStorage)
- Dark/light mode

## Tech Stack
HTML5, CSS3, Vanilla JS, Fetch API, OpenWeatherMap.

## API Key Setup
1. Register at https://openweathermap.org/api
2. Copy `js/config.example.js` to `js/config.js`
3. Set `API_KEY` to your key.
4. For deployment, set the key in `js/config.js` (client-side; publicly inspectable). A server-side proxy is required to truly hide it.

## Run Locally
Open `index.html` in a browser, or use any static server.

## Project Structure
See task spec.

## Deployment
Vercel/Netlify: deploy the `weatherpulse` folder as static site. Ensure `js/config.js` exists with a valid key.

## Note
Frontend API key is publicly inspectable in the browser. Not a secret.

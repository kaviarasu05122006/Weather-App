const apiKey = "8bdcbfab77c80060f460860f135f024d";
const apiUrl = "https://api.openweathermap.org/data/2.5/weather?units=metric&q=";
const forecastUrl = "https://api.openweathermap.org/data/2.5/forecast?units=metric&q=";

const loader = document.getElementById("loader");
const loaderText = document.getElementById("loaderText");

function showLoader(message = "Fetching latest forecast...") {
    loaderText.textContent = message;
    loader.classList.remove("hidden");
}

function hideLoader() {
    setTimeout(() => {
        loader.classList.add("hidden");
    }, 350);
}

function getWeatherIcon(id) {
    if (id >= 200 && id < 300) return "⛈️";
    if (id >= 300 && id < 400) return "🌦️";
    if (id >= 500 && id < 600) return "🌧️";
    if (id >= 600 && id < 700) return "❄️";
    if (id >= 700 && id < 800) return "🌫️";
    if (id === 800) return "☀️";
    if (id === 801) return "🌤️";
    if (id === 802) return "⛅";
    return "☁️";
}

function formatUnixTime(unixSeconds) {
    return new Date(unixSeconds * 1000).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
    });
}

async function searchWeather() {
    const cityName = document.getElementById("cityInput").value.trim();

    if (!cityName) {
        alert("Please enter a city name");
        return;
    }

    showLoader(`Loading weather for ${cityName}...`);
    document.getElementById("status").textContent = "Loading weather...";

    try {
        const [currentRes, forecastRes] = await Promise.all([
            fetch(apiUrl + encodeURIComponent(cityName) + `&appid=${apiKey}`),
            fetch(forecastUrl + encodeURIComponent(cityName) + `&appid=${apiKey}`)
        ]);

        if (!currentRes.ok) {
            if (currentRes.status === 404) throw new Error("City not found. Try another city.");
            if (currentRes.status === 401) throw new Error("Invalid API key.");
            throw new Error("Weather service unavailable");
        }

        const data = await currentRes.json();
        const forecastData = forecastRes.ok ? await forecastRes.json() : null;

        const weather = data.weather[0];
        const windKmh = Math.round(data.wind.speed * 3.6);

        // Update current weather
        document.getElementById("city").textContent = data.name;
        document.getElementById("date").textContent = new Date().toDateString();

        document.getElementById("temperature").textContent =
            Math.round(data.main.temp);

        document.getElementById("description").textContent =
            weather.description;

        document.getElementById("feels").textContent =
            Math.round(data.main.feels_like);

        document.getElementById("humidity").textContent =
            data.main.humidity + "%";

        document.getElementById("wind").textContent =
            windKmh + " km/h";

        document.getElementById("uv").textContent = "N/A";

        // Update weather illustration
        const id = weather.id;
        const art = document.getElementById("art");

        if (id === 800) {
            art.innerHTML = '<div class="sun"></div>';
        } else if (id === 801 || id === 802 || (id >= 300 && id < 600)) {
            art.innerHTML = '<div class="sun"></div><div class="cloud"></div>';
        } else {
            art.innerHTML = '<div class="cloud"></div>';
        }

        // Update highlights
        document.getElementById("feelHighlight").textContent =
            Math.round(data.main.feels_like) + "°";

        document.getElementById("humidityHighlight").textContent =
            data.main.humidity + "%";

        document.getElementById("windHighlight").textContent =
            windKmh + " km/h";

        document.getElementById("uvHighlight").textContent = "N/A";

        // Sunrise and sunset
        document.getElementById("sunrise").textContent =
            formatUnixTime(data.sys.sunrise);

        document.getElementById("sunset").textContent =
            formatUnixTime(data.sys.sunset);

        if (forecastData && forecastData.list) {
            // Today's forecast (next 5 intervals)
            let hourlyHTML = "";
            for (let i = 0; i < 5; i++) {
                const item = forecastData.list[i];
                if (!item) break;
                const icon = getWeatherIcon(item.weather[0].id);
                hourlyHTML += `
                    <div class="hour">
                        <small>${i === 0 ? "Now" : formatUnixTime(item.dt)}</small>
                        <div class="icon">${icon}</div>
                        <strong>${Math.round(item.main.temp)}°</strong>
                    </div>
                `;
            }
            document.getElementById("hourly").innerHTML = hourlyHTML;

            // Five day forecast (grouped by date)
            const days = {};
            forecastData.list.forEach(item => {
                const dateKey = item.dt_txt.split(" ")[0];
                if (!days[dateKey]) {
                    days[dateKey] = {
                        min: item.main.temp_min,
                        max: item.main.temp_max,
                        weather: item.weather[0]
                    };
                } else {
                    days[dateKey].min = Math.min(days[dateKey].min, item.main.temp_min);
                    days[dateKey].max = Math.max(days[dateKey].max, item.main.temp_max);
                    if (item.dt_txt.includes("12:00:00")) {
                        days[dateKey].weather = item.weather[0];
                    }
                }
            });

            let forecastHTML = "";
            Object.keys(days).slice(0, 5).forEach((date, index) => {
                const dayData = days[date];
                const dayLabel = index === 0
                    ? "Today"
                    : new Date(date + "T12:00:00").toLocaleDateString(
                        "en-US", { weekday: "short" }
                    );

                forecastHTML += `
                    <div class="forecast-row">
                        <strong>${dayLabel}</strong>
                        <span class="icon">${getWeatherIcon(dayData.weather.id)}</span>
                        <small>${dayData.weather.description}</small>
                        <strong>
                            ${Math.round(dayData.max)}°
                            / ${Math.round(dayData.min)}°
                        </strong>
                    </div>
                `;
            });
            document.getElementById("forecast").innerHTML = forecastHTML;
        }

        document.getElementById("status").textContent =
            "Weather updated successfully";

    } catch (error) {
        document.getElementById("status").textContent = error.message;
    } finally {
        hideLoader();
    }
}

// Press Enter to search
document.getElementById("cityInput").addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        searchWeather();
    }
});

// Load default city
searchWeather();

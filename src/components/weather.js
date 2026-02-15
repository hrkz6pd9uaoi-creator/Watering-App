/**
 * weather.js - Weather data fetching via Open-Meteo (free, no API key required)
 */

import { getSettings } from '../store.js';

const WEATHER_CACHE_KEY = 'wc_weather_cache';
const GEOCODE_CACHE_KEY = 'wc_geocode_cache';
const CACHE_DURATION_MS = 30 * 60 * 1000; // 30 minutes

function getCache(key) {
    try {
        const cached = localStorage.getItem(key);
        if (!cached) return null;
        const parsed = JSON.parse(cached);
        if (Date.now() - parsed.timestamp > CACHE_DURATION_MS) return null;
        return parsed.data;
    } catch {
        return null;
    }
}

function setCache(key, data) {
    localStorage.setItem(key, JSON.stringify({ data, timestamp: Date.now() }));
}

async function geocodeLocation(location) {
    // Check geocode cache
    const cached = getCache(GEOCODE_CACHE_KEY);
    if (cached && cached.query === location) return cached;

    try {
        const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(location)}&count=1&language=ja&format=json`;
        const res = await fetch(url);
        const data = await res.json();

        if (!data.results || data.results.length === 0) return null;

        const result = {
            query: location,
            lat: data.results[0].latitude,
            lon: data.results[0].longitude,
            name: data.results[0].name,
            country: data.results[0].country || '',
            admin1: data.results[0].admin1 || '',
        };

        setCache(GEOCODE_CACHE_KEY, result);
        return result;
    } catch (err) {
        console.error('Geocode error:', err);
        return null;
    }
}

export async function fetchWeather() {
    const settings = getSettings();
    if (!settings.location) return null;

    const cached = getCache(WEATHER_CACHE_KEY);
    if (cached) return cached;

    try {
        const geo = await geocodeLocation(settings.location);
        if (!geo) return null;

        const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${geo.lat}&longitude=${geo.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code&timezone=Asia%2FTokyo`;
        const res = await fetch(weatherUrl);
        const data = await res.json();

        if (!data.current) return null;

        const result = {
            temp: Math.round(data.current.temperature_2m),
            feelsLike: Math.round(data.current.apparent_temperature),
            humidity: data.current.relative_humidity_2m,
            weatherCode: data.current.weather_code,
            description: getWeatherDescription(data.current.weather_code),
            location: geo.name || settings.location,
        };

        setCache(WEATHER_CACHE_KEY, result);
        return result;
    } catch (err) {
        console.error('Weather fetch error:', err);
        return null;
    }
}

function getWeatherDescription(code) {
    const descriptions = {
        0: '快晴', 1: '晴れ', 2: 'くもり', 3: '曇り',
        45: '霧', 48: '霧', 51: '小雨', 53: '雨', 55: '大雨',
        56: '凍結小雨', 57: '凍結雨', 61: '小雨', 63: '雨', 65: '大雨',
        66: '凍結小雨', 67: '凍結雨', 71: '小雪', 73: '雪', 75: '大雪',
        77: 'あられ', 80: '小雨', 81: '雨', 82: '大雨',
        85: '小雪', 86: '大雪', 95: '雷雨', 96: '雷雨（雹）', 99: '雷雨（雹）',
    };
    return descriptions[code] || '不明';
}

export function getWeatherEmoji(weatherCode) {
    if (weatherCode === undefined || weatherCode === null) return '🌡️';
    if (weatherCode === 0) return '☀️';
    if (weatherCode <= 2) return '⛅';
    if (weatherCode === 3) return '☁️';
    if (weatherCode <= 48) return '🌫️';
    if (weatherCode <= 67) return '🌧️';
    if (weatherCode <= 77) return '🌨️';
    if (weatherCode <= 82) return '🌧️';
    if (weatherCode >= 95) return '⛈️';
    return '🌡️';
}

export function getWeatherAdvice(temp) {
    if (temp === null || temp === undefined) return null;

    if (temp >= 35) {
        return {
            type: 'hot',
            icon: '🥵',
            message: `現在${temp}℃ — 猛暑日です！植物が脱水しやすいので、朝晩の涼しい時間帯にたっぷり水をあげましょう。`,
        };
    }
    if (temp >= 30) {
        return {
            type: 'hot',
            icon: '☀️',
            message: `現在${temp}℃ — 高温のため水やりをこまめにチェックしましょう。土の乾き具合に注意。`,
        };
    }
    if (temp <= 5) {
        return {
            type: 'cold',
            icon: '🥶',
            message: `現在${temp}℃ — 低温です。水やりは控えめに。凍結に注意してください。`,
        };
    }
    if (temp <= 10) {
        return {
            type: 'cold',
            icon: '🧥',
            message: `現在${temp}℃ — 気温が低めです。水やりの頻度を減らしましょう。`,
        };
    }
    if (temp >= 20 && temp < 30) {
        return {
            type: 'good',
            icon: '🌿',
            message: `現在${temp}℃ — 植物にとって快適な気温です。通常の水やりでOK！`,
        };
    }

    return null;
}

export function renderWeatherWidget(weatherData) {
    const widget = document.getElementById('weather-widget');
    if (!widget) return;

    if (!weatherData) {
        const settings = getSettings();
        if (!settings.location) {
            widget.innerHTML = `<span class="weather-loading">⚙️ 設定で住所を入力してください</span>`;
        } else {
            widget.innerHTML = `<span class="weather-loading">天気データを取得できませんでした</span>`;
        }
        return;
    }

    const emoji = getWeatherEmoji(weatherData.weatherCode);
    widget.innerHTML = `
    <span class="weather-icon">${emoji}</span>
    <span class="weather-temp">${weatherData.temp}℃</span>
    <span class="weather-desc">${weatherData.description}</span>
    <span class="weather-location">${weatherData.location}</span>
  `;
}

export function renderWeatherAdvice(weatherData) {
    const banner = document.getElementById('weather-advice');
    if (!banner) return;

    if (!weatherData) {
        banner.classList.add('hidden');
        return;
    }

    const advice = getWeatherAdvice(weatherData.temp);
    if (!advice) {
        banner.classList.add('hidden');
        return;
    }

    banner.className = `weather-advice advice-${advice.type}`;
    banner.innerHTML = `<span>${advice.icon}</span><span>${advice.message}</span>`;
}

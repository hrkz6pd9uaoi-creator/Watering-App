/**
 * settings.js - Settings modal logic (Open-Meteo - no API key needed)
 */

import { getSettings, saveSettings } from '../store.js';

export function initSettings({ onSave }) {
    const btnSave = document.getElementById('btn-save-settings');

    btnSave.addEventListener('click', () => {
        const location = document.getElementById('settings-location').value.trim();

        saveSettings({ location });

        // Clear weather cache when settings change
        localStorage.removeItem('wc_weather_cache');
        localStorage.removeItem('wc_geocode_cache');

        document.getElementById('settings-modal').classList.add('hidden');

        onSave();
    });
}

export function openSettingsModal() {
    const settings = getSettings();
    document.getElementById('settings-location').value = settings.location || '';
    document.getElementById('settings-modal').classList.remove('hidden');
}

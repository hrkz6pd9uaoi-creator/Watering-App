/**
 * main.js - Application entry point
 */

import {
    getPlants,
    deletePlant,
    addWateringLog,
    getPlantById,
} from './store.js';
import { renderPlantCard } from './components/plantCard.js';
import { initPlantModal, openPlantModal } from './components/plantModal.js';
import { initHistoryModal, openHistoryModal } from './components/historyModal.js';
import { initSettings, openSettingsModal } from './components/settings.js';
import {
    fetchWeather,
    renderWeatherWidget,
    renderWeatherAdvice,
} from './components/weather.js';

// ===========================
// App Initialization
// ===========================

document.addEventListener('DOMContentLoaded', () => {
    initPlantModal({ onSave: refreshDashboard });
    initHistoryModal({ onHistoryChange: refreshDashboard });
    initSettings({ onSave: refreshWeather });
    initModalCloseHandlers();
    initEventListeners();
    refreshDashboard();
    refreshWeather();

    // Auto-refresh elapsed times every minute
    setInterval(() => {
        refreshDashboard();
    }, 60000);
});

// ===========================
// Dashboard Rendering
// ===========================

let currentWeatherData = null;

function refreshDashboard() {
    const grid = document.getElementById('plant-grid');
    const emptyState = document.getElementById('empty-state');
    const plants = getPlants();

    grid.innerHTML = '';

    if (plants.length === 0) {
        grid.classList.add('hidden');
        emptyState.classList.remove('hidden');
        return;
    }

    grid.classList.remove('hidden');
    emptyState.classList.add('hidden');

    const currentTemp = currentWeatherData ? currentWeatherData.temp : null;

    plants.forEach((plant) => {
        const card = renderPlantCard(plant, {
            onWater: handleWater,
            onEdit: handleEdit,
            onDelete: handleDelete,
            onHistory: handleHistory,
            currentTemp,
        });
        grid.appendChild(card);
    });
}

// ===========================
// Weather
// ===========================

async function refreshWeather() {
    try {
        const weatherData = await fetchWeather();
        currentWeatherData = weatherData;
        renderWeatherWidget(weatherData);
        renderWeatherAdvice(weatherData);
        // Re-render dashboard with new temperature data
        refreshDashboard();
    } catch {
        currentWeatherData = null;
        renderWeatherWidget(null);
        renderWeatherAdvice(null);
    }
}

// ===========================
// Event Handlers
// ===========================

function initEventListeners() {
    // Add plant button
    document.getElementById('btn-add-plant').addEventListener('click', () => {
        openPlantModal(null);
    });

    // Settings button
    document.getElementById('btn-settings').addEventListener('click', () => {
        openSettingsModal();
    });
}

function handleWater(plantId) {
    addWateringLog(plantId);
    const plant = getPlantById(plantId);
    showToast(`💧 ${plant.name} に水やりを記録しました`);
    refreshDashboard();
}

function handleEdit(plantId) {
    openPlantModal(plantId);
}

let pendingDeleteId = null;

function handleDelete(plantId) {
    const plant = getPlantById(plantId);
    if (!plant) return;

    pendingDeleteId = plantId;
    document.getElementById('confirm-message').textContent =
        `「${plant.name}」を削除しますか？水やり履歴もすべて削除されます。`;
    document.getElementById('confirm-modal').classList.remove('hidden');

    const btnConfirm = document.getElementById('btn-confirm-ok');
    // Replace the button to remove old listeners
    const newBtn = btnConfirm.cloneNode(true);
    btnConfirm.parentNode.replaceChild(newBtn, btnConfirm);
    newBtn.addEventListener('click', () => {
        if (pendingDeleteId) {
            deletePlant(pendingDeleteId);
            showToast('🗑️ 植物を削除しました');
            pendingDeleteId = null;
            document.getElementById('confirm-modal').classList.add('hidden');
            refreshDashboard();
        }
    });
}

function handleHistory(plantId) {
    openHistoryModal(plantId);
}

// ===========================
// Modal Close Handlers
// ===========================

function initModalCloseHandlers() {
    // Close buttons
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const modalId = btn.dataset.closeModal;
            document.getElementById(modalId).classList.add('hidden');
        });
    });

    // Click on overlay to close
    document.querySelectorAll('.modal-overlay').forEach((overlay) => {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                overlay.classList.add('hidden');
            }
        });
    });

    // ESC key to close
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal-overlay').forEach((overlay) => {
                overlay.classList.add('hidden');
            });
        }
    });
}

// ===========================
// Toast Notifications
// ===========================

function showToast(message) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast toast-success';
    toast.innerHTML = `<span class="toast-icon">✓</span><span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('toast-out');
        setTimeout(() => toast.remove(), 300);
    }, 2500);
}

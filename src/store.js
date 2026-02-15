/**
 * store.js - Data persistence layer using localStorage
 */

const STORAGE_KEYS = {
  PLANTS: 'wc_plants',
  WATERING_LOGS: 'wc_watering_logs',
  SETTINGS: 'wc_settings',
};

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

// ===========================
// Plants CRUD
// ===========================

export function getPlants() {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.PLANTS);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

function savePlants(plants) {
  localStorage.setItem(STORAGE_KEYS.PLANTS, JSON.stringify(plants));
}

export function addPlant({ name, type, purchaseDate, memo, imageUrl }) {
  const plants = getPlants();
  const plant = {
    id: generateId(),
    name,
    type: type || '',
    purchaseDate: purchaseDate || '',
    memo: memo || '',
    imageUrl: imageUrl || '',
    lastWatered: null,
    createdAt: new Date().toISOString(),
  };
  plants.push(plant);
  savePlants(plants);
  return plant;
}

export function updatePlant(id, updates) {
  const plants = getPlants();
  const index = plants.findIndex((p) => p.id === id);
  if (index === -1) return null;
  plants[index] = { ...plants[index], ...updates };
  savePlants(plants);
  return plants[index];
}

export function deletePlant(id) {
  const plants = getPlants().filter((p) => p.id !== id);
  savePlants(plants);
  // Also remove related watering logs
  const logs = getWateringLogs().filter((l) => l.plantId !== id);
  localStorage.setItem(STORAGE_KEYS.WATERING_LOGS, JSON.stringify(logs));
}

export function getPlantById(id) {
  return getPlants().find((p) => p.id === id) || null;
}

// ===========================
// Watering Logs
// ===========================

export function getWateringLogs(plantId) {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.WATERING_LOGS);
    const logs = data ? JSON.parse(data) : [];
    if (plantId) {
      return logs
        .filter((l) => l.plantId === plantId)
        .sort((a, b) => new Date(b.wateredAt) - new Date(a.wateredAt));
    }
    return logs;
  } catch {
    return [];
  }
}

export function addWateringLog(plantId) {
  const logs = getWateringLogs();
  const now = new Date().toISOString();
  const log = {
    id: generateId(),
    plantId,
    wateredAt: now,
  };
  logs.push(log);
  localStorage.setItem(STORAGE_KEYS.WATERING_LOGS, JSON.stringify(logs));

  // Update lastWatered on the plant
  updatePlant(plantId, { lastWatered: now });

  return log;
}

export function addWateringLogWithDate(plantId, dateString) {
  const logs = getWateringLogs();
  const wateredAt = new Date(dateString).toISOString();
  const log = {
    id: generateId(),
    plantId,
    wateredAt,
  };
  logs.push(log);
  localStorage.setItem(STORAGE_KEYS.WATERING_LOGS, JSON.stringify(logs));

  // Update lastWatered only if this date is more recent
  const plant = getPlantById(plantId);
  if (!plant.lastWatered || new Date(wateredAt) > new Date(plant.lastWatered)) {
    updatePlant(plantId, { lastWatered: wateredAt });
  }

  return log;
}

export function deleteWateringLog(logId, plantId) {
  const allLogs = getWateringLogs();
  const filtered = allLogs.filter((l) => l.id !== logId);
  localStorage.setItem(STORAGE_KEYS.WATERING_LOGS, JSON.stringify(filtered));

  // Recalculate lastWatered from remaining logs
  const plantLogs = filtered
    .filter((l) => l.plantId === plantId)
    .sort((a, b) => new Date(b.wateredAt) - new Date(a.wateredAt));

  const newLastWatered = plantLogs.length > 0 ? plantLogs[0].wateredAt : null;
  updatePlant(plantId, { lastWatered: newLastWatered });
}

// ===========================
// Settings
// ===========================

export function getSettings() {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    return data ? JSON.parse(data) : { location: '', apiKey: '' };
  } catch {
    return { location: '', apiKey: '' };
  }
}

export function saveSettings(settings) {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
}

// ===========================
// Utility
// ===========================

export function getDaysSinceWatered(lastWatered) {
  if (!lastWatered) return null;
  const now = new Date();
  const last = new Date(lastWatered);
  const diffMs = now - last;
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

// ===========================
// Smart Watering Intervals
// ===========================

/**
 * Base watering intervals (in days) per plant type.
 * { min: ideal minimum, max: before it gets urgent }
 */
const WATERING_INTERVALS = {
  '観葉植物': { min: 3, max: 7, label: '3〜7日ごと' },
  '多肉植物': { min: 10, max: 21, label: '10〜21日ごと' },
  'ハーブ': { min: 2, max: 5, label: '2〜5日ごと' },
  '花': { min: 2, max: 5, label: '2〜5日ごと' },
  '野菜': { min: 1, max: 3, label: '1〜3日ごと' },
  'その他': { min: 3, max: 7, label: '3〜7日ごと' },
  '': { min: 3, max: 7, label: '3〜7日ごと' }, // unset
};

/**
 * Adjust watering interval based on current temperature.
 * Hot weather = water more often (shorter interval).
 * Cold weather = water less often (longer interval).
 */
function getTemperatureMultiplier(temp) {
  if (temp === null || temp === undefined) return 1.0;
  if (temp >= 35) return 0.5;  // extremely hot: halve interval
  if (temp >= 30) return 0.7;  // hot: shorten by 30%
  if (temp >= 25) return 0.85; // warm: slight shortening
  if (temp <= 5) return 2.0;  // very cold: double interval
  if (temp <= 10) return 1.5;  // cold: extend by 50%
  if (temp <= 15) return 1.2;  // cool: slight extension
  return 1.0; // 16-24℃ normal
}

/**
 * Get smart watering status for a plant given its type and the current temp.
 * Returns { level, intervalMin, intervalMax, advice }
 */
export function getSmartWateringStatus(plantType, daysSinceWatered, currentTemp) {
  const base = WATERING_INTERVALS[plantType] || WATERING_INTERVALS[''];
  const multiplier = getTemperatureMultiplier(currentTemp);

  const adjustedMin = Math.max(1, Math.round(base.min * multiplier));
  const adjustedMax = Math.max(adjustedMin + 1, Math.round(base.max * multiplier));

  let level = 'unknown';
  let advice = '';

  if (daysSinceWatered === null) {
    level = 'unknown';
    advice = `推奨: ${adjustedMin}〜${adjustedMax}日ごと`;
  } else if (daysSinceWatered === 0) {
    level = 'good';
    advice = `次の水やり: ${adjustedMin}日後`;
  } else if (daysSinceWatered < adjustedMin) {
    level = 'good';
    const remaining = adjustedMin - daysSinceWatered;
    advice = `あと${remaining}日は大丈夫`;
  } else if (daysSinceWatered <= adjustedMax) {
    level = 'warn';
    advice = 'そろそろ水やりのタイミング';
  } else {
    level = 'danger';
    const overdue = daysSinceWatered - adjustedMax;
    advice = `${overdue}日超過！水やりしましょう`;
  }

  // Add temperature context
  if (currentTemp !== null && currentTemp !== undefined) {
    if (currentTemp >= 30) {
      advice += '（高温のため間隔短め）';
    } else if (currentTemp <= 10) {
      advice += '（低温のため間隔長め）';
    }
  }

  return {
    level,
    adjustedMin,
    adjustedMax,
    advice,
    baseLabel: base.label,
  };
}

// Keep the old function for backward compat but it now delegates
export function getStatusLevel(days) {
  if (days === null) return 'unknown';
  // fallback: use default intervals
  return getSmartWateringStatus('', days, null).level;
}

export function formatDate(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  return d.toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function formatDateTime(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  return d.toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

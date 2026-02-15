/**
 * plantCard.js - Plant card component with smart watering advice
 */

import { getDaysSinceWatered, getSmartWateringStatus } from '../store.js';

const DEFAULT_PLANT_IMAGE = 'default-plant.png';

export function renderPlantCard(plant, { onWater, onEdit, onDelete, onHistory, currentTemp }) {
  const days = getDaysSinceWatered(plant.lastWatered);
  const smart = getSmartWateringStatus(plant.type, days, currentTemp ?? null);

  const card = document.createElement('div');
  card.className = 'plant-card';
  card.dataset.plantId = plant.id;

  const imageUrl = plant.imageUrl || DEFAULT_PLANT_IMAGE;

  // Build the prominent elapsed days display
  let elapsedHtml = '';
  let statusClass = '';
  if (days === null) {
    elapsedHtml = `
      <div class="elapsed-display elapsed-unknown">
        <div class="elapsed-icon">💧</div>
        <div class="elapsed-text">未記録</div>
      </div>
    `;
    statusClass = 'card-status-unknown';
  } else if (days === 0) {
    elapsedHtml = `
      <div class="elapsed-display elapsed-good">
        <div class="elapsed-number">✓</div>
        <div class="elapsed-text">今日水やり済み</div>
      </div>
    `;
    statusClass = 'card-status-good';
  } else {
    const urgencyClass = smart.level === 'good' ? 'elapsed-good' : smart.level === 'warn' ? 'elapsed-warn' : 'elapsed-danger';
    elapsedHtml = `
      <div class="elapsed-display ${urgencyClass}">
        <div class="elapsed-number">${days}</div>
        <div class="elapsed-label">日経過</div>
      </div>
    `;
    statusClass = `card-status-${smart.level}`;
  }

  const typeEmojis = {
    '観葉植物': '🌿',
    '多肉植物': '🌵',
    'ハーブ': '🌿',
    '花': '🌸',
    '野菜': '🥬',
    'その他': '🪴',
  };

  const typeDisplay = plant.type
    ? `${typeEmojis[plant.type] || '🪴'} ${plant.type}`
    : '';

  card.innerHTML = `
    <div class="plant-card-visual">
      <img
        class="plant-card-image"
        src="${imageUrl}"
        alt="${plant.name}"
        onerror="this.src='${DEFAULT_PLANT_IMAGE}'"
      />
      <div class="plant-card-elapsed-overlay ${statusClass}">
        ${elapsedHtml}
      </div>
    </div>
    <div class="plant-card-body">
      <div class="plant-card-top">
        <div>
          <div class="plant-card-name">${escapeHtml(plant.name)}</div>
          ${typeDisplay ? `<div class="plant-card-type">${typeDisplay}</div>` : ''}
        </div>
        <div class="plant-card-actions">
          <button class="btn-icon btn-edit" title="編集" data-plant-id="${plant.id}">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </button>
          <button class="btn-icon btn-delete" title="削除" data-plant-id="${plant.id}">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
            </svg>
          </button>
        </div>
      </div>
      <div class="plant-card-advice">
        <span class="advice-dot advice-dot-${smart.level}"></span>
        <span class="advice-text">${smart.advice}</span>
      </div>
      <div class="plant-card-footer">
        <button class="btn-water" data-plant-id="${plant.id}">
          💧 水やり完了
        </button>
        <button class="btn-history" data-plant-id="${plant.id}">
          📋 水やり履歴を見る
        </button>
      </div>
    </div>
  `;

  // Event listeners
  card.querySelector('.btn-water').addEventListener('click', (e) => {
    e.stopPropagation();
    const btn = e.currentTarget;
    btn.classList.add('watering-animation');
    setTimeout(() => btn.classList.remove('watering-animation'), 600);
    onWater(plant.id);
  });

  card.querySelector('.btn-edit').addEventListener('click', (e) => {
    e.stopPropagation();
    onEdit(plant.id);
  });

  card.querySelector('.btn-delete').addEventListener('click', (e) => {
    e.stopPropagation();
    onDelete(plant.id);
  });

  card.querySelector('.btn-history').addEventListener('click', (e) => {
    e.stopPropagation();
    onHistory(plant.id);
  });

  return card;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

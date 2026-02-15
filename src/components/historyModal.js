/**
 * historyModal.js - Watering history display with delete + add past records
 */

import { getWateringLogs, getPlantById, formatDateTime, deleteWateringLog, addWateringLogWithDate } from '../store.js';

let currentHistoryPlantId = null;
let onHistoryChangeCallback = null;

export function initHistoryModal({ onHistoryChange }) {
  onHistoryChangeCallback = onHistoryChange;
}

export function openHistoryModal(plantId) {
  const plant = getPlantById(plantId);
  if (!plant) return;

  currentHistoryPlantId = plantId;

  const modal = document.getElementById('history-modal');
  const title = document.getElementById('history-modal-title');
  const content = document.getElementById('history-content');

  title.textContent = `${plant.name} の水やり履歴`;

  renderHistoryContent(plantId, content);

  modal.classList.remove('hidden');
}

function renderHistoryContent(plantId, container) {
  const logs = getWateringLogs(plantId);

  // Date input for adding past records
  const today = new Date().toISOString().split('T')[0];
  const addPastHtml = `
    <div class="history-add-past">
      <div class="history-add-past-label">📅 過去の水やりを追加</div>
      <div class="history-add-past-row">
        <input type="date" id="history-add-date" class="history-date-input" value="${today}" max="${today}" />
        <button class="btn-add-past" id="btn-add-past-record">追加</button>
      </div>
    </div>
  `;

  if (logs.length === 0) {
    container.innerHTML = `
      ${addPastHtml}
      <div class="history-empty">
        <div class="history-empty-icon">📋</div>
        <p>まだ水やり記録がありません</p>
        <p style="margin-top: 8px; font-size: 0.75rem; color: var(--color-text-muted);">「水やり完了」ボタンまたは上の日付入力から記録できます</p>
      </div>
    `;
  } else {
    container.innerHTML = `
      ${addPastHtml}
      <div class="history-list">
        ${logs
        .map(
          (log) => `
          <div class="history-item" data-log-id="${log.id}">
            <div class="history-dot"></div>
            <div class="history-info">
              <div class="history-date">${formatDateTime(log.wateredAt)}</div>
              <div class="history-time">${getRelativeTime(log.wateredAt)}</div>
            </div>
            <button class="btn-delete-log" data-log-id="${log.id}" title="この記録を削除">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
              </svg>
            </button>
          </div>
        `
        )
        .join('')}
      </div>
    `;
  }

  // Attach delete handlers
  container.querySelectorAll('.btn-delete-log').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const logId = btn.dataset.logId;
      handleDeleteLog(logId);
    });
  });

  // Attach add-past handler
  const btnAddPast = container.querySelector('#btn-add-past-record');
  if (btnAddPast) {
    btnAddPast.addEventListener('click', () => {
      const dateInput = container.querySelector('#history-add-date');
      if (dateInput && dateInput.value && currentHistoryPlantId) {
        addWateringLogWithDate(currentHistoryPlantId, dateInput.value + 'T12:00:00');
        renderHistoryContent(currentHistoryPlantId, container);
        if (onHistoryChangeCallback) onHistoryChangeCallback();
      }
    });
  }
}

function handleDeleteLog(logId) {
  if (!currentHistoryPlantId) return;

  deleteWateringLog(logId, currentHistoryPlantId);

  // Re-render the history list
  const content = document.getElementById('history-content');
  renderHistoryContent(currentHistoryPlantId, content);

  // Notify parent to refresh dashboard
  if (onHistoryChangeCallback) {
    onHistoryChangeCallback();
  }
}

function getRelativeTime(isoString) {
  const now = new Date();
  const then = new Date(isoString);
  const diffMs = now - then;
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 1) return 'たった今';
  if (diffMins < 60) return `${diffMins}分前`;
  if (diffHours < 24) return `${diffHours}時間前`;
  if (diffDays === 1) return '昨日';
  if (diffDays < 30) return `${diffDays}日前`;
  return `${Math.floor(diffDays / 30)}ヶ月前`;
}

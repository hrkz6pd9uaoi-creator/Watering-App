/**
 * plantModal.js - Plant add/edit modal logic
 */

import { addPlant, updatePlant, getPlantById } from '../store.js';

let currentImageData = '';

export function initPlantModal({ onSave }) {
    const modal = document.getElementById('plant-modal');
    const form = document.getElementById('plant-form');
    const imageInput = document.getElementById('plant-image-input');
    const imagePreview = document.getElementById('plant-image-preview');
    const imagePlaceholder = document.getElementById('image-upload-placeholder');

    // Image upload handler
    imageInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // Limit file size to 500KB after compression
        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                // Compress image
                const canvas = document.createElement('canvas');
                const maxSize = 400;
                let w = img.width;
                let h = img.height;

                if (w > h) {
                    if (w > maxSize) { h = h * maxSize / w; w = maxSize; }
                } else {
                    if (h > maxSize) { w = w * maxSize / h; h = maxSize; }
                }

                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, w, h);

                currentImageData = canvas.toDataURL('image/jpeg', 0.7);
                imagePreview.src = currentImageData;
                imagePreview.classList.remove('hidden');
                imagePlaceholder.classList.add('hidden');
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    });

    // Form submit
    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const id = document.getElementById('plant-id').value;
        const name = document.getElementById('plant-name').value.trim();
        const type = document.getElementById('plant-type').value;
        const purchaseDate = document.getElementById('plant-purchase-date').value;
        const memo = document.getElementById('plant-memo').value.trim();

        if (!name) return;

        const data = { name, type, purchaseDate, memo };
        if (currentImageData) {
            data.imageUrl = currentImageData;
        }

        if (id) {
            // Edit mode
            updatePlant(id, data);
        } else {
            // Add mode
            addPlant(data);
        }

        closeModal();
        onSave();
    });
}

export function openPlantModal(plantId) {
    const modal = document.getElementById('plant-modal');
    const title = document.getElementById('modal-title');
    const imagePreview = document.getElementById('plant-image-preview');
    const imagePlaceholder = document.getElementById('image-upload-placeholder');

    currentImageData = '';

    if (plantId) {
        // Edit mode
        const plant = getPlantById(plantId);
        if (!plant) return;

        title.textContent = '植物を編集';
        document.getElementById('plant-id').value = plant.id;
        document.getElementById('plant-name').value = plant.name;
        document.getElementById('plant-type').value = plant.type;
        document.getElementById('plant-purchase-date').value = plant.purchaseDate;
        document.getElementById('plant-memo').value = plant.memo;

        if (plant.imageUrl) {
            currentImageData = plant.imageUrl;
            imagePreview.src = plant.imageUrl;
            imagePreview.classList.remove('hidden');
            imagePlaceholder.classList.add('hidden');
        } else {
            imagePreview.classList.add('hidden');
            imagePlaceholder.classList.remove('hidden');
        }
    } else {
        // Add mode
        title.textContent = '植物を追加';
        document.getElementById('plant-id').value = '';
        document.getElementById('plant-name').value = '';
        document.getElementById('plant-type').value = '';
        document.getElementById('plant-purchase-date').value = '';
        document.getElementById('plant-memo').value = '';
        imagePreview.classList.add('hidden');
        imagePlaceholder.classList.remove('hidden');
    }

    // Reset file input
    document.getElementById('plant-image-input').value = '';

    modal.classList.remove('hidden');
}

function closeModal() {
    document.getElementById('plant-modal').classList.add('hidden');
}

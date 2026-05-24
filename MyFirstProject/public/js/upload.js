const fileInput = document.getElementById('fileInput');
const uploadButton = document.getElementById('uploadButton');
const uploadModal = document.getElementById('uploadModal');
const modalFolder = document.getElementById('modalFolder');
const modalDescription = document.getElementById('modalDescription');
const modalUpload = document.getElementById('modalUpload');
const modalCancel = document.getElementById('modalCancel');
const modalClose = document.getElementById('modalClose');
const filePreviewModal = document.getElementById('filePreviewModal');
const previewModalClose = document.getElementById('previewModalClose');
const previewMedia = document.getElementById('previewMedia');
const previewFolder = document.getElementById('previewFolder');
const previewType = document.getElementById('previewType');
const previewUploaded = document.getElementById('previewUploaded');
const previewSize = document.getElementById('previewSize');
const previewDescription = document.getElementById('previewDescription');
const previewDetailsPanel = document.getElementById('previewDetailsPanel');
const previewName = document.getElementById('previewName');
const previewCopyButton = document.getElementById('previewCopyButton');
const previewDownloadButton = document.getElementById('previewDownloadButton');
const previewMoveActionButton = document.getElementById('previewMoveActionButton');
const previewMoveFolder = document.getElementById('previewMoveFolder');
const previewMoveConfirm = document.getElementById('previewMoveConfirm');
const previewMovePanel = document.getElementById('previewMovePanel');
const previewDeleteButton = document.getElementById('previewDeleteButton');
const previewMoreInfoButton = document.getElementById('previewMoreInfoButton');
const bulkActions = document.getElementById('bulkActions');
const bulkCount = document.getElementById('bulkCount');
const bulkMoveButton = document.getElementById('bulkMoveButton');
const bulkDeleteButton = document.getElementById('bulkDeleteButton');
const bulkClearButton = document.getElementById('bulkClearButton');
const bulkMovePanel = document.getElementById('bulkMovePanel');
const bulkMoveFolder = document.getElementById('bulkMoveFolder');
const bulkMoveConfirm = document.getElementById('bulkMoveConfirm');

let pendingFiles = [];
const selectedFiles = new Set();
let currentPreviewFile = null;

function getAvailableFolders() {
  const folders = new Set();
  const folderChips = document.querySelectorAll('.folder-list .folder-chip');

  folderChips.forEach(chip => {
    const folderLink = chip.querySelector('.folder-chip-link');
    if (!folderLink) return;

    const folderName = folderLink.querySelector('span')?.textContent?.trim();
    if (!folderName || folderName === 'All') return;
    folders.add(folderName);
  });

  if (window.availableFolders) {
    window.availableFolders.forEach(folder => {
      if (!folder || folder === 'All') return;
      folders.add(folder);
    });
  }

  return Array.from(folders).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
}

function createFolderOptions(selectElement) {
  if (!selectElement) return;
  selectElement.innerHTML = '';
  const currentFolders = getAvailableFolders();

  currentFolders.forEach(folder => {
    const option = document.createElement('option');
    option.value = folder;
    option.textContent = folder;
    selectElement.appendChild(option);
  });

  if (selectElement.options.length === 0) {
    const unsortedOption = document.createElement('option');
    unsortedOption.value = 'Unsorted';
    unsortedOption.textContent = 'Unsorted';
    selectElement.appendChild(unsortedOption);
  }
}

function initializeFolderDropdown() {
  createFolderOptions(modalFolder);
  modalFolder.value = modalFolder.options[0]?.value || 'Unsorted';
}

function initializeBulkFolderDropdown() {
  createFolderOptions(bulkMoveFolder);
}

function syncFolderOrder() {
  const folderList = document.querySelector('.folder-list');
  if (!folderList) return;

  const orderedFolders = Array.from(folderList.querySelectorAll('.folder-chip[data-folder]'))
    .map(chip => chip.dataset.folder)
    .filter(Boolean);

  if (orderedFolders.length === 0) return;

  fetch('/folders/order', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ order: orderedFolders })
  });
}

function initializeFolderReorder() {
  const folderList = document.querySelector('.folder-list');
  if (!folderList) return;

  let draggedItem = null;

  const folderItems = folderList.querySelectorAll('.folder-chip[data-folder]');
  folderItems.forEach(item => {
    item.setAttribute('draggable', 'true');

    item.addEventListener('dragstart', event => {
      draggedItem = item;
      item.classList.add('dragging');
      event.dataTransfer.effectAllowed = 'move';
    });

    item.addEventListener('dragend', () => {
      if (draggedItem) {
        draggedItem.classList.remove('dragging');
        draggedItem = null;
      }
    });
  });

  folderList.addEventListener('dragover', event => {
    event.preventDefault();
    const target = event.target.closest('.folder-chip[data-folder]');
    if (!target || target === draggedItem) return;

    const bounding = target.getBoundingClientRect();
    const offset = event.clientY - bounding.top;
    const insertBefore = offset < bounding.height / 2;

    if (insertBefore) {
      folderList.insertBefore(draggedItem, target);
    } else {
      folderList.insertBefore(draggedItem, target.nextSibling);
    }
  });

  folderList.addEventListener('drop', event => {
    event.preventDefault();
    if (!draggedItem) return;
    draggedItem.classList.remove('dragging');
    syncFolderOrder();
  });
}

function showUploadModal(files) {
  pendingFiles = files;
  modalDescription.value = '';
  initializeFolderDropdown();
  uploadModal.classList.add('active');
}

function hideUploadModal() {
  uploadModal.classList.remove('active');
  pendingFiles = [];
  modalDescription.value = '';
}

async function uploadFilesWithDetails() {
  const folder = modalFolder.value.trim() || 'Unsorted';
  const description = modalDescription.value.trim();

  const formData = new FormData();
  pendingFiles.forEach(file => formData.append('file', file));
  formData.append('folder', folder);
  formData.append('description', description);

  hideUploadModal();

  const response = await fetch('/upload', {
    method: 'POST',
    body: formData
  });

  if (response.ok) {
    window.location.reload();
  } else {
    alert('Unable to upload files. Please try again.');
  }
}

function toggleFileSelection(card) {
  const fileId = card.dataset.fileId;
  const isSelected = selectedFiles.has(fileId);

  if (isSelected) {
    selectedFiles.delete(fileId);
    card.classList.remove('selected');
  } else {
    selectedFiles.add(fileId);
    card.classList.add('selected');
  }

  updateBulkActions();
}

function updateBulkActions() {
  if (selectedFiles.size > 0) {
    bulkActions.classList.remove('hidden');
    bulkCount.textContent = `${selectedFiles.size} selected`;
    initializeBulkFolderDropdown();
  } else {
    bulkActions.classList.add('hidden');
    bulkMovePanel.classList.add('hidden');
  }
}

function closePreviewModal() {
  filePreviewModal.classList.remove('active');
  currentPreviewFile = null;
  previewMedia.innerHTML = '';
  if (previewDetailsPanel) previewDetailsPanel.classList.add('hidden');
}

function initializePreviewMoveDropdown() {
  if (!previewMoveFolder) return;
  createFolderOptions(previewMoveFolder);
}

function openPreviewModal(card) {
  currentPreviewFile = {
    id: card.dataset.fileId,
    name: card.dataset.fileName,
    folder: card.dataset.fileFolder,
    type: card.dataset.fileType,
    size: card.dataset.fileSize,
    description: card.dataset.fileDescription,
    uploaded: card.dataset.fileUploaded
  };

  previewFolder.textContent = currentPreviewFile.folder;
  previewType.textContent = currentPreviewFile.type;
  previewUploaded.textContent = currentPreviewFile.uploaded;
  previewSize.textContent = `${Math.round(currentPreviewFile.size / 1024)} KB`;
  previewDescription.textContent = currentPreviewFile.description || 'No description provided';
  previewName.textContent = currentPreviewFile.name;
  previewDownloadButton.href = `/files/${currentPreviewFile.id}/download`;
  if (previewDetailsPanel) previewDetailsPanel.classList.add('hidden');

  initializePreviewMoveDropdown();
  if (previewMoveFolder) {
    previewMoveFolder.value = currentPreviewFile.folder || previewMoveFolder.options[0]?.value;
  }

  previewMedia.innerHTML = '';

  if (currentPreviewFile.type.startsWith('image/')) {
    const img = document.createElement('img');
    img.src = `/files/${currentPreviewFile.id}/preview`;
    img.alt = currentPreviewFile.name;
    previewMedia.appendChild(img);
  } else if (currentPreviewFile.type.startsWith('video/')) {
    const video = document.createElement('video');
    video.src = `/files/${currentPreviewFile.id}/preview`;
    video.controls = true;
    video.autoplay = true;
    video.muted = true;
    previewMedia.appendChild(video);
  } else {
    const container = document.createElement('div');
    container.className = 'preview-file-fallback';
    container.innerHTML = `<div class="preview-file-icon">${currentPreviewFile.type.split('/')[0].toUpperCase()}</div><p>Preview unavailable for this file type.</p>`;
    previewMedia.appendChild(container);
  }

  filePreviewModal.classList.add('active');
}

async function deletePreviewFile() {
  if (!currentPreviewFile) return;

  const response = await fetch(`/files/${currentPreviewFile.id}/delete`, {
    method: 'POST'
  });

  if (response.ok) {
    window.location.reload();
  } else {
    alert('Unable to delete file.');
  }
}

async function copyPreviewFile() {
  if (!currentPreviewFile) return;

  const response = await fetch(`/files/${currentPreviewFile.id}/copy`, {
    method: 'POST'
  });

  if (response.ok) {
    window.location.reload();
  } else {
    alert('Unable to copy file.');
  }
}

async function movePreviewFile() {
  if (!currentPreviewFile || !previewMoveFolder) return;
  const folder = previewMoveFolder.value;
  if (!folder) {
    alert('Please choose a folder to move the file to.');
    return;
  }

  const response = await fetch(`/files/${currentPreviewFile.id}/move`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ folder })
  });

  if (response.ok) {
    window.location.reload();
  } else {
    alert('Unable to move file.');
  }
}

async function deleteSelectedFiles() {
  if (selectedFiles.size === 0) return;

  const ids = Array.from(selectedFiles);
  const response = await fetch('/files/bulk-delete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids })
  });

  if (response.ok) {
    window.location.reload();
  } else {
    alert('Unable to delete selected files.');
  }
}

function showBulkMovePanel() {
  bulkMovePanel.classList.toggle('hidden');
}

async function moveSelectedFiles() {
  if (selectedFiles.size === 0) return;

  const folder = bulkMoveFolder.value;
  if (!folder) {
    alert('Choose a folder first.');
    return;
  }

  const ids = Array.from(selectedFiles);
  const response = await fetch('/files/bulk-move', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids, folder })
  });

  if (response.ok) {
    window.location.reload();
  } else {
    alert('Unable to move selected files.');
  }
}

function clearSelection() {
  selectedFiles.clear();
  document.querySelectorAll('.file-card.selected').forEach(card => card.classList.remove('selected'));
  updateBulkActions();
}

function initializeFileCards() {
  document.querySelectorAll('.file-card').forEach(card => {
    const selectToggle = card.querySelector('.select-toggle');
    const thumbnail = card.querySelector('.file-thumbnail');

    if (selectToggle) {
      selectToggle.addEventListener('click', event => {
        event.stopPropagation();
        toggleFileSelection(card);
      });
    }

    if (thumbnail) {
      thumbnail.addEventListener('click', event => {
        openPreviewModal(card);
      });
    }
  });
}

function deleteFolder(folder) {
  if (!folder || folder === 'Unsorted') return;
  if (!confirm(`Delete folder "${folder}"? Files in this folder will move to Unsorted.`)) {
    return;
  }

  fetch('/folders/delete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ folder })
  })
    .then(response => {
      if (response.ok) {
        window.location.reload();
      } else {
        alert('Unable to remove folder.');
      }
    })
    .catch(() => alert('Unable to remove folder.'));
}

function attachFolderRemoveButtons() {
  document.querySelectorAll('.folder-remove').forEach(button => {
    button.addEventListener('click', event => {
      event.stopPropagation();
      const folder = button.dataset.folder;
      deleteFolder(folder);
    });
  });
}

if (uploadButton && fileInput) {
  uploadButton.addEventListener('click', event => {
    event.preventDefault();
    fileInput.click();
  });

  fileInput.addEventListener('change', () => {
    if (fileInput.files.length > 0) {
      showUploadModal(Array.from(fileInput.files));
    }
  });
}

if (modalUpload) {
  modalUpload.addEventListener('click', uploadFilesWithDetails);
}

if (modalCancel) {
  modalCancel.addEventListener('click', hideUploadModal);
}

if (modalClose) {
  modalClose.addEventListener('click', hideUploadModal);
}

if (uploadModal) {
  uploadModal.addEventListener('click', event => {
    if (event.target === uploadModal) {
      hideUploadModal();
    }
  });
}

if (filePreviewModal) {
  previewModalClose.addEventListener('click', closePreviewModal);
  filePreviewModal.addEventListener('click', event => {
    if (event.target === filePreviewModal) {
      closePreviewModal();
    }
  });
}

if (previewDeleteButton) {
  previewDeleteButton.addEventListener('click', deletePreviewFile);
}

if (previewCopyButton) {
  previewCopyButton.addEventListener('click', copyPreviewFile);
}


if (previewMoveActionButton) {
  previewMoveActionButton.addEventListener('click', () => {
    if (!previewMovePanel) return;
    previewMovePanel.classList.toggle('hidden');
  });
}

if (previewMoveConfirm) {
  previewMoveConfirm.addEventListener('click', movePreviewFile);
}

if (previewMoreInfoButton) {
  previewMoreInfoButton.addEventListener('click', () => {
    if (!previewDetailsPanel) return;
    previewDetailsPanel.classList.toggle('hidden');
  });
}

if (bulkDeleteButton) {
  bulkDeleteButton.addEventListener('click', deleteSelectedFiles);
}

if (bulkMoveButton) {
  bulkMoveButton.addEventListener('click', showBulkMovePanel);
}

if (bulkMoveConfirm) {
  bulkMoveConfirm.addEventListener('click', moveSelectedFiles);
}

if (bulkClearButton) {
  bulkClearButton.addEventListener('click', clearSelection);
}

if (fileInput) {
  const activate = () => document.body.classList.add('drag-active');
  const deactivate = () => document.body.classList.remove('drag-active');

  document.addEventListener('dragover', event => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    activate();
  });

  document.addEventListener('dragleave', event => {
    if (event.target === document.body || event.relatedTarget === null) {
      deactivate();
    }
  });

  document.addEventListener('drop', event => {
    event.preventDefault();
    deactivate();
    const files = Array.from(event.dataTransfer.files).filter(file => file.size > 0);
    if (files.length === 0) return;
    showUploadModal(files);
  });
}

initializeFileCards();
attachFolderRemoveButtons();
initializeFolderReorder();


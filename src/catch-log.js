import { readCatches, saveCatch } from './catch-storage.js';

const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const weight = new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function measurements(record) {
 return `${record.lengthCm} cm · ${weight.format(record.weightKg)} kg`;
}

function catchDetails(record) {
 return `${record.location} · ${dateTime.format(new Date(record.landedAt))}`;
}

export function connectCatchLog(beforeOpen) {
 const openButton = document.querySelector('#catch-log-open');
 const dialog = document.querySelector('#catch-log');
 const entries = document.querySelector('#catch-log-entries');
 const logStatus = document.querySelector('#catch-log-status');
 const size = document.querySelector('#catch-size');
 const details = document.querySelector('#catch-details');
 const saveStatus = document.querySelector('#catch-save-status');
 let lastSave, opening = 0;

 function recordCatch(record) {
  size.textContent = measurements(record);
  details.textContent = catchDetails(record);
  saveStatus.textContent = 'Saving catch…';
  const saving = saveCatch(record).then(
   () => { if (lastSave === saving) saveStatus.textContent = 'Saved to catch log.'; },
   () => { if (lastSave === saving) saveStatus.textContent = 'Catch could not be saved.'; },
  );
  lastSave = saving;
 }

 openButton.onclick = async () => {
  beforeOpen();
  dialog.showModal();
  entries.replaceChildren();
  logStatus.textContent = 'Loading catches…';
  const view = ++opening;
  try {
   await lastSave;
   const records = await readCatches();
   if (view !== opening || !dialog.open) return;
   logStatus.textContent = records.length ? '' : 'No catches yet.';
   for (const record of records) {
    const row = document.createElement('li');
    const species = document.createElement('strong');
    const size = document.createElement('span');
    const details = document.createElement('small');
    species.textContent = record.species;
    size.textContent = measurements(record);
    details.textContent = catchDetails(record);
    row.append(species, size, details);
    entries.append(row);
   }
  } catch {
   if (view === opening && dialog.open) logStatus.textContent = 'Catch log could not be loaded.';
  }
 };

 // Let the dialog handle Escape and keyboard navigation before gameplay shortcuts.
 dialog.addEventListener('keydown', event => event.stopPropagation());

 return { get isOpen() { return dialog.open; }, recordCatch };
}

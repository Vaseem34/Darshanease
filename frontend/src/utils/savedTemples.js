const STORAGE_KEY = 'darshanease_saved_temples';

export const getSavedTempleIds = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const isTempleSaved = (templeId) => {
  return getSavedTempleIds().includes(templeId);
};

export const toggleSavedTemple = (templeId) => {
  const current = getSavedTempleIds();
  const exists = current.includes(templeId);
  const updated = exists ? current.filter((id) => id !== templeId) : [...current, templeId];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  window.dispatchEvent(new CustomEvent('darshanease:saved-change', { detail: updated }));
  return !exists;
};

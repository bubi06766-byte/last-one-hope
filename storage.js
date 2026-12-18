const STORAGE_KEY = "personal_os_v2";

function createDefaultData() {
  return {
    theme: "system",
    dumps: [],
    brain: [],
    projects: [],
    days: {}
  };
}

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultData();
    const parsed = JSON.parse(raw);
    return { ...createDefaultData(), ...parsed };
  } catch {
    return createDefaultData();
  }
}

function saveData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage quota full or blocked
  }
}

function resetData() {
  const fresh = createDefaultData();
  saveData(fresh);
  return fresh;
}

function exportDataJSON(data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `personal-os-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
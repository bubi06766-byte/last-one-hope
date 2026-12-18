const titles = {
  dashboard: "Dashboard",
  tracker: "Day Tracker",
  dump: "Dump",
  brain: "Brain",
  projects: "Projects",
  settings: "Settings"
};

let data = loadData();
let calCursor = new Date();
let selectedDay = toKey(new Date());
let toastTimer = null;

function toKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function esc(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 1800);
}

/* ---------- Theme (Auto / Light / Dark) ---------- */
function applyTheme(theme) {
  data.theme = theme;
  document.documentElement.setAttribute("data-theme", theme);
  document.querySelectorAll("#theme-controls button").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.theme === theme);
  });
  saveData(data);
}

// Keep status bar / browser theme in sync when system mode changes
const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
darkQuery.addEventListener("change", () => {
  if (data.theme === "system") {
    document.documentElement.setAttribute("data-theme", "system");
  }
});

/* ---------- Navigation ---------- */
function showView(view) {
  document.querySelectorAll(".view").forEach((el) => el.classList.remove("active"));
  document.getElementById(`view-${view}`).classList.add("active");

  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === view);
  });

  document.getElementById("title").textContent = titles[view] || "Personal OS";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ---------- Renderers ---------- */
function renderDashboard() {
  document.getElementById("count-dump").textContent = data.dumps.length;
  document.getElementById("count-brain").textContent = data.brain.length;
  document.getElementById("count-projects").textContent = data.projects.filter((p) => p.status === "Active").length;
  document.getElementById("count-days").textContent = Object.values(data.days).filter((list) => list.length > 0).length;

  const box = document.getElementById("recent-dump");
  const recent = data.dumps.slice(0, 3);
  box.innerHTML = recent.length
    ? recent.map((d) => `<div class="item"><div class="item-body">${esc(d.text)}<small>${esc(d.time)}</small></div></div>`).join("")
    : `<div class="empty">Nothing dumped yet. Tap + Quick Dump to start.</div>`;
}

function renderCalendar() {
  const year = calCursor.getFullYear();
  const month = calCursor.getMonth();
  const firstOffset = (new Date(year, month, 1).getDay() + 6) % 7;
  const totalDays = new Date(year, month + 1, 0).getDate();
  const todayKey = toKey(new Date());

  document.getElementById("cal-month").textContent =
    new Date(year, month, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });

  let html = "";
  for (let i = 0; i < firstOffset; i += 1) {
    html += `<span class="day-btn empty"></span>`;
  }

  for (let day = 1; day <= totalDays; day += 1) {
    const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const classes = ["day-btn"];
    if (key === todayKey) classes.push("today");
    if (key === selectedDay) classes.push("selected");
    if ((data.days[key] || []).length > 0) classes.push("has-logs");
    html += `<button type="button" class="${classes.join(" ")}" data-day="${key}">${day}</button>`;
  }

  const grid = document.getElementById("cal-grid");
  grid.innerHTML = html;
  grid.querySelectorAll("[data-day]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedDay = btn.dataset.day;
      renderCalendar();
      renderDayLogs();
    });
  });
}

function renderDayLogs() {
  const logs = data.days[selectedDay] || [];
  document.getElementById("selected-day").textContent = selectedDay === toKey(new Date()) ? "Today" : selectedDay;
  document.getElementById("day-count").textContent = String(logs.length);

  const list = document.getElementById("day-list");
  list.innerHTML = logs.length
    ? logs.map((item) => `
        <div class="item">
          <div class="item-body">${esc(item.text)}<small>${esc(item.time)}</small></div>
          <button type="button" class="del" data-del-day="${item.id}" aria-label="Delete">✕</button>
        </div>
      `).join("")
    : `<div class="empty">No entries for this day.</div>`;

  list.querySelectorAll("[data-del-day]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.delDay);
      data.days[selectedDay] = (data.days[selectedDay] || []).filter((x) => x.id !== id);
      saveData(data);
      renderCalendar();
      renderDayLogs();
      renderDashboard();
    });
  });
}

function renderDumps() {
  const list = document.getElementById("dump-list");
  list.innerHTML = data.dumps.length
    ? data.dumps.map((d) => `
        <div class="item">
          <div class="item-body">${esc(d.text)}<small>${esc(d.time)}</small></div>
          <button type="button" class="del" data-del-dump="${d.id}" aria-label="Delete">✕</button>
        </div>
      `).join("")
    : `<div class="empty">Your dump is empty.</div>`;

  list.querySelectorAll("[data-del-dump]").forEach((btn) => {
    btn.addEventListener("click", () => {
      data.dumps = data.dumps.filter((x) => x.id !== Number(btn.dataset.delDump));
      saveData(data);
      renderDumps();
      renderDashboard();
    });
  });
}

function renderBrain() {
  const query = (document.getElementById("brain-search").value || "").trim().toLowerCase();
  const filtered = query
    ? data.brain.filter((n) =>
        n.title.toLowerCase().includes(query) ||
        n.body.toLowerCase().includes(query) ||
        n.tag.toLowerCase().includes(query)
      )
    : data.brain;

  const list = document.getElementById("brain-list");
  list.innerHTML = filtered.length
    ? filtered.map((n) => `
        <div class="item">
          <div class="item-body">
            <strong>${esc(n.title)}</strong> <span class="badge">${esc(n.tag)}</span>
            <div style="margin-top:4px;">${esc(n.body)}</div>
          </div>
          <button type="button" class="del" data-del-brain="${n.id}" aria-label="Delete">✕</button>
        </div>
      `).join("")
    : `<div class="empty">${query ? "No matching notes." : "No brain notes yet."}</div>`;

  list.querySelectorAll("[data-del-brain]").forEach((btn) => {
    btn.addEventListener("click", () => {
      data.brain = data.brain.filter((x) => x.id !== Number(btn.dataset.delBrain));
      saveData(data);
      renderBrain();
      renderDashboard();
    });
  });
}

function renderProjects() {
  const statusCycle = { Active: "Paused", Paused: "Done", Done: "Active" };
  const list = document.getElementById("project-list");
  list.innerHTML = data.projects.length
    ? data.projects.map((p) => {
        const cls = p.status.toLowerCase();
        return `
          <div class="item">
            <div class="item-body">
              <strong>${esc(p.name)}</strong><br/>
              <button type="button" class="badge status-btn ${cls}" data-cycle-project="${p.id}">${esc(p.status)}</button>
            </div>
            <button type="button" class="del" data-del-project="${p.id}" aria-label="Delete">✕</button>
          </div>
        `;
      }).join("")
    : `<div class="empty">No projects yet.</div>`;

  list.querySelectorAll("[data-cycle-project]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.cycleProject);
      const proj = data.projects.find((x) => x.id === id);
      if (!proj) return;
      proj.status = statusCycle[proj.status] || "Active";
      saveData(data);
      renderProjects();
      renderDashboard();
      showToast(`Marked ${proj.status}`);
    });
  });

  list.querySelectorAll("[data-del-project]").forEach((btn) => {
    btn.addEventListener("click", () => {
      data.projects = data.projects.filter((x) => x.id !== Number(btn.dataset.delProject));
      saveData(data);
      renderProjects();
      renderDashboard();
    });
  });
}

/* ---------- Events ---------- */
document.querySelectorAll(".nav-item").forEach((btn) => {
  btn.addEventListener("click", () => showView(btn.dataset.view));
});
document.querySelectorAll("[data-jump]").forEach((el) => {
  el.addEventListener("click", () => showView(el.dataset.jump));
});
document.getElementById("open-settings").addEventListener("click", () => showView("settings"));

document.querySelectorAll("#theme-controls button").forEach((btn) => {
  btn.addEventListener("click", () => {
    applyTheme(btn.dataset.theme);
    showToast(`Theme: ${btn.textContent}`);
  });
});

document.getElementById("cal-prev").addEventListener("click", () => {
  calCursor.setMonth(calCursor.getMonth() - 1);
  renderCalendar();
});

document.getElementById("cal-next").addEventListener("click", () => {
  calCursor.setMonth(calCursor.getMonth() + 1);
  renderCalendar();
});

document.getElementById("day-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = document.getElementById("day-input");
  const text = input.value.trim();
  if (!text) return;
  data.days[selectedDay] = data.days[selectedDay] || [];
  data.days[selectedDay].unshift({
    id: Date.now(),
    text,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  });
  input.value = "";
  saveData(data);
  renderCalendar();
  renderDayLogs();
  renderDashboard();
  showToast("Logged to day");
});

document.getElementById("dump-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = document.getElementById("dump-input");
  const text = input.value.trim();
  if (!text) return;
  data.dumps.unshift({
    id: Date.now(),
    text,
    time: new Date().toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
  });
  input.value = "";
  saveData(data);
  renderDumps();
  renderDashboard();
  showToast("Saved to Dump");
});

document.getElementById("brain-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const titleEl = document.getElementById("brain-title");
  const tagEl = document.getElementById("brain-tag");
  const bodyEl = document.getElementById("brain-body");
  data.brain.unshift({
    id: Date.now(),
    title: titleEl.value.trim(),
    tag: tagEl.value,
    body: bodyEl.value.trim()
  });
  titleEl.value = "";
  bodyEl.value = "";
  saveData(data);
  renderBrain();
  renderDashboard();
  showToast("Note saved");
});

document.getElementById("brain-search").addEventListener("input", renderBrain);

document.getElementById("project-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = document.getElementById("project-input");
  const statusEl = document.getElementById("project-status");
  data.projects.unshift({
    id: Date.now(),
    name: input.value.trim(),
    status: statusEl.value
  });
  input.value = "";
  saveData(data);
  renderProjects();
  renderDashboard();
  showToast("Project added");
});

document.getElementById("export-data").addEventListener("click", () => {
  exportDataJSON(data);
  showToast("Backup exported");
});

document.getElementById("reset-data").addEventListener("click", () => {
  if (!confirm("Reset all saved data on this device?")) return;
  data = resetData();
  applyTheme(data.theme);
  renderAll();
  showToast("All data reset");
});

/* ---------- Init ---------- */
function renderAll() {
  document.getElementById("subtitle").textContent =
    new Date().toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
  applyTheme(data.theme || "system");
  renderDashboard();
  renderCalendar();
  renderDayLogs();
  renderDumps();
  renderBrain();
  renderProjects();
}

renderAll();
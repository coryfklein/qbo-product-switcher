const nameInput = document.getElementById("nameInput");
const pathInput = document.getElementById("pathInput");
const addBtn = document.getElementById("addBtn");
const addCurrentPageBtn = document.getElementById("addCurrentPage");
const shortcutsList = document.getElementById("shortcutsList");
const emptyState = document.getElementById("emptyState");

let editingId = null;

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function getShortcuts() {
  return new Promise((resolve) => {
    chrome.storage.sync.get("shortcuts", (result) => {
      resolve(result.shortcuts || []);
    });
  });
}

function saveShortcuts(shortcuts) {
  return new Promise((resolve) => {
    chrome.storage.sync.set({ shortcuts }, resolve);
  });
}

function render(shortcuts) {
  shortcutsList.innerHTML = "";
  emptyState.style.display = shortcuts.length === 0 ? "block" : "none";

  for (const s of shortcuts) {
    const row = document.createElement("div");
    row.className = "shortcut-row";

    const info = document.createElement("div");
    info.className = "shortcut-info";

    const name = document.createElement("span");
    name.className = "shortcut-name";
    name.textContent = s.name;

    const path = document.createElement("span");
    path.className = "shortcut-path";
    path.textContent = s.path;

    info.appendChild(name);
    info.appendChild(path);

    const actions = document.createElement("div");
    actions.className = "shortcut-actions";

    const editBtn = document.createElement("button");
    editBtn.className = "btn-icon";
    editBtn.textContent = "\u270E";
    editBtn.title = "Edit";
    editBtn.addEventListener("click", () => startEdit(s));

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "btn-icon btn-icon--delete";
    deleteBtn.textContent = "\u00D7";
    deleteBtn.title = "Delete";
    deleteBtn.addEventListener("click", () => deleteShortcut(s.id));

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    row.appendChild(info);
    row.appendChild(actions);
    shortcutsList.appendChild(row);
  }
}

async function addShortcut(name, path) {
  name = name.trim();
  path = path.trim();
  if (!name || !path) {
    nameInput.focus();
    return;
  }

  const shortcuts = await getShortcuts();

  if (editingId) {
    const idx = shortcuts.findIndex((s) => s.id === editingId);
    if (idx !== -1) {
      shortcuts[idx].name = name;
      shortcuts[idx].path = path;
    }
    editingId = null;
    addBtn.textContent = "Add";
  } else {
    shortcuts.push({ id: generateId(), name, path });
  }

  await saveShortcuts(shortcuts);
  nameInput.value = "";
  pathInput.value = "";
  nameInput.focus();
  render(shortcuts);
}

function startEdit(shortcut) {
  editingId = shortcut.id;
  nameInput.value = shortcut.name;
  pathInput.value = shortcut.path;
  nameInput.focus();
  addBtn.textContent = "Save";
}

async function deleteShortcut(id) {
  const shortcuts = await getShortcuts();
  const filtered = shortcuts.filter((s) => s.id !== id);
  await saveShortcuts(filtered);
  if (editingId === id) {
    editingId = null;
    addBtn.textContent = "Add";
    nameInput.value = "";
    pathInput.value = "";
  }
  render(filtered);
}

// Event listeners

addBtn.addEventListener("click", () => {
  addShortcut(nameInput.value, pathInput.value);
});

nameInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") pathInput.focus();
});

pathInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") addShortcut(nameInput.value, pathInput.value);
});

addCurrentPageBtn.addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({
    active: true,
    currentWindow: true,
  });
  if (!tab?.url) return;

  try {
    const url = new URL(tab.url);
    if (!url.hostname.includes("qbo.intuit.com")) {
      addCurrentPageBtn.textContent = "Not a QBO page";
      addCurrentPageBtn.classList.add("flash");
      setTimeout(() => {
        addCurrentPageBtn.textContent = "+ Add current page";
        addCurrentPageBtn.classList.remove("flash");
      }, 2000);
      return;
    }
    const path = url.pathname + url.search;
    pathInput.value = path;
    nameInput.value = "";
    nameInput.focus();
    nameInput.setAttribute("placeholder", "Give it a name...");
    setTimeout(() => nameInput.setAttribute("placeholder", "Name"), 3000);
  } catch {
    // ignore invalid URLs
  }
});

// Init
getShortcuts().then(render);

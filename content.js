(() => {
  const COMPANIES = [
    {
      label: "Sandbox Company_US_1",
      tag: "Sandbox",
      realmId: "9341455632152060",
      signInUrl:
        "https://accounts.intuit.com/app/sign-in?app_group=QBO&asset_alias=Intuit.devx.devx&app_environment=prod",
    },
    {
      label: "August Health (Test Company)",
      tag: "Production",
      realmId: "9341453595306430",
      signInUrl:
        "https://accounts.intuit.com/app/sign-in?app_group=QBO&asset_alias=Intuit.smallbusiness.qbo",
    },
  ];

  const SELECTOR = '[data-id="labelNode"].companyName';
  const POLL_INTERVAL_MS = 500;
  const MAX_POLLS = 60;

  // ── Path preservation: redirect after company switch ──

  chrome.storage.local.get("qboRedirect", (result) => {
    if (result.qboRedirect) {
      const { path, timestamp } = result.qboRedirect;
      chrome.storage.local.remove("qboRedirect", () => {
        const TWO_MINUTES = 2 * 60 * 1000;
        if (Date.now() - timestamp < TWO_MINUTES) {
          const currentPath = window.location.pathname + window.location.search;
          if (currentPath !== path) {
            window.location.href = path;
          }
        }
      });
    }
  });

  // ── Company switcher ──

  function getRealmIdFromPage() {
    const scripts = document.querySelectorAll("script:not([src])");
    for (const s of scripts) {
      const match = s.textContent.match(/realmId["':\s]+["']?(\d{10,20})/);
      if (match) return match[1];
    }
    return null;
  }

  function getCurrentCompany() {
    const realmId = getRealmIdFromPage();
    if (realmId) {
      return COMPANIES.find((c) => c.realmId === realmId);
    }
    return null;
  }

  function buildSwitcher() {
    const current = getCurrentCompany();
    if (!current) return null;

    const container = document.createElement("div");
    container.className = "qbo-switcher";

    const trigger = document.createElement("button");
    trigger.className = "qbo-switcher-trigger";
    trigger.setAttribute("role", "button");
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");

    const nameSpan = document.createElement("span");
    nameSpan.className = "qbo-switcher-name";
    nameSpan.textContent = current.label;

    const tagSpan = document.createElement("span");
    tagSpan.className =
      "qbo-switcher-tag qbo-switcher-tag--" + current.tag.toLowerCase();
    tagSpan.textContent = current.tag;

    const arrow = document.createElement("span");
    arrow.className = "qbo-switcher-arrow";
    arrow.textContent = "\u25BC";

    trigger.appendChild(nameSpan);
    trigger.appendChild(tagSpan);
    trigger.appendChild(arrow);

    // Dropdown
    const dropdown = document.createElement("div");
    dropdown.className = "qbo-switcher-dropdown";
    dropdown.setAttribute("role", "listbox");

    for (const company of COMPANIES) {
      const isCurrent = company.realmId === current.realmId;
      const option = document.createElement("a");
      option.className =
        "qbo-switcher-option" +
        (isCurrent ? " qbo-switcher-option--active" : "");
      option.setAttribute("role", "option");
      option.setAttribute("aria-selected", isCurrent ? "true" : "false");

      if (!isCurrent) {
        option.href = "#";
        option.addEventListener("click", (e) => {
          e.preventDefault();
          const currentPath =
            window.location.pathname + window.location.search;
          chrome.storage.local.set(
            { qboRedirect: { path: currentPath, timestamp: Date.now() } },
            () => {
              window.location.href = company.signInUrl;
            }
          );
        });
      } else {
        option.href = "#";
        option.addEventListener("click", (e) => e.preventDefault());
      }

      const optName = document.createElement("span");
      optName.className = "qbo-switcher-option-name";
      optName.textContent = company.label;

      const optTag = document.createElement("span");
      optTag.className =
        "qbo-switcher-tag qbo-switcher-tag--" + company.tag.toLowerCase();
      optTag.textContent = company.tag;

      option.appendChild(optName);
      option.appendChild(optTag);

      if (isCurrent) {
        const check = document.createElement("span");
        check.className = "qbo-switcher-check";
        check.textContent = "\u2713";
        option.appendChild(check);
      }

      dropdown.appendChild(option);
    }

    container.appendChild(trigger);
    container.appendChild(dropdown);

    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      const expanded = container.classList.toggle("qbo-switcher--open");
      trigger.setAttribute("aria-expanded", expanded);
    });

    document.addEventListener("click", (e) => {
      if (!container.contains(e.target)) {
        container.classList.remove("qbo-switcher--open");
        trigger.setAttribute("aria-expanded", "false");
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        container.classList.remove("qbo-switcher--open");
        trigger.setAttribute("aria-expanded", "false");
      }
    });

    return container;
  }

  function injectSwitcher() {
    if (document.querySelector(".qbo-switcher")) return true;

    const labelNode = document.querySelector(SELECTOR);
    if (!labelNode) return false;

    const switcher = buildSwitcher();
    if (!switcher) return false;

    const parent = labelNode.parentElement;
    parent.replaceChild(switcher, labelNode);

    return true;
  }

  // ── Shortcuts in left nav ──

  function renderShortcuts(section) {
    chrome.storage.sync.get("shortcuts", (result) => {
      const shortcuts = result.shortcuts || [];
      section.innerHTML = "";

      if (shortcuts.length === 0) {
        section.style.display = "none";
        return;
      }

      section.style.display = "";

      const label = document.createElement("span");
      label.className =
        "fusion-leftrail-pinned-apps-label qbo-ext-shortcuts-label";
      label.textContent = "SHORTCUTS";
      section.appendChild(label);

      for (const shortcut of shortcuts) {
        const link = document.createElement("a");
        link.className = "qbo-ext-shortcut-item";
        link.href = shortcut.path;
        link.title = shortcut.name;

        const iconDiv = document.createElement("div");
        iconDiv.className = "qbo-ext-shortcut-icon";
        iconDiv.textContent = shortcut.name.charAt(0).toUpperCase();

        const labelSpan = document.createElement("span");
        labelSpan.className = "qbo-ext-shortcut-label";
        labelSpan.textContent = shortcut.name;

        link.appendChild(iconDiv);
        link.appendChild(labelSpan);
        section.appendChild(link);
      }
    });
  }

  function injectShortcuts() {
    if (document.querySelector(".qbo-ext-shortcuts")) return true;

    const pinnedSection = document.querySelector(
      "section.fusion-leftrail-pinned-apps"
    );
    if (!pinnedSection) return false;

    const section = document.createElement("section");
    section.className = "fusion-leftrail--group qbo-ext-shortcuts";
    pinnedSection.insertAdjacentElement("afterend", section);

    renderShortcuts(section);
    return true;
  }

  // Re-render shortcuts when storage changes (e.g. from popup)
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "sync" && changes.shortcuts) {
      const section = document.querySelector(".qbo-ext-shortcuts");
      if (section) {
        renderShortcuts(section);
      }
    }
  });

  // ── Polling & observation ──

  let polls = 0;
  const timer = setInterval(() => {
    polls++;
    const switcherDone = injectSwitcher();
    injectShortcuts();
    if (switcherDone || polls >= MAX_POLLS) {
      clearInterval(timer);
    }
  }, POLL_INTERVAL_MS);

  const observer = new MutationObserver(() => {
    if (!document.querySelector(".qbo-switcher")) {
      injectSwitcher();
    }
    if (!document.querySelector(".qbo-ext-shortcuts")) {
      injectShortcuts();
    }
  });

  observer.observe(document.body, { childList: true, subtree: true });
})();

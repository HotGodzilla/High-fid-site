// The Humber Room prototype application logic

(function () {
  "use strict";

  const STORAGE_KEY = "humber_room_state_v1";
  const DATA = window.HUMBER_DATA;

  // One-line SVG fork icon reused in food photo placeholders
  const FORK_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M8 3v7a3 3 0 0 0 6 0V3M11 3v18"/>' +
    "</svg>";

  const HEART_OUTLINE_SVG =
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 21s-7-4.5-9.2-8.7C1.1 8.8 3.2 5 6.8 5c2 0 3.7 1.1 5.2 2.9C13.5 6.1 15.2 5 17.2 5 20.8 5 22.9 8.8 21.2 12.3 19 16.5 12 21 12 21z"/>' +
    "</svg>";

  const HEART_FILLED_SVG =
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 21s-7-4.5-9.2-8.7C1.1 8.8 3.2 5 6.8 5c2 0 3.7 1.1 5.2 2.9C13.5 6.1 15.2 5 17.2 5 20.8 5 22.9 8.8 21.2 12.3 19 16.5 12 21 12 21z"/>' +
    "</svg>";

  // Transient UI state (not persisted)
  const ui = {
    searchQuery: "",
    selectedCategory: "All",
    selectedPickupSlot: DATA.pickupSlots[0],
    dishQty: 1,
    dishNote: "",
    activeDishId: null,
    rateForm: {
      overall: 0,
      taste: 5,
      portion: 5,
      presentation: 5,
      compliments: [],
      comment: "",
      submittedForOrderId: null
    },
    pendingActionAfterLogin: null,
    toastTimer: null
  };

  // Safe localStorage read/write wrapped in try/catch
  function getDefaultState() {
    return {
      user: { name: "", isGuest: false, onboarded: false },
      cart: [],
      orders: DATA.seedPastOrders.map(function (o) {
        return JSON.parse(JSON.stringify(o));
      }),
      favourites: [],
      userRatings: {},
      portionsUsed: {}
    };
  }

  function loadState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return getDefaultState();
      const parsed = JSON.parse(raw);
      const base = getDefaultState();
      return {
        user: parsed.user || base.user,
        cart: Array.isArray(parsed.cart) ? parsed.cart : [],
        orders: Array.isArray(parsed.orders) ? parsed.orders : base.orders,
        favourites: Array.isArray(parsed.favourites) ? parsed.favourites : [],
        userRatings: parsed.userRatings && typeof parsed.userRatings === "object" ? parsed.userRatings : {},
        portionsUsed: parsed.portionsUsed && typeof parsed.portionsUsed === "object" ? parsed.portionsUsed : {}
      };
    } catch (err) {
      return getDefaultState();
    }
  }

  function saveState() {
    updateCartButton();
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      // Ignore storage quota or private mode failures
    }
  }

  let state = loadState();

  // Helpers: formatting, escaping, and lookups
  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatMoney(amount) {
    return "$" + Number(amount).toFixed(2);
  }

  function formatTodayDate() {
    return new Date().toLocaleDateString("en-CA", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  }

  function getChefById(chefId) {
    return DATA.chefs.find(function (c) { return c.id === chefId; }) || DATA.chefs[0];
  }

  function getDishById(dishId) {
    return DATA.menuToday.find(function (d) { return d.id === dishId; }) || null;
  }

  function getPortionsLeft(dish) {
    if (dish.soldOut) return 0;
    const used = state.portionsUsed[dish.id] || 0;
    return Math.max(0, dish.portionsLeft - used);
  }

  function isDishSoldOut(dish) {
    return dish.soldOut || getPortionsLeft(dish) <= 0;
  }

  function getChefRatings(chef) {
    const extra = state.userRatings[chef.id] || [];
    return extra.concat(chef.seedRatings);
  }

  function getChefStats(chef) {
    const ratings = getChefRatings(chef);
    if (ratings.length === 0) {
      return { avg: 0, count: 0, taste: 0, portion: 0, presentation: 0, topCompliments: [] };
    }
    let sumOverall = 0;
    let sumTaste = 0;
    let sumPortion = 0;
    let sumPres = 0;
    const compCounts = {};

    ratings.forEach(function (r) {
      sumOverall += r.overall;
      sumTaste += r.taste;
      sumPortion += r.portion;
      sumPres += r.presentation;
      (r.compliments || []).forEach(function (c) {
        compCounts[c] = (compCounts[c] || 0) + 1;
      });
    });

    const topCompliments = Object.keys(compCounts).sort(function (a, b) {
      return compCounts[b] - compCounts[a];
    });

    return {
      avg: sumOverall / ratings.length,
      count: ratings.length,
      taste: sumTaste / ratings.length,
      portion: sumPortion / ratings.length,
      presentation: sumPres / ratings.length,
      topCompliments: topCompliments
    };
  }

  function getActiveOrder() {
    return state.orders.find(function (o) {
      return o.status === "received" || o.status === "cooking" || o.status === "ready";
    }) || null;
  }

  function getCartCount() {
    return state.cart.reduce(function (sum, item) { return sum + item.qty; }, 0);
  }

  function isLoggedIn() {
    return Boolean(state.user.onboarded && !state.user.isGuest && state.user.name);
  }

  // Live announcements and floating toast
  function announce(message) {
    const region = document.getElementById("live-announcer");
    if (!region) return;
    region.textContent = "";
    window.setTimeout(function () {
      region.textContent = message;
    }, 30);
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    announce(message);
    if (ui.toastTimer) window.clearTimeout(ui.toastTimer);
    ui.toastTimer = window.setTimeout(function () {
      toast.hidden = true;
    }, 3600);
  }

  // Login modal for guest actions
  function openLoginModal(pendingAction) {
    ui.pendingActionAfterLogin = pendingAction || null;
    const modal = document.getElementById("login-modal");
    const input = document.getElementById("modal-name-input");
    modal.hidden = false;
    input.value = "";
    input.focus();
  }

  function closeLoginModal() {
    document.getElementById("login-modal").hidden = true;
    ui.pendingActionAfterLogin = null;
  }

  function handleLoginSubmit(nameValue) {
    const clean = nameValue.trim();
    if (!clean) return false;
    state.user = { name: clean, isGuest: false, onboarded: true };
    saveState();
    return true;
  }

  // Order status timer sync (5s received->cooking, 20s cooking->ready)
  function getSecondsUntilReady(order) {
    const diff = Math.ceil((order.readyAt - Date.now()) / 1000);
    return Math.max(0, diff);
  }

  function syncOrderStatuses() {
    const now = Date.now();
    let changed = false;

    state.orders.forEach(function (order) {
      if (order.status === "received" && now >= order.cookingAt && now < order.readyAt) {
        order.status = "cooking";
        changed = true;
        const firstChef = getChefById(order.items[0].chefId);
        announce("Chef " + firstChef.name + " is now cooking order " + order.code + ".");
      }
      if ((order.status === "received" || order.status === "cooking") && now >= order.readyAt) {
        order.status = "ready";
        changed = true;
        showToast("Your order is ready for pickup!");
      }
    });

    if (changed) {
      saveState();
      updateTabDot();
      const route = parseHash();
      if (route.name === "order" || route.name === "orders" || route.name === "menu") {
        renderRoute(false);
      }
    } else {
      updateLiveCountdowns();
    }
  }

  function updateLiveCountdowns() {
    const countdownEls = document.querySelectorAll("[data-countdown-id]");
    countdownEls.forEach(function (el) {
      const orderId = el.getAttribute("data-countdown-id");
      const order = state.orders.find(function (o) { return o.id === orderId; });
      if (!order) return;
      if (order.status === "ready") {
        el.textContent = "Ready now at counter";
      } else if (order.status === "picked_up") {
        el.textContent = "Picked up";
      } else {
        const secs = getSecondsUntilReady(order);
        el.textContent = "Ready in ~" + secs + "s";
      }
    });
  }

  // Hash router
  function parseHash() {
    const raw = (window.location.hash || "").replace(/^#/, "");
    const parts = raw.split("/").filter(Boolean);
    const name = parts[0] || (state.user.onboarded ? "menu" : "welcome");
    const param = parts[1] || null;
    return { name: name, param: param };
  }

  function navigate(hash) {
    if (window.location.hash === hash) {
      renderRoute(true);
    } else {
      window.location.hash = hash;
    }
  }

  function updateTabBar(activeTab, showBar) {
    const tabBar = document.getElementById("tab-bar");
    tabBar.hidden = !showBar;
    const links = tabBar.querySelectorAll(".tab-item");
    links.forEach(function (link) {
      const isActive = link.getAttribute("data-tab") === activeTab;
      if (isActive) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
    updateTabDot();
  }

  // Floating cart icon (top-right of every screen) with item-count badge
  function updateCartButton() {
    const btn = document.getElementById("cart-fab");
    const badge = document.getElementById("cart-badge");
    if (!btn || !badge) return;
    const name = parseHash().name;
    const count = getCartCount();
    btn.hidden = name === "welcome" || name === "cart";
    badge.hidden = count === 0;
    badge.textContent = count > 9 ? "9+" : String(count);
    btn.setAttribute("aria-label", count ? "Open cart, " + count + (count === 1 ? " item" : " items") : "Open cart, empty");
  }

  function updateTabDot() {
    const dot = document.getElementById("orders-active-dot");
    if (dot) {
      dot.hidden = !getActiveOrder();
    }
  }

  function showScreen(screenId) {
    const allScreens = document.querySelectorAll(".screen");
    allScreens.forEach(function (sec) {
      sec.hidden = sec.id !== screenId;
    });
  }

  function renderRoute(resetScroll) {
    if (!state.user.onboarded && parseHash().name !== "welcome") {
      window.location.replace("#welcome");
      return;
    }

    const route = parseHash();
    const wasSearchFocused =
      resetScroll === false &&
      document.activeElement &&
      document.activeElement.id === "menu-search";
    const searchCursor = wasSearchFocused ? document.activeElement.selectionStart : null;

    if (resetScroll !== false) {
      document.getElementById("phone-main").scrollTop = 0;
    }
    updateCartButton();

    switch (route.name) {
      case "welcome":
        updateTabBar("", false);
        showScreen("screen-welcome");
        renderWelcome();
        break;
      case "menu":
        updateTabBar("menu", true);
        showScreen("screen-menu");
        renderMenu();
        if (wasSearchFocused) {
          const searchEl = document.getElementById("menu-search");
          if (searchEl) {
            searchEl.focus();
            if (searchCursor !== null) {
              searchEl.setSelectionRange(searchCursor, searchCursor);
            }
          }
        }
        break;
      case "dish":
        updateTabBar("menu", true);
        showScreen("screen-dish");
        renderDish(route.param);
        break;
      case "cart":
        updateTabBar("menu", true);
        showScreen("screen-cart");
        renderCart();
        break;
      case "order":
        updateTabBar("orders", true);
        showScreen("screen-order");
        renderOrder(route.param);
        break;
      case "rate":
        updateTabBar("orders", true);
        showScreen("screen-rate");
        renderRate(route.param);
        break;
      case "orders":
        updateTabBar("orders", true);
        showScreen("screen-orders");
        renderOrders();
        break;
      case "chefs":
        updateTabBar("chefs", true);
        showScreen("screen-chefs");
        renderChefs();
        break;
      case "chef":
        updateTabBar("chefs", true);
        showScreen("screen-chef");
        renderChef(route.param);
        break;
      case "profile":
        updateTabBar("profile", true);
        showScreen("screen-profile");
        renderProfile();
        break;
      default:
        navigate("#menu");
        break;
    }
  }

  // Screen 1: Welcome
  function renderWelcome() {
    const el = document.getElementById("screen-welcome");
    el.innerHTML =
      '<div class="screen-welcome-pad stack-24">' +
        '<div class="stack-8" style="text-align:center;">' +
          '<img class="welcome-logo" src="assets/logo-primary.svg" alt="The Humber Room logo">' +
          '<h1 id="welcome-heading" class="sr-only">Welcome to The Humber Room</h1>' +
          '<p class="accent-tagline">Cooked fresh by Humber chefs.</p>' +
        '</div>' +
        '<form id="welcome-login-form" class="card stack-12">' +
          '<label class="field-label" for="welcome-name-input">Humber student first name</label>' +
          '<input id="welcome-name-input" class="input input-mist" type="text" maxlength="32" placeholder="e.g. Pasha" autocomplete="given-name">' +
          '<p id="welcome-error" class="caption" style="color:var(--red);" hidden>Please enter your first name to log in.</p>' +
          '<button type="submit" class="btn-primary btn-full">Log in with Humber</button>' +
        '</form>' +
        '<div class="stack-8" style="text-align:center;">' +
          '<button type="button" id="guest-btn" class="btn-secondary btn-full">Continue as guest</button>' +
          '<p class="caption text-slate">Guests can browse but need to log in to order and rate.</p>' +
        '</div>' +
      '</div>';

    const form = document.getElementById("welcome-login-form");
    const nameInput = document.getElementById("welcome-name-input");
    const errEl = document.getElementById("welcome-error");

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!handleLoginSubmit(nameInput.value)) {
        errEl.hidden = false;
        nameInput.focus();
        return;
      }
      navigate("#menu");
    });

    document.getElementById("guest-btn").addEventListener("click", function () {
      state.user = { name: "", isGuest: true, onboarded: true };
      saveState();
      navigate("#menu");
    });
  }

  // Screen 2: Today's Menu
  function renderMenu() {
    const el = document.getElementById("screen-menu");
    const greetingName = isLoggedIn() ? escapeHtml(state.user.name) : "there";
    const activeOrder = getActiveOrder();

    let bannerHtml = "";
    if (activeOrder) {
      const firstDishName = activeOrder.items[0] ? activeOrder.items[0].name : "Your order";
      let statusLine = "";
      let tagClass = "tag--cooking";
      let tagText = "COOKING";
      if (activeOrder.status === "received") {
        statusLine = "Your " + firstDishName + " was received";
        tagText = "RECEIVED";
      } else if (activeOrder.status === "cooking") {
        statusLine = "Your " + firstDishName + " is cooking";
        tagText = "COOKING";
      } else if (activeOrder.status === "ready") {
        statusLine = "Your " + firstDishName + " is ready for pickup!";
        tagClass = "tag--ready";
        tagText = "READY FOR PICKUP";
      }

      bannerHtml =
        '<a href="#order/' + escapeHtml(activeOrder.id) + '" class="order-banner">' +
          '<div class="stack-4">' +
            '<span class="tag ' + tagClass + '">' + tagText + '</span>' +
            '<span style="font-weight:600;font-size:14px;line-height:18px;">' + escapeHtml(statusLine) + '</span>' +
            '<span class="caption text-slate" data-countdown-id="' + escapeHtml(activeOrder.id) + '">' +
              (activeOrder.status === "ready" ? "Ready now at counter" : "Ready in ~" + getSecondsUntilReady(activeOrder) + "s") +
            '</span>' +
          '</div>' +
          '<span class="text-copper" style="font-weight:600;white-space:nowrap;">Track →</span>' +
        '</a>';
    }

    const chipsHtml = DATA.categories.map(function (cat) {
      const selected = ui.selectedCategory === cat ? " is-selected" : "";
      return '<button type="button" class="chip' + selected + '" data-cat="' + escapeHtml(cat) + '">' + escapeHtml(cat) + "</button>";
    }).join("");

    el.innerHTML =
      '<header class="menu-header stack-12">' +
        '<div class="row-between">' +
          '<div class="stack-4">' +
            '<h1 id="menu-heading" class="page-title">Hi ' + greetingName + ' 👋</h1>' +
            '<p class="menu-header-meta">' + escapeHtml(formatTodayDate()) + '</p>' +
          '</div>' +
        '</div>' +
        '<p class="menu-header-meta">Kitchen open 11:00–2:30 · Pickup at The Humber Room counter</p>' +
      '</header>' +
      '<div class="screen-pad-below-header stack-16">' +
        bannerHtml +
        '<div class="stack-12">' +
          '<label class="sr-only" for="menu-search">Search today\'s menu</label>' +
          '<input id="menu-search" class="input" type="search" placeholder="Search today\'s menu..." value="' + escapeHtml(ui.searchQuery) + '">' +
          '<div class="chips-row" role="group" aria-label="Menu categories">' + chipsHtml + '</div>' +
        '</div>' +
        '<ul id="menu-list" class="stack-16"></ul>' +
      '</div>';

    renderMenuList();

    const searchInput = document.getElementById("menu-search");
    searchInput.addEventListener("input", function (e) {
      ui.searchQuery = e.target.value;
      renderMenuList();
    });

    el.querySelectorAll(".chip[data-cat]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        ui.selectedCategory = btn.getAttribute("data-cat");
        el.querySelectorAll(".chip[data-cat]").forEach(function (c) {
          c.classList.toggle("is-selected", c === btn);
        });
        renderMenuList();
      });
    });
  }

  function renderMenuList() {
    const list = document.getElementById("menu-list");
    if (!list) return;

    const query = ui.searchQuery.trim().toLowerCase();
    const filtered = DATA.menuToday.filter(function (dish) {
      const matchesCat = ui.selectedCategory === "All" || dish.category === ui.selectedCategory;
      const chef = getChefById(dish.chefId);
      const matchesQuery =
        !query ||
        dish.name.toLowerCase().includes(query) ||
        dish.description.toLowerCase().includes(query) ||
        chef.name.toLowerCase().includes(query);
      return matchesCat && matchesQuery;
    });

    if (filtered.length === 0) {
      list.innerHTML =
        '<li class="card stack-8" style="text-align:center;">' +
          '<p class="body-text">No dishes match your search.</p>' +
          '<p class="caption text-slate">Try another keyword or category.</p>' +
        '</li>';
      return;
    }

    list.innerHTML = filtered.map(function (dish) {
      const chef = getChefById(dish.chefId);
      const stats = getChefStats(chef);
      const soldOut = isDishSoldOut(dish);
      const left = getPortionsLeft(dish);
      const isFav = state.favourites.indexOf(dish.id) !== -1;

      return (
        '<li class="dish-card' + (soldOut ? " is-soldout" : "") + '">' +
          '<button type="button" class="dish-card-main" data-open-dish="' + escapeHtml(dish.id) + '"' + (soldOut ? ' disabled aria-disabled="true"' : "") + '>' +
            '<div class="dish-photo" aria-hidden="true">' + FORK_SVG + '</div>' +
            '<div class="dish-card-body">' +
              '<span class="dish-chef-label">CHEF ' + escapeHtml(chef.name) + ' · ' + escapeHtml(chef.shortProgram) + '</span>' +
              '<h2 class="dish-card-title">' + escapeHtml(dish.name) + '</h2>' +
              '<p class="caption text-slate">' + (soldOut ? "Sold out for today" : "Cooked to order · " + left + " left today") + '</p>' +
              '<div class="row-center caption">' +
                '<span style="color:var(--gold);" aria-hidden="true">★</span>' +
                '<span>' + stats.avg.toFixed(1) + ' (' + stats.count + ')</span>' +
              '</div>' +
              '<div class="dish-card-footer">' +
                '<span class="price">' + formatMoney(dish.price) + '</span>' +
                (soldOut
                  ? '<span class="tag tag--soldout">SOLD OUT</span>'
                  : '<span class="tag tag--cooking">READY IN ~' + dish.cookMinutes + ' MIN</span>') +
              '</div>' +
            '</div>' +
          '</button>' +
          '<button type="button" class="icon-btn dish-fav-btn' + (isFav ? " is-fav" : "") + '" data-toggle-fav="' + escapeHtml(dish.id) + '" aria-label="' + (isFav ? "Remove " : "Save ") + escapeHtml(dish.name) + (isFav ? " from favourites" : " to favourites") + '" aria-pressed="' + isFav + '">' +
            (isFav ? HEART_FILLED_SVG : HEART_OUTLINE_SVG) +
          '</button>' +
        '</li>'
      );
    }).join("");

    list.querySelectorAll("[data-open-dish]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const id = btn.getAttribute("data-open-dish");
        const dish = getDishById(id);
        if (!dish || isDishSoldOut(dish)) return;
        navigate("#dish/" + id);
      });
    });

    list.querySelectorAll("[data-toggle-fav]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        toggleFavourite(btn.getAttribute("data-toggle-fav"));
        renderMenuList();
      });
    });
  }

  function toggleFavourite(dishId) {
    const idx = state.favourites.indexOf(dishId);
    if (idx === -1) {
      state.favourites.push(dishId);
    } else {
      state.favourites.splice(idx, 1);
    }
    saveState();
  }

  // Screen 3: Dish detail
  function renderDish(dishId) {
    const el = document.getElementById("screen-dish");
    const dish = getDishById(dishId);
    if (!dish) {
      el.innerHTML = '<div class="screen-pad stack-16"><button type="button" class="btn-link" id="dish-back">← Back to Menu</button><p>Dish not found.</p></div>';
      document.getElementById("dish-back").addEventListener("click", function () { navigate("#menu"); });
      return;
    }

    if (ui.activeDishId !== dishId) {
      ui.activeDishId = dishId;
      ui.dishQty = 1;
      ui.dishNote = "";
    }

    const chef = getChefById(dish.chefId);
    const stats = getChefStats(chef);
    const left = getPortionsLeft(dish);
    const soldOut = isDishSoldOut(dish);
    const isFav = state.favourites.indexOf(dish.id) !== -1;

    el.innerHTML =
      '<div class="screen-pad stack-16" style="padding-bottom:16px;">' +
        '<div class="row-between">' +
          '<button type="button" class="btn-link" id="dish-back-btn">← Menu</button>' +
          '<button type="button" class="icon-btn' + (isFav ? " is-fav" : "") + '" id="dish-fav-btn" aria-label="Toggle favourite" aria-pressed="' + isFav + '">' +
            (isFav ? HEART_FILLED_SVG : HEART_OUTLINE_SVG) +
          '</button>' +
        '</div>' +
        '<div class="dish-photo dish-photo--hero" aria-hidden="true">' + FORK_SVG + '</div>' +
        '<div class="stack-8">' +
          '<div><span class="tag tag--today">TODAY ONLY</span></div>' +
          '<h1 id="dish-heading" class="dish-name" style="font-size:28px;line-height:32px;">' + escapeHtml(dish.name) + '</h1>' +
          '<p class="body-text text-slate">' + escapeHtml(dish.description) + '</p>' +
          '<div class="row-between" style="padding-top:4px;">' +
            '<span class="price" style="font-size:20px;">' + formatMoney(dish.price) + '</span>' +
            '<span class="caption text-slate">~' + dish.cookMinutes + ' min · ' + (soldOut ? "Sold out" : left + " left today") + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="card row-between">' +
          '<div class="row-center" style="gap:12px;">' +
            '<span class="avatar" aria-hidden="true">' + escapeHtml(chef.initials) + '</span>' +
            '<div class="stack-4">' +
              '<strong style="font-size:15px;line-height:20px;">Chef ' + escapeHtml(chef.name) + '</strong>' +
              '<span class="caption text-slate">' + escapeHtml(chef.program) + '</span>' +
              '<span class="caption"><span style="color:var(--gold);">★</span> ' + stats.avg.toFixed(1) + ' (' + stats.count + ' ratings)</span>' +
            '</div>' +
          '</div>' +
          '<a href="#chef/' + escapeHtml(chef.id) + '" class="btn-link" style="white-space:nowrap;">View chef →</a>' +
        '</div>' +
        '<div class="card stack-12">' +
          '<div class="row-between">' +
            '<span style="font-weight:600;">Quantity</span>' +
            '<div class="stepper">' +
              '<button type="button" class="stepper-btn" id="qty-minus" aria-label="Decrease quantity">−</button>' +
              '<span class="stepper-val" id="qty-val">' + ui.dishQty + '</span>' +
              '<button type="button" class="stepper-btn" id="qty-plus" aria-label="Increase quantity">+</button>' +
            '</div>' +
          '</div>' +
          '<hr class="divider">' +
          '<div class="stack-8">' +
            '<div class="row-between">' +
              '<label class="field-label" for="dish-note-input">Special request (optional)</label>' +
              '<span class="caption text-slate" id="note-counter">' + ui.dishNote.length + '/100</span>' +
            '</div>' +
            '<input id="dish-note-input" class="input input-mist" type="text" maxlength="100" placeholder="e.g. No peanuts, sauce on the side" value="' + escapeHtml(ui.dishNote) + '">' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="sticky-cta">' +
        '<button type="button" id="add-to-order-btn" class="btn-primary btn-full"' + (soldOut ? " disabled" : "") + '>' +
          (soldOut ? "Sold out today" : "Add to order · " + formatMoney(dish.price * ui.dishQty)) +
        '</button>' +
      '</div>';

    document.getElementById("dish-back-btn").addEventListener("click", function () {
      navigate("#menu");
    });

    document.getElementById("dish-fav-btn").addEventListener("click", function () {
      toggleFavourite(dish.id);
      renderDish(dish.id);
    });

    function refreshDishTotal() {
      document.getElementById("qty-val").textContent = ui.dishQty;
      document.getElementById("qty-minus").disabled = ui.dishQty <= 1;
      document.getElementById("qty-plus").disabled = ui.dishQty >= Math.max(1, left);
      const addBtn = document.getElementById("add-to-order-btn");
      if (!soldOut) {
        addBtn.textContent = "Add to order · " + formatMoney(dish.price * ui.dishQty);
      }
    }

    refreshDishTotal();

    document.getElementById("qty-minus").addEventListener("click", function () {
      if (ui.dishQty > 1) {
        ui.dishQty -= 1;
        refreshDishTotal();
      }
    });

    document.getElementById("qty-plus").addEventListener("click", function () {
      if (ui.dishQty < left) {
        ui.dishQty += 1;
        refreshDishTotal();
      }
    });

    document.getElementById("dish-note-input").addEventListener("input", function (e) {
      ui.dishNote = e.target.value.slice(0, 100);
      document.getElementById("note-counter").textContent = ui.dishNote.length + "/100";
    });

    document.getElementById("add-to-order-btn").addEventListener("click", function () {
      if (soldOut) return;
      const addAction = function () {
        addDishToCart(dish.id, ui.dishQty, ui.dishNote.trim());
        ui.dishQty = 1;
        ui.dishNote = "";
        navigate("#cart");
      };
      if (!isLoggedIn()) {
        openLoginModal(addAction);
      } else {
        addAction();
      }
    });
  }

  function addDishToCart(dishId, qty, note) {
    const existing = state.cart.find(function (item) {
      return item.dishId === dishId && item.note === note;
    });
    if (existing) {
      existing.qty += qty;
    } else {
      state.cart.push({ dishId: dishId, qty: qty, note: note });
    }
    saveState();
  }

  // Screen 4: Cart / Checkout
  function renderCart() {
    const el = document.getElementById("screen-cart");

    if (state.cart.length === 0) {
      el.innerHTML =
        '<div class="screen-pad stack-24">' +
          '<button type="button" class="btn-link" id="cart-back-btn">← Menu</button>' +
          '<h1 id="cart-heading" class="page-title">Your Order</h1>' +
          '<div class="card stack-16" style="text-align:center;padding:24px;">' +
            '<p class="body-text">Your cart is empty.</p>' +
            '<p class="caption text-slate">Pick something fresh from today\'s student menu.</p>' +
            '<a href="#menu" class="btn-primary">Browse today\'s menu</a>' +
          '</div>' +
        '</div>';
      document.getElementById("cart-back-btn").addEventListener("click", function () {
        navigate("#menu");
      });
      return;
    }

    let subtotal = 0;
    const itemsHtml = state.cart.map(function (item, idx) {
      const dish = getDishById(item.dishId);
      if (!dish) return "";
      const lineTotal = dish.price * item.qty;
      subtotal += lineTotal;
      return (
        '<li class="card row-between" style="align-items:flex-start;">' +
          '<div class="stack-4" style="min-width:0;flex:1;">' +
            '<strong style="font-size:16px;">' + escapeHtml(dish.name) + '</strong>' +
            (item.note ? '<span class="caption text-slate">Note: ' + escapeHtml(item.note) + '</span>' : '') +
            '<span class="price">' + formatMoney(lineTotal) + '</span>' +
          '</div>' +
          '<div class="stepper">' +
            '<button type="button" class="stepper-btn" data-cart-dec="' + idx + '" aria-label="Decrease ' + escapeHtml(dish.name) + '">−</button>' +
            '<span class="stepper-val">' + item.qty + '</span>' +
            '<button type="button" class="stepper-btn" data-cart-inc="' + idx + '" aria-label="Increase ' + escapeHtml(dish.name) + '">+</button>' +
          '</div>' +
        '</li>'
      );
    }).join("");

    const hst = subtotal * 0.13;
    const total = subtotal + hst;

    const slotsHtml = DATA.pickupSlots.map(function (slot) {
      const selected = ui.selectedPickupSlot === slot ? " is-selected" : "";
      return '<button type="button" class="chip' + selected + '" data-slot="' + escapeHtml(slot) + '">' + escapeHtml(slot) + '</button>';
    }).join("");

    el.innerHTML =
      '<div class="screen-pad stack-16" style="padding-bottom:16px;">' +
        '<button type="button" class="btn-link" id="cart-back-btn">← Menu</button>' +
        '<h1 id="cart-heading" class="page-title">Your Order</h1>' +
        '<ul class="stack-12">' + itemsHtml + '</ul>' +
        '<div class="card stack-12">' +
          '<h2 class="section-heading" style="font-size:18px;line-height:24px;">Pickup time</h2>' +
          '<div class="chips-row" role="group" aria-label="Pickup time">' + slotsHtml + '</div>' +
        '</div>' +
        '<div class="card stack-8">' +
          '<div class="row-between"><span>Subtotal</span><span>' + formatMoney(subtotal) + '</span></div>' +
          '<div class="row-between text-slate"><span>HST (13%)</span><span>' + formatMoney(hst) + '</span></div>' +
          '<hr class="divider">' +
          '<div class="row-between" style="font-weight:600;font-size:18px;"><span>Total</span><span class="price">' + formatMoney(total) + '</span></div>' +
          '<p class="caption text-slate" style="padding-top:4px;">Payment: <strong>Pay with Humber student card</strong></p>' +
        '</div>' +
      '</div>' +
      '<div class="sticky-cta">' +
        '<button type="button" id="place-order-btn" class="btn-primary btn-full">Place order · ' + formatMoney(total) + '</button>' +
      '</div>';

    document.getElementById("cart-back-btn").addEventListener("click", function () {
      navigate("#menu");
    });

    el.querySelectorAll("[data-cart-dec]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const idx = Number(btn.getAttribute("data-cart-dec"));
        state.cart[idx].qty -= 1;
        if (state.cart[idx].qty <= 0) state.cart.splice(idx, 1);
        saveState();
        renderCart();
      });
    });

    el.querySelectorAll("[data-cart-inc]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const idx = Number(btn.getAttribute("data-cart-inc"));
        const dish = getDishById(state.cart[idx].dishId);
        const maxLeft = dish ? getPortionsLeft(dish) : 10;
        if (state.cart[idx].qty < maxLeft) {
          state.cart[idx].qty += 1;
          saveState();
          renderCart();
        }
      });
    });

    el.querySelectorAll("[data-slot]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        ui.selectedPickupSlot = btn.getAttribute("data-slot");
        renderCart();
      });
    });

    document.getElementById("place-order-btn").addEventListener("click", function () {
      const placeOrderAction = function () {
        const now = Date.now();
        const orderItems = state.cart.map(function (c) {
          const d = getDishById(c.dishId);
          state.portionsUsed[c.dishId] = (state.portionsUsed[c.dishId] || 0) + c.qty;
          return {
            dishId: c.dishId,
            name: d.name,
            chefId: d.chefId,
            price: d.price,
            qty: c.qty,
            note: c.note
          };
        });

        const codeNum = Math.floor(400 + Math.random() * 599);
        const newOrder = {
          id: "ord-" + now,
          code: "HR-" + codeNum,
          dateLabel: formatTodayDate(),
          items: orderItems,
          subtotal: Number(subtotal.toFixed(2)),
          hst: Number(hst.toFixed(2)),
          total: Number(total.toFixed(2)),
          pickupTime: ui.selectedPickupSlot,
          status: "received",
          createdAt: now,
          cookingAt: now + 5000,
          readyAt: now + 20000,
          pickedUpAt: null,
          rated: false,
          ratingValue: null
        };

        state.orders.unshift(newOrder);
        state.cart = [];
        saveState();
        updateTabDot();
        announce("Order " + newOrder.code + " placed.");
        navigate("#order/" + newOrder.id);
      };

      if (!isLoggedIn()) {
        openLoginModal(placeOrderAction);
      } else {
        placeOrderAction();
      }
    });
  }

  // Screen 5: Order Tracker
  function renderOrder(orderId) {
    const el = document.getElementById("screen-order");
    const order = state.orders.find(function (o) { return o.id === orderId; });
    if (!order) {
      el.innerHTML = '<div class="screen-pad stack-16"><a href="#orders" class="btn-link">← Orders</a><p>Order not found.</p></div>';
      return;
    }

    const firstChef = getChefById(order.items[0].chefId);
    const steps = [
      { key: "received", label: "Order received" },
      { key: "cooking", label: "Cooking" },
      { key: "ready", label: "Ready for pickup" },
      { key: "picked_up", label: "Picked up" }
    ];
    const stepIndex = steps.findIndex(function (s) { return s.key === order.status; });

    let headline = "";
    let tagHtml = "";
    if (order.status === "received") {
      headline = "Chef " + firstChef.name + " received your order";
      tagHtml = '<span class="tag tag--today">ORDER RECEIVED</span>';
    } else if (order.status === "cooking") {
      headline = "Chef " + firstChef.name + " is cooking your order";
      tagHtml = '<span class="tag tag--cooking">COOKING</span>';
    } else if (order.status === "ready") {
      headline = "Your order is ready for pickup!";
      tagHtml = '<span class="tag tag--ready">READY FOR PICKUP</span>';
    } else {
      headline = "Picked up — enjoy your meal!";
      tagHtml = '<span class="tag tag--today">PICKED UP</span>';
    }

    const progressHtml = steps.map(function (s, idx) {
      let cls = "progress-step";
      if (idx < stepIndex) cls += " is-done";
      if (idx === stepIndex) cls += " is-current";
      return (
        '<div class="' + cls + '">' +
          '<div class="progress-bar"></div>' +
          '<span class="progress-step-label">' + escapeHtml(s.label) + '</span>' +
        '</div>'
      );
    }).join("");

    const itemsSummary = order.items.map(function (it) {
      return '<li class="row-between"><span>' + it.qty + '× ' + escapeHtml(it.name) + '</span><span>' + formatMoney(it.price * it.qty) + '</span></li>';
    }).join("");

    el.innerHTML =
      '<div class="screen-pad stack-16">' +
        '<a href="#orders" class="btn-link">← Orders</a>' +
        '<div class="stack-8">' +
          '<div>' + tagHtml + '</div>' +
          '<h1 id="order-heading" class="section-heading">' + escapeHtml(headline) + '</h1>' +
          '<p class="body-text text-slate" data-countdown-id="' + escapeHtml(order.id) + '">' +
            (order.status === "ready"
              ? "Ready now at counter"
              : order.status === "picked_up"
                ? "Picked up"
                : "Ready in ~" + getSecondsUntilReady(order) + "s") +
          '</p>' +
        '</div>' +
        '<div class="card stack-16">' +
          '<div class="progress-track" aria-label="Order progress">' + progressHtml + '</div>' +
          '<div class="pickup-code-box stack-4">' +
            '<span class="label-caps text-slate">PICKUP CODE</span>' +
            '<div class="pickup-code">' + escapeHtml(order.code) + '</div>' +
            '<span class="caption text-slate">Pickup at The Humber Room counter · ' + escapeHtml(order.pickupTime) + '</span>' +
          '</div>' +
        '</div>' +
        (order.status === "ready"
          ? '<button type="button" id="picked-up-btn" class="btn-primary btn-full">I picked it up</button>'
          : "") +
        (order.status === "picked_up" && !order.rated
          ? '<a href="#rate/' + escapeHtml(order.id) + '" class="btn-secondary btn-full">Rate Chef ' + escapeHtml(firstChef.name) + '</a>'
          : "") +
        '<div class="card stack-8">' +
          '<h2 style="margin:0;font-size:16px;">Order summary</h2>' +
          '<ul class="stack-4">' + itemsSummary + '</ul>' +
          '<hr class="divider">' +
          '<div class="row-between" style="font-weight:600;"><span>Total (incl. HST)</span><span class="price">' + formatMoney(order.total) + '</span></div>' +
        '</div>' +
      '</div>';

    const pickedBtn = document.getElementById("picked-up-btn");
    if (pickedBtn) {
      pickedBtn.addEventListener("click", function () {
        order.status = "picked_up";
        order.pickedUpAt = Date.now();
        saveState();
        updateTabDot();
        announce("Order marked as picked up.");
        navigate("#rate/" + order.id);
      });
    }
  }

  // Screen 6: Rate your chef
  function renderRate(orderId) {
    const el = document.getElementById("screen-rate");
    const order = state.orders.find(function (o) { return o.id === orderId; });

    if (!order || order.status !== "picked_up") {
      el.innerHTML =
        '<div class="screen-pad stack-16">' +
          '<a href="#orders" class="btn-link">← Orders</a>' +
          '<h1 id="rate-heading" class="section-heading">Rate your chef</h1>' +
          '<div class="card stack-8">' +
            '<p class="body-text">You can only rate chefs from orders you have picked up.</p>' +
            '<a href="#orders" class="btn-secondary">Back to Orders</a>' +
          '</div>' +
        '</div>';
      return;
    }

    if (!isLoggedIn()) {
      el.innerHTML =
        '<div class="screen-pad stack-16">' +
          '<a href="#orders" class="btn-link">← Orders</a>' +
          '<h1 id="rate-heading" class="section-heading">Log in to rate</h1>' +
          '<div class="card stack-12">' +
            '<p class="body-text">Guests can browse, but you need to log in to rate a student chef.</p>' +
            '<button type="button" class="btn-primary" id="rate-login-btn">Log in with Humber</button>' +
          '</div>' +
        '</div>';
      document.getElementById("rate-login-btn").addEventListener("click", function () {
        openLoginModal(function () { renderRate(orderId); });
      });
      return;
    }

    const firstItem = order.items[0];
    const chef = getChefById(firstItem.chefId);

    if (order.rated || ui.rateForm.submittedForOrderId === order.id) {
      el.innerHTML =
        '<div class="screen-pad stack-24">' +
          '<a href="#orders" class="btn-link">← Orders</a>' +
          '<div class="card card-cream stack-16" style="text-align:center;padding:24px;">' +
            '<span class="avatar avatar--copper avatar--lg" style="margin:0 auto;">' + escapeHtml(chef.initials) + '</span>' +
            '<h1 id="rate-heading" class="section-heading">Thanks! Chef ' + escapeHtml(chef.name) + ' will see your feedback.</h1>' +
            '<p class="body-text text-slate">Your public rating helps student chefs grow and keeps campus lunches great.</p>' +
            '<a href="#chef/' + escapeHtml(chef.id) + '" class="btn-primary">View Chef ' + escapeHtml(chef.name) + '\'s profile →</a>' +
            '<a href="#menu" class="btn-secondary">Back to Menu</a>' +
          '</div>' +
        '</div>';
      return;
    }

    // Reset temporary form values when opening a fresh order
    if (ui.rateForm.activeOrderId !== order.id) {
      ui.rateForm = {
        activeOrderId: order.id,
        overall: 0,
        taste: 5,
        portion: 5,
        presentation: 5,
        compliments: [],
        comment: "",
        submittedForOrderId: null
      };
    }

    function renderSubScoreRow(label, key) {
      const val = ui.rateForm[key];
      const pills = [1, 2, 3, 4, 5].map(function (n) {
        return (
          '<button type="button" class="score-pill' + (val === n ? " is-selected" : "") + '" data-subscore="' + key + '" data-val="' + n + '" aria-pressed="' + (val === n) + '">' +
            n +
          '</button>'
        );
      }).join("");
      return '<div class="score-row"><span style="font-weight:500;">' + label + '</span><div class="score-pills">' + pills + '</div></div>';
    }

    const complimentsHtml = DATA.complimentOptions.map(function (comp) {
      const selected = ui.rateForm.compliments.indexOf(comp) !== -1 ? " is-selected" : "";
      return '<button type="button" class="chip' + selected + '" data-comp="' + escapeHtml(comp) + '">' + escapeHtml(comp) + '</button>';
    }).join("");

    el.innerHTML =
      '<div class="screen-pad stack-16">' +
        '<a href="#orders" class="btn-link">← Orders</a>' +
        '<div class="row-center" style="gap:12px;">' +
          '<span class="avatar avatar--lg">' + escapeHtml(chef.initials) + '</span>' +
          '<div class="stack-4">' +
            '<span class="label-caps text-copper">RATE YOUR CHEF</span>' +
            '<h1 id="rate-heading" class="section-heading">Chef ' + escapeHtml(chef.name) + '</h1>' +
            '<span class="caption text-slate">' + escapeHtml(firstItem.name) + '</span>' +
          '</div>' +
        '</div>' +
        '<form id="rate-form" class="stack-16">' +
          '<div class="card stack-8">' +
            '<fieldset class="stars-fieldset">' +
              '<legend class="field-label">Overall rating (required)</legend>' +
              '<div class="stars">' +
                [5, 4, 3, 2, 1].map(function (n) {
                  const checked = ui.rateForm.overall === n ? " checked" : "";
                  return (
                    '<input type="radio" id="star-' + n + '" name="overall" value="' + n + '"' + checked + '>' +
                    '<label for="star-' + n + '" aria-label="' + n + ' star' + (n > 1 ? "s" : "") + '">★</label>'
                  );
                }).join("") +
              '</div>' +
            '</fieldset>' +
            '<p id="rate-error" class="caption" style="color:var(--red);" hidden>Please select an overall star rating.</p>' +
          '</div>' +
          '<div class="card stack-12">' +
            '<h2 style="margin:0;font-size:16px;">Quick scores</h2>' +
            renderSubScoreRow("Taste", "taste") +
            renderSubScoreRow("Portion", "portion") +
            renderSubScoreRow("Presentation", "presentation") +
          '</div>' +
          '<div class="card stack-12">' +
            '<h2 style="margin:0;font-size:16px;">Compliments</h2>' +
            '<div class="row-wrap">' + complimentsHtml + '</div>' +
          '</div>' +
          '<div class="card stack-8">' +
            '<label class="field-label" for="rate-comment">Comment (optional)</label>' +
            '<textarea id="rate-comment" class="textarea input-mist" maxlength="200" placeholder="Share what you liked about the dish...">' + escapeHtml(ui.rateForm.comment) + '</textarea>' +
          '</div>' +
          '<button type="submit" class="btn-primary btn-full">Submit rating</button>' +
        '</form>' +
      '</div>';

    el.querySelectorAll('input[name="overall"]').forEach(function (radio) {
      radio.addEventListener("change", function () {
        ui.rateForm.overall = Number(radio.value);
        document.getElementById("rate-error").hidden = true;
      });
    });

    el.querySelectorAll("[data-subscore]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const key = btn.getAttribute("data-subscore");
        ui.rateForm[key] = Number(btn.getAttribute("data-val"));
        renderRate(order.id);
      });
    });

    el.querySelectorAll("[data-comp]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const comp = btn.getAttribute("data-comp");
        const idx = ui.rateForm.compliments.indexOf(comp);
        if (idx === -1) ui.rateForm.compliments.push(comp);
        else ui.rateForm.compliments.splice(idx, 1);
        renderRate(order.id);
      });
    });

    document.getElementById("rate-comment").addEventListener("input", function (e) {
      ui.rateForm.comment = e.target.value;
    });

    document.getElementById("rate-form").addEventListener("submit", function (e) {
      e.preventDefault();
      if (!ui.rateForm.overall) {
        document.getElementById("rate-error").hidden = false;
        return;
      }

      const newRating = {
        orderId: order.id,
        overall: ui.rateForm.overall,
        taste: ui.rateForm.taste,
        portion: ui.rateForm.portion,
        presentation: ui.rateForm.presentation,
        compliments: ui.rateForm.compliments.slice(),
        comment: ui.rateForm.comment.trim(),
        date: formatTodayDate(),
        dishName: firstItem.name
      };

      if (!state.userRatings[chef.id]) state.userRatings[chef.id] = [];
      state.userRatings[chef.id].unshift(newRating);
      order.rated = true;
      order.ratingValue = ui.rateForm.overall;
      ui.rateForm.submittedForOrderId = order.id;
      saveState();
      announce("Rating submitted for Chef " + chef.name);
      renderRate(order.id);
    });
  }

  // Screen 7: Orders
  function renderOrders() {
    const el = document.getElementById("screen-orders");
    const active = getActiveOrder();
    const past = state.orders.filter(function (o) { return o.status === "picked_up"; });

    let activeHtml = "";
    if (active) {
      const chef = getChefById(active.items[0].chefId);
      const tagClass = active.status === "ready" ? "tag--ready" : active.status === "cooking" ? "tag--cooking" : "tag--today";
      const tagLabel = active.status === "ready" ? "READY FOR PICKUP" : active.status === "cooking" ? "COOKING" : "ORDER RECEIVED";

      activeHtml =
        '<div class="stack-8">' +
          '<h2 class="label-caps text-copper">ACTIVE ORDER</h2>' +
          '<div class="card card-cream stack-12">' +
            '<div class="row-between">' +
              '<span class="tag ' + tagClass + '">' + tagLabel + '</span>' +
              '<strong style="font-family:var(--font-display);font-size:13px;">' + escapeHtml(active.code) + '</strong>' +
            '</div>' +
            '<div>' +
              '<strong style="font-size:17px;">' + escapeHtml(active.items.map(function (i) { return i.qty + "× " + i.name; }).join(", ")) + '</strong>' +
              '<p class="caption text-slate">Chef ' + escapeHtml(chef.name) + ' · <span data-countdown-id="' + escapeHtml(active.id) + '">' + (active.status === "ready" ? "Ready now at counter" : "Ready in ~" + getSecondsUntilReady(active) + "s") + '</span></p>' +
            '</div>' +
            '<a href="#order/' + escapeHtml(active.id) + '" class="btn-primary btn-full">Track order →</a>' +
          '</div>' +
        '</div>';
    }

    const pastHtml = past.length === 0
      ? '<div class="card"><p class="caption text-slate">No past orders yet.</p></div>'
      : '<ul class="stack-12">' + past.map(function (o) {
          const canOrderAgain = o.items.some(function (it) {
            const d = getDishById(it.dishId);
            return d && !isDishSoldOut(d);
          });
          return (
            '<li class="card stack-12">' +
              '<div class="row-between">' +
                '<span class="caption text-slate">' + escapeHtml(o.dateLabel) + ' · ' + escapeHtml(o.code) + '</span>' +
                '<span class="price">' + formatMoney(o.total) + '</span>' +
              '</div>' +
              '<p class="body-text" style="font-weight:500;">' + escapeHtml(o.items.map(function (i) { return i.qty + "× " + i.name; }).join(", ")) + '</p>' +
              '<div class="row-between" style="flex-wrap:wrap;gap:8px;">' +
                (o.rated
                  ? '<span class="tag tag--cooking">RATED ★ ' + o.ratingValue + '</span>'
                  : '<a href="#rate/' + escapeHtml(o.id) + '" class="btn-secondary">Rate chef</a>') +
                (canOrderAgain
                  ? '<button type="button" class="btn-link" data-order-again="' + escapeHtml(o.id) + '">Order again →</button>'
                  : '') +
              '</div>' +
            '</li>'
          );
        }).join("") + '</ul>';

    el.innerHTML =
      '<div class="screen-pad stack-24">' +
        '<h1 id="orders-heading" class="page-title">Orders</h1>' +
        activeHtml +
        '<div class="stack-12">' +
          '<h2 class="label-caps text-slate">PAST ORDERS</h2>' +
          pastHtml +
        '</div>' +
      '</div>';

    el.querySelectorAll("[data-order-again]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const orderId = btn.getAttribute("data-order-again");
        const oldOrder = state.orders.find(function (o) { return o.id === orderId; });
        if (!oldOrder) return;

        const reorderAction = function () {
          oldOrder.items.forEach(function (it) {
            const dish = getDishById(it.dishId);
            if (dish && !isDishSoldOut(dish)) {
              addDishToCart(dish.id, 1, it.note || "");
            }
          });
          navigate("#cart");
        };

        if (!isLoggedIn()) {
          openLoginModal(reorderAction);
        } else {
          reorderAction();
        }
      });
    });
  }

  // Screen 8: Chefs Leaderboard
  function renderChefs() {
    const el = document.getElementById("screen-chefs");
    const sorted = DATA.chefs.slice().sort(function (a, b) {
      return getChefStats(b).avg - getChefStats(a).avg;
    });

    const topChef = sorted[0];
    const topStats = getChefStats(topChef);
    const others = sorted.slice(1);

    const othersHtml = others.map(function (chef) {
      const st = getChefStats(chef);
      return (
        '<li class="card row-between">' +
          '<div class="row-center" style="gap:12px;">' +
            '<span class="avatar">' + escapeHtml(chef.initials) + '</span>' +
            '<div class="stack-4">' +
              '<strong style="font-size:16px;">Chef ' + escapeHtml(chef.name) + '</strong>' +
              '<span class="caption text-slate">' + escapeHtml(chef.program) + '</span>' +
              '<span class="caption"><span style="color:var(--gold);">★</span> ' + st.avg.toFixed(1) + ' (' + st.count + ' ratings)</span>' +
            '</div>' +
          '</div>' +
          '<a href="#chef/' + escapeHtml(chef.id) + '" class="btn-link">View →</a>' +
        '</li>'
      );
    }).join("");

    el.innerHTML =
      '<div class="screen-pad stack-24">' +
        '<div class="stack-4">' +
          '<h1 id="chefs-heading" class="page-title">Student Chefs</h1>' +
          '<p class="caption text-slate">Public ratings from Humber students celebrate great cooking.</p>' +
        '</div>' +
        '<div class="card card-cream stack-12">' +
          '<div class="row-between">' +
            '<span class="tag tag--cooking">TOP CHEF THIS WEEK</span>' +
            '<span style="font-weight:600;"><span style="color:var(--gold);">★</span> ' + topStats.avg.toFixed(1) + '</span>' +
          '</div>' +
          '<div class="row-center" style="gap:12px;">' +
            '<span class="avatar avatar--copper avatar--lg">' + escapeHtml(topChef.initials) + '</span>' +
            '<div class="stack-4">' +
              '<h2 class="section-heading">Chef ' + escapeHtml(topChef.name) + '</h2>' +
              '<span class="caption text-slate">' + escapeHtml(topChef.program) + '</span>' +
              '<span class="caption text-slate">' + topStats.count + ' student ratings</span>' +
            '</div>' +
          '</div>' +
          '<a href="#chef/' + escapeHtml(topChef.id) + '" class="btn-primary btn-full">View Chef ' + escapeHtml(topChef.name) + ' →</a>' +
        '</div>' +
        '<ul class="stack-12">' + othersHtml + '</ul>' +
      '</div>';
  }

  // Screen 9: Individual Chef Profile
  function renderChef(chefId) {
    const el = document.getElementById("screen-chef");
    const chef = DATA.chefs.find(function (c) { return c.id === chefId; });
    if (!chef) {
      el.innerHTML = '<div class="screen-pad stack-16"><a href="#chefs" class="btn-link">← Chefs</a><p>Chef not found.</p></div>';
      return;
    }

    const st = getChefStats(chef);
    const ratings = getChefRatings(chef);
    const chefDishes = DATA.menuToday.filter(function (d) { return d.chefId === chef.id; });

    const complimentsHtml = st.topCompliments.length > 0
      ? st.topCompliments.map(function (c) {
          return '<span class="tag tag--today">' + escapeHtml(c) + '</span>';
        }).join("")
      : '<span class="caption text-slate">No compliments yet.</span>';

    const commentsHtml = ratings.filter(function (r) { return r.comment; }).map(function (r) {
      return (
        '<li class="card stack-4">' +
          '<div class="row-between caption">' +
            '<strong><span style="color:var(--gold);">★</span> ' + r.overall + ' · ' + escapeHtml(r.dishName) + '</strong>' +
            '<span class="text-slate">' + escapeHtml(r.date) + '</span>' +
          '</div>' +
          '<p class="body-text" style="font-size:15px;">"' + escapeHtml(r.comment) + '"</p>' +
        '</li>'
      );
    }).join("");

    const dishesHtml = chefDishes.map(function (d) {
      const soldOut = isDishSoldOut(d);
      return (
        '<li class="card row-between">' +
          '<div class="stack-4">' +
            '<strong class="dish-name" style="font-size:20px;line-height:24px;">' + escapeHtml(d.name) + '</strong>' +
            '<span class="price">' + formatMoney(d.price) + '</span>' +
          '</div>' +
          (soldOut
            ? '<span class="tag tag--soldout">SOLD OUT</span>'
            : '<a href="#dish/' + escapeHtml(d.id) + '" class="btn-link">Order →</a>') +
        '</li>'
      );
    }).join("");

    el.innerHTML =
      '<div class="screen-pad stack-16">' +
        '<a href="#chefs" class="btn-link">← All chefs</a>' +
        '<div class="card stack-12">' +
          '<div class="row-center" style="gap:12px;">' +
            '<span class="avatar avatar--copper avatar--lg">' + escapeHtml(chef.initials) + '</span>' +
            '<div class="stack-4">' +
              '<h1 id="chef-heading" class="section-heading">Chef ' + escapeHtml(chef.name) + '</h1>' +
              '<span class="caption text-slate">' + escapeHtml(chef.program) + '</span>' +
              '<span><strong style="color:var(--gold);">★</strong> ' + st.avg.toFixed(1) + ' (' + st.count + ' ratings)</span>' +
            '</div>' +
          '</div>' +
          '<hr class="divider">' +
          '<div class="row-between" style="text-align:center;">' +
            '<div class="stack-4" style="flex:1;"><span class="caption text-slate">Taste</span><strong>' + st.taste.toFixed(1) + '</strong></div>' +
            '<div class="stack-4" style="flex:1;"><span class="caption text-slate">Portion</span><strong>' + st.portion.toFixed(1) + '</strong></div>' +
            '<div class="stack-4" style="flex:1;"><span class="caption text-slate">Plating</span><strong>' + st.presentation.toFixed(1) + '</strong></div>' +
          '</div>' +
        '</div>' +
        '<div class="stack-8">' +
          '<h2 class="label-caps text-slate">TOP COMPLIMENTS</h2>' +
          '<div class="row-wrap">' + complimentsHtml + '</div>' +
        '</div>' +
        '<div class="stack-8">' +
          '<h2 class="label-caps text-slate">ON TODAY\'S MENU</h2>' +
          '<ul class="stack-8">' + dishesHtml + '</ul>' +
        '</div>' +
        '<div class="stack-8">' +
          '<h2 class="label-caps text-slate">RECENT STUDENT COMMENTS</h2>' +
          '<ul class="stack-8">' + (commentsHtml || '<li class="card caption text-slate">No written comments yet.</li>') + '</ul>' +
        '</div>' +
      '</div>';
  }

  // Screen 10: Profile
  function renderProfile() {
    const el = document.getElementById("screen-profile");
    const loggedIn = isLoggedIn();
    const favDishes = state.favourites.map(getDishById).filter(Boolean);

    const favHtml = favDishes.length === 0
      ? '<div class="card"><p class="caption text-slate">Tap the heart on any dish to save your favourites here.</p></div>'
      : '<ul class="stack-8">' + favDishes.map(function (d) {
          const soldOut = isDishSoldOut(d);
          return (
            '<li class="card row-between">' +
              '<div class="stack-4">' +
                '<strong class="dish-name" style="font-size:20px;line-height:24px;">' + escapeHtml(d.name) + '</strong>' +
                '<span class="price">' + formatMoney(d.price) + '</span>' +
              '</div>' +
              '<div class="row-center">' +
                (soldOut
                  ? '<span class="tag tag--soldout">SOLD OUT</span>'
                  : '<a href="#dish/' + escapeHtml(d.id) + '" class="btn-link">View →</a>') +
                '<button type="button" class="icon-btn is-fav" data-unfav="' + escapeHtml(d.id) + '" aria-label="Remove ' + escapeHtml(d.name) + ' from favourites">' +
                  HEART_FILLED_SVG +
                '</button>' +
              '</div>' +
            '</li>'
          );
        }).join("") + '</ul>';

    el.innerHTML =
      '<div class="screen-pad stack-24">' +
        '<h1 id="profile-heading" class="page-title">Profile</h1>' +
        '<div class="card row-between">' +
          '<div class="row-center" style="gap:12px;">' +
            '<div class="reversed-logo-badge"><img src="assets/logo-reversed.svg" alt="The Humber Room emblem"></div>' +
            '<div class="stack-4">' +
              '<h2 class="section-heading">' + (loggedIn ? escapeHtml(state.user.name) : "Guest") + '</h2>' +
              '<span class="caption text-slate">' + (loggedIn ? "Humber Polytechnic Student" : "Browsing as guest") + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="stack-8">' +
          '<h2 class="label-caps text-slate">FAVOURITE DISHES</h2>' +
          favHtml +
        '</div>' +
        '<div>' +
          (loggedIn
            ? '<button type="button" id="logout-btn" class="btn-secondary btn-full">Log out</button>'
            : '<button type="button" id="profile-login-btn" class="btn-primary btn-full">Log in with Humber</button>') +
        '</div>' +
      '</div>';

    el.querySelectorAll("[data-unfav]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        toggleFavourite(btn.getAttribute("data-unfav"));
        renderProfile();
      });
    });

    const logoutBtn = document.getElementById("logout-btn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", function () {
        state.user = { name: "", isGuest: false, onboarded: false };
        saveState();
        navigate("#welcome");
      });
    }

    const loginBtn = document.getElementById("profile-login-btn");
    if (loginBtn) {
      loginBtn.addEventListener("click", function () {
        openLoginModal(function () { renderProfile(); });
      });
    }
  }

  // Modal event wiring and startup
  document.getElementById("modal-cancel-btn").addEventListener("click", closeLoginModal);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !document.getElementById("login-modal").hidden) {
      closeLoginModal();
    }
  });
  document.getElementById("modal-login-form").addEventListener("submit", function (e) {
    e.preventDefault();
    const val = document.getElementById("modal-name-input").value;
    if (!handleLoginSubmit(val)) return;
    const next = ui.pendingActionAfterLogin;
    closeLoginModal();
    if (typeof next === "function") {
      next();
    } else {
      renderRoute(false);
    }
  });

  window.addEventListener("hashchange", function () {
    renderRoute(true);
  });

  // Keep the 402 × 874 phone fully visible on short desktop windows (never scale up)
  function fitPhoneToWindow() {
    const margin = 32;
    const scale = window.innerWidth <= 430 ? 1 : Math.min(1, (window.innerHeight - margin) / 874, (window.innerWidth - margin) / 402);
    document.documentElement.style.setProperty("--phone-scale", scale.toFixed(4));
  }
  window.addEventListener("resize", fitPhoneToWindow);
  fitPhoneToWindow();

  // Hard lock: the browser page itself can never scroll, only the content inside the phone
  window.addEventListener("scroll", function () {
    if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
  });
  document.addEventListener("touchmove", function (e) {
    if (!e.target.closest(".phone-main, .chips-row, textarea")) e.preventDefault();
  }, { passive: false });
  document.addEventListener("wheel", function (e) {
    if (!e.target.closest(".phone-main")) e.preventDefault();
  }, { passive: false });

  window.setInterval(syncOrderStatuses, 1000);
  syncOrderStatuses();
  renderRoute(true);
})();

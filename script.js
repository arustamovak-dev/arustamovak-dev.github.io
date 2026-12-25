(() => {
  "use strict";

  const header = document.querySelector("#header");
  const menuButton = document.querySelector(".menu-toggle");
  const navigation = document.querySelector("#navigation");
  const desktop = window.matchMedia("(min-width: 768px)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function initMenu() {
    if (!header || !menuButton || !navigation) return;

    function setOpen(open, returnFocus = false) {
      menuButton.setAttribute("aria-expanded", String(open));
      menuButton.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
      header.classList.toggle("is-open", open);
      navigation.hidden = !desktop.matches && !open;
      if (returnFocus) menuButton.focus();
    }

    function syncLayout() {
      const focusWillHide = !desktop.matches && navigation.contains(document.activeElement);
      const buttonHadFocus = document.activeElement === menuButton;
      menuButton.hidden = desktop.matches;
      setOpen(false, focusWillHide);
      if (desktop.matches && buttonHadFocus) navigation.querySelector(".navigation__link").focus();
    }

    header.classList.add("is-enhanced");
    syncLayout();
    desktop.addEventListener("change", syncLayout);
    menuButton.addEventListener("click", () => setOpen(menuButton.getAttribute("aria-expanded") !== "true"));
    navigation.addEventListener("click", (event) => {
      if (event.target.closest("a[href]")) setOpen(false);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") setOpen(false, true);
    });
    document.addEventListener("pointerdown", (event) => {
      if (!header.contains(event.target)) setOpen(false);
    });
    document.addEventListener("focusin", (event) => {
      if (!header.contains(event.target)) setOpen(false);
    });
  }

  function initAnchors() {
    document.querySelectorAll('a[href^="#"]').forEach((link) => {
      const target = document.getElementById(link.getAttribute("href").slice(1));
      if (!target) return;
      link.addEventListener("click", (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        const focusTarget = target.querySelector("h1, h2") || target;
        focusTarget.focus({ preventScroll: true });
        target.querySelectorAll("[data-reveal]").forEach((element) => element.classList.add("is-visible"));
        // Нативный переход сохраняет якорь, историю и поведение без JavaScript.
      });
    });
  }

  function initScrollState() {
    if (!header) return;
    const links = [...document.querySelectorAll('.navigation__link[href^="#"]')];
    const sections = links.map((link) => document.querySelector(link.getAttribute("href")));
    let scheduled = false;

    function update() {
      scheduled = false;
      header.classList.toggle("is-scrolled", window.scrollY > 16);
      const offset = header.getBoundingClientRect().height + 24;
      let current = -1;
      sections.forEach((section, index) => {
        if (section && section.getBoundingClientRect().top <= offset) current = index;
      });
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) current = links.length - 1;
      links.forEach((link, index) => {
        if (index === current) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    }

    function schedule() {
      if (!scheduled) { scheduled = true; window.requestAnimationFrame(update); }
    }
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("pageshow", schedule);
    update();
  }

  const initializedImages = new WeakSet();

  function initImages(root = document) {
    root.querySelectorAll(".media img, .case-image-link img").forEach((image) => {
      if (initializedImages.has(image)) return;
      initializedImages.add(image);
      const media = image.closest(".media, .case-image-link");
      let status = media.querySelector(".image-loading-status");
      if (!status) {
        status = document.createElement("span");
        status.className = "image-loading-status";
        status.setAttribute("role", "status");
        status.append(document.createElement("span"));
        media.append(status);
      }
      function update() {
        const loaded = image.complete && image.naturalWidth > 0;
        const failed = image.complete && !loaded;
        media.classList.toggle("is-loaded", loaded);
        media.classList.toggle("is-loading", !image.complete);
        media.classList.toggle("is-unavailable", failed);
        media.setAttribute("aria-busy", String(!image.complete));
        status.querySelector("span").textContent = failed
          ? "Не удалось загрузить изображение"
          : "Загрузка изображения…";
      }
      image.addEventListener("load", update);
      image.addEventListener("error", update);
      // Covers switch between a poster and an animation; each source has its own load state.
      new MutationObserver(update).observe(image, {
        attributes: true, attributeFilter: ["src", "srcset"]
      });
      update();
    });
  }

  function initBadge() {
    const badge = document.querySelector(".hero__badge");
    if (!badge || reducedMotion.matches) return;
    const image = badge.querySelector("img");
    let inView = !("IntersectionObserver" in window);
    let finished = false;
    let observer;

    function show(animate = false) {
      if (finished) return;
      finished = true;
      badge.classList.remove("is-waiting");
      if (animate) badge.classList.add("is-entering");
      observer?.disconnect();
    }

    function start() {
      if (inView && image.complete && image.naturalWidth > 0) show(!reducedMotion.matches);
    }

    badge.classList.add("is-waiting");
    image.addEventListener("load", start, { once: true });
    image.addEventListener("error", () => show(), { once: true });
    reducedMotion.addEventListener("change", (event) => {
      if (event.matches) {
        show();
        badge.classList.remove("is-entering");
      }
    });
    if (!inView) {
      observer = new IntersectionObserver((entries) => {
        inView = entries.some((entry) => entry.isIntersecting);
        start();
      }, { threshold: 0.15 });
      observer.observe(badge);
    }
    if (image.complete && !image.naturalWidth) show();
    else start();
  }

  function initBadgeSway() {
    const button = document.querySelector(".hero__badge-trigger");
    const image = button?.querySelector("img");
    if (!image || typeof image.animate !== "function") return;
    let sway;
    button.addEventListener("click", () => {
      if (reducedMotion.matches) return;
      const currentTransform = getComputedStyle(image).transform;
      sway?.cancel();
      // Replace only the image sway; the initial drop keeps its own animation.
      image.style.animation = "none";
      sway = image.animate([
        { transform: currentTransform === "none" ? "rotate(0deg)" : currentTransform },
        { transform: "rotate(-4deg)", offset: .16 },
        { transform: "rotate(3deg)", offset: .36 },
        { transform: "rotate(-1.8deg)", offset: .56 },
        { transform: "rotate(.8deg)", offset: .75 },
        { transform: "rotate(-.25deg)", offset: .9 },
        { transform: "rotate(0deg)" }
      ], { duration: 2600, easing: "ease-in-out" });
    });
    reducedMotion.addEventListener("change", event => {
      if (event.matches) sway?.cancel();
    });
  }

  function resetAnimatedPreviews(root = document) {
    root.querySelectorAll("img[data-animated-src]").forEach((image) => {
      if (image.getAttribute("src") !== image.dataset.posterSrc) image.src = image.dataset.posterSrc;
    });
  }

  function initHoverPreviews(root = document) {
    const images = [...root.querySelectorAll("img[data-animated-src]")];
    if (!images.length) return () => {};
    const controller = new AbortController();
    const options = { signal: controller.signal };
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)");
    const touchScroll = window.matchMedia("(hover: none) and (pointer: coarse)");
    const scrollTarget = root === document ? window : root;
    let stopTimer;
    const stopImage = (image) => {
      if (image.getAttribute("src") !== image.dataset.posterSrc) image.src = image.dataset.posterSrc;
    };
    const reset = () => {
      window.clearTimeout(stopTimer);
      images.forEach(stopImage);
    };

    function canPlay(image) {
      if (reducedMotion.matches || document.hidden) return false;
      const activeDialog = document.querySelector("dialog[open]");
      return !activeDialog || activeDialog.contains(image);
    }

    function play(image) {
      if (image.getAttribute("src") !== image.dataset.animatedSrc) image.src = image.dataset.animatedSrc;
    }

    function isVisible(image) {
      const rect = image.getBoundingClientRect();
      const clip = root === document
        ? { top: 0, left: 0, bottom: window.innerHeight, right: window.innerWidth }
        : root.getBoundingClientRect();
      const top = Math.max(0, clip.top);
      const bottom = Math.min(window.innerHeight, clip.bottom);
      if (bottom <= top) return false;
      const visibleHeight = Math.min(rect.bottom, bottom) - Math.max(rect.top, top);
      return rect.width > 0 && rect.height > 0 &&
        visibleHeight > Math.min(rect.height, bottom - top) * .15 &&
        rect.right > Math.max(0, clip.left) && rect.left < Math.min(window.innerWidth, clip.right);
    }

    function onScroll() {
      if (!touchScroll.matches) return;
      images.forEach((image) => {
        if (canPlay(image) && isVisible(image)) play(image);
        else stopImage(image);
      });
      window.clearTimeout(stopTimer);
      stopTimer = window.setTimeout(reset, 180);
    }

    images.forEach((image) => {
      const target = image.closest(".project-card") || image.closest(".media");
      const stop = () => stopImage(image);
      // Мышь запускает анимацию наведением, сенсорный экран — прокруткой.
      target.addEventListener("pointerenter", (event) => {
        if (event.pointerType === "touch" || !canHover.matches || !canPlay(image)) return;
        play(image);
      }, options);
      target.addEventListener("pointerleave", stop, options);
      target.addEventListener("pointercancel", stop, options);
      image.addEventListener("error", () => {
        if (image.getAttribute("src") === image.dataset.animatedSrc) stop();
      }, options);
    });
    scrollTarget.addEventListener("scroll", onScroll, { ...options, passive: true });
    scrollTarget.addEventListener("scrollend", () => { if (touchScroll.matches) reset(); }, options);
    window.addEventListener("blur", reset, options);
    document.addEventListener("visibilitychange", () => { if (document.hidden) reset(); }, options);
    reducedMotion.addEventListener("change", reset, options);
    canHover.addEventListener("change", reset, options);
    touchScroll.addEventListener("change", reset, options);
    return () => { controller.abort(); reset(); };
  }

  let modalPreviewRun = 0;

  function initModalPreview(image) {
    if (!image?.dataset.onceSrc) return () => {};
    // Modal uses a single-pass GIF; hover and scroll remain exclusive to the card.
    delete image.dataset.animatedSrc;
    const controller = new AbortController();
    const options = { signal: controller.signal };
    const stop = () => { image.src = image.dataset.posterSrc; };
    image.addEventListener("error", () => {
      if (image.getAttribute("src") !== image.dataset.posterSrc) stop();
    }, options);
    reducedMotion.addEventListener("change", () => { if (reducedMotion.matches) stop(); }, options);
    document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); }, options);
    if (!reducedMotion.matches && !document.hidden) {
      // A fresh image URL restarts at frame one on each opening, including Safari.
      image.src = `${image.dataset.onceSrc}?play=${++modalPreviewRun}`;
    }
    return () => { controller.abort(); stop(); };
  }

  function createDialogController(dialog, title, onClose = () => {}) {
    if (!dialog || typeof dialog.showModal !== "function") return null;
    const closeButton = dialog.querySelector(".project-dialog__close");
    let opener = null;
    let scrollPosition = { x: 0, y: 0 };
    let backdropPointer = null;

    function open(trigger) {
      if (document.querySelector("dialog[open]")) return;
      resetAnimatedPreviews();
      opener = trigger;
      scrollPosition = { x: window.scrollX, y: window.scrollY };
      dialog.showModal();
      document.body.style.setProperty("--modal-scroll-offset", `-${scrollPosition.y}px`);
      document.body.classList.add("is-modal-open");
      dialog.scrollTop = 0;
      title.focus({ preventScroll: true });
    }

    function outsideDialog(event) {
      const bounds = dialog.getBoundingClientRect();
      return event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom;
    }

    closeButton.addEventListener("click", () => dialog.close());
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      dialog.close();
    });
    dialog.addEventListener("pointerdown", (event) => {
      backdropPointer = event.target === dialog && outsideDialog(event) ? event.pointerId : null;
    });
    dialog.addEventListener("pointerup", (event) => {
      if (event.pointerId === backdropPointer && event.target === dialog && outsideDialog(event)) dialog.close();
      backdropPointer = null;
    });
    dialog.addEventListener("pointercancel", () => { backdropPointer = null; });
    dialog.addEventListener("close", () => {
      document.body.classList.remove("is-modal-open");
      document.body.style.removeProperty("--modal-scroll-offset");
      const root = document.documentElement;
      const previousBehavior = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      window.scrollTo(scrollPosition.x, scrollPosition.y);
      root.style.scrollBehavior = previousBehavior;
      if (opener && opener.isConnected) {
        const focusTarget = opener.closest("[hidden]") ? menuButton : opener;
        focusTarget?.focus({ preventScroll: true });
      }
      opener = null;
      backdropPointer = null;
      onClose();
    });
    return { open };
  }

  function initCaseNavigation(dialog, description) {
    const layout = description.querySelector(".marathon-layout");
    if (!layout) return () => {};
    const sections = [...layout.querySelectorAll("[data-case-nav]")];
    const nav = document.createElement("nav");
    nav.className = "marathon-toc";
    nav.setAttribute("aria-label", "Содержание кейса");
    const links = document.createElement("div");
    links.className = "marathon-toc__links";
    const jump = index => {
      const section = sections[index];
      section.focus({ preventScroll: true });
      section.scrollIntoView({ block: "start", behavior: "instant" });
    };
    const buttons = sections.map((section, index) => {
      section.tabIndex = -1;
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = section.dataset.caseNav;
      if (section.classList.contains("case-hypothesis")) button.className = "is-sub";
      button.addEventListener("click", () => jump(index));
      links.append(button);
      return button;
    });
    nav.append(links);
    layout.prepend(nav);
    const sync = () => {
      if (!nav.getClientRects().length) return;
      const last = dialog.scrollTop + dialog.clientHeight >= dialog.scrollHeight - 2;
      const top = dialog.getBoundingClientRect().top +
        parseFloat(getComputedStyle(sections[0]).scrollMarginTop) + 2;
      let index = 0;
      sections.forEach((section, i) => {
        if (last || section.getBoundingClientRect().top <= top) index = i;
      });
      buttons.forEach((button, i) => {
        if (i === index) button.setAttribute("aria-current", "location");
        else button.removeAttribute("aria-current");
      });
    };
    dialog.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    sync();
    return () => {
      dialog.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }

  function plainClick(event) {
    return event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
  }

  function initComparisons(root) {
    for (const link of root.querySelectorAll("a[data-compare]")) {
      const image = link.querySelector("img");
      // Both screens are in a single PNG. Coordinates exclude the frame and labels.
      const [top, before, after, width, height] = link.dataset.crop.split(" ").map(Number);
      const fullWidth = Number(image.getAttribute("width"));
      const comparison = document.createElement("div");
      comparison.className = "comparison";
      comparison.innerHTML = `
        <div class="comparison__bar">
          <span>До</span>
          <span>После</span>
        </div>
        <div class="comparison__stage">
          <div class="comparison__screen media"></div>
          <div class="comparison__screen media"></div>
          <div class="comparison__divider" aria-hidden="true">
            <span><svg width="26" height="22" viewBox="0 0 26 22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l-6 6 6 6m8-12 6 6-6 6"/></svg></span>
          </div>
          <input type="range" min="0" max="100" value="50" step="1">
        </div>`;
      const stage = comparison.querySelector(".comparison__stage");
      stage.style.aspectRatio = width + " / " + height;
      stage.querySelectorAll(".comparison__screen").forEach((frame, i) => {
        const part = image.cloneNode(false);
        part.className = "";
        part.alt = "";
        part.draggable = false;
        part.style.width = (100 * fullWidth / width) + "%";
        part.style.left = (-100 * (i ? after : before) / width) + "%";
        const offsetY = i && link.dataset.afterTop ? Number(link.dataset.afterTop) : top;
        part.style.top = (-100 * offsetY / height) + "%";
        frame.append(part);
      });

      const range = stage.querySelector("input");
      range.setAttribute("aria-label", link.dataset.compare + ". Сравнение до и после редизайна");
      function updateSplit() {
        stage.style.setProperty("--split", range.value + "%");
        range.setAttribute("aria-valuetext", "До " + range.value + "%, после " + (100 - range.value) + "%");
      }
      range.addEventListener("input", updateSplit);
      updateSplit();

      link.before(comparison);
      link.dataset.alt = image.alt;
      link.className = "comparison__expand";
      link.replaceChildren(link.querySelector(".comparison-open"));
      comparison.querySelector(".comparison__bar").children[0].after(link);
    }
  }

  function initImageViewer(content) {
    const viewer = document.querySelector(".image-viewer");
    const canvas = viewer.querySelector(".image-viewer__canvas");
    const image = canvas.querySelector("img");
    const zoom = viewer.querySelector(".image-viewer__zoom");

    function toggleZoom(event) {
      const rect = image.getBoundingClientRect();
      const atPoint = event.target === image;
      const x = atPoint ? (event.clientX - rect.left) / rect.width : .5;
      const y = atPoint ? (event.clientY - rect.top) / rect.height : 0;
      const enlarged = canvas.classList.toggle("is-zoomed");
      zoom.textContent = enlarged ? "Уменьшить" : "Увеличить";
      zoom.setAttribute("aria-pressed", String(enlarged));
      canvas.scrollLeft = x * image.offsetWidth - canvas.clientWidth / 2;
      canvas.scrollTop = y * image.offsetHeight - canvas.clientHeight / 2;
    }

    content.addEventListener("click", event => {
      const link = event.target.closest(".case-image-link, .comparison__expand");
      if (!link || !plainClick(event)) return;
      event.preventDefault();
      image.alt = link.dataset.alt || link.querySelector("img").alt;
      image.src = link.href;
      viewer.showModal();
      canvas.scrollTo(0, 0);
    });
    zoom.addEventListener("click", toggleZoom);
    image.addEventListener("click", toggleZoom);
    viewer.querySelector(".image-viewer__close").addEventListener("click", () => viewer.close());
    canvas.addEventListener("click", event => { if (event.target === canvas) viewer.close(); });
    viewer.addEventListener("close", () => {
      canvas.classList.remove("is-zoomed");
      zoom.textContent = "Увеличить";
      zoom.setAttribute("aria-pressed", "false");
      image.removeAttribute("src");
    });
    return viewer;
  }

  function initProjectDialogs() {
    const dialog = document.querySelector("#project-dialog");
    const title = document.querySelector("#project-dialog-title");
    const content = document.querySelector("#project-dialog-content");
    const next = document.querySelector("#next-case");
    const pageTitle = document.title;
    const projects = [];
    let active = null;
    let disposeNavigation = () => {};
    let disposePreviews = () => {};
    const controller = createDialogController(dialog, title, () => {
      disposePreviews();
      disposeNavigation();
      content.replaceChildren();
      document.title = pageTitle;
      const previous = active;
      active = null;
      if (location.hash !== previous.trigger.hash) return;
      if (history.state?.fromPortfolio) {
        history.back();
      } else {
        const section = previous.card.closest("section");
        history.replaceState(null, "", "#" + section.id);
        previous.card.scrollIntoView({ block: "center", behavior: "instant" });
      }
    });
    if (!controller) return;
    const viewer = initImageViewer(content);

    function syncProject() {
      const project = projects.find(item => item.trigger.hash === location.hash);
      if (project === active) return;
      if (viewer.open) viewer.close();
      if (!project) {
        if (dialog.open) dialog.close();
        return;
      }
      active = project;
      disposeNavigation();
      disposePreviews();
      const { card, trigger } = project;
      const following = projects[(projects.indexOf(project) + 1) % projects.length];
      next.href = following.trigger.hash;
      next.querySelector("strong").textContent = following.trigger.textContent;
      document.title = trigger.textContent + " — Екатерина Батина";
      resetAnimatedPreviews(card);
      title.textContent = card.querySelector("h3").textContent;
      title.classList.remove("has-logo");
      const logo = card.querySelector(".project-card__logo");
      if (logo) {
        const dialogLogo = logo.cloneNode(true);
        dialogLogo.className = "project-dialog__logo";
        dialogLogo.loading = "eager";
        title.prepend(dialogLogo);
        title.classList.add("has-logo");
      }
      const description = card.querySelector(".project-case__content").cloneNode(true);
      const cover = description.querySelector(".project-case__cover");
      let previewImage;
      if (cover) {
        const preview = card.querySelector(".project-card__preview").cloneNode(true);
        preview.className = "media project-dialog__preview";
        previewImage = preview.querySelector("img");
        previewImage.loading = "eager";
        cover.replaceChildren(preview);
      }
      initComparisons(description);
      content.replaceChildren(description);
      initImages(dialog);
      if (!dialog.open) controller.open(trigger);
      else {
        dialog.scrollTop = 0;
        title.focus({ preventScroll: true });
      }
      disposeNavigation = initCaseNavigation(dialog, description);
      disposePreviews = initModalPreview(previewImage);
    }

    document.querySelectorAll(".project-card").forEach((card) => {
      const details = card.querySelector(".project-case");
      if (!details) return;
      const summary = details.querySelector("summary");
      const heading = summary.querySelector("h3");
      const trigger = document.createElement("a");
      trigger.href = "#" + details.id;
      trigger.className = "project-card__title-button";
      trigger.textContent = heading.textContent;
      trigger.setAttribute("aria-label", summary.getAttribute("aria-label"));
      trigger.setAttribute("aria-haspopup", "dialog");
      trigger.setAttribute("aria-controls", dialog.id);
      projects.push({ card, trigger });
      trigger.addEventListener("click", event => {
        if (!plainClick(event)) return;
        event.preventDefault();
        history.pushState({ fromPortfolio: true }, "", trigger.hash);
        syncProject();
      });
      heading.replaceChildren(trigger);
      // Без JavaScript открытые кейсы раскрываются под карточкой; незавершённые работы остаются статичными.
      details.before(...summary.children);
      details.hidden = true;
      card.classList.add("is-interactive");
    });
    next.addEventListener("click", event => {
      if (!plainClick(event)) return;
      event.preventDefault();
      history.replaceState(history.state, "", next.hash);
      syncProject();
    });
    window.addEventListener("hashchange", syncProject);
    syncProject();
  }

  function initReveal() {
    const elements = [...document.querySelectorAll("[data-reveal]")];
    if (!("IntersectionObserver" in window) || reducedMotion.matches) return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
    elements.forEach((element) => {
      if (element.getBoundingClientRect().top < window.innerHeight) element.classList.add("is-visible");
      else { element.classList.add("is-reveal-ready"); observer.observe(element); }
    });
    function showAll() {
      elements.forEach((element) => element.classList.add("is-visible"));
      observer.disconnect();
    }
    reducedMotion.addEventListener("change", (event) => { if (event.matches) showAll(); });
    window.addEventListener("pageshow", (event) => { if (event.persisted) showAll(); });
  }

  const photoStack = document.querySelector(".about__photo photo-stack");
  const photoHint = document.querySelector(".about__photo-hint");
  if (photoStack && photoHint) {
    photoStack.addEventListener("photo-stack:change", ({ detail }) => {
      photoHint.textContent = detail.busy && detail.index === detail.total - 1
        ? "Фотографии возвращаются на место…"
        : detail.index === detail.total - 1
          ? "Нажмите на последнее фото, чтобы собрать стопку"
          : "Нажмите на фото, чтобы увидеть следующее";
    });
  }

  initMenu();
  initAnchors();
  initScrollState();
  initImages();
  initBadge();
  initBadgeSway();
  initHoverPreviews();
  initProjectDialogs();
  initReveal();
  const year = document.querySelector("#year");
  if (year) year.textContent = new Date().getFullYear();
})();


(() => {
  const SLIDER_SELECTOR = "[data-aurel-slider]";
  const ROTATION_DELAY = 5000;

  const activeSliders = new WeakMap();

  function initializeSlider(slider) {
    if (activeSliders.has(slider)) return;

    const messages = Array.from(
      slider.querySelectorAll("[data-announcement]")
    );

    const previousButton = slider.querySelector("[data-previous]");
    const nextButton = slider.querySelector("[data-next]");
    const controls = slider.querySelector(
      ".aurel-announcement-slider__controls"
    );

    if (messages.length === 0) {
      if (controls) controls.hidden = true;
      return;
    }

    if (messages.length === 1) {
      if (controls) controls.hidden = true;
    }

    let currentIndex = 0;
    let rotationTimer = null;
    let paused = false;

    function showAnnouncement(index) {
      currentIndex = (index + messages.length) % messages.length;

      messages.forEach((message, i) => {
        message.style.display =
          i === currentIndex ? "block" : "none";
      });
    }

    function stopRotation() {
      if (rotationTimer !== null) {
        clearTimeout(rotationTimer);
        rotationTimer = null;
      }
    }

    function scheduleRotation() {
      stopRotation();

      if (messages.length < 2 || paused || document.hidden) {
        return;
      }

      rotationTimer = setTimeout(() => {
        showAnnouncement(currentIndex + 1);
        scheduleRotation();
      }, ROTATION_DELAY);
    }

    function goToNext() {
      showAnnouncement(currentIndex + 1);
      scheduleRotation();
    }

    function goToPrevious() {
      showAnnouncement(currentIndex - 1);
      scheduleRotation();
    }

    function handleFocusIn() {
      paused = true;
      stopRotation();
    }

    function handleFocusOut(event) {
      if (!slider.contains(event.relatedTarget)) {
        paused = false;
        scheduleRotation();
      }
    }

    function handleVisibilityChange() {
      if (document.hidden) {
        stopRotation();
      } else {
        scheduleRotation();
      }
    }

    if (nextButton) {
      nextButton.addEventListener("click", goToNext);
    }

    if (previousButton) {
      previousButton.addEventListener("click", goToPrevious);
    }

    slider.addEventListener("focusin", handleFocusIn);
    slider.addEventListener("focusout", handleFocusOut);

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    showAnnouncement(0);
    scheduleRotation();

    activeSliders.set(slider, {
      cleanup() {
        stopRotation();

        if (nextButton) {
          nextButton.removeEventListener("click", goToNext);
        }

        if (previousButton) {
          previousButton.removeEventListener("click", goToPrevious);
        }

        slider.removeEventListener("focusin", handleFocusIn);
        slider.removeEventListener("focusout", handleFocusOut);

        document.removeEventListener(
          "visibilitychange",
          handleVisibilityChange
        );

        activeSliders.delete(slider);
      }
    });
  }

  function initializeAllSliders(scope = document) {
    if (scope.matches?.(SLIDER_SELECTOR)) {
      initializeSlider(scope);
    }

    scope.querySelectorAll?.(SLIDER_SELECTOR).forEach(initializeSlider);
  }

  function cleanupSliders(scope) {
    const sliders = [];

    if (scope.matches?.(SLIDER_SELECTOR)) {
      sliders.push(scope);
    }

    scope.querySelectorAll?.(SLIDER_SELECTOR).forEach((slider) => {
      sliders.push(slider);
    });

    sliders.forEach((slider) => {
      const instance = activeSliders.get(slider);

      if (instance) {
        instance.cleanup();
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      initializeAllSliders();
    });
  } else {
    initializeAllSliders();
  }

  document.addEventListener("shopify:section:load", (event) => {
    initializeAllSliders(event.target);
  });

  document.addEventListener("shopify:section:unload", (event) => {
    cleanupSliders(event.target);
  });
})();


(() => {
  const SELECTOR = "[data-aurel-carousel]";
  const instances = new WeakMap();

  function initializeCarousel(carousel) {
    if (instances.has(carousel)) return;

    const slides = Array.from(
      carousel.querySelectorAll("[data-carousel-slide]")
    );

    const dots = Array.from(
      carousel.querySelectorAll("[data-carousel-dot]")
    );

    const previousButton = carousel.querySelector(
      "[data-carousel-previous]"
    );

    const nextButton = carousel.querySelector(
      "[data-carousel-next]"
    );

    if (slides.length === 0) return;

    let currentIndex = 0;
    let timer = null;
    let paused = false;

    const autoplay = carousel.dataset.autoplay === "true";
    const interval = Math.max(
      4000,
      Number(carousel.dataset.interval) || 6000
    );

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    function showSlide(index) {
      currentIndex = (index + slides.length) % slides.length;

      slides.forEach((slide, i) => {
        const active = i === currentIndex;

        slide.classList.toggle("is-active", active);
        slide.setAttribute("aria-hidden", String(!active));
      });

      dots.forEach((dot, i) => {
        const active = i === currentIndex;

        dot.classList.toggle("is-active", active);
        dot.setAttribute("aria-current", String(active));
      });
    }

    function stopAutoplay() {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
    }

    function scheduleAutoplay() {
      stopAutoplay();

      if (
        !autoplay ||
        slides.length < 2 ||
        paused ||
        document.hidden ||
        reducedMotion.matches
      ) {
        return;
      }

      timer = setTimeout(() => {
        showSlide(currentIndex + 1);
        scheduleAutoplay();
      }, interval);
    }

    function goToNext() {
      showSlide(currentIndex + 1);
      scheduleAutoplay();
    }

    function goToPrevious() {
      showSlide(currentIndex - 1);
      scheduleAutoplay();
    }

    function handleMouseEnter() {
      paused = true;
      stopAutoplay();
    }

    function handleMouseLeave() {
      paused = false;
      scheduleAutoplay();
    }

    function handleFocusIn() {
      paused = true;
      stopAutoplay();
    }

    function handleFocusOut(event) {
      if (!carousel.contains(event.relatedTarget)) {
        paused = false;
        scheduleAutoplay();
      }
    }

    function handleVisibilityChange() {
      if (document.hidden) {
        stopAutoplay();
      } else {
        scheduleAutoplay();
      }
    }

    function handleMotionChange() {
      scheduleAutoplay();
    }

    const dotHandlers = dots.map((dot, index) => {
      const handler = () => {
        showSlide(index);
        scheduleAutoplay();
      };

      dot.addEventListener("click", handler);
      return handler;
    });

    if (previousButton) {
      previousButton.addEventListener("click", goToPrevious);
    }

    if (nextButton) {
      nextButton.addEventListener("click", goToNext);
    }

    carousel.addEventListener("mouseenter", handleMouseEnter);
    carousel.addEventListener("mouseleave", handleMouseLeave);
    carousel.addEventListener("focusin", handleFocusIn);
    carousel.addEventListener("focusout", handleFocusOut);

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    reducedMotion.addEventListener("change", handleMotionChange);

    showSlide(0);
    scheduleAutoplay();

    instances.set(carousel, {
      cleanup() {
        stopAutoplay();

        if (previousButton) {
          previousButton.removeEventListener("click", goToPrevious);
        }

        if (nextButton) {
          nextButton.removeEventListener("click", goToNext);
        }

        dots.forEach((dot, index) => {
          dot.removeEventListener("click", dotHandlers[index]);
        });

        carousel.removeEventListener("mouseenter", handleMouseEnter);
        carousel.removeEventListener("mouseleave", handleMouseLeave);
        carousel.removeEventListener("focusin", handleFocusIn);
        carousel.removeEventListener("focusout", handleFocusOut);

        document.removeEventListener(
          "visibilitychange",
          handleVisibilityChange
        );

        reducedMotion.removeEventListener("change", handleMotionChange);

        instances.delete(carousel);
      }
    });
  }

  function initializeAll(scope = document) {
    if (scope.matches?.(SELECTOR)) {
      initializeCarousel(scope);
    }

    scope.querySelectorAll?.(SELECTOR).forEach(initializeCarousel);
  }

  function cleanupAll(scope) {
    const carousels = [];

    if (scope.matches?.(SELECTOR)) {
      carousels.push(scope);
    }

    scope.querySelectorAll?.(SELECTOR).forEach((carousel) => {
      carousels.push(carousel);
    });

    carousels.forEach((carousel) => {
      const instance = instances.get(carousel);

      if (instance) {
        instance.cleanup();
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      initializeAll();
    });
  } else {
    initializeAll();
  }

  document.addEventListener("shopify:section:load", (event) => {
    initializeAll(event.target);
  });

  document.addEventListener("shopify:section:unload", (event) => {
    cleanupAll(event.target);
  });
})();

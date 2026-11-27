// 파인템 기업 사이트 — 공통 인터랙션 (모바일 내비게이션, 스크롤 모션, FAQ 아코디언)
(function () {
  "use strict";

  var header = document.querySelector(".site-header");
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".main-nav");

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var isOpen = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(isOpen));
    });

    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  // 현재 페이지 내비게이션 active 표시
  var currentPath = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".main-nav a[data-nav]").forEach(function (link) {
    if (link.getAttribute("href") === currentPath) {
      link.classList.add("active");
    }
  });

  // 스크롤 진입 시 페이드인 (prefers-reduced-motion 환경에서는 CSS에서 즉시 표시 처리)
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var revealEls = document.querySelectorAll(".reveal");

  if (!reduceMotion && "IntersectionObserver" in window && revealEls.length) {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    revealEls.forEach(function (el) {
      observer.observe(el);
    });
  } else {
    revealEls.forEach(function (el) {
      el.classList.add("is-visible");
    });
  }

  // 문의 폼: 실제 제출 대상(이메일/API)이 아직 확정되지 않아, 제출을 막고 안내만 표시
  var contactForm = document.querySelector("#contact-form");
  if (contactForm) {
    contactForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var status = contactForm.querySelector(".form-status");
      if (status) {
        status.textContent =
          "현재 폼은 화면 동작만 구현된 상태입니다. 실제 접수를 위해서는 제출 대상(이메일 주소 또는 API 엔드포인트) 확인이 필요합니다.";
        status.hidden = false;
      }
    });
  }
})();

// 파인템 기업 사이트 — 편집 패널 (미리보기/편집 모드 전용)
//
// 사용법: 아무 페이지 주소 끝에 ?edit=1 을 붙여 접속하면 편집 모드가 켜지고
// (localStorage에 저장되어 다른 페이지로 이동해도 유지됩니다), 좌측 하단에
// '편집' 버튼이 나타납니다. ?edit=0 으로 접속하면 편집 모드가 꺼집니다.
// 일반 방문(이 파라미터 없이, 편집 모드를 켠 적 없는 상태)에서는 이 스크립트가
// 아무 것도 화면에 추가하지 않습니다.
(function () {
  "use strict";

  var STORAGE_MODE_KEY = "finetem:editMode";
  var STORAGE_LOG_KEY = "finetem:editChanges";

  // ---- 편집 모드 on/off (URL 파라미터로 전환, localStorage에 유지) ----
  var params = new URLSearchParams(location.search);
  if (params.has("edit")) {
    if (params.get("edit") === "0") {
      localStorage.removeItem(STORAGE_MODE_KEY);
    } else {
      localStorage.setItem(STORAGE_MODE_KEY, "1");
    }
    params.delete("edit");
    var cleanSearch = params.toString();
    var cleanUrl = location.pathname + (cleanSearch ? "?" + cleanSearch : "") + location.hash;
    if (window.history && window.history.replaceState) {
      window.history.replaceState(null, "", cleanUrl);
    }
  }

  var editModeOn = localStorage.getItem(STORAGE_MODE_KEY) === "1";
  if (!editModeOn) {
    return; // 일반 방문: 아무 것도 하지 않음
  }

  // ---- 패널 전용 스타일시트 삽입 (편집 모드일 때만 로드) ----
  var editorLink = document.createElement("link");
  editorLink.rel = "stylesheet";
  editorLink.href = "assets/css/editor.css";
  document.head.appendChild(editorLink);

  var FONT_OPTIONS = [
    { value: "", label: "기본 (Pretendard)" },
    {
      value: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Apple SD Gothic Neo", sans-serif',
      label: "시스템 UI",
    },
    { value: '"Noto Serif KR", "Nanum Myeongjo", serif', label: "명조 (세리프)" },
    { value: '"SFMono-Regular", Consolas, Menlo, monospace', label: "고정폭 (모노스페이스)" },
  ];

  var TAG_WHITELIST = [
    "H1", "H2", "H3", "H4", "H5",
    "P", "LI", "A", "BUTTON", "SPAN",
    "DT", "DD", "LABEL", "SUMMARY", "TD", "TH", "FIGCAPTION",
  ];

  var changes = loadChanges();
  var selected = null;
  var hoverEl = null;
  var panelOpen = false;

  // ---- 저장소 ----
  function loadChanges() {
    try {
      var raw = localStorage.getItem(STORAGE_LOG_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveChanges() {
    try {
      localStorage.setItem(STORAGE_LOG_KEY, JSON.stringify(changes));
    } catch (e) {
      /* 저장 공간 부족 등은 무시 */
    }
  }

  // ---- 유틸 ----
  function truncate(str, n) {
    str = String(str == null ? "" : str).trim();
    if (str.length <= n) return str;
    return str.slice(0, n) + "…";
  }

  function currentPagePath() {
    var path = location.pathname;
    return path.indexOf("/") === -1 ? "/" + path : path;
  }

  function currentPageLabel() {
    var file = location.pathname.split("/").pop() || "index.html";
    if (file === "" || file === "index.html") return "홈";
    var title = (document.title || "").split("|")[0].trim();
    return title || file;
  }

  function fontLabelForValue(value) {
    for (var i = 0; i < FONT_OPTIONS.length; i++) {
      if (FONT_OPTIONS[i].value === value) return FONT_OPTIONS[i].label;
    }
    return value ? "사용자 지정" : FONT_OPTIONS[0].label;
  }

  function primaryTextNode(el) {
    for (var i = 0; i < el.childNodes.length; i++) {
      var n = el.childNodes[i];
      if (n.nodeType === 3 && n.nodeValue.trim().length > 0) return n;
    }
    return null;
  }

  function isEditableCandidate(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.closest("#finetem-editor-root")) return false;
    if (el.closest(".media-placeholder")) return false;
    if (el.closest(".badge-todo")) return false;
    if (el.getAttribute("aria-hidden") === "true") return false;
    if (TAG_WHITELIST.indexOf(el.tagName) === -1) return false;
    return !!primaryTextNode(el);
  }

  function closestEditable(node) {
    var el = node.nodeType === 3 ? node.parentElement : node;
    while (el && el !== document.documentElement) {
      if (isEditableCandidate(el)) return el;
      el = el.parentElement;
    }
    return null;
  }

  function shortSelector(el) {
    var tag = el.tagName.toLowerCase();
    var cls = Array.prototype.filter
      .call(el.classList, function (c) {
        return c.indexOf("finetem-") !== 0;
      })
      .slice(0, 2)
      .join(".");
    return cls ? tag + "." + cls : tag;
  }

  function nthPath(el) {
    var parts = [];
    var node = el;
    while (node && node.nodeType === 1 && node !== document.body) {
      var tag = node.tagName.toLowerCase();
      var idx = 1;
      var sib = node;
      while ((sib = sib.previousElementSibling)) {
        if (sib.tagName === node.tagName) idx++;
      }
      parts.unshift(tag + ":nth-of-type(" + idx + ")");
      node = node.parentElement;
    }
    return parts.join(">");
  }

  var sectionLabelCache = typeof WeakMap !== "undefined" ? new WeakMap() : null;

  function sectionLabelOf(el) {
    if (el.closest("header.site-header")) return "헤더";
    if (el.closest("footer.site-footer")) return "푸터";

    var section = el.closest("section");
    if (!section) return "본문";

    if (sectionLabelCache && sectionLabelCache.has(section)) {
      return sectionLabelCache.get(section);
    }

    var label = "";
    if (section.id === "flow") label = "이용 흐름";
    if (!label && section.classList.contains("hero")) label = "히어로";
    if (!label) {
      var heading = section.querySelector("h1, h2");
      if (heading && heading.textContent.trim()) {
        label = truncate(heading.textContent, 18);
      }
    }
    if (!label) {
      var allSections = Array.prototype.slice.call(document.querySelectorAll("main section"));
      var idx = allSections.indexOf(section) + 1;
      label = "섹션 " + (idx || "?");
    }

    if (sectionLabelCache) sectionLabelCache.set(section, label);
    return label;
  }

  function typeLabelOf(el) {
    var tag = el.tagName;
    if (/^H[1-5]$/.test(tag)) return "제목";
    if (el.classList.contains("btn")) return "버튼";
    if (tag === "A") return el.closest("header, footer, nav") ? "메뉴/링크" : "링크";
    if (tag === "P" || tag === "LI" || tag === "DD" || tag === "TD" || tag === "TH") return "본문";
    return "텍스트";
  }

  function buttonStyleLabel(el) {
    return el.classList.contains("btn-secondary") ? "테두리" : "채우기";
  }

  function applyButtonStyle(el, style) {
    el.classList.remove("btn-primary", "btn-secondary", "btn-light");
    if (style === "outline") {
      el.classList.add("btn-secondary");
    } else {
      el.classList.add(el.closest(".cta-section") ? "btn-light" : "btn-primary");
    }
  }

  // ---- 변경 기록 ----
  function recordChange(sel, property, before, after, preview) {
    var key = currentPagePath() + "::" + nthPath(sel.el) + "::" + property;
    var existing = null;
    for (var i = 0; i < changes.length; i++) {
      if (changes[i].key === key) {
        existing = changes[i];
        break;
      }
    }
    if (existing) {
      existing.after = after;
      existing.ts = Date.now();
    } else {
      changes.push({
        key: key,
        page: currentPagePath(),
        pageLabel: sel.pageLabel,
        sectionLabel: sel.sectionLabel,
        typeLabel: sel.typeLabel,
        selector: sel.selector,
        property: property,
        before: before,
        after: after,
        preview: preview || "",
        ts: Date.now(),
      });
    }
    saveChanges();
    renderChangeLog();
  }

  function generateReportText() {
    var sorted = changes.slice().sort(function (a, b) {
      if (a.page !== b.page) return a.page < b.page ? -1 : 1;
      if (a.sectionLabel !== b.sectionLabel) return a.sectionLabel < b.sectionLabel ? -1 : 1;
      return a.ts - b.ts;
    });

    var lines = [];
    lines.push("[파인템 사이트 편집 변경사항]");
    lines.push("생성 시각: " + new Date().toLocaleString("ko-KR"));
    lines.push("총 변경 항목: " + sorted.length + "개");
    lines.push("");

    var lastPage = null;
    var lastSection = null;
    sorted.forEach(function (c) {
      if (c.page !== lastPage) {
        lines.push("■ " + c.pageLabel + " (" + c.page + ")");
        lastPage = c.page;
        lastSection = null;
      }
      if (c.sectionLabel !== lastSection) {
        lines.push("- 섹션: " + c.sectionLabel);
        lastSection = c.sectionLabel;
      }
      lines.push("  · 요소: " + c.typeLabel + " (" + c.selector + ")" + (c.preview ? ' — "' + c.preview + '"' : ""));
      lines.push("    속성: " + c.property);
      lines.push("    변경 전: " + (c.before || "(빈 값)"));
      lines.push("    변경 후: " + (c.after || "(빈 값)"));
      lines.push("");
    });

    return lines.join("\n").trim() + "\n";
  }

  function legacyCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch (e) {
      return false;
    }
  }

  function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard
        .writeText(text)
        .then(function () {
          return true;
        })
        .catch(function () {
          return legacyCopy(text);
        });
    }
    return Promise.resolve(legacyCopy(text));
  }

  // ---- 패널 DOM 구성 ----
  var root = document.createElement("div");
  root.id = "finetem-editor-root";
  root.innerHTML =
    '<button type="button" id="finetem-edit-fab" class="finetem-edit-fab" aria-expanded="false" aria-controls="finetem-edit-panel">✎ 편집</button>' +
    '<div id="finetem-edit-panel" class="finetem-edit-panel" hidden role="dialog" aria-label="편집 패널">' +
    '  <div class="finetem-edit-panel-header">' +
    "    <strong>편집 모드</strong>" +
    '    <button type="button" id="finetem-panel-close" class="finetem-panel-close" aria-label="패널 닫기">✕</button>' +
    "  </div>" +
    '  <div class="finetem-edit-panel-body">' +
    '    <p id="finetem-edit-hint" class="finetem-edit-hint">화면에서 수정할 제목·본문·버튼을 클릭(모바일은 탭)하세요.</p>' +
    '    <div id="finetem-edit-form" class="finetem-edit-form" hidden>' +
    '      <div class="finetem-edit-meta">' +
    '        <span id="finetem-sel-page" class="finetem-tag"></span>' +
    '        <span id="finetem-sel-section" class="finetem-tag"></span>' +
    '        <span id="finetem-sel-type" class="finetem-tag"></span>' +
    "      </div>" +
    '      <label class="finetem-edit-field">문구' +
    '        <textarea id="finetem-field-text" rows="2"></textarea>' +
    "      </label>" +
    '      <label class="finetem-edit-field">글꼴' +
    '        <select id="finetem-field-font"></select>' +
    "      </label>" +
    '      <label class="finetem-edit-field">글자 크기 (<span id="finetem-field-size-val"></span>px)' +
    '        <input type="range" id="finetem-field-size" min="10" max="96" step="1" />' +
    "      </label>" +
    '      <div id="finetem-field-btnstyle-wrap" class="finetem-edit-field" hidden>' +
    "        버튼 스타일" +
    '        <div class="finetem-btn-style-options">' +
    '          <button type="button" class="finetem-style-btn" data-style="fill">채우기</button>' +
    '          <button type="button" class="finetem-style-btn" data-style="outline">테두리</button>' +
    "        </div>" +
    "      </div>" +
    "    </div>" +
    '    <ul id="finetem-change-log" class="finetem-change-log"></ul>' +
    "  </div>" +
    '  <div class="finetem-edit-panel-footer">' +
    '    <button type="button" id="finetem-copy-all" class="finetem-copy-btn">변경사항 모두 복사 (<span id="finetem-change-count">0</span>)</button>' +
    '    <button type="button" id="finetem-clear-all" class="finetem-ghost-btn">모두 지우기</button>' +
    "  </div>" +
    '  <p class="finetem-edit-exit"><button type="button" id="finetem-exit-edit-mode" class="finetem-link-btn">편집 모드 종료</button></p>' +
    "</div>" +
    '<div id="finetem-toast" class="finetem-toast" role="status" aria-live="polite" hidden></div>';
  document.body.appendChild(root);

  var fab = document.getElementById("finetem-edit-fab");
  var panel = document.getElementById("finetem-edit-panel");
  var closeBtn = document.getElementById("finetem-panel-close");
  var hintEl = document.getElementById("finetem-edit-hint");
  var formWrap = document.getElementById("finetem-edit-form");
  var selPage = document.getElementById("finetem-sel-page");
  var selSection = document.getElementById("finetem-sel-section");
  var selType = document.getElementById("finetem-sel-type");
  var textField = document.getElementById("finetem-field-text");
  var fontField = document.getElementById("finetem-field-font");
  var sizeField = document.getElementById("finetem-field-size");
  var sizeValueLabel = document.getElementById("finetem-field-size-val");
  var btnStyleWrap = document.getElementById("finetem-field-btnstyle-wrap");
  var btnStyleButtons = Array.prototype.slice.call(root.querySelectorAll(".finetem-style-btn"));
  var logList = document.getElementById("finetem-change-log");
  var copyBtn = document.getElementById("finetem-copy-all");
  var clearBtn = document.getElementById("finetem-clear-all");
  var changeCountEl = document.getElementById("finetem-change-count");
  var exitBtn = document.getElementById("finetem-exit-edit-mode");
  var toastEl = document.getElementById("finetem-toast");

  FONT_OPTIONS.forEach(function (opt) {
    var o = document.createElement("option");
    o.value = opt.value;
    o.textContent = opt.label;
    fontField.appendChild(o);
  });

  var toastTimer = null;
  function showToast(message) {
    toastEl.textContent = message;
    toastEl.hidden = false;
    // 리플로우 후 클래스 적용 (전환 효과를 위해)
    window.requestAnimationFrame(function () {
      toastEl.classList.add("is-visible");
    });
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove("is-visible");
      window.setTimeout(function () {
        toastEl.hidden = true;
      }, 250);
    }, 2600);
  }

  function clearHoverHighlight() {
    if (hoverEl) {
      hoverEl.classList.remove("finetem-hover-target");
      hoverEl = null;
    }
  }

  function clearSelectionHighlight() {
    if (selected && selected.el) {
      selected.el.classList.remove("finetem-selected");
    }
  }

  function highlightActiveStyleButton(style) {
    btnStyleButtons.forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(btn.getAttribute("data-style") === style));
    });
  }

  function renderForm() {
    formWrap.hidden = false;
    hintEl.hidden = true;

    selPage.textContent = "페이지: " + selected.pageLabel;
    selSection.textContent = "섹션: " + selected.sectionLabel;
    selType.textContent = "요소: " + selected.typeLabel;

    textField.value = selected.beforeText;
    fontField.value = selected.beforeFontValue;
    sizeField.value = selected.beforeSizePx;
    sizeValueLabel.textContent = selected.beforeSizePx;

    var isButton = selected.typeLabel === "버튼";
    btnStyleWrap.hidden = !isButton;
    if (isButton) {
      highlightActiveStyleButton(selected.beforeBtnStyle === "테두리" ? "outline" : "fill");
    }
  }

  function selectElement(el) {
    clearSelectionHighlight();
    var computed = window.getComputedStyle(el);
    selected = {
      el: el,
      pageLabel: currentPageLabel(),
      sectionLabel: sectionLabelOf(el),
      typeLabel: typeLabelOf(el),
      selector: shortSelector(el),
      beforeText: (primaryTextNode(el) || {}).nodeValue || "",
      beforeFontValue: el.style.fontFamily || "",
      beforeSizePx: Math.round(parseFloat(computed.fontSize)) || 16,
      beforeBtnStyle: buttonStyleLabel(el),
    };
    el.classList.add("finetem-selected");
    renderForm();
  }

  function renderChangeLog() {
    logList.innerHTML = "";
    changes.forEach(function (c) {
      var li = document.createElement("li");
      li.className = "finetem-change-item";

      var meta = document.createElement("div");
      meta.className = "finetem-change-item-meta";
      meta.textContent = c.pageLabel + " · " + c.sectionLabel + " · " + c.typeLabel + " · " + c.property;

      var diff = document.createElement("div");
      diff.className = "finetem-change-item-diff";
      var beforeSpan = document.createElement("span");
      beforeSpan.className = "finetem-before";
      beforeSpan.textContent = truncate(c.before, 36) || "(빈 값)";
      var afterSpan = document.createElement("span");
      afterSpan.className = "finetem-after";
      afterSpan.textContent = " → " + (truncate(c.after, 36) || "(빈 값)");
      diff.appendChild(beforeSpan);
      diff.appendChild(afterSpan);

      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "finetem-change-item-del";
      delBtn.setAttribute("aria-label", "이 변경사항 삭제");
      delBtn.textContent = "×";
      delBtn.addEventListener("click", function () {
        changes = changes.filter(function (x) {
          return x.key !== c.key;
        });
        saveChanges();
        renderChangeLog();
      });

      li.appendChild(meta);
      li.appendChild(diff);
      li.appendChild(delBtn);
      logList.appendChild(li);
    });
    changeCountEl.textContent = String(changes.length);
  }

  function isMobileViewport() {
    return window.matchMedia("(max-width: 640px)").matches;
  }

  function setPanelOpen(open) {
    panelOpen = open;
    panel.hidden = !open;
    fab.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("finetem-panel-open", open);
    document.documentElement.classList.toggle("finetem-scroll-lock", open && isMobileViewport());
    if (!open) {
      clearSelectionHighlight();
      clearHoverHighlight();
      selected = null;
      formWrap.hidden = true;
      hintEl.hidden = false;
    }
  }

  // ---- 이벤트: 패널 열고/닫기 ----
  fab.addEventListener("click", function () {
    setPanelOpen(!panelOpen);
  });
  closeBtn.addEventListener("click", function () {
    setPanelOpen(false);
  });

  // ---- 이벤트: 화면에서 요소 선택 (hover 미리보기 + 클릭/탭으로 선택) ----
  function onDocMouseOver(e) {
    if (!panelOpen) return;
    if (e.target.closest && e.target.closest("#finetem-editor-root")) return;
    var el = closestEditable(e.target);
    if (el === hoverEl) return;
    clearHoverHighlight();
    if (el && el !== (selected && selected.el)) {
      el.classList.add("finetem-hover-target");
      hoverEl = el;
    }
  }

  function onDocMouseOut() {
    clearHoverHighlight();
  }

  function onDocClick(e) {
    if (!panelOpen) return;
    if (e.target.closest && e.target.closest("#finetem-editor-root")) return;
    var el = closestEditable(e.target);
    if (!el) return;
    e.preventDefault();
    e.stopPropagation();
    selectElement(el);
  }

  document.addEventListener("mouseover", onDocMouseOver);
  document.addEventListener("mouseout", onDocMouseOut);
  document.addEventListener("click", onDocClick, true);

  // ---- 이벤트: 편집 필드 ----
  textField.addEventListener("input", function () {
    if (!selected) return;
    var node = primaryTextNode(selected.el);
    if (!node) return;
    node.nodeValue = textField.value;
    recordChange(selected, "텍스트", selected.beforeText.trim(), textField.value.trim(), truncate(selected.beforeText, 40));
  });

  fontField.addEventListener("change", function () {
    if (!selected) return;
    var val = fontField.value;
    selected.el.style.fontFamily = val;
    recordChange(
      selected,
      "글꼴",
      fontLabelForValue(selected.beforeFontValue),
      fontLabelForValue(val),
      truncate(selected.beforeText, 40)
    );
  });

  sizeField.addEventListener("input", function () {
    if (!selected) return;
    var px = sizeField.value;
    selected.el.style.fontSize = px + "px";
    sizeValueLabel.textContent = px;
    recordChange(selected, "글자 크기", selected.beforeSizePx + "px", px + "px", truncate(selected.beforeText, 40));
  });

  btnStyleButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (!selected) return;
      var style = btn.getAttribute("data-style");
      applyButtonStyle(selected.el, style);
      var afterLabel = style === "outline" ? "테두리" : "채우기";
      recordChange(selected, "버튼 스타일", selected.beforeBtnStyle, afterLabel, truncate(selected.beforeText, 40));
      highlightActiveStyleButton(style);
    });
  });

  // ---- 이벤트: 복사 / 지우기 / 종료 ----
  copyBtn.addEventListener("click", function () {
    if (!changes.length) {
      showToast("복사할 변경사항이 없습니다.");
      return;
    }
    var text = generateReportText();
    copyToClipboard(text).then(function (ok) {
      showToast(ok ? "변경사항을 복사했습니다." : "복사에 실패했습니다. 다시 시도해주세요.");
    });
  });

  clearBtn.addEventListener("click", function () {
    if (!changes.length) return;
    if (!window.confirm("기록된 변경사항을 모두 지울까요? (화면에 적용된 수정 내용은 유지됩니다)")) return;
    changes = [];
    saveChanges();
    renderChangeLog();
  });

  exitBtn.addEventListener("click", function () {
    if (!window.confirm("편집 모드를 종료할까요? 기록된 변경사항은 유지됩니다.")) return;
    localStorage.removeItem(STORAGE_MODE_KEY);
    document.removeEventListener("mouseover", onDocMouseOver);
    document.removeEventListener("mouseout", onDocMouseOut);
    document.removeEventListener("click", onDocClick, true);
    document.body.classList.remove("finetem-panel-open");
    document.documentElement.classList.remove("finetem-scroll-lock");
    editorLink.remove();
    root.remove();
  });

  renderChangeLog();
})();

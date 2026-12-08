(function () {
  var STATUS = {
    todo: { label: "未开始", token: "todo", className: "st-todo" },
    doing: { label: "进行中", token: "doing", className: "st-doing" },
    done: { label: "已完成", token: "done", className: "st-done" }
  };

  var OVERLAP = {
    high: { label: "高", token: "high", rank: 0, className: "ov-high" },
    medium: { label: "中", token: "medium", rank: 1, className: "ov-medium" },
    low: { label: "低", token: "low", rank: 2, className: "ov-low" }
  };
  var OVERLAP_ALIAS = {
    "高": "high",
    "中": "medium",
    "低": "low",
    high: "high",
    medium: "medium",
    low: "low"
  };

  var planState = null;
  var planFilter = "all";
  var compState = null;
  var compOverlap = "all";
  var compDomain = "all";
  var compQuery = "";
  var compSort = { key: "source", dir: 1 };

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function linkify(escaped) {
    return escaped.replace(/https?:\/\/[^\s<]+/g, function (url) {
      var clean = url.replace(/[),.;，。；]+$/g, "");
      var tail = url.slice(clean.length);
      return '<a href="' + clean + '" rel="noopener noreferrer">' + clean + "</a>" + tail;
    });
  }

  function field(value) {
    var text = String(value == null ? "" : value).trim();
    if (!text) return '<span class="muted">未在规划原文中说明</span>';
    return linkify(esc(text));
  }

  function laterDate(a, b) {
    if (!a) return b || "";
    if (!b) return a;
    return a >= b ? a : b;
  }

  function showError(message) {
    var node = document.getElementById("data-error");
    if (!node) return;
    node.hidden = false;
    node.textContent = message;
  }

  function renderUpdated(plan, competitors) {
    var planDate = plan && plan.lastUpdated ? String(plan.lastUpdated) : "";
    var compDate = competitors && competitors.lastUpdated ? String(competitors.lastUpdated) : "";
    var shown = laterDate(planDate, compDate);
    var time = document.getElementById("last-updated");
    var detail = document.getElementById("updated-detail");
    if (time) {
      time.textContent = shown || "日期缺失";
      if (/^\d{4}-\d{2}-\d{2}$/.test(shown)) time.setAttribute("datetime", shown);
    }
    if (detail) {
      detail.textContent =
        "计划 data/plan.json：" +
        (planDate || "未填写") +
        " · 竞品 data/competitors.json：" +
        (compDate || "未填写") +
        "。页面取二者中较新的一天。";
    }
  }

  function countStatus(phases) {
    var counts = { todo: 0, doing: 0, done: 0, other: 0, total: 0 };
    phases.forEach(function (phase) {
      (phase.items || []).forEach(function (item) {
        counts.total += 1;
        if (counts[item.status] != null && item.status !== "other") counts[item.status] += 1;
        else counts.other += 1;
      });
    });
    return counts;
  }

  function bar(done, total) {
    var pct = total ? Math.round((done / total) * 100) : 0;
    return (
      '<div class="bar" role="img" aria-label="已完成 ' +
      done +
      " / " +
      total +
      '"><span style="width:' +
      pct +
      '%"></span></div>'
    );
  }

  function statusBadge(status) {
    var known = STATUS[status];
    if (!known) {
      return '<span class="badge st-other">无法识别 · ' + esc(status || "空") + "</span>";
    }
    return '<span class="badge ' + known.className + '">' + known.label + " · " + known.token + "</span>";
  }

  function renderHero(counts) {
    var node = document.getElementById("hero-progress");
    if (!node) return;
    node.innerHTML =
      "<p class=\"kicker\">计划进度 / Plan progress</p>" +
      "<ul class=\"stats\">" +
      "<li>已完成 " +
      counts.done +
      "</li><li>进行中 " +
      counts.doing +
      "</li><li>未开始 " +
      counts.todo +
      "</li>" +
      (counts.other ? "<li>状态无法识别 " + counts.other + "</li>" : "") +
      "<li>共 " +
      counts.total +
      " 步</li></ul>" +
      bar(counts.done, counts.total);
  }

  function renderPlan() {
    var root = document.getElementById("plan-root");
    if (!root || !planState) return;
    var phases = planState.phases || [];
    var counts = countStatus(phases);
    renderHero(counts);

    var html = phases
      .map(function (phase) {
        var items = phase.items || [];
        var phaseCounts = countStatus([phase]);
        var visible = items.filter(function (item) {
          return planFilter === "all" || item.status === planFilter;
        });
        var list = visible.length
          ? "<ol class=\"task-list\">" +
            visible
              .map(function (item) {
                return (
                  "<li id=\"" +
                  esc(item.id || "") +
                  "\"><div class=\"task-top\">" +
                  statusBadge(item.status) +
                  "<h4>" +
                  esc(item.title || "未命名步骤") +
                  "</h4></div><p>" +
                  esc(item.detail || "") +
                  "</p></li>"
                );
              })
              .join("") +
            "</ol>"
          : "<p class=\"empty\">当前筛选下，这一阶段没有步骤。</p>";
        return (
          "<section class=\"phase\"><div class=\"phase-head\"><h3>" +
          esc(phase.title || "") +
          "</h3><p>" +
          esc(phase.summary || "") +
          "</p><ul class=\"stats\"><li>已完成 " +
          phaseCounts.done +
          " / " +
          phaseCounts.total +
          "</li><li>进行中 " +
          phaseCounts.doing +
          "</li><li>未开始 " +
          phaseCounts.todo +
          "</li></ul>" +
          bar(phaseCounts.done, phaseCounts.total) +
          "</div>" +
          list +
          "</section>"
        );
      })
      .join("");

    root.innerHTML = html;
  }

  function bindPlanFilters() {
    document.querySelectorAll("[data-plan-filter]").forEach(function (button) {
      button.addEventListener("click", function () {
        planFilter = button.getAttribute("data-plan-filter");
        document.querySelectorAll("[data-plan-filter]").forEach(function (other) {
          other.setAttribute("aria-pressed", other === button ? "true" : "false");
        });
        renderPlan();
      });
    });
  }

  function overlapKey(value) {
    return OVERLAP_ALIAS[value] || "";
  }

  function sortMark(key) {
    if (compSort.key !== key) return "none";
    return compSort.dir < 0 ? "descending" : "ascending";
  }

  function sortCompetitors(items) {
    var indexed = items.map(function (item, index) {
      return { item: item, index: index };
    });
    if (compSort.key === "source") {
      return indexed.map(function (row) {
        return row.item;
      });
    }
    indexed.sort(function (a, b) {
      var cmp = 0;
      if (compSort.key === "overlap") {
        var ra = (OVERLAP[overlapKey(a.item.overlap)] || { rank: 9 }).rank;
        var rb = (OVERLAP[overlapKey(b.item.overlap)] || { rank: 9 }).rank;
        cmp = ra - rb;
      } else {
        cmp = String(a.item[compSort.key] || "").localeCompare(String(b.item[compSort.key] || ""), "zh");
      }
      if (cmp === 0) cmp = a.index - b.index;
      return cmp * compSort.dir;
    });
    return indexed.map(function (row) {
      return row.item;
    });
  }

  function sortButton(key, label) {
    return (
      '<button type="button" class="sort-btn" data-sort="' +
      key +
      '" aria-sort="' +
      sortMark(key) +
      '">' +
      label +
      "</button>"
    );
  }

  function renderCompetitors() {
    var root = document.getElementById("competitor-root");
    var count = document.getElementById("competitor-count");
    if (!root || !compState) return;
    var items = compState.competitors || [];
    var query = compQuery.trim().toLowerCase();
    var visible = items.filter(function (item) {
      if (compOverlap !== "all" && overlapKey(item.overlap) !== overlapKey(compOverlap)) return false;
      if (compDomain !== "all" && item.domain !== compDomain) return false;
      if (!query) return true;
      var hay = [item.name, item.org, item.domain, item.summary, item.differentiation, item.date, item.code]
        .join("\n")
        .toLowerCase();
      return hay.indexOf(query) !== -1;
    });
    visible = sortCompetitors(visible);
    if (count) {
      count.textContent =
        "显示 " +
        visible.length +
        " / " +
        items.length +
        " 条。顺序默认按扫描文件（撞车程度）。表头可按重叠、名称、域排序。";
    }
    if (!visible.length) {
      root.innerHTML = '<p class="empty">当前筛选下没有竞品。</p>';
      return;
    }
    var rows = visible
      .map(function (item) {
        var known = OVERLAP[overlapKey(item.overlap)];
        var badge = known
          ? '<span class="ov ' + known.className + '">' + known.label + " · " + known.token + "</span>"
          : '<span class="ov">' + esc(item.overlap || "未标") + "</span>";
        return (
          "<tr><td>" +
          badge +
          "</td><td>" +
          esc(item.name || "") +
          "</td><td>" +
          esc(item.domain || "") +
          "</td><td>" +
          esc(item.date || "") +
          '</td></tr><tr class="comp-detail"><td colspan="4"><p><span class="label">机构</span>' +
          field(item.org) +
          '</p><p><span class="label">链接</span>' +
          field(item.link) +
          '</p><p><span class="label">代码</span>' +
          field(item.code) +
          '</p><p><span class="label">摘要</span>' +
          field(item.summary) +
          '</p><p><span class="label">差异</span>' +
          field(item.differentiation) +
          "</p></td></tr>"
        );
      })
      .join("");
    root.innerHTML =
      '<div class="table-wrap"><table class="comp-table"><thead><tr><th>' +
      sortButton("overlap", "重叠") +
      "</th><th>" +
      sortButton("name", "名称") +
      "</th><th>" +
      sortButton("domain", "域") +
      "</th><th>时间</th></tr></thead><tbody>" +
      rows +
      "</tbody></table></div>";
  }

  function fillDomains() {
    var select = document.getElementById("domain-filter");
    if (!select || !compState) return;
    var domains = {};
    (compState.competitors || []).forEach(function (item) {
      if (item.domain) domains[item.domain] = true;
    });
    Object.keys(domains)
      .sort(function (a, b) {
        return a.localeCompare(b, "zh");
      })
      .forEach(function (domain) {
        var option = document.createElement("option");
        option.value = domain;
        option.textContent = domain;
        select.appendChild(option);
      });
    select.addEventListener("change", function () {
      compDomain = select.value;
      renderCompetitors();
    });
  }

  function bindCompetitorFilters() {
    document.querySelectorAll("[data-overlap-filter]").forEach(function (button) {
      button.addEventListener("click", function () {
        compOverlap = button.getAttribute("data-overlap-filter");
        document.querySelectorAll("[data-overlap-filter]").forEach(function (other) {
          other.setAttribute("aria-pressed", other === button ? "true" : "false");
        });
        renderCompetitors();
      });
    });
    var search = document.getElementById("competitor-search");
    if (search) {
      search.addEventListener("input", function () {
        compQuery = search.value;
        renderCompetitors();
      });
    }
    var root = document.getElementById("competitor-root");
    if (root) {
      root.addEventListener("click", function (event) {
        var button = event.target.closest("[data-sort]");
        if (!button) return;
        var key = button.getAttribute("data-sort");
        if (compSort.key === key) compSort.dir = -compSort.dir;
        else {
          compSort.key = key;
          compSort.dir = 1;
        }
        renderCompetitors();
      });
    }
  }

  function setupToc() {
    var toc = document.getElementById("toc");
    var toggle = document.getElementById("toc-toggle");
    if (toggle && toc) {
      toggle.addEventListener("click", function () {
        var open = toc.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
      });
      toc.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", function () {
          toc.classList.remove("is-open");
          toggle.setAttribute("aria-expanded", "false");
        });
      });
    }
    var links = Array.prototype.slice.call(document.querySelectorAll(".toc a"));
    if (!("IntersectionObserver" in window)) return;
    var byId = {};
    links.forEach(function (link) {
      byId[link.getAttribute("href")] = link;
    });
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var href = "#" + entry.target.id;
          links.forEach(function (link) {
            link.classList.toggle("is-active", link === byId[href]);
          });
        });
      },
      { rootMargin: "-15% 0px -75% 0px", threshold: 0.01 }
    );
    links.forEach(function (link) {
      var section = document.querySelector(link.getAttribute("href"));
      if (section) observer.observe(section);
    });
  }

  function setupCopy() {
    var button = document.getElementById("copy-prompt");
    var pre = document.getElementById("prompt-text");
    if (!button || !pre) return;
    function selectPrompt() {
      var range = document.createRange();
      range.selectNodeContents(pre);
      var selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      try {
        return document.execCommand("copy");
      } catch (err) {
        return false;
      }
    }
    button.addEventListener("click", function () {
      var text = pre.innerText;
      function done(ok) {
        var previous = button.textContent;
        button.textContent = ok ? "已复制" : "已选中，请再复制";
        window.setTimeout(function () {
          button.textContent = previous;
        }, 1600);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(
          function () {
            done(true);
          },
          function () {
            done(selectPrompt());
          }
        );
      } else {
        done(selectPrompt());
      }
    });
  }

  function load() {
    return Promise.all([
      fetch("data/plan.json", { cache: "no-store" }).then(function (res) {
        if (!res.ok) throw new Error("plan");
        return res.json();
      }),
      fetch("data/competitors.json", { cache: "no-store" }).then(function (res) {
        if (!res.ok) throw new Error("competitors");
        return res.json();
      })
    ]).then(function (pair) {
      planState = pair[0];
      compState = Array.isArray(pair[1]) ? { lastUpdated: "", competitors: pair[1] } : pair[1];
      if (compState && !compState.competitors && Array.isArray(compState.items)) {
        compState.competitors = compState.items;
      }
      renderUpdated(planState, compState);
      renderPlan();
      fillDomains();
      renderCompetitors();
    });
  }

  bindPlanFilters();
  bindCompetitorFilters();
  setupToc();
  setupCopy();
  load().catch(function () {
    showError(
      "计划清单或竞品数据没有加载。请用本地 HTTP 服务打开本页（不要直接双击 index.html），并确认 data/plan.json 与 data/competitors.json 可以访问且是合法 JSON。"
    );
  });
})();

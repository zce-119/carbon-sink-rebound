/* =========================================================
   碳汇与回弹 · 科普网站交互脚本
   - 导航与滚动效果
   - 滚动显现动画
   - 数字滚动
   - 回弹渠道切换
   - 能源回弹模拟器
   - 碳汇收益小算盘
   ========================================================= */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 导航 ---------- */
  var nav = $('#nav');
  var navToggle = $('#navToggle');
  var navLinks = $('#navLinks');

  function onScroll() {
    if (nav) nav.classList.toggle('scrolled', window.scrollY > 12);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (navToggle && navLinks) {
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.addEventListener('click', function () {
      var open = navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      navToggle.textContent = open ? '✕' : '☰';
    });
    $$('a', navLinks).forEach(function (link) {
      link.addEventListener('click', function () {
        navLinks.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.textContent = '☰';
      });
    });
  }

  /* ---------- 滚动显现 ---------- */
  var revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -36px 0px' });
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('visible'); });
  }

  /* ---------- 数字滚动 ---------- */
  function animateCount(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
    if (isNaN(target)) return;

    if (prefersReducedMotion) {
      el.textContent = target.toFixed(decimals);
      return;
    }

    var duration = 1500;
    var start = null;

    function step(ts) {
      if (start === null) start = ts;
      var progress = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = (target * eased).toFixed(decimals);
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = target.toFixed(decimals);
      }
    }
    requestAnimationFrame(step);
  }

  var countEls = $$('.count');
  if (countEls.length) {
    if ('IntersectionObserver' in window) {
      var countObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateCount(entry.target);
            countObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.4 });
      countEls.forEach(function (el) { countObserver.observe(el); });
    } else {
      countEls.forEach(animateCount);
    }
  }

  /* ---------- 回弹渠道切换 ---------- */
  var tabButtons = $$('.tab-btn');
  tabButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = btn.getAttribute('data-tab');
      tabButtons.forEach(function (b) {
        var active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      $$('.tab-panel').forEach(function (panel) {
        panel.classList.toggle('active', panel.id === target);
      });
    });
  });

  /* ---------- 能源回弹模拟器 ---------- */
  var effEl = $('#eff');
  var demandEl = $('#demand');

  if (effEl && demandEl) {
    var effOut = $('#effOut');
    var demandOut = $('#demandOut');

    var expSavingEl = $('#expSaving');
    var actSavingEl = $('#actSaving');
    var reboundAmtEl = $('#reboundAmt');
    var reboundRateEl = $('#reboundRate');

    var statusPill = $('#statusPill');
    var statusText = $('#statusText');

    var barBase = $('#barBase');
    var barExpected = $('#barExpected');
    var barActual = $('#barActual');
    var barBaseVal = $('#barBaseVal');
    var barExpectedVal = $('#barExpectedVal');
    var barActualVal = $('#barActualVal');

    var BASE_ENERGY = 100;
    var BAR_MAX_PERCENT = 74;

    function fixed1(n) { return (Math.round(n * 10) / 10).toFixed(1); }

    function formatPercent(v) {
      return (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : v.toFixed(1)) + '%';
    }

    function calculate() {
      var e = parseFloat(effEl.value) / 100;      // 能效提升
      var d = parseFloat(demandEl.value) / 100;   // 需求增长

      // 需求增长是“能效提高、成本下降”引致的响应；
      // 没有能效进步时，不产生这部分引致需求。
      var hasEfficiency = e > 0;
      var expectedEnergy = hasEfficiency ? BASE_ENERGY * (1 - e) : BASE_ENERGY;
      var actualEnergy = hasEfficiency ? BASE_ENERGY * (1 - e) * (1 + d) : BASE_ENERGY;

      var expectedSaving = BASE_ENERGY - expectedEnergy;
      var actualSaving = BASE_ENERGY - actualEnergy;
      var rebound = actualEnergy - expectedEnergy;
      var reboundRate = expectedSaving > 1e-9 ? rebound / expectedSaving : null;

      return {
        e: e, d: d,
        expectedEnergy: expectedEnergy,
        actualEnergy: actualEnergy,
        expectedSaving: expectedSaving,
        actualSaving: actualSaving,
        rebound: rebound,
        reboundRate: reboundRate
      };
    }

    function setStatus(cls, text) {
      statusPill.className = 'status-pill' + (cls ? ' ' + cls : '');
      statusText.textContent = text;
    }

    function update() {
      var r = calculate();

      // 标签
      effOut.textContent = formatPercent(parseFloat(effEl.value));
      demandOut.textContent = formatPercent(parseFloat(demandEl.value));

      // 数字
      expSavingEl.textContent = fixed1(r.expectedSaving);
      actSavingEl.textContent = fixed1(r.actualSaving);
      actSavingEl.classList.toggle('negative', r.actualSaving < -0.05);
      reboundAmtEl.textContent = fixed1(r.rebound);

      if (r.reboundRate === null) {
        reboundRateEl.textContent = '—';
      } else {
        reboundRateEl.textContent = Math.round(r.reboundRate * 100) + '%';
      }

      // 状态
      if (r.e === 0) {
        setStatus('neutral', '没有能效提升，也就没有回弹');
      } else if (r.actualEnergy > BASE_ENERGY + 0.05) {
        setStatus('bad', '逆火：总能耗高于基准');
      } else if (Math.abs(r.actualEnergy - BASE_ENERGY) <= 0.05 && r.d > 0) {
        setStatus('', '完全回弹：节能被全部抵消');
      } else if (r.d === 0) {
        setStatus('good', '无回弹：需求没有响应');
      } else {
        setStatus('', '部分回弹：预期节能被抵消 ' + Math.round(r.reboundRate * 100) + '%');
      }

      // 柱状图
      var maxValue = Math.max(BASE_ENERGY, r.expectedEnergy, r.actualEnergy) * 1.15;
      var baseHeight = Math.max(2, (BASE_ENERGY / maxValue) * BAR_MAX_PERCENT);
      var expectedHeight = Math.max(2, (r.expectedEnergy / maxValue) * BAR_MAX_PERCENT);
      var actualHeight = Math.max(2, (r.actualEnergy / maxValue) * BAR_MAX_PERCENT);

      barBase.style.height = baseHeight + '%';
      barExpected.style.height = expectedHeight + '%';
      barActual.style.height = actualHeight + '%';

      barBaseVal.textContent = fixed1(BASE_ENERGY);
      barExpectedVal.textContent = fixed1(r.expectedEnergy);
      barActualVal.textContent = fixed1(r.actualEnergy);
    }

    [effEl, demandEl].forEach(function (el) {
      el.addEventListener('input', update);
    });

    $$('.preset').forEach(function (btn) {
      btn.addEventListener('click', function () {
        effEl.value = btn.getAttribute('data-eff');
        demandEl.value = btn.getAttribute('data-demand');
        update();
      });
    });

    update();
  }

  /* ---------- 碳汇收益小算盘 ---------- */
  var sinkTypeEl = $('#sinkType');
  var areaEl = $('#area');
  var rateEl = $('#rate');
  var priceEl = $('#price');

  if (sinkTypeEl && areaEl && rateEl && priceEl) {
    var typeOut = $('#typeOut');
    var areaOut = $('#areaOut');
    var rateOut = $('#rateOut');
    var priceOut = $('#priceOut');
    var sinkAmountEl = $('#sinkAmount');
    var sinkRevenueEl = $('#sinkRevenue');

    function formatInt(n) {
      return Math.round(n).toLocaleString('zh-CN');
    }

    function formatOne(n) {
      return n.toLocaleString('zh-CN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    }

    function applyTypeRate() {
      var option = sinkTypeEl.options[sinkTypeEl.selectedIndex];
      var defaultRate = option ? option.getAttribute('data-rate') : null;
      if (defaultRate !== null) rateEl.value = defaultRate;
    }

    function updateSink() {
      var typeText = sinkTypeEl.options[sinkTypeEl.selectedIndex].textContent;
      var area = parseFloat(areaEl.value);
      var rate = parseFloat(rateEl.value);
      var price = parseFloat(priceEl.value);

      typeOut.textContent = typeText;
      areaOut.textContent = formatInt(area) + ' 公顷';
      rateOut.textContent = rate.toFixed(1) + ' 吨/公顷·年';
      priceOut.textContent = Math.round(price) + ' 元/吨';

      var amount = area * rate;              // 吨 CO2e / 年
      var revenueWan = amount * price / 10000; // 万元 / 年

      sinkAmountEl.textContent = formatInt(amount);
      sinkRevenueEl.textContent = formatOne(revenueWan);
    }

    sinkTypeEl.addEventListener('change', function () {
      applyTypeRate();
      updateSink();
    });
    [areaEl, rateEl, priceEl].forEach(function (el) {
      el.addEventListener('input', updateSink);
    });

    updateSink();
  }
})();

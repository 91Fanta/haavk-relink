/**
 * HAAVK Relink 2.0 — Interactive Launch Page Logic
 */

(() => {
  "use strict";

  /* ------------------------------------------------------------------
     1. Sticky Header State & Mobile Drawer
  ------------------------------------------------------------------ */
  const header = document.getElementById("siteHeader");
  const menuToggle = document.getElementById("menuToggle");
  const mobileDrawer = document.getElementById("mobileDrawer");

  const syncHeaderScroll = () => {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 16);
  };

  window.addEventListener("scroll", syncHeaderScroll, { passive: true });
  syncHeaderScroll();

  const setDrawerOpen = (open) => {
    if (!menuToggle || !mobileDrawer) return;
    menuToggle.setAttribute("aria-expanded", String(open));
    mobileDrawer.classList.toggle("is-open", open);
    mobileDrawer.setAttribute("aria-hidden", String(!open));
  };

  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener("click", () => {
      const next = menuToggle.getAttribute("aria-expanded") !== "true";
      setDrawerOpen(next);
    });

    mobileDrawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setDrawerOpen(false));
    });
  }

  /* ------------------------------------------------------------------
     2. Active Navigation Spy, Scroll Reveal & Number Count-Up
  ------------------------------------------------------------------ */
  const navLinks = Array.from(document.querySelectorAll(".nav-link"));
  const sections = Array.from(document.querySelectorAll("main > section[id]"));
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /**
   * Smoothly animate a numeric value from `from` to `to` with ease-out cubic
   */
  const animateNumber = (el, { from = 0, to, decimals = 0, suffix = "", useComma = false, duration = 1250 }) => {
    if (!el) return;
    if (el._countRaf) cancelAnimationFrame(el._countRaf);

    const format = (val) => {
      const fixed = decimals > 0 ? val.toFixed(decimals) : String(Math.round(val));
      if (!useComma) return `${fixed}${suffix}`;
      const [intPart, decPart] = fixed.split(".");
      const formattedInt = Number(intPart).toLocaleString("en-US");
      return decPart !== undefined ? `${formattedInt}.${decPart}${suffix}` : `${formattedInt}${suffix}`;
    };

    if (prefersReducedMotion) {
      el.textContent = format(to);
      return;
    }

    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      // Ease-out quart for crisp Apple keynote deceleration
      const eased = 1 - Math.pow(1 - t, 4);
      const current = from + (to - from) * eased;
      el.textContent = format(current);
      if (t < 1) {
        el._countRaf = requestAnimationFrame(step);
      } else {
        el.textContent = format(to);
        el._countRaf = null;
      }
    };
    el._countRaf = requestAnimationFrame(step);
  };

  const triggerCountUpsIn = (root) => {
    root.querySelectorAll(".count-up").forEach((numEl) => {
      if (numEl.dataset.counted === "true") return;
      numEl.dataset.counted = "true";
      const to = parseFloat(numEl.dataset.countTo || "0");
      const decimals = parseInt(numEl.dataset.countDecimals || "0", 10);
      const suffix = numEl.dataset.countSuffix || "";
      animateNumber(numEl, { from: 0, to, decimals, suffix, duration: 1300 });
    });
  };

  const specMetricFormats = {
    standard: {
      channels: { to: 1024, decimals: 0, suffix: "", useComma: true },
      latency: { to: 0.3, decimals: 1, suffix: " ms", useComma: false },
      weight: { to: 4.2, decimals: 1, suffix: " g", useComma: false },
      battery: { to: 72, decimals: 0, suffix: " h", useComma: false }
    },
    pro: {
      channels: { to: 2048, decimals: 0, suffix: "", useComma: true },
      latency: { to: 0.15, decimals: 2, suffix: " ms", useComma: false },
      weight: { to: 3.9, decimals: 1, suffix: " g", useComma: false },
      battery: { to: 96, decimals: 0, suffix: " h", useComma: false }
    }
  };

  let specsMetricsRevealed = false;
  let currentSpecEdition = "standard";

  const animateSpecMetrics = (edition, fromZero = false) => {
    const cfg = specMetricFormats[edition];
    if (!cfg) return;
    Object.entries(cfg).forEach(([key, spec]) => {
      const el = document.querySelector(`[data-metric="${key}"]`);
      if (!el) return;
      const prev = fromZero ? 0 : parseFloat((el.textContent || "0").replace(/,/g, "")) || 0;
      animateNumber(el, {
        from: prev,
        to: spec.to,
        decimals: spec.decimals,
        suffix: spec.suffix,
        useComma: spec.useComma,
        duration: fromZero ? 1150 : 720
      });
    });
  };

  const revealElements = Array.from(document.querySelectorAll(".reveal"));

  const revealElement = (el) => {
    if (!el || el.classList.contains("is-visible")) return;
    el.classList.add("is-visible");
    triggerCountUpsIn(el);

    if (el.classList.contains("metric-item") && !specsMetricsRevealed) {
      specsMetricsRevealed = true;
      animateSpecMetrics(currentSpecEdition, true);
    }
  };

  // Proactive scroll sweep ensures fast scrolls never leave blank unrevealed gaps
  const sweepVisibleReveals = () => {
    const triggerY = window.innerHeight + 60;
    revealElements.forEach((el) => {
      if (el.classList.contains("is-visible")) return;
      const rect = el.getBoundingClientRect();
      if (rect.top <= triggerY) {
        revealElement(el);
      }
    });
  };

  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            revealElement(entry.target);
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: "0px 0px 80px 0px" }
    );

    revealElements.forEach((el) => revealObserver.observe(el));
    window.addEventListener("scroll", sweepVisibleReveals, { passive: true });
    sweepVisibleReveals();

    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          navLinks.forEach((link) => {
            link.classList.toggle("is-active", link.dataset.section === id);
          });
        });
      },
      { rootMargin: "-40% 0px -50% 0px", threshold: 0 }
    );

    sections.forEach((sec) => sectionObserver.observe(sec));
  } else {
    revealElements.forEach(revealElement);
  }

  /* ------------------------------------------------------------------
     3. Features: Exploded Architecture Layer Inspector & Gen Switcher
  ------------------------------------------------------------------ */
  const layerData = [
    {
      metric: "IP69K 生物体液级全密封 · 三瓣锁定结构",
      desc: "标志性冰蓝半透生物瓷外环搭配三片拉丝银钛分段护甲与 Y 型减震沟槽，居中镶嵌 R 神经状态核心，兼顾亲肤零致敏与极端环境抗冲击防护。"
    },
    {
      metric: "阳极氧化暗钛环 · 独立多腔散热核心仓",
      desc: "精密 CNC 切削的暗钛卡扣固定环与侧壁微槽核心仓构成高刚性防磁屏蔽腔体，隔离外界电磁干扰，确保深脑微弱脉冲信号纯净无失真。"
    },
    {
      metric: "2nm 生物低功耗制程 · 峰值 48 TOPS",
      desc: "圆形高密度多层金铂微电路板集成 H-Core N2 神经协处理器与 DeepPupil 独立安全飞地，功耗低于 12 mW，全天候运行温润无感。"
    },
    {
      metric: "高密多通道柔性排线 · 15 分钟磁感闪充",
      desc: "医用高分子多股柔性排线配合双向锁扣接插件与暗钛圆弧底座，实现 1,024 通道稳定神经传输与无创透皮磁感快充，续航长达 72 小时。"
    }
  ];

  const layerTabs = Array.from(document.querySelectorAll(".layer-tab"));
  const layerMetricEl = document.getElementById("layerMetric");
  const layerDescEl = document.getElementById("layerDesc");

  layerTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const idx = Number(tab.dataset.layer || 0);
      const info = layerData[idx];
      if (!info) return;

      layerTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", String(active));
      });

      if (layerMetricEl) layerMetricEl.textContent = info.metric;
      if (layerDescEl) layerDescEl.textContent = info.desc;
    });
  });

  const genPills = Array.from(document.querySelectorAll("[data-exploded-gen]"));
  const explodedHardwareImg = document.getElementById("explodedHardwareImg");
  const explodedBadgeText = document.getElementById("explodedBadgeText");

  genPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      const gen = pill.dataset.explodedGen;
      genPills.forEach((p) => {
        const active = p === pill;
        p.classList.toggle("is-active", active);
        p.setAttribute("aria-selected", String(active));
      });
      if (explodedHardwareImg) {
        explodedHardwareImg.src =
          gen === "r1" ? "assets/relink1-exploded.png" : "assets/relink2-exploded.png";
        explodedHardwareImg.alt =
          gen === "r1"
            ? "HAAVK Relink 1.0 医疗版官方精密结构爆炸视图"
            : "HAAVK Relink 2.0 官方六层精密结构爆炸视图";
      }
      if (explodedBadgeText) {
        explodedBadgeText.textContent =
          gen === "r1"
            ? "Relink 1.0 医疗康复架构 · 典藏对比"
            : "Relink 2.0 六层精密生物封装";
      }
    });
  });

  /* ------------------------------------------------------------------
     4. Specs: Edition Switcher (Standard / Pro / Compare)
  ------------------------------------------------------------------ */
  const specCatalog = {
    standard: {
      metrics: {
        channels: "1,024",
        latency: "0.3 ms",
        weight: "4.2 g",
        battery: "72 h"
      },
      rows: {
        chip: [
          "H-Core N2 神经协处理器",
          "2nm 超低功耗生物制程 · 48 TOPS 端侧神经解码算力 · 实时自适应降噪引擎"
        ],
        sensor: [
          "1,024 独立高精度通道 · 24 kHz 采样",
          "微伏级神经电信号捕捉 · 覆盖运动皮层、听觉与认知交互区域"
        ],
        body: [
          "直径 22.8 mm × 厚度 3.6 mm · 4.2 g",
          "氧化锆纳米生物陶瓷外壳 · 五级医用钛合金精密边框 · ISO 10993 生物相容认证"
        ],
        connectivity: [
          "Skynet Link 6.0 加密直连 · 蓝牙 6.0 LE · UWB 超宽带",
          "无缝兼容手机、桌面工作站、空间计算设备与哈夫克全生态外设"
        ],
        power: [
          "72 小时连续工作 · 无创透皮磁感应无线快充",
          "充电 15 分钟即可续航 24 小时 · 附赠纳米无菌校准充能仓"
        ],
        security: [
          "DeepPupil™ 独立安全飞地 · IP69K 级全密封",
          "硬件级端侧神经加密 · 意念/磁吸双模物理断联开关 · 防磁抗辐射屏蔽"
        ],
        box: [
          "开箱即享全套精密配件",
          "Relink 2.0 主机 ×1 · 无菌校准充能仓 ×1 · 磁吸贴合套件 ×3 · 编织快充线 ×1 · 哈夫克临床校准卡"
        ]
      }
    },
    pro: {
      metrics: {
        channels: "2,048",
        latency: "0.15 ms",
        weight: "3.9 g",
        battery: "96 h"
      },
      rows: {
        chip: [
          "H-Core N2 Ultra 双核神经矩阵处理器",
          "2nm 强化生物制程 · 96 TOPS 峰值解码算力 · 专享深瞳实时微光视觉重构引擎"
        ],
        sensor: [
          "2,048 独立双阵列超密通道 · 48 kHz 采样",
          "亚微伏级高灵敏捕捉 · 完整覆盖运动、语义、空间感知与精密战术反射链路"
        ],
        body: [
          "直径 22.4 mm × 厚度 3.3 mm · 3.9 g",
          "蓝宝石微晶生物陶瓷 · 航空级一体锻造钛环 · 独立激光雕刻序列号"
        ],
        connectivity: [
          "Skynet Link 6.0 Pro 专用高频链路 · 蓝牙 6.0 LE · 厘米级 UWB 2",
          "支持多终端瞬时意念接力与 4K 视觉信号直连同步"
        ],
        power: [
          "96 小时超长续航 · 极速透皮磁感闪充",
          "内置独立睡眠节能核 · 10 分钟闪充满足全天重载使用 · 附赠钛金无菌校准仓"
        ],
        security: [
          "DeepPupil™ Pro 双量子抗性安全飞地 · IP69K 级全密封",
          "硬件熔断式隐私保护 · 独立生物神经签名认证 · 军规级电磁脉冲屏蔽"
        ],
        box: [
          "Pro 旗舰定制礼盒",
          "Relink 2.0 Pro 主机 ×1 · 钛金无菌校准充能仓 ×1 · 磁吸贴合套件 ×5 · 编织快充线 ×1 · 专属神经医师 VIP 卡"
        ]
      }
    }
  };

  const segButtons = Array.from(document.querySelectorAll(".seg-btn"));
  const metricsStrip = document.getElementById("metricsStrip");
  const specSingleView = document.getElementById("specSingleView");
  const specCompareView = document.getElementById("specCompareView");

  const renderSpecs = (edition) => {
    if (edition === "compare") {
      metricsStrip?.classList.add("is-hidden");
      specSingleView?.classList.add("is-hidden");
      specCompareView?.classList.remove("is-hidden");
      return;
    }

    const data = specCatalog[edition];
    if (!data) return;

    currentSpecEdition = edition;
    metricsStrip?.classList.remove("is-hidden");
    specSingleView?.classList.remove("is-hidden");
    specCompareView?.classList.add("is-hidden");

    animateSpecMetrics(edition, false);

    Object.entries(data.rows).forEach(([key, [title, desc]]) => {
      const container = document.querySelector(`[data-spec="${key}"]`);
      if (!container) return;
      const strong = container.querySelector("strong");
      const span = container.querySelector("span");
      if (strong) strong.textContent = title;
      if (span) span.textContent = desc;
    });
  };

  segButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const edition = btn.dataset.specEdition || "standard";
      segButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });
      renderSpecs(edition);
    });
  });

  /* ------------------------------------------------------------------
     5. Purchase Interactive Configurator & Reservation Modal
  ------------------------------------------------------------------ */
  const state = {
    model: { value: "standard", label: "Relink 2.0 标准版", price: 24999 },
    finish: { value: "cerulean", label: "冰蓝银钛" },
    mode: { value: "noninvasive", label: "无创磁吸贴合版", price: 0 },
    care: { value: "standard-care", label: "标准一年临床质保", price: 0 },
    previewView: "unit"
  };

  const previewEditionLabel = document.getElementById("previewEditionLabel");
  const previewFinishLabel = document.getElementById("previewFinishLabel");
  const previewFinishDot = document.getElementById("previewFinishDot");
  const previewStage = document.getElementById("previewStage");
  const assemblyRig = document.getElementById("assemblyRig");
  const assemblyPulseRing = document.getElementById("assemblyPulseRing");
  const assemblyLayers = Array.from(document.querySelectorAll(".assembly-layer"));
  const finishHint = document.getElementById("finishHint");
  const summaryConfigText = document.getElementById("summaryConfigText");
  const summaryTotal = document.getElementById("summaryTotal");
  const summaryDelta = document.getElementById("summaryDelta");
  const summaryMonthly = document.getElementById("summaryMonthly");

  const formatRMB = (amount) => `RMB ${Math.round(amount).toLocaleString("zh-CN")}`;

  const getTotalPrice = () => state.model.price + state.mode.price + state.care.price;

  const getSummaryString = () =>
    `${state.model.label} · ${state.finish.label} · ${state.mode.label} · ${state.care.label}`;

  let lastAssemblyGen = "r2";
  let displayedTotal = getTotalPrice();
  let displayedMonthly = Math.ceil(displayedTotal / 24);
  let priceAnimRaf = null;
  let priceClassTimer = null;

  const triggerAssemblyPulse = () => {
    if (!assemblyPulseRing) return;
    assemblyPulseRing.classList.remove("is-pulsing");
    void assemblyPulseRing.offsetWidth;
    assemblyPulseRing.classList.add("is-pulsing");
  };

  const animatePurchasePrice = (nextTotal, animate = true) => {
    const prevTotal = displayedTotal;
    const prevMonthly = displayedMonthly;
    const nextMonthly = Math.ceil(nextTotal / 24);
    const diff = nextTotal - prevTotal;

    if (!animate || diff === 0 || prefersReducedMotion) {
      displayedTotal = nextTotal;
      displayedMonthly = nextMonthly;
      if (summaryTotal) summaryTotal.textContent = formatRMB(nextTotal);
      if (summaryMonthly) {
        summaryMonthly.textContent = `或 ${formatRMB(nextMonthly)}/月起（24 期 0 利率）`;
      }
      return;
    }

    const isUp = diff > 0;

    // Trigger directional bump & color flash on total price
    if (summaryTotal) {
      summaryTotal.classList.remove("is-increasing", "is-decreasing");
      void summaryTotal.offsetWidth;
      summaryTotal.classList.add(isUp ? "is-increasing" : "is-decreasing");
      if (priceClassTimer) clearTimeout(priceClassTimer);
      priceClassTimer = setTimeout(() => {
        summaryTotal.classList.remove("is-increasing", "is-decreasing");
      }, 620);
    }

    // Trigger directional floating delta badge (+ RMB X,XXX / - RMB X,XXX)
    if (summaryDelta) {
      const sign = isUp ? "+" : "-";
      summaryDelta.textContent = `${sign} RMB ${Math.abs(diff).toLocaleString("zh-CN")}`;
      summaryDelta.classList.remove("is-up", "is-down");
      void summaryDelta.offsetWidth;
      summaryDelta.classList.add(isUp ? "is-up" : "is-down");
    }

    // Smooth ease-out quart rolling counter for both total & 24-month installment
    if (priceAnimRaf) cancelAnimationFrame(priceAnimRaf);
    const start = performance.now();
    const duration = 560;

    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 4);
      const curTotal = Math.round(prevTotal + (nextTotal - prevTotal) * eased);
      const curMonthly = Math.round(prevMonthly + (nextMonthly - prevMonthly) * eased);

      displayedTotal = curTotal;
      displayedMonthly = curMonthly;

      if (summaryTotal) summaryTotal.textContent = formatRMB(curTotal);
      if (summaryMonthly) {
        summaryMonthly.textContent = `或 ${formatRMB(curMonthly)}/月起（24 期 0 利率）`;
      }

      if (t < 1) {
        priceAnimRaf = requestAnimationFrame(tick);
      } else {
        displayedTotal = nextTotal;
        displayedMonthly = nextMonthly;
        if (summaryTotal) summaryTotal.textContent = formatRMB(nextTotal);
        if (summaryMonthly) {
          summaryMonthly.textContent = `或 ${formatRMB(nextMonthly)}/月起（24 期 0 利率）`;
        }
        priceAnimRaf = null;
      }
    };

    priceAnimRaf = requestAnimationFrame(tick);
  };

  const syncAssemblyLayers = () => {
    const gen = state.finish.value === "white" ? "r1" : "r2";
    if (gen !== lastAssemblyGen) {
      lastAssemblyGen = gen;
      assemblyLayers.forEach((img) => {
        const slot = Number(img.dataset.layerSlot || 0);
        if (gen === "r2" && slot === 6) {
          img.classList.add("is-layer-unused");
        } else {
          img.classList.remove("is-layer-unused");
          img.src = `assets/layers/${gen}-layer${slot}.png`;
        }
      });
    }
    if (assemblyRig) {
      assemblyRig.setAttribute(
        "aria-label",
        `${state.model.label} ${state.finish.label} ${state.previewView === "exploded" ? "内部拆解" : "整机外观"}`
      );
    }
  };

  const updateConfiguratorUI = (animatePrice = true) => {
    const total = getTotalPrice();

    if (previewEditionLabel) previewEditionLabel.textContent = state.model.label;
    if (previewFinishLabel) previewFinishLabel.textContent = state.finish.label;
    if (finishHint) finishHint.textContent = state.finish.label;

    if (previewFinishDot) {
      previewFinishDot.className = `finish-dot finish-dot-${state.finish.value}`;
    }

    if (previewStage) {
      previewStage.dataset.finish = state.finish.value;
      previewStage.dataset.view = state.previewView;
    }

    syncAssemblyLayers();

    if (summaryConfigText) summaryConfigText.textContent = getSummaryString();
    animatePurchasePrice(total, animatePrice);
  };

  document.querySelectorAll("[data-preview-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const view = btn.dataset.previewView || "unit";
      if (view === state.previewView) return;
      state.previewView = view;
      document.querySelectorAll("[data-preview-view]").forEach((p) => {
        const active = p === btn;
        p.classList.toggle("is-active", active);
        p.setAttribute("aria-selected", String(active));
      });
      triggerAssemblyPulse();
      updateConfiguratorUI(false);
    });
  });

  document.querySelectorAll("[data-group]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const group = btn.dataset.group;
      if (!group || !state[group]) return;

      document.querySelectorAll(`[data-group="${group}"]`).forEach((sibling) => {
        sibling.classList.toggle("is-selected", sibling === btn);
      });

      state[group].value = btn.dataset.value || "";
      state[group].label = btn.dataset.label || "";
      if (btn.dataset.price !== undefined) {
        state[group].price = Number(btn.dataset.price) || 0;
      }

      updateConfiguratorUI(true);
    });
  });

  updateConfiguratorUI(false);

  /* Modal Logic */
  const orderModal = document.getElementById("orderModal");
  const openOrderModalBtn = document.getElementById("openOrderModal");
  const closeOrderModalBtn = document.getElementById("closeOrderModal");
  const doneOrderBtn = document.getElementById("doneOrderBtn");
  const orderForm = document.getElementById("orderForm");
  const modalFormState = document.getElementById("modalFormState");
  const modalSuccessState = document.getElementById("modalSuccessState");
  const modalConfigSummary = document.getElementById("modalConfigSummary");
  const modalTotalPrice = document.getElementById("modalTotalPrice");

  const openModal = () => {
    if (!orderModal) return;
    modalFormState?.classList.remove("is-hidden");
    modalSuccessState?.classList.add("is-hidden");
    if (modalConfigSummary) modalConfigSummary.textContent = getSummaryString();
    if (modalTotalPrice) modalTotalPrice.textContent = formatRMB(getTotalPrice());
    orderModal.classList.add("is-open");
    orderModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  };

  const closeModal = () => {
    if (!orderModal) return;
    orderModal.classList.remove("is-open");
    orderModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  };

  openOrderModalBtn?.addEventListener("click", openModal);
  closeOrderModalBtn?.addEventListener("click", closeModal);
  doneOrderBtn?.addEventListener("click", closeModal);

  orderModal?.addEventListener("click", (e) => {
    if (e.target === orderModal) closeModal();
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && orderModal?.classList.contains("is-open")) {
      closeModal();
    }
  });

  orderForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const nameInput = document.getElementById("customerName");
    const centerSelect = document.getElementById("experienceCenter");
    const randCode = Math.floor(1000 + Math.random() * 9000);

    const passCode = document.getElementById("passCode");
    const passName = document.getElementById("passName");
    const passSpec = document.getElementById("passSpec");
    const passCenter = document.getElementById("passCenter");
    const passPrice = document.getElementById("passPrice");

    if (passCode) passCode.textContent = `HAAVK-RLK-2026-${randCode}`;
    if (passName) passName.textContent = (nameInput?.value || "尊贵体验官").trim();
    if (passSpec) passSpec.textContent = `${state.model.label} · ${state.finish.label}`;
    if (passCenter) passCenter.textContent = centerSelect?.value || "哈夫克体验中心";
    if (passPrice) passPrice.textContent = formatRMB(getTotalPrice());

    modalFormState?.classList.add("is-hidden");
    modalSuccessState?.classList.remove("is-hidden");
  });
})();

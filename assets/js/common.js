window.CuotaClara = {
    formatCurrency(amount, locale = 'es-DO', symbol = '$') {
        const safe = Number.isFinite(amount) ? amount : 0;
        return symbol + safe.toLocaleString(locale, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    },

    exportTableToCSV(tableId, filename = 'cuotaclara-tabla.csv') {
        const table = document.getElementById(tableId);
        if (!table) return;
        const rows = Array.from(table.querySelectorAll('tr'));
        const csv = rows.map(row => {
            const cols = Array.from(row.querySelectorAll('th, td'));
            return cols.map(col => {
                const text = col.innerText.replace(/\s+/g, ' ').trim().replace(/"/g, '""');
                return `"${text}"`;
            }).join(',');
        }).join('\n');

        const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    },

    printPDF() {
        window.print();
    },

    shareWhatsApp(message) {
        const url = `https://wa.me/?text=${encodeURIComponent(message)}`;
        window.open(url, '_blank', 'noopener,noreferrer');
    }
};

/* Interactive Fintech Enhancements & Choreographed Motion */
(function initCuotaClaraUX() {
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let isDraggingSlider = false;

    // Configure Chart.js global defaults for modern typography & smooth transitions
    if (window.Chart) {
        Chart.defaults.font.family = "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
        Chart.defaults.color = '#526058';
        Chart.defaults.animation = reducedMotion
            ? false
            : { duration: 360, easing: 'easeOutQuart' };
    }

    // Realistic interactive slider presets by input ID (users can still type any custom value)
    const SLIDER_PRESETS = {
        // index.html (Préstamos ES)
        monto: { min: 10000, max: 3000000, step: 10000 },
        interes: { min: 1, max: 36, step: 0.25 },
        meses: { min: 6, max: 120, step: 1 },
        abonoExtra: { min: 0, max: 25000, step: 500 },
        // hipoteca.html
        precio: { min: 1000000, max: 25000000, step: 100000 },
        inicialPct: { min: 5, max: 70, step: 1 },
        tasa: { min: 4, max: 20, step: 0.1 },
        anios: { min: 5, max: 35, step: 1 },
        seguroMensual: { min: 0, max: 25000, step: 500 },
        // vehiculo.html
        precioAuto: { min: 200000, max: 4500000, step: 25000 },
        inicialAuto: { min: 0, max: 1500000, step: 10000 },
        tasaAuto: { min: 5, max: 28, step: 0.25 },
        plazoAuto: { min: 12, max: 84, step: 6 },
        // interes-compuesto.html
        capInicial: { min: 0, max: 1000000, step: 5000 },
        aporteMensual: { min: 0, max: 50000, step: 500 },
        tasaRend: { min: 1, max: 20, step: 0.25 },
        aniosInv: { min: 1, max: 40, step: 1 },
        // tarjeta-credito.html
        saldoTC: { min: 5000, max: 500000, step: 2500 },
        tasaTC: { min: 12, max: 72, step: 1 },
        pagoTC: { min: 500, max: 50000, step: 250 },
        // en/index.html
        amount: { min: 1000, max: 150000, step: 500 },
        apr: { min: 1, max: 28, step: 0.25 },
        months: { min: 6, max: 120, step: 1 },
        extra: { min: 0, max: 1500, step: 25 },
        // en/mortgage-calculator.html
        homePrice: { min: 50000, max: 1500000, step: 5000 },
        downPct: { min: 0, max: 60, step: 1 },
        mRate: { min: 2, max: 14, step: 0.1 },
        mYears: { min: 5, max: 30, step: 1 },
        taxIns: { min: 0, max: 2000, step: 20 },
        // en/compound-interest.html
        ciInit: { min: 0, max: 250000, step: 1000 },
        ciMo: { min: 0, max: 5000, step: 50 },
        ciRate: { min: 1, max: 16, step: 0.25 },
        ciYrs: { min: 1, max: 40, step: 1 },
        // en/credit-card-payoff.html
        ccBal: { min: 200, max: 50000, step: 100 },
        ccApr: { min: 5, max: 36, step: 0.5 },
        ccPmt: { min: 25, max: 3000, step: 25 },
        // Scenario quick simulators
        eRate: { min: 4, max: 32, step: 0.5 },
        sRate: { min: 3, max: 28, step: 0.5 }
    };

    // Split meter pairs: [principalElementOrInput, interestId, isCompoundSavings]
    const SPLIT_METERS = [
        { boxHeadline: 'cuota-mensual', principalInput: 'monto', interestEl: 'total-intereses', labelsEs: true },
        { boxHeadline: 'cuotaTotal', principalEl: 'montoFinanciar', interestEl: 'totalIntereses', labelsEs: true },
        { boxHeadline: 'cuotaAuto', principalEl: 'financiadoAuto', interestEl: 'interesesAuto', labelsEs: true },
        { boxHeadline: 'saldoFinal', principalEl: 'totalAportado', interestEl: 'interesesGanados', labelsEs: true, compound: true },
        { boxHeadline: 'monthlyPmt', principalInput: 'amount', interestEl: 'totInt', labelsEs: false },
        { boxHeadline: 'mTotal', principalEl: 'mPrin', interestEl: 'mInt', labelsEs: false },
        { boxHeadline: 'ciFinal', principalEl: 'ciContrib', interestEl: 'ciEarned', labelsEs: false, compound: true }
    ];

    function parseMoney(str) {
        if (!str) return 0;
        const cleaned = String(str).replace(/[^0-9.-]/g, '');
        return parseFloat(cleaned) || 0;
    }

    function updateRangeFill(range) {
        const min = parseFloat(range.min) || 0;
        const max = parseFloat(range.max) || 100;
        const val = Math.min(max, Math.max(min, parseFloat(range.value) || 0));
        const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
        range.style.setProperty('--cc-fill', `${pct.toFixed(1)}%`);
    }

    function findCalcHandler() {
        const btn = document.querySelector('.glass-card button.btn-calc[onclick]');
        if (!btn) return null;
        const raw = btn.getAttribute('onclick') || '';
        const match = raw.match(/^([a-zA-Z0-9_]+)\(\)/);
        if (match && typeof window[match[1]] === 'function') {
            return window[match[1]];
        }
        return null;
    }

    function updateSplitMeters() {
        for (const cfg of SPLIT_METERS) {
            const headline = document.getElementById(cfg.boxHeadline);
            if (!headline) continue;
            const box = headline.closest('.result-box');
            if (!box) continue;

            const pVal = cfg.principalInput
                ? (parseFloat(document.getElementById(cfg.principalInput)?.value) || 0)
                : parseMoney(document.getElementById(cfg.principalEl)?.textContent);
            const iVal = parseMoney(document.getElementById(cfg.interestEl)?.textContent);
            const sum = pVal + iVal;
            if (sum <= 0) continue;

            const pPct = Math.round((pVal / sum) * 100);
            const iPct = Math.max(0, 100 - pPct);

            let meter = box.querySelector('.cc-split-meter');
            if (!meter) {
                meter = document.createElement('div');
                meter.className = 'cc-split-meter';
                meter.innerHTML = `
                    <div class="cc-split-bar" role="presentation">
                        <div class="cc-split-seg is-principal"></div>
                        <div class="cc-split-seg is-interest"></div>
                    </div>
                    <div class="cc-split-labels">
                        <span class="cc-lbl-p"></span>
                        <span class="cc-lbl-i"></span>
                    </div>
                `;
                box.appendChild(meter);
            }

            const segP = meter.querySelector('.is-principal');
            const segI = meter.querySelector('.is-interest');
            if (cfg.compound) {
                segI.style.background = '#8CE99A';
                segP.style.background = 'rgba(255, 255, 255, 0.38)';
            }
            segP.style.flexGrow = Math.max(2, pPct);
            segI.style.flexGrow = Math.max(2, iPct);

            const lblP = meter.querySelector('.cc-lbl-p');
            const lblI = meter.querySelector('.cc-lbl-i');
            if (cfg.compound) {
                lblP.textContent = cfg.labelsEs ? `Aportes ${pPct}%` : `Principal ${pPct}%`;
                lblI.textContent = cfg.labelsEs ? `Rendimiento ${iPct}%` : `Growth ${iPct}%`;
            } else {
                lblP.textContent = cfg.labelsEs ? `Capital ${pPct}%` : `Principal ${pPct}%`;
                lblI.textContent = cfg.labelsEs ? `Interés ${iPct}%` : `Interest ${iPct}%`;
            }
        }
    }

    // Smooth rolling number animation on discrete transitions (button click, toggle switch)
    const activeAnimations = new WeakMap();
    function animateCurrencyElement(el, fromVal, toVal) {
        if (reducedMotion || isDraggingSlider || Math.abs(toVal - fromVal) < 0.05) return;
        const text = el.textContent || '';
        if (!text.trim().startsWith('$')) return;

        const prevId = activeAnimations.get(el);
        if (prevId) cancelAnimationFrame(prevId);

        const locale = document.documentElement.lang === 'en' ? 'en-US' : 'es-DO';
        const duration = 300;
        const start = performance.now();

        function tick(now) {
            const t = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - t, 3);
            const cur = fromVal + (toVal - fromVal) * eased;
            el.textContent = '$' + cur.toLocaleString(locale, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });
            if (t < 1) {
                activeAnimations.set(el, requestAnimationFrame(tick));
            } else {
                activeAnimations.delete(el);
            }
        }
        activeAnimations.set(el, requestAnimationFrame(tick));
    }

    document.addEventListener('DOMContentLoaded', () => {
        // 1. Sticky navbar scroll elevation
        const nav = document.querySelector('.cc-navbar');
        if (nav) {
            const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 10);
            window.addEventListener('scroll', onScroll, { passive: true });
            onScroll();
        }

        // 2. Wrap calculator function to update split meter & smooth discrete number rolls
        const calcFn = findCalcHandler();
        const headlineEl = document.querySelector('.result-box .text-gradient, .result-box #eOut, .result-box #sOut');

        function runLiveCalc(discrete = false) {
            if (!calcFn) return;
            const prevVal = headlineEl ? parseMoney(headlineEl.textContent) : 0;
            if (window.Chart && !reducedMotion) {
                Chart.defaults.animation = isDraggingSlider
                    ? { duration: 0 }
                    : { duration: 340, easing: 'easeOutQuart' };
            }
            calcFn();
            updateSplitMeters();
            if (discrete && headlineEl) {
                const nextVal = parseMoney(headlineEl.textContent);
                if (prevVal > 0 && nextVal > 0 && prevVal !== nextVal) {
                    animateCurrencyElement(headlineEl, prevVal, nextVal);
                }
            }
        }

        // 3. Inject synchronized interactive range sliders beneath numeric inputs
        document.querySelectorAll('.glass-card input[type="number"]').forEach(numInput => {
            const cfg = SLIDER_PRESETS[numInput.id];
            if (!cfg) return;
            const group = numInput.closest('.input-group') || numInput;
            if (group.parentElement.querySelector('.cc-range-wrap')) return;

            const wrap = document.createElement('div');
            wrap.className = 'cc-range-wrap no-print';
            const range = document.createElement('input');
            range.type = 'range';
            range.className = 'cc-range';
            range.min = String(cfg.min);
            range.max = String(Math.max(cfg.max, parseFloat(numInput.value) || cfg.max));
            range.step = String(cfg.step);
            range.value = numInput.value;
            range.setAttribute('aria-label', (numInput.labels?.[0]?.textContent || numInput.id).trim());
            updateRangeFill(range);

            wrap.appendChild(range);
            group.insertAdjacentElement('afterend', wrap);

            const startDrag = () => { isDraggingSlider = true; };
            const endDrag = () => { isDraggingSlider = false; };
            range.addEventListener('pointerdown', startDrag);
            range.addEventListener('pointerup', endDrag);
            range.addEventListener('pointercancel', endDrag);

            range.addEventListener('input', () => {
                numInput.value = range.value;
                updateRangeFill(range);
                if (numInput.oninput) {
                    numInput.oninput();
                } else {
                    runLiveCalc(false);
                }
            });

            numInput.addEventListener('input', () => {
                const v = parseFloat(numInput.value);
                if (Number.isFinite(v) && v >= 0) {
                    if (v > parseFloat(range.max)) range.max = String(v);
                    range.value = String(v);
                    updateRangeFill(range);
                    if (!numInput.oninput) runLiveCalc(false);
                }
            });
        });

        // 4. Live recalculation when toggling segmented radio switches
        document.querySelectorAll('.glass-card input[type="radio"].btn-check').forEach(radio => {
            radio.addEventListener('change', () => runLiveCalc(true));
        });

        // Hook calculate button clicks for smooth rolling feedback
        const calcBtn = document.querySelector('.glass-card button.btn-calc[onclick]');
        if (calcBtn && calcFn) {
            calcBtn.removeAttribute('onclick');
            calcBtn.addEventListener('click', () => runLiveCalc(true));
        }

        // Initial split meter render after page's own DOMContentLoaded calculator runs
        setTimeout(updateSplitMeters, 30);

        // 5. Scroll-triggered entrance choreography for below-the-fold cards
        if (!reducedMotion && 'IntersectionObserver' in window) {
            const targets = document.querySelectorAll('.tool-card, .content-card');
            const io = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('is-visible');
                        io.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });

            targets.forEach((el, idx) => {
                const rect = el.getBoundingClientRect();
                // Keep anything already in the initial viewport immediately visible
                if (rect.top < window.innerHeight * 0.92) return;
                const colDelay = (idx % 4) * 45;
                el.style.setProperty('--cc-delay', `${colDelay}ms`);
                el.classList.add('cc-reveal');
                io.observe(el);
            });
        }
    });
})();

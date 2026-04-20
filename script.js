/* ============================================
   PAYTM PERSONAL LOAN — INTERACTIVE LOGIC
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  initApplyForm();
  initEMICalculator();
  initEligibilityChecker();
  initLoanTabs();
  initFAQAccordion();
  initScrollAnimations();
  initFloatingCTA();
  initStatsCounter();
  initMarquee();
});

/* ============================================
   1. NAVBAR — Scroll + Hamburger
   ============================================ */
function initNavbar() {
  const navbar   = document.getElementById('navbar');
  const hamburger = document.getElementById('hamburger');
  const navLinks  = document.getElementById('navLinks');

  // Scroll state
  window.addEventListener('scroll', () => {
    if (window.scrollY > 60) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  }, { passive: true });

  // Hamburger toggle
  hamburger?.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open');
    hamburger.setAttribute('aria-expanded', open);
    hamburger.style.opacity = open ? '0.7' : '1';
  });

  // Close nav on anchor click (mobile)
  navLinks?.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      hamburger?.setAttribute('aria-expanded', false);
    });
  });

  // Smooth active link highlight on scroll
  const sections = document.querySelectorAll('section[id]');
  window.addEventListener('scroll', () => {
    let current = '';
    sections.forEach(s => {
      if (window.scrollY >= s.offsetTop - 120) current = s.id;
    });
    navLinks?.querySelectorAll('a').forEach(link => {
      link.classList.remove('active-link');
      if (link.getAttribute('href') === '#' + current) link.classList.add('active-link');
    });
  }, { passive: true });
}

/* ============================================
   2. APPLY FORM — Step 1 → Step 2
   ============================================ */
function initApplyForm() {
  const form      = document.getElementById('applyForm');
  const step1     = document.getElementById('step1');
  const step2     = document.getElementById('step2');
  const backBtn   = document.getElementById('backBtn');
  const formError = document.getElementById('formError');

  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const mobile      = document.getElementById('mobile')?.value.trim();
    const pan         = document.getElementById('pan')?.value.trim().toUpperCase();
    const email       = document.getElementById('email')?.value.trim();
    const empType     = document.getElementById('empType')?.value;

    // Validation
    if (!mobile || !/^[6-9]\d{9}$/.test(mobile)) {
      formError.textContent = 'Please enter a valid 10-digit mobile number (starting with 6–9).';
      document.getElementById('mobile')?.focus();
      return;
    }

    if (!pan || !/^[A-Z]{5}[A-Z0-9]{4}[A-Z]$/.test(pan)) {
      formError.textContent = 'Please enter a valid 10-digit PAN number.';
      document.getElementById('pan')?.focus();
      return;
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      formError.textContent = 'Please enter a valid email address.';
      document.getElementById('email')?.focus();
      return;
    }

    if (!empType) {
      formError.textContent = 'Please select your employment type.';
      return;
    }

    formError.textContent = '';

    // Calculate offer based on employment type
    let   maxAmount = 0;
    let   rate      = '0.75%';

    if (empType === 'self-employed') {
      maxAmount = 1200000;
      rate      = '0.75%';
    } else {
      maxAmount = 1500000;
      rate      = '0.75%';
    }

    document.getElementById('offerAmount').textContent = '₹' + maxAmount.toLocaleString('en-IN');
    document.getElementById('offerRate').textContent = '@ ' + rate + ' p.m. interest rate';

    // Transition to step 2
    step1.classList.remove('active');
    step2.classList.add('active');

    trackEvent('ApplyForm', 'OfferShown', 'Type:' + empType);
  });

  backBtn?.addEventListener('click', () => {
    step2.classList.remove('active');
    step1.classList.add('active');
  });
}

/* ============================================
   3. EMI CALCULATOR
   ============================================ */
function initEMICalculator() {
  const amountSlider  = document.getElementById('loanAmount');
  const tenureSlider  = document.getElementById('loanTenure');
  const rateSlider    = document.getElementById('interestRate');
  const amountInput   = document.getElementById('amountInput');

  if (!amountSlider) return;

  function fmt(n) { return Math.round(n).toLocaleString('en-IN'); }

  function calculate() {
    const P = parseFloat(amountSlider.value);
    const r = parseFloat(rateSlider.value) / 12 / 100;
    const n = parseInt(tenureSlider.value, 10);

    const emi          = r === 0 ? P / n : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    const totalPayment = emi * n;
    const totalInterest = totalPayment - P;

    document.getElementById('emiResult').textContent      = fmt(emi);
    document.getElementById('totalInterest').textContent  = fmt(totalInterest);
    document.getElementById('totalPayable').textContent   = fmt(totalPayment);
    document.getElementById('loanAmountStatic').textContent = fmt(P);
    document.getElementById('tenureVal').textContent      = n;
    document.getElementById('rateVal').textContent        = parseFloat(rateSlider.value).toFixed(2);

    if (amountInput) amountInput.value = Math.round(P);

    // Update slider gradient
    updateSliderFill(amountSlider);
    updateSliderFill(tenureSlider);
    updateSliderFill(rateSlider);

    drawDonut('emiChart', P, totalInterest, '#00BAF2', 'rgba(255,255,255,0.12)');
  }

  // Sync range ↔ number input for amount
  amountSlider.addEventListener('input', () => {
    calculate();
  });
  amountInput?.addEventListener('input', () => {
    let val = parseInt(amountInput.value, 10);
    val = Math.min(Math.max(val || 10000, 10000), 500000);
    amountSlider.value = val;
    calculate();
  });

  tenureSlider.addEventListener('input', calculate);
  rateSlider.addEventListener('input', calculate);

  calculate(); // initial render
}

function updateSliderFill(slider) {
  const min = parseFloat(slider.min);
  const max = parseFloat(slider.max);
  const val = parseFloat(slider.value);
  const pct = ((val - min) / (max - min)) * 100;
  slider.style.background = `linear-gradient(to right, #00BAF2 ${pct}%, #E5E7EB ${pct}%)`;
}

/* ============================================
   4. DONUT CHART (Canvas)
   ============================================ */
function drawDonut(canvasId, principal, interest, color1, color2) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx   = canvas.getContext('2d');
  const total = principal + interest;
  const cx    = canvas.width / 2;
  const cy    = canvas.height / 2;
  const R     = canvas.width / 2 - 14;
  const r     = R * 0.58;
  const start = -Math.PI / 2;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const pAngle = (principal / total) * 2 * Math.PI;
  const iAngle = (interest / total) * 2 * Math.PI;

  // Principal arc
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, R, start, start + pAngle);
  ctx.closePath();
  ctx.fillStyle = color1;
  ctx.fill();

  // Interest arc
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, R, start + pAngle, start + pAngle + iAngle);
  ctx.closePath();
  ctx.fillStyle = color2;
  ctx.fill();

  // Donut hole
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, 2 * Math.PI);
  ctx.fillStyle = '#002970';
  ctx.fill();

  // Center text
  const pct = Math.round((principal / total) * 100);
  ctx.fillStyle = '#00BAF2';
  ctx.font = `bold ${Math.round(R * 0.38)}px Inter, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(pct + '%', cx, cy - 7);

  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font = `${Math.round(R * 0.18)}px Inter, sans-serif`;
  ctx.fillText('principal', cx, cy + R * 0.22);
}

/* ============================================
   5. ELIGIBILITY CHECKER
   ============================================ */
function initEligibilityChecker() {
  const salarySlider  = document.getElementById('monthlySalary');
  const emiSlider     = document.getElementById('existingEMI');
  const salaryDisplay = document.getElementById('salaryDisplay');
  const emiDisplay    = document.getElementById('emiDisplay');
  const resultBox     = document.getElementById('eligibilityResult');
  const cibilBtns     = document.querySelectorAll('.cibil-btn');

  if (!salarySlider) return;

  let cibilMult = 1.0;

  cibilBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      cibilBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      cibilMult = parseFloat(btn.dataset.mult);
      updateSliderFill(salarySlider);
      updateSliderFill(emiSlider);
      check();
    });
  });

  function check() {
    const salary      = parseFloat(salarySlider.value);
    const existingEMI = parseFloat(emiSlider.value);
    const cibil       = parseInt(document.querySelector('.cibil-btn.active')?.dataset.cibil || 700, 10);

    salaryDisplay.textContent = salary.toLocaleString('en-IN');
    emiDisplay.textContent    = existingEMI.toLocaleString('en-IN');
    updateSliderFill(salarySlider);
    updateSliderFill(emiSlider);

    // FOIR: max 50% of salary for all obligations
    const maxEMI    = (salary * 0.50) - existingEMI;
    const baseAmount = maxEMI > 0 ? maxEMI * 36 : 0;     // ~36 months EMI capacity
    const eligible   = Math.round((baseAmount * cibilMult) / 5000) * 5000;

    let rateStr = '';
    if (cibil >= 750)      rateStr = '10.99% – 13%';
    else if (cibil >= 700) rateStr = '13% – 15%';
    else if (cibil >= 650) rateStr = '15% – 18%';
    else if (cibil >= 600) rateStr = '18% – 24%';
    else                   rateStr = '24% – 36%';

    if (eligible >= 10000) {
      resultBox.innerHTML = `
        <div class="elig-approved">
          <div style="background:#ECFDF5;color:#059669;font-size:12px;font-weight:700;padding:5px 14px;border-radius:50px;margin-bottom:12px;display:inline-block;">
            ✓ You may be eligible!
          </div>
          <div class="elig-amount-label">Estimated loan eligibility</div>
          <div class="elig-amount">₹${Math.min(eligible, 500000).toLocaleString('en-IN')}</div>
          <div class="elig-rate">Expected rate: ${rateStr} p.a.</div>
          <a href="#apply-now" class="btn btn-primary btn-full" style="margin-top:8px">
            Check Exact Offer →
          </a>
          <p style="font-size:11px;color:#9CA3AF;margin-top:10px;line-height:1.5;">
            This is an estimate. Actual eligibility subject to lender assessment &amp; CIBIL score.
          </p>
        </div>
      `;
    } else {
      resultBox.innerHTML = `
        <div class="elig-warning">
          <div style="font-size:32px;margin-bottom:12px;">⚠️</div>
          <strong>Low Eligibility</strong>
          <p style="margin-top:10px;">Based on current income and existing obligations, eligibility is limited.<br>
          Try reducing existing EMIs or select a higher income range.</p>
          <a href="#apply-now" class="btn btn-primary btn-full" style="margin-top:16px">
            Still Check My Offer →
          </a>
        </div>
      `;
    }
  }

  salarySlider.addEventListener('input', check);
  emiSlider.addEventListener('input', check);
  check(); // initial
}

/* ============================================
   6. LOAN TYPE TABS
   ============================================ */
function initLoanTabs() {
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabPanes = document.querySelectorAll('.tab-pane');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = 'tab-' + btn.dataset.tab;

      tabBtns.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      tabPanes.forEach(p => p.classList.remove('active'));

      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      document.getElementById(targetId)?.classList.add('active');

      trackEvent('Tabs', 'Click', btn.dataset.tab);
    });
  });
}

/* ============================================
   7. FAQ ACCORDION
   ============================================ */
function initFAQAccordion() {
  const items = document.querySelectorAll('.faq-item');
  const catBtns = document.querySelectorAll('.faq-cat-btn');

  // Initialize - show first category
  function showCategory(category) {
    items.forEach(item => {
      item.classList.remove('visible', 'active');
      const c = item.querySelector('.faq-content');
      if (c) {
        c.removeAttribute('style');
        item.querySelector('.faq-btn')?.setAttribute('aria-expanded', 'false');
      }
    });

    items.forEach(item => {
      if (item.dataset.category === category) {
        item.classList.add('visible');
      }
    });
  }

  // Show first category by default
  showCategory('getting-started');

  // Category button clicks
  catBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const category = btn.dataset.category;

      catBtns.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });

      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      showCategory(category);
      trackEvent('FAQ', 'CategoryChange', category);
    });
  });

  // Accordion functionality
  items.forEach(item => {
    const btn     = item.querySelector('.faq-btn');
    const content = item.querySelector('.faq-content');

    btn?.addEventListener('click', () => {
      const isOpen = item.classList.contains('active');

      // Close all items in current view
      items.forEach(i => {
        if (i.classList.contains('visible')) {
          i.classList.remove('active');
          i.querySelector('.faq-btn')?.setAttribute('aria-expanded', 'false');
          const c = i.querySelector('.faq-content');
          if (c) c.removeAttribute('style');
        }
      });

      // Toggle current
      if (!isOpen) {
        item.classList.add('active');
        btn.setAttribute('aria-expanded', 'true');
        if (content) {
          content.style.maxHeight = content.scrollHeight + 'px';
        }
      }

      trackEvent('FAQ', 'Toggle', btn.textContent.trim().slice(0, 60));
    });
  });
}

/* ============================================
   8. STATS COUNTER ANIMATION
   ============================================ */
function initStatsCounter() {
  const counters = document.querySelectorAll('.stat-number');
  if (!counters.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;

      const target  = parseFloat(entry.target.dataset.target);
      const prefix  = entry.target.dataset.prefix  || '';
      const suffix  = entry.target.dataset.suffix   || '';
      const isFloat = String(target).includes('.');
      const duration = 1600;
      const steps    = 60;
      let   current  = 0;

      const timer = setInterval(() => {
        current += target / steps;
        if (current >= target) {
          current = target;
          clearInterval(timer);
        }
        const display = isFloat ? current.toFixed(1) : Math.round(current).toLocaleString('en-IN');
        entry.target.textContent = prefix + display + suffix;
      }, duration / steps);
    });
  }, { threshold: 0.5 });

  counters.forEach(c => observer.observe(c));
}

/* ============================================
   9. SCROLL ANIMATIONS
   ============================================ */
function initScrollAnimations() {
  const animEls = document.querySelectorAll(
    '.feature-card, .step-card, .rate-card, .docs-card, .criteria-card, .blog-card, .testimonial-card, .tab-stat-card'
  );

  animEls.forEach(el => el.classList.add('reveal-on-scroll'));

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        setTimeout(() => {
          entry.target.classList.add('visible');
        }, (i % 4) * 80);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  animEls.forEach(el => observer.observe(el));
}

/* ============================================
   10. FLOATING CTA (show after scroll past hero)
   ============================================ */
function initFloatingCTA() {
  const floatingCta = document.getElementById('floatingCta');
  const hero        = document.getElementById('apply-now');
  if (!floatingCta || !hero) return;

  window.addEventListener('scroll', () => {
    const heroBottom = hero.offsetTop + hero.offsetHeight;
    if (window.scrollY > heroBottom - 100) {
      floatingCta.classList.add('visible');
    } else {
      floatingCta.classList.remove('visible');
    }
  }, { passive: true });
}

/* ============================================
   11. MARQUEE — pause on hover
   ============================================ */
function initMarquee() {
  const marqueeInner = document.querySelector('.marquee-inner');
  if (!marqueeInner) return;
  marqueeInner.addEventListener('mouseenter', () => marqueeInner.style.animationPlayState = 'paused');
  marqueeInner.addEventListener('mouseleave', () => marqueeInner.style.animationPlayState = 'running');
}

/* ============================================
   12. ANALYTICS HELPER (GTM / GA4 integration)
   ============================================ */
function trackEvent(category, action, label) {
  // Console log for development — replace with GA4/GTM call in production
  console.log(`[Analytics] ${category} | ${action} | ${label}`);

  // GA4 example:
  // if (typeof gtag !== 'undefined') {
  //   gtag('event', action, { event_category: category, event_label: label });
  // }

  // GTM dataLayer example:
  // if (typeof dataLayer !== 'undefined') {
  //   dataLayer.push({ event: action, category, label });
  // }
}

/* ============================================
   13. SMOOTH ANCHOR SCROLL (offset for sticky nav)
   ============================================ */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function(e) {
    const target = document.querySelector(this.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    const navH  = document.getElementById('navbar')?.offsetHeight || 64;
    const top   = target.getBoundingClientRect().top + window.scrollY - navH - 8;
    window.scrollTo({ top, behavior: 'smooth' });

    // Track anchor clicks
    trackEvent('Navigation', 'AnchorClick', this.getAttribute('href'));
  });
});

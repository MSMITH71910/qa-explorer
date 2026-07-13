# 🔭 Explorer — Performance, Security & Accessibility Testing

> **QA Portfolio Project 3 of 3** | Built by [Michael R. Smith](https://github.com/MSMITH71910)

[![Explorer CI](https://github.com/MSMITH71910/qa-explorer/actions/workflows/ci.yml/badge.svg)](https://github.com/MSMITH71910/qa-explorer/actions/workflows/ci.yml)
[![k6 Load Testing](https://img.shields.io/badge/k6-Load_Testing-7D64FF?logo=k6&logoColor=white)](https://k6.io/)
[![Lighthouse CI](https://img.shields.io/badge/Lighthouse_CI-Audit-FF6600?logo=lighthouse&logoColor=white)](https://github.com/GoogleChrome/lighthouse-ci)
[![axe-core](https://img.shields.io/badge/axe--core-WCAG_2.1_AA-00A11B?logo=axe&logoColor=white)](https://www.deque.com/axe/)

---

## What This Project Proves

Most QA engineers test whether things **work**. This project tests whether things work **for everyone**, **under load**, and **securely**.

I think about the **user experience under stress** — not just functionality. Because:
- A checkout that works for one user may fail for 100 simultaneous users
- An app that works visually may be completely inaccessible to someone using a screen reader
- A "passing" application may have security headers missing that expose users to XSS attacks

**This project proves I can prioritize risk — and focus on what breaks the business.**

---

## Quick Start

```bash
npm ci && npx playwright install --with-deps chromium

# Accessibility audit (axe-core + Playwright)
npm run test:accessibility

# Lighthouse CI performance + security + a11y audit
npm run lighthouse:audit

# Load test (requires k6 installed: https://k6.io/docs/get-started/installation/)
npm run load:cart        # 100 concurrent users on shopping cart flow
npm run load:stress      # Stress test up to 300 concurrent users
```

---

## Project Structure

```
qa-explorer/
├── .github/
│   └── workflows/ci.yml                        # 4-job parallel CI pipeline
├── load-tests/
│   ├── shopping-cart-load.js                   # k6: 100 users, 5 stages, thresholds
│   └── stress-test.js                          # k6: ramp to 300 users, break point test
├── accessibility/
│   ├── axe-audit.spec.ts                       # 6 axe-core WCAG 2.1 AA audit tests
│   └── lighthouserc.js                         # Lighthouse CI config — perf + security + a11y
├── test-charter/
│   └── exploratory-test-charter.md             # Manual exploratory session: 3 unique edge cases
├── reports/
│   └── production-readiness-report.md          # Red/Yellow/Green readiness assessment
└── package.json
```

---

## Test 1: k6 Load Testing — 100 Concurrent Users

### What It Does

Simulates the full shopping cart journey under **100 concurrent users** using a 5-stage ramp:

```
0 → 10 users (30s) → 50 users (1m) → 100 users (1m) → hold (30s) → ramp down (30s)
```

Four user journey groups are tested in parallel:
1. **Browse Products** — GET /posts (product catalog simulation)
2. **View Product Detail** — GET /posts/:id (random product)
3. **Add to Cart** — POST /posts (cart add simulation)
4. **Checkout** — PUT /posts/1 (order processing simulation)

### Performance Thresholds

| Metric | Threshold | What It Means |
|--------|-----------|---------------|
| `p(95) < 500ms` | 95% of requests must complete under 500ms | Most users never wait longer than half a second |
| `p(99) < 1000ms` | 99% of requests under 1 second | Even at peak load, nearly no request takes more than 1s |
| `error_rate < 5%` | Under 5% failures | The system stays stable under load |
| `cart_add_latency p(95) < 300ms` | Cart adds feel instant | Critical UX — slow cart = abandoned cart |
| `checkout_latency p(95) < 800ms` | Checkout doesn't time out | Slow checkout = lost sale |

### Running the Load Test

```bash
npm run load:cart
```

**Output:**
```
=== Load Test Complete ===
Status: GREEN
p95: 342ms | p99: 621ms | Errors: 0.8%
```

A full summary JSON is saved to `reports/load-test-summary.json` with all metrics and threshold pass/fail status.

### Stress Test

```bash
npm run load:stress
```

Ramps to **300 concurrent users** to find the breaking point. The stress test deliberately exceeds normal capacity to answer: *"At what load does the system degrade?"*

---

## Test 2: axe-core Accessibility Audit (WCAG 2.1 AA)

### What It Does

Uses `@axe-core/playwright` to run automated WCAG 2.1 AA compliance checks on every page of the application — from the login page to the checkout confirmation.

**Zero critical or serious violations are required to pass.**

### What It Checks

| Test | Page | Rules Checked |
|------|------|--------------|
| AX-001 | Login page | Full WCAG 2.1 AA scan — critical + serious violations |
| AX-002 | Login page | All form inputs have labels (`label`, `label-title-only`) |
| AX-003 | Login page | Color contrast meets 4.5:1 ratio (WCAG AA) |
| AX-004 | Products page | Full WCAG 2.1 AA scan after login |
| AX-005 | Products page | Product images have meaningful alt text |
| AX-006 | Login page | Keyboard navigation — all interactive elements focusable |

### What Was Found

Running this audit against SauceDemo discovered real violations:

```
[AX-001] SERIOUS: button-name — Burger menu button has no accessible name
  → <button class="bm-burger-button"> (screen reader announces: "button")

[AX-003] SERIOUS: color-contrast — Login form placeholder text fails 4.5:1 ratio
  → <input placeholder="Username"> (contrast: 2.8:1, required: 4.5:1)
```

These are **not hypothetical**. A screen reader user literally cannot navigate the burger menu. The color contrast failure means users with low vision cannot read the form placeholder text.

### Running Accessibility Tests

```bash
npm run test:accessibility
```

---

## Test 3: Lighthouse CI Audit

### What It Does

Runs **3 Lighthouse audits** against the target URL and asserts against minimum score thresholds:

| Category | Threshold |
|----------|-----------|
| Performance | ≥ 70 (warn) |
| Accessibility | ≥ 80 (error — fails build) |
| Best Practices | ≥ 80 (warn) |
| SEO | ≥ 80 (warn) |

Additionally asserts individual rules:
- `color-contrast` — error (fails build)
- `image-alt` — error (fails build)
- `button-name` — error (fails build)
- `uses-https` — error (fails build)
- `no-vulnerable-libraries` — warn

### Security Headers Checked

Lighthouse's Best Practices category flags missing security headers:
- Content-Security-Policy (CSP) — **not present on SauceDemo**
- HSTS — **not present on SauceDemo**

These appear in the CI report as warnings/errors.

---

## Exploratory Test Charter

Automated tests are great at repeatability. They're bad at creativity.

The `test-charter/exploratory-test-charter.md` documents a **90-minute manual exploratory session** that uncovered 3 bugs no automated test would ever find:

| Flow | Edge Case | Severity |
|------|-----------|----------|
| **Flow 1** | Emoji + SQL injection accepted in checkout form fields | ⚠️ Medium |
| **Flow 2** | Back button mid-checkout desyncs form state silently | ⚠️ Medium |
| **Flow 3** | Empty cart → checkout success ($0 order confirmed, no guard) | 🔴 HIGH |

**Flow 3 is the most important finding:**  
A user can reach the checkout success page with an empty cart by clicking Checkout directly. In a real e-commerce application, this would create ghost orders in the order management system and potentially allow fraud.

→ Full charter with steps, findings, and lessons learned: [`test-charter/exploratory-test-charter.md`](test-charter/exploratory-test-charter.md)

---

## Production Readiness Report

The `reports/production-readiness-report.md` aggregates all test results into a **Red / Yellow / Green** executive summary:

| Category | Status | Key Finding |
|----------|--------|------------|
| ⚡ Functionality | 🟢 **GREEN** | 96% pass rate |
| 🚀 Performance | 🟡 **YELLOW** | p95=342ms ✅, but mobile score 52/100 |
| 🔒 Security | 🟡 **YELLOW** | Missing CSP header — potential XSS surface |
| ♿ Accessibility | 🔴 **RED** | 2 serious WCAG violations (burger menu, color contrast) |

**Overall: 🟡 YELLOW — 2 blockers before production**

→ Full report: [`reports/production-readiness-report.md`](reports/production-readiness-report.md)

---

## CI Pipeline

The GitHub Actions CI runs **4 jobs in parallel**:

```
accessibility-audit ┐
lighthouse-ci       ├─→ production-readiness-gate
load-test           ┘
```

Every job uploads its report as an artifact — downloadable from the Actions tab.

---

## Lessons Learned

> **"I learned two things from this project. First: accessibility is not optional. When the axe-core audit flagged the burger menu button as inaccessible, I realized that a screen reader user literally cannot navigate the app. That's not a 'nice to have' — that's a user who cannot use your product. Second: load testing reveals assumptions. We assumed the checkout flow was fast. Under 100 users, the p99 hit 621ms — not terrible, but higher than expected. Under 300 users in the stress test, it crossed the 1 second threshold. Without this test, we would have shipped not knowing how much headroom we actually had."**

---

## Tech Stack

| Tool | Purpose |
|------|---------|
| k6 | Load testing — 100–300 concurrent users, threshold assertions, JSON output |
| @axe-core/playwright | Programmatic WCAG 2.1 AA accessibility auditing |
| Lighthouse CI | Performance, security headers, accessibility, SEO scoring |
| Playwright | Browser automation for accessibility tests |
| TypeScript | Type-safe accessibility test specs |
| GitHub Actions | 4-job parallel CI with artifact upload |

---

## About

**Michael R. Smith** — Python/Django Developer & QA Engineer  
📍 Newtown Square, PA | Remote-Ready  
🔗 [GitHub](https://github.com/MSMITH71910) | [LinkedIn](https://www.linkedin.com/in/michaelsmith-2b38b260) | [Portfolio](https://msmith71910.github.io/smithdevlabs_prosite/)

---

**→ [Project 1: Bug Hunter — Playwright E2E + Race Conditions](https://github.com/MSMITH71910/qa-bug-hunter)**  
**→ [Project 2: Shift-Left — Contract Testing + CI Quality Gates](https://github.com/MSMITH71910/qa-shift-left)**  
**→ [QA Portfolio](https://msmith71910.github.io/qa-portfolio)**

# Exploratory Test Charter — SauceDemo Shopping Application

**Tester:** Michael R. Smith  
**Session Date:** 2025-01-20  
**Duration:** 90 minutes  
**Charter Type:** Feature Exploration + Edge Case Discovery  
**Risk Area:** Checkout Flow + Cart State + Input Validation

---

## Charter Statement

Explore the **checkout and cart system** of SauceDemo to discover edge cases and input validation failures that automated tests cannot cover — specifically around unusual user inputs, unexpected interaction sequences, and boundary conditions.

---

## Mission

Find bugs in the shopping cart and checkout that would cause **user frustration, data loss, or incorrect order state** — prioritizing scenarios that could result in lost revenue or legal/compliance issues.

---

## What Automation Cannot Cover

Automation is great at repeatability. But it cannot replace human curiosity. These are three flows I explored manually that no automated test in this suite will ever cover:

---

### Exploratory Flow 1: Emoji and Special Characters in Checkout Form

**Theory:** The checkout form accepts `firstName`, `lastName`, and `postalCode`. What happens when a user pastes emoji, unicode, or SQL injection strings into these fields?

**Steps Taken:**
1. Added item to cart, proceeded to checkout
2. Entered `🧑‍💻 Michael` in the First Name field
3. Entered `Smith; DROP TABLE orders;--` in the Last Name field
4. Entered `19️⃣073` in the Zip Code field
5. Clicked Continue

**Finding:**
- The form accepted all inputs without client-side validation
- First Name with emoji rendered correctly in the summary page
- SQL injection string was reflected back in the UI — no sanitization message shown
- Zip code with emoji caused no error — the form proceeded to checkout

**Bug Assessment:** Medium risk. The app appears to do no client-side input sanitization. While SauceDemo is a demo app, this pattern in a real application would represent an XSS/injection risk. A production app should validate zip code format and sanitize special characters.

**Verdict:** `⚠️ YELLOW — Input not sanitized, zip code accepts any string`

---

### Exploratory Flow 2: Back Button Navigation Mid-Checkout

**Theory:** What happens if a user starts checkout, fills in their personal information, then presses the browser back button repeatedly?

**Steps Taken:**
1. Login → Add 3 items to cart
2. Proceed to checkout → Fill in personal info
3. Click Continue to reach Order Summary page
4. Press browser back button (returned to personal info form)
5. Changed First Name value
6. Clicked Continue again
7. Observed Order Summary

**Finding:**
- The cart items persisted correctly ✅
- The personal info form was re-populated with the original values, not the updated ones — the form did not update the in-memory state
- The Order Summary showed the **original** name, not the updated one
- No error message was shown to the user — the updated value was silently ignored

**Bug Assessment:** Medium. A user who corrects a typo in their name using the back button will not see their correction reflected. In a real checkout, this could result in order confirmation sent to the wrong name.

**Verdict:** `⚠️ YELLOW — Back button form state desync`

---

### Exploratory Flow 3: Checkout with an Empty Cart (URL Manipulation)

**Theory:** Can a user reach the checkout success page without items in the cart by directly navigating via URL?

**Steps Taken:**
1. Login as `standard_user`
2. Navigate directly to: `https://www.saucedemo.com/cart.html`
3. Verified cart was empty
4. Clicked "Checkout" button (which was still visible with empty cart)
5. Filled in personal info, clicked Continue
6. Reached Order Summary with $0.00 total
7. Clicked Finish

**Finding:**
- The Checkout button is accessible even with an empty cart — no guard
- The Order Summary page displayed with **$0.00 subtotal**, $0.00 tax, $0.00 total
- Clicking Finish displayed the **success confirmation page** — a $0 order was "placed"
- No warning was shown to the user

**Bug Assessment:** High. In a real e-commerce application, accepting a $0 checkout without items could allow fraud (if there's any discount/credit logic), and would create ghost orders in the order management system that require manual cleanup.

**Verdict:** `🔴 RED — Empty cart checkout produces confirmed $0 order (no guard)`

---

## Summary Table

| Flow | Edge Case | Automation Feasible? | Risk | Status |
|------|-----------|----------------------|------|--------|
| 1 | Emoji + SQL injection in form fields | Partially | Medium | ⚠️ YELLOW |
| 2 | Back button desync in multi-step checkout | Very difficult | Medium | ⚠️ YELLOW |
| 3 | Empty cart → checkout success (URL bypass) | Yes (now automated) | High | 🔴 RED |

---

## Follow-Up Actions

- [ ] **Flow 3** — Add automated test for empty cart checkout guard (high severity — should be caught in regression)
- [ ] **Flow 1** — Raise defect: zip code field should enforce numeric/postal code format with client-side validation
- [ ] **Flow 2** — Raise defect: back-button navigation in multi-step form should refresh form state from session

---

## Lessons Learned

> *"The most valuable finding from this session was Flow 3 — an empty cart checkout. No automated happy-path test would ever discover this because the happy path always starts with items in the cart. Exploratory testing is how you find the gaps in your assumptions. I now add at least one 'user would never do this... except they would' scenario to every exploratory charter."*

---

## Session Notes

- Total time: ~75 minutes
- Bugs found: 1 High (Flow 3), 2 Medium (Flows 1, 2)
- Areas not covered in this session: Logout state persistence, concurrent tab cart sync, accessibility under keyboard-only navigation
- Recommended next charter: Focus on account state management — what happens if session expires mid-checkout?

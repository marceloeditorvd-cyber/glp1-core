(function() {
    var form = document.getElementById("checkoutForm");
    if (!form) return;

    var cfg = window.CHECKOUT_NEW || {};
    var card = document.getElementById("card_number");
    var exp = document.getElementById("exp_date");
    var cvv = document.getElementById("cvv");
    var cvvHelpTrigger = document.getElementById("cvvHelpTrigger");
    var cvvHelpPanel = document.getElementById("cvvHelpPanel");
    var phone = document.getElementById("phone");
    var email = document.getElementById("email");
    var emailError = document.getElementById("email-error");
    var fullName = document.getElementById("full_name");
    var firstName = document.getElementById("first_name");
    var lastName = document.getElementById("last_name");
    var billingSame = document.getElementById("billing_same");
    var billingFields = document.getElementById("billing-fields");
    var vipCheckbox = document.getElementById("vipCheckbox");
    var vipCheckboxMobile = document.getElementById("vipCheckboxMobile");
    var orderBox = document.getElementById("order-summary-box");
    var totalVal = document.getElementById("summary-total");
    var taxField = document.getElementById("tax_amount");
    var payNowButtons = form.querySelectorAll(".pay-now");
    var isSubmitting = false;
    var zipField = document.getElementById("postal_code") || document.getElementById("zip");
    var zipLookupNote = document.getElementById("zipLookupNote");
    var cityField = document.getElementById("city");
    var stateField = document.getElementById("state");

    function digits(value) {
        return String(value || "").replace(/\D+/g, "");
    }

    function money(value) {
        return "$" + (Math.round(parseFloat(value || 0) * 100) / 100).toFixed(2);
    }

    function field(id) {
        return document.getElementById(id);
    }

    function val(id) {
        var el = field(id);
        return el ? String(el.value || "").trim() : "";
    }

    function syncName() {
        if (!fullName || !firstName || !lastName) return;
        var parts = fullName.value.trim().replace(/\s+/g, " ").split(" ");
        firstName.value = parts.shift() || "";
        lastName.value = parts.join(" ") || firstName.value;
    }

    function syncBilling() {
        if (!billingSame || !billingSame.checked) return;
        var pairs = [
            ["address1", "billing_address1"],
            ["address2", "billing_address2"],
            ["city", "billing_city"],
            ["state", "billing_state"],
            ["postal_code", "billing_postal_code"]
        ];
        pairs.forEach(function(pair) {
            var source = field(pair[0]);
            var target = field(pair[1]);
            if (source && target) target.value = source.value;
        });
    }

    function toggleBilling() {
        if (!billingSame || !billingFields) return;
        billingFields.hidden = billingSame.checked;
        if (billingSame.checked) syncBilling();
    }

    function updateTotal() {
        if (!orderBox) return;

        // Display total = product amount + shipping + VIP + tax.
        // Tax calculation must still use product amount only; that is handled by
        // assets/js/dynamic-tax.js using data-base-amount.
        var productAmount = parseFloat(orderBox.dataset.baseAmount || "0") || 0;
        var shipping = parseFloat(orderBox.dataset.shippingAmount || "0") || 0;
        var vip = vipCheckbox && vipCheckbox.checked ? (parseFloat(orderBox.dataset.vipPrice || cfg.vipPrice || "0") || 0) : 0;
        var tax = taxField ? (parseFloat(taxField.value || "0") || 0) : 0;
        var displayBase = productAmount + shipping + vip;

        orderBox.dataset.appliedTotal = displayBase.toFixed(2);
        if (totalVal) totalVal.textContent = money(displayBase + tax);
    }

    function isValidEmail(value) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());
    }

    function setEmailError(show, message) {
        if (!email) return;
        var wrapper = email.closest ? email.closest(".email-input-group") : email.parentNode;
        if (wrapper) wrapper.classList.toggle("has-error", Boolean(show));
        email.setAttribute("aria-invalid", show ? "true" : "false");
        if (emailError) {
            emailError.textContent = message || "Email Address is invalid.";
            emailError.hidden = !show;
        }
    }

    function validateEmail(showEmpty) {
        if (!email) return true;
        var value = email.value.trim();
        if (!value) {
            setEmailError(Boolean(showEmpty), "Email Address is required.");
            return !showEmpty;
        }
        if (!isValidEmail(value)) {
            setEmailError(true, "Email Address is invalid.");
            return false;
        }
        setEmailError(false);
        return true;
    }

    // Card number, expiry, and CVV masking is handled declaratively by Alpine's x-mask
    // plugin (see checkout-view.php). The card/exp/cvv variables remain in use below for
    // submit-time length validation only.
    if (cvvHelpTrigger && cvvHelpPanel) {
        function setCvvHelp(open) {
            cvvHelpPanel.hidden = !open;
            cvvHelpTrigger.setAttribute("aria-expanded", open ? "true" : "false");
        }
        cvvHelpTrigger.addEventListener("click", function(event) {
            event.preventDefault();
            event.stopPropagation();
            setCvvHelp(cvvHelpPanel.hidden);
        });
        cvvHelpPanel.addEventListener("click", function(event) {
            event.stopPropagation();
        });
        document.addEventListener("click", function() {
            setCvvHelp(false);
        });
        document.addEventListener("keydown", function(event) {
            if (event.key === "Escape") setCvvHelp(false);
        });
    }
    // Phone formatting is handled by Alpine's x-mask="(999) 999-9999" (see checkout-view.php).
    // The phone variable remains in use below for submit-time length validation.
    if (email) {
        email.addEventListener("blur", function() {
            validateEmail(true);
        });
        email.addEventListener("input", function() {
            if (email.getAttribute("aria-invalid") === "true") validateEmail(false);
        });
    }
    if (fullName) {
        fullName.addEventListener("input", syncName);
        fullName.addEventListener("change", syncName);
        syncName();
    }
    if (billingSame) {
        billingSame.addEventListener("change", toggleBilling);
        ["address1", "address2", "city", "state", "postal_code"].forEach(function(id) {
            var el = field(id);
            if (!el) return;
            el.addEventListener("input", syncBilling);
            el.addEventListener("change", syncBilling);
        });
        toggleBilling();
    }
    if (vipCheckbox) {
        vipCheckbox.addEventListener("change", function() {
            if (vipCheckboxMobile) vipCheckboxMobile.checked = vipCheckbox.checked;
            updateTotal();
            if (window.recalculateCheckoutTotals) window.recalculateCheckoutTotals();
        });
    }
    if (vipCheckboxMobile) {
        vipCheckboxMobile.addEventListener("change", function() {
            if (vipCheckbox) vipCheckbox.checked = vipCheckboxMobile.checked;
            updateTotal();
            if (window.recalculateCheckoutTotals) window.recalculateCheckoutTotals();
        });
    }
    if (vipCheckbox && vipCheckboxMobile) vipCheckboxMobile.checked = vipCheckbox.checked;
    updateTotal();

    var zipLookupTimer = null;
    var zipLookupRequestId = 0;

    function lookupZip() {
        if (!zipField) return Promise.resolve();
        // Postal code formatting is handled by Alpine's x-mask="99999"; here we just read it.
        var zip = digits(zipField.value).slice(0, 5);
        if (zipLookupNote) zipLookupNote.hidden = true;
        if (zip.length !== 5) return Promise.resolve();

        var requestId = ++zipLookupRequestId;
        var zipLookupEndpoint = cfg.zipLookupEndpoint || "tax/zip-lookup.php";
        return fetch(zipLookupEndpoint + "?zip=" + encodeURIComponent(zip), {
                credentials: "same-origin"
            })
            .then(function(response) {
                return response.json().catch(function() {
                    return null;
                });
            })
            .then(function(result) {
                if (requestId !== zipLookupRequestId) return;
                if (!result || !result.success || !result.data) {
                    if (zipLookupNote) {
                        zipLookupNote.textContent = result && result.message ? result.message : "Enter city manually.";
                        zipLookupNote.hidden = false;
                    }
                    return;
                }
                // Only ever FILL city with a real value — never clear a city the user or browser
                // autofill already entered (the endpoint returns an empty city).
                if (cityField && result.data.city && String(result.data.city).trim() !== "") {
                    cityField.value = result.data.city;
                }
                // Set state, then fire a single change event. Programmatic value changes don't emit
                // events, so this dispatch is what notifies the tax module (dynamic-tax.js) and the
                // billing-sync listener — no direct recalc calls needed here (avoids double triggers).
                if (stateField && result.data.state) {
                    stateField.value = result.data.state;
                    stateField.dispatchEvent(new Event("change", {
                        bubbles: true
                    }));
                }
                syncBilling();
            })
            .catch(function() {});
    }

    function scheduleZipLookup() {
        window.clearTimeout(zipLookupTimer);
        zipLookupTimer = window.setTimeout(lookupZip, 250);
    }

    if (zipField) {
        zipField.addEventListener("input", scheduleZipLookup);
        zipField.addEventListener("change", scheduleZipLookup);
        zipField.addEventListener("blur", scheduleZipLookup);
    }
    form.addEventListener("submit", function(event) {
        if (isSubmitting) {
            event.preventDefault();
            return;
        }
        syncName();
        syncBilling();
        var errors = [];
        [
            ["first_name", "First name is required."],
            ["last_name", "Last name is required."],
            ["email", "Enter a valid email address."],
            ["phone", "Enter a valid phone number."],
            ["address1", "Street address is required."],
            ["city", "City is required."],
            ["postal_code", "Postal code is required."],
            ["card_number", "Enter a valid card number."],
            ["exp_date", "Enter expiration as MM / YY."],
            ["cvv", "Enter a valid security code."]
        ].forEach(function(rule) {
            var el = field(rule[0]);
            if (el && !String(el.value || "").trim()) errors.push(rule[1]);
        });
        if (!validateEmail(true)) errors.push("Enter a valid email address.");
        if (phone && digits(phone.value).length < 10) errors.push("Enter a valid phone number.");
        if (card && (digits(card.value).length < 13 || digits(card.value).length > 19)) errors.push("Enter a valid card number.");
        if (exp && digits(exp.value).length !== 4) errors.push("Enter expiration as MM / YY.");
        if (cvv && digits(cvv.value).length < 3) errors.push("Enter a valid security code.");
        if (errors.length) {
            event.preventDefault();
            alert(errors[0]);
            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });
            return;
        }
        isSubmitting = true;
        // Disable BOTH pay buttons (mobile + desktop) so neither can be clicked again.
        Array.prototype.forEach.call(payNowButtons, function(btn) {
            btn.disabled = true;
            btn.textContent = "Processing...";
        });
    });

    (function countdown() {
        var el = document.getElementById("countdown");
        if (!el) return;
        var key = "jellylean_checkout_deadline";
        var deadline = parseInt(sessionStorage.getItem(key) || "0", 10);
        if (!deadline || deadline < Date.now()) {
            deadline = Date.now() + 9 * 60 * 1000 + 37 * 1000;
            sessionStorage.setItem(key, String(deadline));
        }

        function pad(num) {
            return num < 10 ? "0" + num : String(num);
        }

        function tick() {
            var seconds = Math.max(0, Math.floor((deadline - Date.now()) / 1000));
            el.textContent = pad(Math.floor(seconds / 60)) + ":" + pad(seconds % 60);
            if (seconds <= 0) clearInterval(timer);
        }
        tick();
        var timer = setInterval(tick, 1000);
    })();

    (function leadCapture() {
        var endpoint = cfg.leadEndpoint || "includes/lead-capture.php";
        var token = cfg.leadToken || "";
        var debounceTimer = null;
        var lastHash = "";
        var sending = false;
        var sendAgain = false;

        function upsertHidden(name, id, value) {
            var input = document.getElementById(id) || form.querySelector('input[name="' + name + '"]');
            if (!input) {
                input = document.createElement("input");
                input.type = "hidden";
                input.name = name;
                input.id = id;
                form.appendChild(input);
            }
            input.value = value || "";
        }

        function payload() {
            var same = !billingSame || billingSame.checked;
            return {
                first_name: val("first_name"),
                last_name: val("last_name"),
                email: val("email"),
                phone: val("phone"),
                address1: val("address1"),
                address2: val("address2"),
                city: val("city"),
                state: val("state"),
                country: "US",
                postal_code: val("postal_code"),
                billing_same: same ? "1" : "0",
                billing_address1: same ? val("address1") : val("billing_address1"),
                billing_address2: same ? val("address2") : val("billing_address2"),
                billing_city: same ? val("city") : val("billing_city"),
                billing_state: same ? val("state") : val("billing_state"),
                billing_country: "US",
                billing_postal_code: same ? val("postal_code") : val("billing_postal_code"),
                tax_amount: val("tax_amount") || "0.00",
                package: cfg.packageSlug || "6bottles",
                page_url: window.location.origin + window.location.pathname + window.location.search
                // NOTE: order_number/customer_number are intentionally NOT sent — SparkCRM
                // /checkout/leads has no update mode, so a lead is created at most once per session.
            };
        }

        function haveOrderNumber() {
            return !!(val("lead_order_number") || sessionStorage.getItem("spark_order_number"));
        }

        function storeIdentifiers(result) {
            var data = result && result.crm_response ? result.crm_response : {};
            var nested = data.data || {};
            var order = nested.order_number || data.order_number || result.order_number || "";
            var customer = nested.customer_number || data.customer_number || result.customer_number || "";
            if (order) {
                upsertHidden("order_number", "lead_order_number", order);
                sessionStorage.setItem("spark_order_number", order);
            }
            if (customer) {
                upsertHidden("customer_number", "lead_customer_number", customer);
                sessionStorage.setItem("spark_customer_number", customer);
            }
        }

        function send() {
            syncName();
            syncBilling();
            // One lead per session: once we have an order number, never create another.
            if (haveOrderNumber()) return;
            var data = payload();
            // Create the lead only once name + email + phone are all complete.
            if (!data.first_name || !data.last_name) return;
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return;
            if (digits(data.phone).length < 10) return;
            var hash = JSON.stringify(data);
            if (hash === lastHash) return;
            if (sending) {
                sendAgain = true;
                return;
            }
            lastHash = hash;
            sending = true;
            var xhr = new XMLHttpRequest();
            xhr.open("POST", endpoint, true);
            xhr.setRequestHeader("Content-Type", "application/json");
            xhr.setRequestHeader("X-Requested-With", "XMLHttpRequest");
            xhr.setRequestHeader("X-Lead-Token", token);
            xhr.onreadystatechange = function() {
                if (xhr.readyState !== 4) return;
                sending = false;
                var gotOrder = false;
                try {
                    var result = JSON.parse(xhr.responseText);
                    if (result && result.success) storeIdentifiers(result);
                    gotOrder = haveOrderNumber();
                } catch (e) {}
                // If the lead errored (no order number), allow a retry on the next change.
                if (!gotOrder) lastHash = "";
                if (sendAgain) {
                    sendAgain = false;
                    send();
                }
            };
            xhr.send(JSON.stringify(data));
        }

        function schedule() {
            // Fire on discrete blur/change events only (not per keystroke). A short
            // debounce coalesces a blur that immediately follows a change on the same field.
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(send, 400);
        }

        var storedOrder = sessionStorage.getItem("spark_order_number");
        var storedCustomer = sessionStorage.getItem("spark_customer_number");
        if (storedOrder) upsertHidden("order_number", "lead_order_number", storedOrder);
        if (storedCustomer) upsertHidden("customer_number", "lead_customer_number", storedCustomer);

        // Lead capture fires on blur/change only — never on "input" (per keystroke) — and
        // send() only proceeds once name + email + phone are complete and no order exists yet.
        // Result: at most one /checkout/leads call per session (retried only if it errored).
        ["first_name", "last_name", "email", "phone", "address1", "address2", "city", "state", "postal_code", "billing_same", "billing_address1", "billing_address2", "billing_city", "billing_state", "billing_postal_code"].forEach(function(id) {
            var el = field(id);
            if (!el) return;
            el.addEventListener("change", schedule);
            el.addEventListener("blur", schedule);
        });

        form.addEventListener("submit", function() {
            var order = sessionStorage.getItem("spark_order_number");
            var customer = sessionStorage.getItem("spark_customer_number");
            if (order) upsertHidden("order_number", "lead_order_number", order);
            if (customer) upsertHidden("customer_number", "lead_customer_number", customer);
        });
    })();
})();
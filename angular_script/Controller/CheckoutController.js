// Brulon.controller("CheckoutController", ["$scope", "ApiCall", "$http", "$q", "$timeout", function ($scope, ApiCall, $http, $q, $timeout) {
// This line was duplicated in your provided code, removed one instance.

Brulon.controller("CheckoutController", ["$scope", "ApiCall", "$http", "$q", "$timeout", function ($scope, ApiCall, $http, $q, $timeout) {

    // --- Helper Functions ---
    function getUserIdFromStorage() {
        try {
            var userDetails = JSON.parse(sessionStorage.getItem("UserDetails"));
            return userDetails ? userDetails.ID : null;
        } catch (e) {
            console.error("❌ Error parsing UserDetails sessionStorage:", e);
            return null;
        }
    }

    function getUserDetailsFromStorage() {
        try {
            const userDetailsString = sessionStorage.getItem("UserDetails");
            if (!userDetailsString) return null;
            const userDetails = JSON.parse(userDetailsString);
            return (userDetails && userDetails.ID) ? userDetails : null;
        } catch (e) {
            console.error("Error parsing UserDetails from sessionStorage", e);
            sessionStorage.removeItem("UserDetails");
            return null;
        }
    }

    // --- Cart & Total Calculation ---
    $scope.getProductInCart = function () {
        var deferred = $q.defer();
        const apiUrl = 'http://localhost:44336/AddToCart/GetCartByID';
        $scope.customerID = $scope.customerInfo ? $scope.customerInfo.ID : null;

        if (!$scope.customerID) {
            console.error('❌ Customer ID missing for cart fetch.');
            $scope.isLoadingCart = false;
            deferred.reject('Customer ID missing');
            return deferred.promise;
        }

        $scope.isLoadingCart = true;
        $http({ method: "GET", url: apiUrl, params: { customerId: $scope.customerID } })
            .then(function (response) {
                $scope.cartItems = Array.isArray(response.data?.Listindex) ? response.data.Listindex : [];
                console.log("🛒 Cart items fetched:", $scope.cartItems.length);
                recalculateTotals(true); // Pass true for initial cart load
                deferred.resolve();
            }, function (error) {
                console.error("❌ Error fetching cart:", error);
                $scope.cartItems = [];
                recalculateTotals();
                deferred.reject(error);
            }).finally(function () {
                $scope.isLoadingCart = false;
            });
        return deferred.promise;
    };

    function recalculateTotals(isInitialCartLoad = false) {
        console.log(`🔄 Recalculating totals... (InitialCartLoad: ${isInitialCartLoad})`);
        let newSubTotal = 0;
        let newItemDiscount = 0;

        // Reset totals (good practice)
        $scope.subTotal = 0; $scope.totalItemDiscount = 0; $scope.couponDiscountAmount = 0;
        $scope.totalSavings = 0; $scope.finalTotal = 0; // Keep shippingFee and platformFee as they are managed elsewhere or fixed

        if (!$scope.cartItems || $scope.cartItems.length === 0) {
            console.log("Cart is empty, resetting totals.");
            $scope.shippingFee = 0; // Reset shipping fee if cart is empty
            $scope.selectedShippingOption = null; // Deselect shipping option
            if ($scope.appliedCoupon) {
                console.log("Removing coupon because cart is empty.");
                $scope.appliedCoupon = null;
                $scope.couponDiscount = 0; // Visual display of coupon discount
                // No need to remove from sessionStorage here, let removeCoupon handle persistence
            }
            // Ensure platformFee is also reset or handled if it depends on cart content
            // $scope.platformFee = 0; // If platform fee should be zero for empty cart

            if (!$scope.$$phase) { $scope.$applyAsync(); }
            return;
        }

        $scope.cartItems.forEach(item => {
            // ASSUMPTION 1: item.ProductSavePrice is the ACTUAL SELLING LINE TOTAL for this item (selling_unit_price * quantity).
            const sellingLineTotal = parseFloat(item.ProductSavePrice) || 0;

            // ASSUMPTION 2: item.Price is the ORIGINAL UNIT PRICE (MRP) for the product.
            const originalUnitPrice = parseFloat(item.Price) || 0;
            const quantity = parseInt(item.Quantity) || 0;

            if (isNaN(sellingLineTotal) || quantity <= 0) {
                console.warn("Skipping cart item due to invalid sellingLineTotal or quantity:", item);
                return; // Skip this item
            }

            // Add the selling line total directly to the subtotal
            newSubTotal += sellingLineTotal;

            // Calculate item-specific discount if originalUnitPrice is available and makes sense
            if (originalUnitPrice > 0) {
                const originalLineTotalForItem = originalUnitPrice * quantity;
                if (sellingLineTotal < originalLineTotalForItem) {
                    newItemDiscount += (originalLineTotalForItem - sellingLineTotal);
                } else if (sellingLineTotal > originalLineTotalForItem) {
                    // This scenario means the "save price" total is higher than "original price" total.
                    // Could be a data issue or special surcharge. For now, no discount is added.
                    console.warn("Item's selling line total is greater than calculated original line total:", item,
                        `Selling: ${sellingLineTotal}, Original Calc: ${originalLineTotalForItem}`);
                }
            }
        });

        $scope.subTotal = newSubTotal;
        $scope.totalItemDiscount = newItemDiscount; // This will now correctly reflect sum of item-level discounts

        // --- Coupon Calculation (largely unchanged, but uses the corrected $scope.subTotal) ---
        let currentCouponDiscountAmount = 0;
        if ($scope.appliedCoupon && $scope.subTotal > 0) {
            const minPurchase = parseFloat($scope.appliedCoupon.MinimumPurchaseAmount) || 0;
            const couponType = $scope.appliedCoupon.CouponType?.toLowerCase().trim();
            const discountValue = parseFloat($scope.appliedCoupon.DiscountValue) || 0;

            // Set coupon display value (e.g., "10%" or "₹50")
            if (couponType === 'percentage') {
                $scope.couponDiscount = discountValue + '%';
            } else if (couponType === 'fixedamount' || couponType === 'fixed amount') {
                $scope.couponDiscount = '₹' + discountValue;
            } else {
                $scope.couponDiscount = 0;
            }

            if ($scope.subTotal < minPurchase) {
                console.warn(`❕ Subtotal ₹${$scope.subTotal.toFixed(2)} is below coupon '${$scope.appliedCoupon.code}' minimum ₹${minPurchase.toFixed(2)}. Discount not applied, but coupon object remains.`);
                $scope.couponSuccessMessage = '';
                if (!isInitialCartLoad) {
                    $scope.couponErrorMessage = `Minimum spend of ₹${minPurchase.toFixed(2)} for coupon ${$scope.appliedCoupon.code}.`;
                }
                // currentCouponDiscountAmount remains 0
            } else {
                $scope.couponErrorMessage = '';
                const maxDiscount = parseFloat($scope.appliedCoupon.MaximumDiscountAmount) || 0;
                let calculatedDiscount = 0;
                if (couponType === 'percentage') {
                    calculatedDiscount = ($scope.subTotal * discountValue) / 100;
                    if (maxDiscount > 0) {
                        calculatedDiscount = Math.min(calculatedDiscount, maxDiscount);
                    }
                } else if (couponType === 'fixedamount' || couponType === 'fixed amount') {
                    calculatedDiscount = discountValue;
                }
                // Ensure coupon discount doesn't exceed subtotal (or relevant amount it applies to)
                currentCouponDiscountAmount = Math.min(calculatedDiscount, $scope.subTotal);

                if (currentCouponDiscountAmount > 0) {
                    $scope.couponSuccessMessage = `Discount: ₹${currentCouponDiscountAmount.toFixed(2)}`;
                } else {
                    $scope.couponSuccessMessage = ''; // E.g. if coupon value was 0 or discountValue resulted in 0
                }
            }
        } else {
            $scope.couponDiscount = 0; $scope.couponSuccessMessage = ''; $scope.couponErrorMessage = '';
        }
        $scope.couponDiscountAmount = Math.max(0, currentCouponDiscountAmount);

        // --- Final Total Calculation ---
        let totalBeforeShippingAndPlatform = $scope.subTotal - $scope.couponDiscountAmount;
        totalBeforeShippingAndPlatform = Math.max(0, totalBeforeShippingAndPlatform); // Ensure it's not negative

        $scope.platformFee = parseFloat($scope.platformFee) || 0;
        $scope.shippingFee = parseFloat($scope.shippingFee) || 0;

        $scope.finalTotal = totalBeforeShippingAndPlatform + $scope.platformFee + $scope.shippingFee;
        $scope.finalTotal = Math.max(0, $scope.finalTotal); // Final sanity check for non-negative total

        $scope.totalSavings = $scope.totalItemDiscount + $scope.couponDiscountAmount;

        console.log(`Totals: SubT=₹${$scope.subTotal.toFixed(2)}, ItemDisc=₹${$scope.totalItemDiscount.toFixed(2)}, CouponDisplay=${$scope.couponDiscount}, CouponAmt=₹${$scope.couponDiscountAmount.toFixed(2)}, Ship=₹${$scope.shippingFee.toFixed(2)}, Platform=₹${$scope.platformFee.toFixed(2)}, Final=₹${$scope.finalTotal.toFixed(2)}, Savings=₹${$scope.totalSavings.toFixed(2)}`);
        sessionStorage.setItem('cartTotals', JSON.stringify({
            subTotal: $scope.subTotal,
            totalItemDiscount: $scope.totalItemDiscount, // Store this too if needed elsewhere
            couponDiscountAmount: $scope.couponDiscountAmount,
            shippingFee: $scope.shippingFee,
            platformFee: $scope.platformFee, // Store this too
            finalTotal: $scope.finalTotal,
            totalSavings: $scope.totalSavings
        }));
        if (!$scope.$$phase) { $scope.$applyAsync(); }
    }

    // --- Coupon Functions ---
    $scope.applyCoupon = function () {
        const codeToApply = $scope.couponCodeInput ? $scope.couponCodeInput.trim().toUpperCase() : '';
        if (!codeToApply) { $scope.couponErrorMessage = 'Please enter a coupon code.'; return; }
        if (!$scope.customerInfo || !$scope.customerInfo.ID) { $scope.couponErrorMessage = 'User information missing.'; return; }
        if ($scope.subTotal <= 0 && $scope.cartItems.length === 0) { $scope.couponErrorMessage = 'Your cart is empty.'; return; }
        if ($scope.appliedCoupon && $scope.appliedCoupon.code === codeToApply) { $scope.couponErrorMessage = 'This coupon is already applied.'; return; }

        $scope.isLoadingCouponApply = true; $scope.couponErrorMessage = ''; $scope.couponSuccessMessage = '';
        ApiCall.PostApiCall("Coupon", "ValidateCouponForCart", { couponCode: codeToApply, customerId: $scope.customerInfo.ID, subtotal: $scope.subTotal })
            .then(function (response) {
                if (response && response.Retval === "Valid" && response.ValidCouponDetails) {
                    const couponDetails = response.ValidCouponDetails;
                    $scope.appliedCoupon = {
                        code: codeToApply, CouponID: couponDetails.CouponID, CouponType: couponDetails.CouponType,
                        DiscountValue: couponDetails.DiscountValue, MaximumDiscountAmount: couponDetails.MaximumDiscountAmount,
                        MinimumPurchaseAmount: couponDetails.MinimumPurchaseAmount || 0
                    };
                    sessionStorage.setItem('appliedCoupon', JSON.stringify($scope.appliedCoupon)); // Persist
                    recalculateTotals(); // This will validate min purchase and calculate discount
                    Swal.fire('Success!', `Coupon "${codeToApply}" applied!`, 'success');
                    $scope.couponCodeInput = '';
                    // Success message is now set by recalculateTotals
                } else {
                    $scope.couponErrorMessage = response?.Message || response?.Retval || "Invalid coupon or requirements not met.";
                    Swal.fire('Coupon Invalid', $scope.couponErrorMessage, 'warning');
                }
            }, function (error) {
                console.error("❌ API Error validating coupon:", error);
                $scope.couponErrorMessage = 'Error validating coupon. Please try again.';
                Swal.fire('Error!', $scope.couponErrorMessage, 'error');
            }).finally(function () { $scope.isLoadingCouponApply = false; });
    };

    $scope.removeCoupon = function () {
        if ($scope.appliedCoupon) {
            const removedCode = $scope.appliedCoupon.code;
            $scope.appliedCoupon = null;
            sessionStorage.removeItem('appliedCoupon');
            $scope.couponErrorMessage = ''; $scope.couponSuccessMessage = '';
            recalculateTotals();
            Swal.fire({ toast: true, position: 'top-end', icon: 'info', title: `Coupon "${removedCode}" removed.`, showConfirmButton: false, timer: 2500 });
        }
    };

    $scope.showAvailableCoupons = function () {
        if ($scope.subTotal <= 0 && $scope.cartItems.length === 0) {
            Swal.fire('Cart Empty', 'Add items to your cart to see applicable coupons.', 'info');
            return;
        }
        $scope.isLoadingSeeCoupons = true;
        Swal.fire({ title: 'Finding Applicable Coupons...', text: 'Please wait', allowOutsideClick: false, didOpen: () => { Swal.showLoading() } });

        ApiCall.PostApiCall("Coupon", "GetApplicableCouponsForCart", { cartSubtotal: $scope.subTotal })
            .then(function (response) {
                if (response && response.Retval === "Success" && Array.isArray(response.CouponList) && response.CouponList.length > 0) {
                    const coupons = response.CouponList;
                    let couponListHtml = '<p>Click a coupon code below to apply it:</p><ul style="list-style: none; padding: 0; text-align: left; max-height: 300px; overflow-y: auto;">';
                    coupons.forEach(coupon => {
                        let description = coupon.Title || coupon.Description || 'Discount';
                        let details = '';
                        const minPurchase = parseFloat(coupon.MinimumPurchaseAmount);
                        const finalDiscount = parseFloat(coupon.FinalDiscount);

                        if (!isNaN(minPurchase) && minPurchase > 0) details += `Min. Spend: ₹${minPurchase.toFixed(2)}. `;
                        if (coupon.CouponType && coupon.CouponType.toLowerCase() === 'percentage') {
                            details += `Get ${coupon.DiscountValue}% off`;
                            if (coupon.MaximumDiscountAmount && parseFloat(coupon.MaximumDiscountAmount) > 0) details += ` (up to ₹${parseFloat(coupon.MaximumDiscountAmount).toFixed(2)})`;
                        } else if (coupon.CouponType) {
                            details += `Get ₹${coupon.DiscountValue} off.`;
                        }
                        if (!isNaN(finalDiscount) && finalDiscount > 0) details += ` You save ₹${finalDiscount.toFixed(2)}.`;


                        couponListHtml += `
                    <li style="border-bottom: 1px solid #eee; padding: 12px 8px; cursor: pointer; transition: background-color 0.2s;"
                        onmouseover="this.style.backgroundColor='#f0f0f0';" onmouseout="this.style.backgroundColor='transparent';"
                        onclick="angular.element(document.querySelector('[ng-controller=CheckoutController]')).scope().selectCouponFromList('${coupon.CouponCode}')">
                        <strong style="color: #d33; font-size: 1.1em;">${coupon.CouponCode}</strong><br/>
                        <small>${description}</small><br/><small style="color: #555;"><em>${details}</em></small>
                    </li>`;
                    });
                    couponListHtml += '</ul>';
                    Swal.update({ title: 'Available Coupons', html: couponListHtml, showConfirmButton: false, showCloseButton: true, width: '500px', didOpen: () => { Swal.hideLoading() } });
                } else {
                    let message = 'No coupons are currently applicable to your cart amount.';
                    if (response && response.Message) message = response.Message;
                    Swal.fire('No Coupons Found', message, 'info');
                }
            }, function (error) {
                console.error("❌ API Error fetching applicable coupons:", error);
                Swal.fire('Error', 'Could not fetch available coupons. Please try again.', 'error');
            }).finally(function () {
                $scope.isLoadingSeeCoupons = false;
                if (Swal.isLoading()) { Swal.hideLoading(); }
            });
    };

    $scope.selectCouponFromList = function (couponCode) {
        $scope.couponCodeInput = couponCode;
        Swal.close();
        if (!$scope.$$phase) { $scope.$applyAsync(); }
        // $scope.applyCoupon(); // Optional: auto-apply
    };

    // --- User Details & Address ---
    $scope.bindUserDetailsFromStorage = function () { // Called in init
        var userDetails = $scope.customerInfo; // Already fetched in init
        if (userDetails) {
            $scope.firstName = userDetails.Name || '';
            $scope.contact1 = userDetails.Phone_Number || '';
            $scope.email = userDetails.Email || '';
            console.log("User details bound to scope:", $scope.firstName);
        } else {
            console.warn("No user details to bind from storage.");
        }
    };

    $scope.ListOFCountry = []; $scope.ListOFState = []; $scope.ListOFCity = [];
    var geoDataPromises = { countries: null, states: null, cities: null };

    $scope.CountryName = function () {
        if (!geoDataPromises.countries) {
            geoDataPromises.countries = ApiCall.PostApiCall("CountryStateCity", "SelectAllCountry", {}).then(function (dataIN) {
                $scope.ListOFCountry = dataIN.CountryStateCityList || []; return $scope.ListOFCountry;
            });
        } return geoDataPromises.countries;
    };
    $scope.StateName = function () { // Needs country IDs
        if (!$scope.countryIds || $scope.countryIds.length === 0) { $scope.ListOFState = []; return $q.when([]); }
        if (!geoDataPromises.states) {
            var promises = $scope.countryIds.map(id => ApiCall.PostApiCall("CountryStateCity", "SelectAllStateAccordingToCountry", { CountryID: id }).catch(() => ({ CountryStateCityList: [] })));
            geoDataPromises.states = $q.all(promises).then(results => { $scope.ListOFState = results.flatMap(res => res.CountryStateCityList || []); console.log("Loaded relevant states:", $scope.ListOFState.length); return $scope.ListOFState; });
        } return geoDataPromises.states;
    };
    $scope.CityName = function () { // Needs state IDs
        if (!$scope.stateIds || $scope.stateIds.length === 0) { $scope.ListOFCity = []; return $q.when([]); }
        if (!geoDataPromises.cities) {
            var promises = $scope.stateIds.map(id => ApiCall.PostApiCall("CountryStateCity", "SelectAllCityAccordingToState", { StateID: id }).catch(() => ({ CountryStateCityList: [] })));
            geoDataPromises.cities = $q.all(promises).then(results => { $scope.ListOFCity = results.flatMap(res => res.CountryStateCityList || []); console.log("Loaded relevant cities:", $scope.ListOFCity.length); return $scope.ListOFCity; });
        } return geoDataPromises.cities;
    };

    $scope.getCountryNameById = function (countryId) { if (!countryId || !$scope.ListOFCountry) return ''; var c = $scope.ListOFCountry.find(co => co.CountryID == countryId); return c ? c.CountryName : ''; };
    $scope.getStateNameById = function (stateId) { if (!stateId || !$scope.ListOFState) return ''; var s = $scope.ListOFState.find(st => st.StateID == stateId); return s ? s.StateName : ''; };
    $scope.getCityNameById = function (cityId) { if (!cityId || !$scope.ListOFCity) return ''; var ci = $scope.ListOFCity.find(ct => ct.CityID == cityId); return ci ? ci.CityName : ''; };

    $scope.getCustomerAddress = function () {
        var deferred = $q.defer();
        const ID = $scope.customerInfo ? $scope.customerInfo.ID : null;
        if (!ID) { console.error("Customer ID missing for address fetch."); deferred.reject('Customer ID missing'); return deferred.promise; }

        $http({ method: "POST", url: "http://localhost:44336/CustomerAuthentication/SelectAddressById", params: { ID: ID } })
            .then(function (response) {
                const data = response.data;
                if (data.Listindex && data.Listindex.length > 0) {
                    $scope.addressesList = data.Listindex;
                    let defaultBilling = data.Listindex.find(a => a.isDefault == 1);
                    $scope.selectedAddress = defaultBilling || data.Listindex[0]; // This is the BILLING address object

                    // Initialize shipping to be same as billing by default
                    $scope.sameAsBilling = true;
                    $scope.shippingAddress = angular.copy($scope.selectedAddress); // SHIPPING address object

                    // Sync shipping CONTACT details from main user details
                    $scope.shipping.FullName = $scope.firstName;
                    $scope.shipping.Phone = $scope.contact1;
                    $scope.shipping.Email = $scope.email;
                    $scope.shipping.postal_code = $scope.shippingAddress.postal_code; // from the copied address

                    console.log("Billing Address Initialized:", $scope.selectedAddress);
                    console.log("Shipping Address Initialized (as copy of billing):", $scope.shippingAddress);
                    console.log("Shipping Contacts Initialized (synced from user):", $scope.shipping);

                    $scope.countryIds = [...new Set(data.Listindex.map(item => item.Country).filter(id => id))];
                    $scope.stateIds = [...new Set(data.Listindex.map(item => item.State).filter(id => id))];

                    // Fetch geo data lists (these return promises)
                    $scope.CountryName().then(() => $scope.StateName()).then(() => $scope.CityName()).then(() => deferred.resolve());

                } else {
                    $scope.addressesList = []; $scope.selectedAddress = null; $scope.shippingAddress = null; $scope.sameAsBilling = false;
                    $scope.shipping = {}; // Clear shipping contacts too
                    console.warn("No addresses found for customer.");
                    deferred.resolve(); // Resolve anyway, so rest of init chain can continue
                }
            }, function (error) { console.error("❌ Error fetching address:", error); deferred.reject(error); });
        return deferred.promise;
    };

    // User selects a new BILLING address from dropdown
    $scope.selectAddress = function (address) {
        console.log("Billing Tab: User selected new billing address -> ", address);
        $scope.selectedAddress = angular.copy(address); // Use a copy for $scope.selectedAddress
        $scope.showAddressDropdown = false;

        if ($scope.sameAsBilling) {
            // If "Same as Billing" is checked, shipping address and contacts must update
            $scope.shippingAddress = angular.copy($scope.selectedAddress); // shippingAddress obj becomes copy of new billing
            $scope.shipping.FullName = $scope.firstName; // Sync shipping contacts from primary user details
            $scope.shipping.Phone = $scope.contact1;
            $scope.shipping.Email = $scope.email;
            $scope.shipping.postal_code = $scope.shippingAddress.postal_code;
            console.log("Billing changed. 'Same as Billing' is true, shipping also updated.");
            $scope.getShippingOptions(); // Fetch new options for the updated shipping address
        } else {
            // "Same as Billing" is NOT checked. Changing billing does NOT affect shipping address or contacts.
            console.log("Billing changed. 'Same as Billing' is false, shipping address is independent.");
            // No need to call getShippingOptions as shipping address itself hasn't changed due to this action.
        }
    };

    // User selects a new SHIPPING address from dropdown
    $scope.selectShippingAddress = function (address) {
        console.log("Shipping Tab: User selected new shipping address -> ", address);
        $scope.shippingAddress = angular.copy(address); // Use a copy for $scope.shippingAddress
        $scope.showShippingAddressDropdown = false;

        // Update "Same as Billing" checkbox state based on the new selection
        if ($scope.selectedAddress && $scope.shippingAddress && $scope.selectedAddress.ID === $scope.shippingAddress.ID) {
            $scope.sameAsBilling = true;
            // Sync shipping contacts from primary user details
            $scope.shipping.FullName = $scope.firstName;
            $scope.shipping.Phone = $scope.contact1;
            $scope.shipping.Email = $scope.email;
        } else {
            $scope.sameAsBilling = false;
            // Clear shipping contacts (or prefill if 'address' had its own specific contact person details)
            $scope.shipping.FullName = '';
            $scope.shipping.Phone = '';
            $scope.shipping.Email = '';
        }
        // Postal code for shipping contact section should always reflect current shippingAddress
        $scope.shipping.postal_code = $scope.shippingAddress.postal_code;

        console.log("Updated $scope.shippingAddress:", $scope.shippingAddress);
        console.log("Updated $scope.sameAsBilling status:", $scope.sameAsBilling);
        console.log("Updated $scope.shipping contact details:", $scope.shipping);

        $scope.getShippingOptions(); // Fetch new options for the selected shipping address
    };

    // Triggered by ng-change on "Same as Billing" checkbox
    $scope.copyBillingToShipping = function () {
        console.log("Checkbox 'Same as Billing' new state: ", $scope.sameAsBilling);
        if ($scope.sameAsBilling) {
            // User CHECKED "Same as Billing"
            if ($scope.selectedAddress) {
                $scope.shippingAddress = angular.copy($scope.selectedAddress);
                $scope.shipping.FullName = $scope.firstName;
                $scope.shipping.Phone = $scope.contact1;
                $scope.shipping.Email = $scope.email;
                $scope.shipping.postal_code = $scope.shippingAddress.postal_code; // or $scope.selectedAddress.postal_code
                console.log("Copied billing to shipping. Shipping Address:", $scope.shippingAddress, "Contacts:", $scope.shipping);
            } else {
                console.warn("Tried to copy billing to shipping, but no billing address selected.");
                // If no billing address, clear shipping fields too
                $scope.shippingAddress = null;
                $scope.shipping = { FullName: '', Phone: '', Email: '', postal_code: '' };
            }
        } else {
            // User UNCHECKED "Same as Billing"
            // Shipping address object ($scope.shippingAddress) should NOT be cleared here.
            // It might be a distinct address already selected from the dropdown.
            // Only clear the contact fields that were copied from billing.
            $scope.shipping.FullName = '';
            $scope.shipping.Phone = '';
            $scope.shipping.Email = '';
            // Postal code for $scope.shipping should reflect current $scope.shippingAddress, or be blank if no shippingAddress
            $scope.shipping.postal_code = $scope.shippingAddress ? $scope.shippingAddress.postal_code : '';
            console.log("Unchecked 'Same as Billing'. Shipping contacts cleared. Current Shipping Address:", $scope.shippingAddress);
        }
        $scope.getShippingOptions(); // Fetch options based on the current $scope.shippingAddress
    };

    // --- Shipping Options ---
    // --- Shipping Scope Variables ---
    $scope.shippingOptions = []; // Holds the fetched shipping options
    $scope.selectedShippingOption = null; // Holds the currently selected option object
    $scope.shippingFee = 0; // Holds the calculated cost of the selected option
    $scope.isLoadingShipping = false; // Flag for loading indicator

    // --- Fetch Shipping Options Function ---
    $scope.getShippingOptions = function () {
        // Use $timeout to ensure address changes are fully processed by Angular
        $timeout(function () {
            // Validate if shipping address and country are set
            if (!$scope.shippingAddress || !$scope.shippingAddress.Country) {
                console.log("Skip shipping fetch: No valid shipping address/country.");
                $scope.shippingOptions = []; $scope.selectedShippingOption = null; $scope.shippingFee = 0;
                recalculateTotals(); // Recalculate total with 0 shipping fee
                return;
            }

            const countryId = parseInt($scope.shippingAddress.Country);
            const stateId = $scope.shippingAddress.State ? parseInt($scope.shippingAddress.State) : null;
            const cityId = $scope.shippingAddress.City ? parseInt($scope.shippingAddress.City) : null;

            // Validate parsed Country ID
            if (isNaN(countryId)) {
                console.error("Invalid Country ID in shipping address:", $scope.shippingAddress.Country);
                $scope.shippingOptions = []; $scope.selectedShippingOption = null; $scope.shippingFee = 0;
                recalculateTotals();
                return;
            }

            console.log(`Fetching shipping for Country: ${countryId}, State: ${stateId}, City: ${cityId}`);
            $scope.isLoadingShipping = true; $scope.shippingOptions = []; $scope.selectedShippingOption = null; $scope.shippingFee = 0;
            recalculateTotals(); // Show 0 shipping while loading

            const jData = { countryId: countryId, stateId: stateId, cityId: cityId };

            // Call the API endpoint (Adjust "Shipping", "GetActiveShippingOptions" if needed)
            ApiCall.PostApiCall("Shipping", "GetActiveShippingOptions", jData)
                .then(function (response) {
                    let optionsList = response?.ShippingOptionList; // Adjust based on your API response structure

                    // Check for success using the Code from your DAL (0=Success, 1=NotFound)
                    if (response) {
                        $scope.shippingOptions = optionsList.map(opt => {
                            opt.Cost = parseFloat(opt.Cost) || 0; // Ensure Cost is a number
                            return opt;
                        });
                        console.log("Formatted Shipping Options:", $scope.shippingOptions);
                        if ($scope.shippingOptions.length > 0) {
                            $scope.shippingOptions.sort((a, b) => a.Cost - b.Cost); // Sort cheapest first
                            $scope.selectShippingOption($scope.shippingOptions[0]); // Auto-select the cheapest/first option
                        } else {
                            console.log("No shipping options returned (Code 0).");
                            recalculateTotals(); // Ensure total reflects 0 shipping
                        }
                    } else if (response && response.Code === 1) { // Handle DATANOTFOUND
                        console.log("No shipping options available for this address (Code 1).");
                        $scope.shippingOptions = [];
                        recalculateTotals();
                    } else { // Handle unexpected response format or errors reported by the API
                        console.error("Failed shipping options fetch or invalid format:", response);
                        $scope.shippingOptions = [];
                        recalculateTotals();
                    }
                })
                .catch(function (error) { // Handle network/server errors
                    console.error("❌ Error fetching shipping options:", error);
                    $scope.shippingOptions = [];
                    recalculateTotals();
                    // Optionally inform the user: Swal.fire('Error', 'Could not load shipping options.', 'error');
                })
                .finally(function () {
                    $scope.isLoadingShipping = false; // Hide loading indicator
                    if (!$scope.$$phase) { $scope.$applyAsync(); } // Ensure UI updates if needed
                });
        }, 100); // Small delay to allow potential address model updates
    };

    $scope.selectShippingOption = function (option) {
        if (!option) return;
        $scope.selectedShippingOption = option;
        $scope.shippingFee = parseFloat(option.Cost) || 0;
        recalculateTotals();
    };

    // --- Place Order ---

    // --- Place Order ---
    // Using the more robust version provided previously
    $scope.PlaceOrder = function () {
        $scope.submitClicked = true;
        $scope.InsertErrorMessage = "";

        var emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,4}$/;
        var phonePattern = /^[6-9]\d{9}$/;

        //// Validation checks remain the same
        //if (!$scope.cartItems || $scope.cartItems.length === 0 || !$scope.cartItems.some(p => p.ProductID)) {
        //    Swal.fire('No Products!', 'Please select at least one product to place an order.', 'warning');
        //    return;
        //}

        //if (!$scope.firstName || $scope.firstName.trim() === "") {
        //    $scope.InsertErrorMessage = "Please enter your Full Name";
        //    return;
        //}
        //if (!$scope.contact1 || !phonePattern.test($scope.contact1)) {
        //    $scope.InsertErrorMessage = "Please enter a valid 10-digit Phone Number";
        //    return;
        //}
        //if (!$scope.email || !emailPattern.test($scope.email)) {
        //    $scope.InsertErrorMessage = "Please enter a valid Email Address";
        //    return;
        //}
        //if (!$scope.agreedToTerms) {
        //    $scope.InsertErrorMessage = "Please agree to the terms and conditions";
        //    return;
        //}
        if (!$scope.cartItems || $scope.cartItems.length === 0 || !$scope.cartItems.some(p => p.ProductID)) {
            Swal.fire('No Products!', 'Please select at least one product to place an order.', 'warning');
            return;
        }

        if (!$scope.firstName || $scope.firstName.trim() === "") {
            $scope.InsertErrorMessage = "Please enter your Full Name";
            return;
        }
        if (!$scope.contact1 || !phonePattern.test($scope.contact1)) {
            $scope.InsertErrorMessage = "Please enter a valid 10-digit Phone Number";
            return;
        }
        if (!$scope.email || !emailPattern.test($scope.email)) {
            $scope.InsertErrorMessage = "Please enter a valid Email Address";
            return;
        }

        if (!$scope.shipping || !$scope.shipping.FullName || $scope.shipping.FullName.trim() === "") {
            $scope.InsertErrorMessage = "Please enter your Full Name (Shipping)";
            return;
        }
        if (!$scope.shipping.Phone || !phonePattern.test($scope.shipping.Phone)) {
            $scope.InsertErrorMessage = "Please enter a valid 10-digit Phone Number (Shipping)";
            return;
        }
        if (!$scope.shipping.Email || !emailPattern.test($scope.shipping.Email)) {
            $scope.InsertErrorMessage = "Please enter a valid Email Address (Shipping)";
            return;
        }
        if (!$scope.shippingAddress || !$scope.shippingAddress.Address) {
            $scope.InsertErrorMessage = "Please select a valid Shipping Address";
            return;
        }
        if (!$scope.agreedToTerms) {
            $scope.InsertErrorMessage = "Please agree to the terms and conditions";
            return;
        }

        Swal.fire({
            title: 'Are you sure?',
            text: "Do you want to confirm this order?",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#3085d6',
            cancelButtonColor: '#d33',
            confirmButtonText: 'Yes, place order!'
        }).then((result) => {
            if (result.isConfirmed) {
                var country = ($scope.ListOFCountry.filter(c => c.CountryID == $scope.selectedAddress.Country)[0] || {}).CountryName;
                var state = ($scope.ListOFState.filter(s => s.StateID == $scope.selectedAddress.State)[0] || {}).StateName;
                var city = ($scope.ListOFCity.filter(c => c.CityID == $scope.selectedAddress.City)[0] || {}).CityName;

                var shippingCountry = ($scope.ListOFCountry.filter(c => c.CountryID == $scope.selectedAddress.Country)[0] || {}).CountryName;
                var shippingState = ($scope.ListOFState.filter(s => s.StateID == $scope.selectedAddress.State)[0] || {}).StateName;
                var shippingCity = ($scope.ListOFCity.filter(c => c.CityID == $scope.selectedAddress.City)[0] || {}).CityName;
                var pricecart = JSON.parse(sessionStorage.getItem("appliedCoupon") || "{}");

                var couponData = {
                    couponCode: pricecart.code || null,
                    couponId: pricecart.CouponID || null,
                    couponType: pricecart.CouponType || null,
                    discountValue: pricecart.DiscountValue || 0,
                    maximumDiscount: pricecart.MaximumDiscountAmount || 0,
                    minimumPurchase: pricecart.MinimumPurchaseAmount || 0,
                    couponDiscount: pricecart.CouponDiscountAmount || 0
                };


                var orderData = {
                    customerId: $scope.customerID,
                    billingname: $scope.firstName,
                    billingemail: $scope.email,
                    billingmobile: $scope.contact1,
                    orderStatus: "Pending",
                    paymentStatus: "Not Paid",
                    paymentMethod: "N/A",
                    DeliveryStatus: "Pending",
                    billingaddress: $scope.selectedAddress.Address,
                    billingcountry: country,
                    billingstate: state,
                    billingcity: city,
                    billingpostal: $scope.selectedAddress.postal_code,
                    OrderNote: $scope.shipping.orderNotes,
                    FinalTotal: $scope.finalTotal,

                    // Coupon details
                    CouponCode: pricecart.code,
                    CouponId: pricecart.CouponID,
                    DiscountType: pricecart.CouponType,
                    DiscountValue: pricecart.DiscountValue,
                    ShippingFees: $scope.shippingFee,
                    MinPurchaseAmount: pricecart.MinimumPurchaseAmount,
                    CouponDiscountAmount: pricecart.CouponDiscountAmount,

                    shippingname: $scope.shipping.FullName,
                    shippingemail: $scope.shipping.Email,
                    shippingmobile: $scope.shipping.Phone,
                    shippingaddress: $scope.shippingAddress.Address,
                    shippingcountry: shippingCountry,
                    shippingstate: shippingState,
                    shippingcity: shippingCity,
                    shippingpostal: $scope.shipping.postal_code
                };

                $http.post("http://localhost:44336/ManageOrders/AddOrder", orderData)
                    .then(function (response) {
                        var resp = response;
                        console.log("AddOrder Response:", resp);

                        if (resp && resp.data.order.Code) {
                            var newOrderID = resp.data.order.Code;

                            var validCartItems = $scope.cartItems.filter(p => p.ProductID);
                            if (validCartItems.length === 0) {
                                Swal.fire('Invalid Cart!', 'No valid product found in cart to place order.', 'warning');
                                return;
                            }

                            var productIDs = validCartItems.map(p => p.ProductID).join(",");
                            var quantities = validCartItems.map(p => p.Quantity).join(",");
                            var prices = validCartItems.map(p => p.Price).join(",");
                            var productBottels = validCartItems.map(p => p.ProductBottel || "").join(",");
                            var selectProductPackagings = validCartItems.map(p => p.selectProductPackaging || "").join(",");
                            var productColorshades = validCartItems.map(p => p.ProductColorshade || "").join(",");

                            var productData = {
                                orderId: newOrderID,
                                productIds: productIDs,
                                quantities: quantities,
                                prices: prices,
                                productBottels: productBottels,
                                selectProductPackagings: selectProductPackagings,
                                productColorshades: productColorshades,
                            };

                            $http.post("http://localhost:44336/ManageOrders/AddOrderProducts", productData)
                                .then(function (res) {
                                    Swal.fire({
                                        title: 'Success!',
                                        text: 'Your order has been placed successfully.',
                                        icon: 'success',
                                        confirmButtonText: 'Go to My Orders'
                                    }).then(() => {

                                        ApiCall.PostApiCall("AddToCart", "ClearCart", { customerId: $scope.customerID })
                                            .then(function (clearResponse) {
                                                // ** ADAPT check based on your ClearCart API response **
                                                if (clearResponse && clearResponse.Retval === "Deleted") { // Example check
                                                    console.log("✅ Backend cart cleared successfully.");
                                                } else {
                                                    // Log a warning but proceed, as the order *is* placed.
                                                    console.warn("⚠️ Could not clear backend cart:", clearResponse?.message || "Unknown reason");
                                                }
                                            })
                                            .catch(function (clearError) {
                                                // Log error but proceed with cleanup & redirect.
                                                console.error("❌ Error calling ClearCart API:", clearError);
                                            })
                                            .finally(function () {
                                                // -------- CLEANUP & REDIRECT (Runs AFTER ClearCart attempt) --------
                                                console.log("🧹 Cleaning up session storage & redirecting...");
                                                sessionStorage.removeItem("appliedCoupon"); // Clear coupon from session
                                                sessionStorage.removeItem("cartTotals");  // Clear totals from session
                                                // Remove any other checkout-specific session items if necessary
                                                window.location.href = "orders.html?orderId=" + newOrderID;
                                                //// Final success message and redirect
                                                //Swal.fire({
                                                //    title: 'Order Placed!',
                                                //    text: `Your order #${newOrderID} is confirmed.`, // Use the captured Order ID
                                                //    icon: 'success',
                                                //    confirmButtonText: 'Track Order' // Or 'Continue Shopping'
                                                //}).then(() => {
                                                //    // Redirect to order details or orders page
                                                //    window.location.href = "orders.html?orderId=" + newOrderID; // Adjust URL as needed
                                                //});
                                            }); // End ClearCart finally block
                                        //window.location.href = "orders.html?orderId=" + newOrderID;
                                    });
                                })
                                .catch(function (err) {
                                    console.error("Error in AddOrderProducts:", err);
                                    Swal.fire('Error!', 'Failed to add products to the order.', 'error');
                                });

                        } else {
                            Swal.fire('Error!', resp.retval || 'Failed to create order.', 'error');
                        }
                    })
                    .catch(function (error) {
                        console.error("Error in AddOrder:", error);
                        Swal.fire('Error!', 'Something went wrong while placing the order.', 'error');
                    });
            }
        });
    };

    // --- Initialization ---
    $scope.init = function () {
        console.log("🏁 CheckoutController Init Starting...");
        // Scope variable initializations
        $scope.cartItems = []; $scope.subTotal = 0; $scope.totalItemDiscount = 0;
        $scope.couponCodeInput = ''; $scope.appliedCoupon = null; $scope.couponDiscount = 0; $scope.couponDiscountAmount = 0;
        $scope.shippingFee = 0; $scope.platformFee = 0; /* TODO: Set platformFee from config/API */ $scope.finalTotal = 0; $scope.totalSavings = 0;
        $scope.couponErrorMessage = ''; $scope.couponSuccessMessage = '';
        $scope.isLoadingCouponApply = false; $scope.isLoadingCart = true; $scope.isLoadingSeeCoupons = false; $scope.isLoadingShipping = false;
        $scope.agreedToTerms = false; $scope.InsertErrorMessage = ''; $scope.submitClicked = false; $scope.orderNotes = '';

        $scope.addressesList = []; $scope.selectedAddress = null; // For BILLING
        $scope.shippingAddress = null; // For SHIPPING
        $scope.shipping = { FullName: '', Phone: '', Email: '', postal_code: '', orderNotes: '' }; // SHIPPING contact details
        $scope.sameAsBilling = false; // Default, will be set true if addresses load and default exists
        $scope.activeTab = 'billing'; $scope.showAddressDropdown = false; $scope.showShippingAddressDropdown = false;
        $scope.ListOFCountry = []; $scope.ListOFState = []; $scope.ListOFCity = []; $scope.countryIds = []; $scope.stateIds = [];
        $scope.shippingOptions = []; $scope.selectedShippingOption = null;

        $scope.customerInfo = getUserDetailsFromStorage();
        if (!$scope.customerInfo) {
            Swal.fire('Login Required', 'Please log in to proceed.', 'warning').then(() => { window.location.href = 'login.html'; });
            return;
        }
        $scope.customerID = $scope.customerInfo.ID; // Set customerID once here

        $scope.isLoadingCart = true; // General loading indicator for initial setup

        // Init Chain: User Details -> Addresses -> Cart -> Restore Coupon -> Shipping Options
        $scope.bindUserDetailsFromStorage(); // Binds $scope.firstName, $scope.contact1, $scope.email

        $scope.getCustomerAddress() // Fetches addresses, sets selectedAddress, initializes shippingAddress/contacts, fetches geo lists
            .then(function () {
                console.log("✅ Addresses and Geo data loaded/loading.");
                return $scope.getProductInCart(); // Fetches cart, calls initial recalculateTotals
            })
            .then(function () {
                console.log("✅ Cart loaded. Attempting to restore coupon...");
                const savedCouponString = sessionStorage.getItem('appliedCoupon');
                if (savedCouponString) {
                    try { $scope.appliedCoupon = JSON.parse(savedCouponString); recalculateTotals(); } // Recalculate with restored coupon
                    catch (e) { console.error("Error parsing stored coupon", e); sessionStorage.removeItem('appliedCoupon'); $scope.appliedCoupon = null; recalculateTotals(); }
                } else { console.log("No coupon in storage."); /* recalculateTotals already ran from getProductInCart */ }

                return $scope.getShippingOptions(); // Fetch initial shipping options
            })
            .then(function () {
                console.log("✅ Initial Shipping options processing complete.");
                // All primary data should be loaded here.
            })
            .catch(function (error) {
                console.error("❌ Error during initial data loading chain:", error);
                Swal.fire('Loading Error', 'Could not load checkout information. Please refresh.', 'error');
            })
            .finally(function () {
                $scope.isLoadingCart = false; // Hide general loading
                console.log("🏁 CheckoutController Init Finished.");
                if (!$scope.$$phase) { $scope.$applyAsync(); } // Final UI sync
            });
    };

    // Call init via ng-init="init()" in your HTML or ensure it's called appropriately.
}]);
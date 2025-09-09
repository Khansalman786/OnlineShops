Brulon.controller("AddToCartController", ["$scope", "ApiCall", "$timeout", function ($scope, ApiCall, $timeout) {

    // --- Helper Function ---
    function getUserDetailsFromStorage() {
        try {
            const userDetailsString = sessionStorage.getItem("UserDetails");
            if (!userDetailsString) return null;
            const userDetails = JSON.parse(userDetailsString);
            return (userDetails && userDetails.ID) ? userDetails : null;
        } catch (e) {
            console.error("Error parsing UserDetails from sessionStorage", e);
            sessionStorage.removeItem("UserDetails"); // Clear potentially corrupted data
            return null;
        }
    }

    function getUserIdFromStorage() {
        // Simplified - getUserDetailsFromStorage already handles parsing and checking ID
        const userDetails = getUserDetailsFromStorage();
        return userDetails ? userDetails.ID : null;
    }

    // --- Initialization ---
    $scope.init = function () {
        console.log("✅ Initializing AddToCartController...");
        // --- Initialize all relevant scope variables ---
        $scope.cartItems = [];

        $scope.subTotal = 0;
        $scope.couponCodeInput = '';
        // appliedCoupon structure should match SP output + the 'code' we add
        $scope.appliedCoupon = null; // Stores { code, CouponID, CouponType, DiscountValue, MaximumDiscountAmount }
        $scope.couponDiscount = 0;
        $scope.finalTotal = 0;
        $scope.couponErrorMessage = '';
        $scope.isLoadingCouponApply = false; // Flag for Apply button
        $scope.isLoadingCart = true; // Start in loading state for cart
        $scope.isLoadingSeeCoupons = false; // Flag for the modal API call
        $scope.customerInfo = getUserDetailsFromStorage();

        $scope.isGuest = !$scope.customerInfo; // True if customerInfo is null

        console.log("User Status:", $scope.isGuest ? "Guest" : "Logged In (ID: " + $scope.customerInfo?.ID + ")");
        if (!$scope.isGuest) {
            const storedCoupon = sessionStorage.getItem('appliedCoupon');
            if (storedCoupon) {
                try {
                    $scope.appliedCoupon = JSON.parse(storedCoupon);
                    console.log("Restored applied coupon from session:", $scope.appliedCoupon);
                    // Note: Totals will be recalculated in getProductInCart, applying this coupon
                } catch (e) {
                    console.error("Error parsing stored coupon", e);
                    sessionStorage.removeItem('appliedCoupon');
                }
            }
        }
    //    // Fetch cart data (handles guest/logged-in internally)
        $scope.getProductInCart();
        
    };



    function formatCartItemForDisplay(item) {
        // --- Add logging to see the raw item being processed ---
        console.log("Formatting item:", JSON.stringify(item));

        const formatted = {};

       
        formatted.ProductID = item.productId || item.ProductID; 
        formatted.ProductType = item.productType || item.ProductType;
        formatted.Quantity = parseInt(item.quantity || item.Quantity || 0); 
        formatted.ProductName = item.productName || item.ProductName;

        // --- Pricing: Be more explicit, check alternatives, and LOG ---
        const rawOriginalPrice = item.Price || item.price || item.originalPrice || item.mrp; 
        const rawSavePrice = item.ProductSavePrice || item.discountPrice || item.sellingPrice; 

        formatted.Price = parseFloat(rawOriginalPrice || 0);
       
        formatted.ProductSavePrice = parseFloat(rawSavePrice || 0);

        // --- Log the prices found ---
        console.log(`  -> Original Price Source: ${rawOriginalPrice}, Parsed: ${formatted.Price}`);
        console.log(`  -> Save Price Source: ${rawSavePrice}, Parsed: ${formatted.ProductSavePrice}`);
        

        // Image: Use ProductLargimage from API or image from guest cart
        formatted.ProductLargimage = item.ProductLargimage || item.image || null; // Use specific image URL

        // Options: Map from 'options' object (guest) or direct properties (API)
        formatted.ProductBottel = item.options?.ProductBottel ?? item.ProductBottel ?? null;
        formatted.selectProductPackaging = item.options?.selectProductPackaging ?? item.selectProductPackaging ?? null;
        formatted.ProductColorshade = item.options?.ProductColorshade ?? item.ProductColorshade ?? null;

        // --- Add fields needed for internal logic or potential API calls ---
        formatted.Customer_ID = $scope.customerInfo?.ID || null; // Logged-in user ID or null for guest
        formatted.addedAt = item.addedAt || null; // Preserve timestamp from guest cart if exists
        formatted.updating = false; // Initialize updating flag for quantity controls

        // --- Identify the unique key ---
        const optionsKey = [
            formatted.ProductBottel,
            formatted.selectProductPackaging,
            formatted.ProductColorshade
        ].filter(opt => opt != null).sort().join('|');
        formatted.uniqueCartKey = `${formatted.ProductID}::${optionsKey}`;

        // --- Log the final formatted object ---
        console.log("Formatted result:", JSON.stringify(formatted));
        return formatted;
    }
  
    function recalculateTotals() {
        console.log("Recalculating totals...");

        let newSubTotal = 0;
        let newItemDiscount = 0;

        if (!$scope.cartItems || $scope.cartItems.length === 0) {
            // Reset all totals if cart is empty
            $scope.subTotal = 0;
            $scope.totalItemDiscount = 0;
            $scope.couponDiscount = 0;
            $scope.couponDiscountAmount = 0;
            $scope.finalTotal = 0;
            $scope.totalSavings = 0;

            if ($scope.appliedCoupon) {
                console.log("Cart empty, removing applied coupon.");
                $scope.appliedCoupon = null;
                sessionStorage.removeItem('appliedCoupon');
            }

            if (!$scope.$$phase) { $scope.$applyAsync(); }
            return;
        }

        // Step 1: Calculate subtotal and item-level discount
        $scope.cartItems.forEach(item => {
            // Assuming item.Price is Total MRP for the current quantity of the item
            // Assuming item.ProductSavePrice is Total Selling Price for the current quantity (if > 0)
            const originalPrice = parseFloat(item.Price) || 0; // This is total MRP for 'item.Quantity' units
            const effectivePrice = (item.ProductSavePrice && parseFloat(item.ProductSavePrice) > 0)
                ? parseFloat(item.ProductSavePrice) // This is total selling price for 'item.Quantity' units
                : originalPrice; // If no save price, selling price is MRP

            // Quantity is not needed for summing up total prices if 'effectivePrice' is already a total.
            // const quantity = parseInt(item.Quantity) || 0; // quantity is used later for coupon logic if it depends on item quantities for example, but not for summing these totals.

            if (isNaN(originalPrice) || isNaN(effectivePrice)) {
                console.warn("Skipping item due to invalid price data:", item);
                return; // Skip item if prices are not valid numbers
            }

            // Corrected subtotal calculation:
            // Add the total effective price of the current item to newSubTotal
            newSubTotal += effectivePrice;

            // Corrected item discount calculation:
            // (originalPrice - effectivePrice) is the discount for this entire item line.
            if (effectivePrice < originalPrice) {
                newItemDiscount += (originalPrice - effectivePrice);
            }
        });

        $scope.subTotal = newSubTotal;
        $scope.totalItemDiscount = newItemDiscount;

        // Step 2: Apply coupon discount
        let newCouponDiscountAmount = 0;

        if ($scope.appliedCoupon && $scope.subTotal > 0) {
            const minPurchase = parseFloat($scope.appliedCoupon.MinimumPurchaseAmount) || 0;

            if ($scope.subTotal < minPurchase) {
                console.log(`Subtotal ₹${$scope.subTotal.toFixed(2)} is below the minimum ₹${minPurchase.toFixed(2)}. Removing coupon.`);
                $scope.appliedCoupon = null;
                $scope.couponDiscount = 0;
                sessionStorage.removeItem('appliedCoupon');
            } else {
                const couponType = $scope.appliedCoupon.CouponType?.toLowerCase().trim();
                const discountValue = parseFloat($scope.appliedCoupon.DiscountValue) || 0;
                const maxDiscount = parseFloat($scope.appliedCoupon.MaximumDiscountAmount) || 0;

                if (couponType === 'percentage') {
                    $scope.couponDiscount = discountValue; // For display: 10%
                    let calculated = ($scope.subTotal * discountValue) / 100;

                    if (maxDiscount > 0) {
                        calculated = Math.min(calculated, maxDiscount);
                    }

                    newCouponDiscountAmount = Math.min(calculated, $scope.subTotal);
                } else if (couponType === 'fixedamount' || couponType === 'fixed amount') {
                    $scope.couponDiscount = discountValue; // For display: ₹value
                    newCouponDiscountAmount = Math.min(discountValue, $scope.subTotal);
                }
            }
        } else {
            $scope.couponDiscount = 0; // Ensure couponDiscount is reset if no coupon applied or subTotal is 0
        }

        $scope.couponDiscountAmount = Math.max(0, newCouponDiscountAmount);

        // Step 3: Calculate final total
        $scope.finalTotal = $scope.subTotal - $scope.couponDiscountAmount;

        // Step 4: Add platformFee & shippingFee safely
        $scope.platformFee = parseFloat($scope.platformFee) || 0;
        $scope.shippingFee = parseFloat($scope.shippingFee) || 0;

        $scope.finalTotal += $scope.platformFee;
        $scope.finalTotal += $scope.shippingFee;
        $scope.finalTotal = Math.max(0, $scope.finalTotal); // Ensure final total is not negative

        // Step 5: Calculate total savings (item + coupon)
        $scope.totalSavings = $scope.totalItemDiscount + $scope.couponDiscountAmount;

        // Save to sessionStorage for persistence
        sessionStorage.setItem('cartTotals', JSON.stringify({
            subTotal: $scope.subTotal,
            couponDiscountAmount: $scope.couponDiscountAmount,
            finalTotal: $scope.finalTotal,
            totalSavings: $scope.totalSavings
        }));

        console.log(`Totals: SubT=₹${$scope.subTotal.toFixed(2)}, ItemDisc=₹${$scope.totalItemDiscount.toFixed(2)}, CouponType=${$scope.appliedCoupon?.CouponType}, CouponVal=${$scope.couponDiscount}, CouponAmt=₹${$scope.couponDiscountAmount.toFixed(2)}, Final=₹${$scope.finalTotal.toFixed(2)}, Savings=₹${$scope.totalSavings.toFixed(2)}`);

        if (!$scope.$$phase) { $scope.$applyAsync(); }
    }

 
    $scope.getProductInCart = function () {
        $scope.isLoadingCart = true;
        $scope.cartItems = []; // Clear before fetch

        if ($scope.isGuest) {
            // --- GUEST ---
            console.log("Fetching cart from session storage for GUEST.");
            try {
                const storedCartString = sessionStorage.getItem("tempGuestCart");
                // --- ADD LOGGING HERE ---
                console.log("Raw guest cart string from sessionStorage:", storedCartString);
                // --- END LOGGING ---
                let itemsToDisplay = [];
                if (storedCartString) {
                    const storedCartItems = JSON.parse(storedCartString);
                    // --- ADD LOGGING HERE ---
                    console.log("Parsed guest cart items from sessionStorage:", storedCartItems);
                    // --- END LOGGING ---
                    if (Array.isArray(storedCartItems)) {
                        // Format items for display consistency (formatCartItemForDisplay will log each item now)
                        itemsToDisplay = storedCartItems.map(item => formatCartItemForDisplay(item));
                        console.log(`Guest cart loaded ${itemsToDisplay.length} items.`);
                    } else {
                        console.warn("Stored guest cart is not an array. Clearing.");
                        sessionStorage.removeItem("tempGuestCart");
                    }
                } else {
                    console.log("No guest cart found in session storage.");
                }
                $scope.cartItems = itemsToDisplay; // Assign formatted items (or empty array)
                 recalculateTotals(); // Called in finally block
            } catch (e) {
                console.error("❌ Error parsing guest cart:", e);
                sessionStorage.removeItem("tempGuestCart"); // Clear corrupted data
                $scope.cartItems = [];
                Swal.fire('Error', 'Could not load temporary cart data.', 'error');
            } finally {
                console.log("Guest cart items before recalculateTotals:", $scope.cartItems); // Log final items
                recalculateTotals(); // Calculate totals AFTER setting $scope.cartItems
                $scope.isLoadingCart = false;
            }
        } else {
            // --- LOGGED-IN USER --- (Keep as is)
            console.log("Fetching cart from API for user:", $scope.customerInfo.ID);
            const jData = { customerId: $scope.customerInfo.ID };

            ApiCall.PostApiCall("AddToCart", "GetCartByID", jData).then(function (response) {
                console.log("✅ API Cart response:", response);
                let itemsToDisplay = [];
                if (response && Array.isArray(response.Listindex)) {
                    // Format API items for display consistency
                    itemsToDisplay = response.Listindex.map(item => formatCartItemForDisplay(item)); // Will also log API items now
                    console.log(`API cart loaded ${itemsToDisplay.length} items.`);
                } else {
                    console.warn("API response Listindex is not an array:", response?.Listindex);
                }
                $scope.cartItems = itemsToDisplay; // Assign formatted items (or empty array)

            }, function (error) {
                console.error("❌ Error fetching API cart:", error);
                $scope.cartItems = [];
                Swal.fire('Error', 'Could not load your cart. Please try again.', 'error');
            }).finally(function () {
                console.log("API cart items before recalculateTotals:", $scope.cartItems); // Log final items
                recalculateTotals(); // Calculate totals AFTER setting $scope.cartItems
                $scope.isLoadingCart = false;
            });
        }
    };


    $scope.updateQuantity = function (item, change) {
        const currentQty = parseInt(item.Quantity) || 0; // This is the quantity *before* this update attempt
        const newQty = currentQty + change;

        if (newQty < 1 || isNaN(newQty)) return; // Validate new quantity

        item.updating = true; // Show UI spinner

        const itemUniqueKey = item.uniqueCartKey; // Use the pre-calculated key

        if ($scope.isGuest) {
            // --- GUEST: Calls CheckStockCount API ---
            console.log(`GUEST: Checking stock for ProductID ${item.ProductID}, requested new quantity ${newQty}`);

            const stockCheckData = {
                productId: item.ProductID,
                quantity: newQty
            };

            ApiCall.PostApiCall("AddToCart", "CheckStockCount", stockCheckData)
                .then(function (stockResponse) {
                    if (stockResponse && stockResponse.cart.Retval === "Success") {
                        console.log(`GUEST: Stock available for ${newQty} items. Proceeding to update sessionStorage.`);
                        const originalItemQuantityBeforeStorageUpdate = item.Quantity; // Capture before optimistic update specific to this block
                        item.Quantity = newQty; // Optimistic UI update for guest (happens AFTER stock check)

                        try {
                            let storageCart = [];
                            const storedCartString = sessionStorage.getItem("tempGuestCart");
                            if (storedCartString) storageCart = JSON.parse(storedCartString);
                            if (!Array.isArray(storageCart)) storageCart = [];

                            let itemUpdatedInStorage = false;
                            storageCart = storageCart.map(storeItem => {
                                const storeOptionsKey = [
                                    storeItem.options?.ProductBottel,
                                    storeItem.options?.selectProductPackaging,
                                    storeItem.options?.ProductColorshade
                                ].filter(opt => opt != null).sort().join('|');
                                const storeUniqueKey = `${storeItem.productId}::${storeOptionsKey}`;

                                if (storeUniqueKey === itemUniqueKey) {
                                    storeItem.quantity = newQty;
                                    itemUpdatedInStorage = true;
                                }
                                return storeItem;
                            });

                            if (itemUpdatedInStorage) {
                                sessionStorage.setItem("tempGuestCart", JSON.stringify(storageCart));
                                Swal.fire({
                                    toast: true, position: 'top-end', icon: 'success',
                                    title: 'Quantity updated', showConfirmButton: false, timer: 1500
                                }).then(() => { // Wait for Swal to close (optional, but cleaner)
                                    window.location.reload(); // RELOAD PAGE
                                });
                                // recalculateTotals(); // No longer strictly needed here if page reloads
                            } else {
                                console.error("Could not find item in guest cart session storage to update (after stock check):", itemUniqueKey);
                                item.Quantity = currentQty; // Revert optimistic UI update to pre-newQty state
                                Swal.fire('Error', 'Failed to update item in temporary cart.', 'error');
                                recalculateTotals();
                            }
                        } catch (e) {
                            console.error("❌ Error updating guest cart session storage (after stock check):", e);
                            item.Quantity = currentQty; // Revert optimistic UI update to pre-newQty state
                            Swal.fire('Error', 'Could not update item quantity.', 'error');
                            recalculateTotals();
                        }
                    } else if (stockResponse && stockResponse.cart.Retval == "LowStock") {
                        console.warn(`❌ GUEST: Low stock. API Response:`, stockResponse);
                        Swal.fire({
                            toast: true, position: 'top-end', icon: 'warning',
                            title: 'Low Stock Count',
                            text: stockResponse.Message || `Not enough items in stock.`,
                            showConfirmButton: false, timer: 3500
                        });
                    } else if (stockResponse && stockResponse.cart.Retval === "InvalidQuantityAttempt") {
                        console.warn(`❌ GUEST: Invalid Quantity. API Response:`, stockResponse);
                        Swal.fire({
                            toast: true, position: 'top-end', icon: 'warning',
                            title: 'Invalid Quantity',
                            text: stockResponse.Message || 'Quantity cannot be less than 1.',
                            showConfirmButton: false, timer: 3000
                        });
                    } else {
                        const errorMsg = (stockResponse && stockResponse.cart.Message) || "Could not verify stock at this time.";
                        console.error("❌ GUEST: Stock check failed or product not found. API Response:", stockResponse);
                        Swal.fire({
                            toast: true, position: 'top-end', icon: 'error',
                            title: 'Stock Check Error',
                            text: errorMsg,
                            showConfirmButton: false, timer: 3000
                        });
                    }
                })
                .catch(function (error) {
                    console.error("❌ GUEST: Network error during stock check:", error);
                    Swal.fire({
                        toast: true, position: 'top-end', icon: 'error',
                        title: 'Error Checking Stock',
                        text: 'A network issue occurred. Please try again.',
                        showConfirmButton: false, timer: 3000
                    });
                })
                .finally(function () {
                    // Check if a reload is pending. If not, then update UI.
                    // However, a reload will override this anyway.
                    // For safety, we can check if the Swal promise has resolved to reload.
                    // But simpler: if a success happened, reload already started.
                    // If error, we definitely want to stop spinner.
                    item.updating = false;
                    if (!$scope.$$phase) { $scope.$applyAsync(); }
                });

        } else {
            // --- LOGGED-IN USER ---
            console.log(`Updating API cart item [${itemUniqueKey}] qty to ${newQty}`);
            const jData = {
                customerId: item.Customer_ID,
                productId: item.ProductID,
                quantity: newQty,
                ProductType: item.ProductType || null,
                ProductBottel: item.ProductBottel || null,
                ProductPackaging: item.ProductPackaging || null,
                ProductColorShade: item.ProductColorshade || null,
                selectProductPackaging: item.selectProductPackaging || null
            };

            const oldQty = item.Quantity; // Capture for revert (this is `currentQty` effectively)
            item.Quantity = newQty; // Optimistic update

            ApiCall.PostApiCall("AddToCart", "UpdateCart", jData)
                .then(function (response) {
                    if (response.cart && response.cart.Message === "Item Updated to cart successfully") {
                        console.log("✅ Item quantity updated in backend. UI already synced optimistically.");
                        Swal.fire({
                            toast: true,
                            position: 'top-end',
                            icon: 'success',
                            title: 'Quantity updated successfully',
                            showConfirmButton: false,
                            timer: 1500
                        }).then(() => { // Wait for Swal to close (optional)
                            window.location.reload(); // RELOAD PAGE
                        });
                        // recalculateTotals(); // No longer strictly needed here if page reloads
                    } else if (response && response.cart.Retval === "LowStock") {
                        console.warn("❌ Update failed due to low stock. API Status:", response.Status, "Retval:", response.retval);
                        item.Quantity = oldQty;
                        Swal.fire({
                            toast: true, position: 'top-end', icon: 'warning',
                            title: 'Low Stock Count',
                            text: response.Message || 'Not enough items in stock for the requested quantity.',
                            showConfirmButton: false, timer: 3000
                        });
                        recalculateTotals();
                    } else if (response && response.Status === "InvalidQuantityAttempt") {
                        console.warn("❌ Update failed: Invalid quantity attempt. API Status:", response.Status, "Retval:", response.retval);
                        item.Quantity = oldQty;
                        Swal.fire({
                            toast: true, position: 'top-end', icon: 'warning',
                            title: 'Invalid Quantity',
                            text: response.Message || 'Quantity cannot be less than 1.',
                            showConfirmButton: false, timer: 3000
                        });
                        recalculateTotals();
                    } else {
                        const errorMsg = (response && (response.retval || response.Message)) || 'Update failed on backend.';
                        console.error("❌ Update failed for other reasons:", errorMsg, response);
                        item.Quantity = oldQty;
                        Swal.fire({
                            toast: true, position: 'top-end', icon: 'error',
                            title: 'Update Failed',
                            text: errorMsg.length < 70 ? errorMsg : 'Could not update quantity.',
                            showConfirmButton: false, timer: 3000
                        });
                        recalculateTotals();
                    }
                })
                .catch(function (error) {
                    console.error("❌ Network/API Error updating quantity:", error);
                    item.Quantity = oldQty;
                    Swal.fire({
                        toast: true, position: 'top-end', icon: 'error',
                        title: 'Error Updating',
                        text: 'A network error occurred. Please try again.',
                        showConfirmButton: false, timer: 3000
                    });
                    recalculateTotals();
                })
                .finally(function () {
                    // Similar to guest, if a reload is happening, this UI update is transient.
                    item.updating = false;
                    if (!$scope.$$phase) {
                        $scope.$applyAsync();
                    }
                });
        }
    };
 

    //$scope.removeFromCart = function (item) {
    //    Swal.fire({
    //        title: 'Are you sure?',
    //        text: "Do you want to remove this item from cart?",
    //        icon: 'warning',
    //        showCancelButton: true,
    //        confirmButtonColor: '#d33',
    //        cancelButtonColor: '#3085d6',
    //        confirmButtonText: 'Yes, remove it!'
    //    }).then((result) => {
    //        if (result.isConfirmed) {
    //            var jData = {
    //                customerId: item.Customer_ID,
    //                productId: item.ProductID,
    //                productBottel: item.ProductBottel, // correct if your key is 'ProductBottel'
    //                selectProductPackaging: item.selectProductPackaging,
    //                productColorshade: item.ProductColorshade
    //            };

    //            // Optional: Show loading
    //            // Swal.fire({ title: 'Please wait...', didOpen: () => Swal.showLoading(), allowOutsideClick: false });

    //            ApiCall.PostApiCall("AddToCart", "DeleteCart", jData).then(function (response) {
    //                // Swal.close(); // Close loading if used
    //                if (response.message === "Cart item deleted successfully") {
    //                    Swal.fire(
    //                        'Deleted!',
    //                        'Item has been removed from your cart.',
    //                        'success'
    //                    );
    //                    $scope.getProductInCart();
    //                } else {
    //                    Swal.fire(
    //                        'Error!',
    //                        'Unable to delete the item.',
    //                        'error'
    //                    );
    //                }
    //            }, function (error) {
    //                console.error("❌ Error deleting item:", error);
    //                Swal.fire(
    //                    'Error!',
    //                    'Something went wrong while deleting.',
    //                    'error'
    //                );
    //            });
    //        }
    //    });
    //};
    $scope.removeFromCart = function (item) {
        const itemUniqueKey = item.uniqueCartKey; // Use pre-calculated key
        console.log(`Attempting to remove item [${itemUniqueKey}]`);

        Swal.fire({ /* ... Confirmation dialog ... */
            title: 'Remove Item?',
            text: `Remove ${item.ProductName} from your cart?`,
            icon: 'warning', showCancelButton: true, confirmButtonColor: '#d33',
            cancelButtonColor: '#6c757d', confirmButtonText: 'Yes, remove'
        }).then((result) => {
            if (result.isConfirmed) {

                if ($scope.isGuest) {
                    // --- GUEST ---
                    console.log("Removing GUEST cart item:", itemUniqueKey);
                    try {
                        let storageCart = [];
                        const storedCartString = sessionStorage.getItem("tempGuestCart");
                        if (storedCartString) storageCart = JSON.parse(storedCartString);
                        if (!Array.isArray(storageCart)) storageCart = [];

                        let itemRemoved = false;
                        // Filter out the item to remove based on the unique key
                        const newStorageCart = storageCart.filter(storeItem => {
                            const storeOptionsKey = [storeItem.options?.ProductBottel, storeItem.options?.selectProductPackaging, storeItem.options?.ProductColorshade].filter(opt => opt != null).sort().join('|');
                            const storeUniqueKey = `${storeItem.productId}::${storeOptionsKey}`;
                            if (storeUniqueKey === itemUniqueKey) {
                                itemRemoved = true; // Mark that we found and are removing it
                                return false; // Exclude this item
                            }
                            return true; // Keep other items
                        });

                        if (itemRemoved) {
                            sessionStorage.setItem("tempGuestCart", JSON.stringify(newStorageCart));
                            console.log("Guest cart updated in session storage after removal.");
                            // Also remove from the $scope.cartItems array
                            const scopeItemIndex = $scope.cartItems.findIndex(i => i.uniqueCartKey === itemUniqueKey);
                            if (scopeItemIndex > -1) {
                                $scope.cartItems.splice(scopeItemIndex, 1);
                            }
                            Swal.fire('Removed!', 'Item removed from your cart.', 'success');
                            recalculateTotals();
                        } else {
                            console.error("Could not find item in guest cart session storage to remove:", itemUniqueKey);
                            Swal.fire('Error', 'Could not find the item to remove.', 'error');
                        }

                    } catch (e) {
                        console.error("❌ Error removing item from guest cart:", e);
                        Swal.fire('Error', 'Could not remove item.', 'error');
                    } finally {
                        if (!$scope.$$phase) { $scope.$applyAsync(); }
                    }
                } else {
                    // --- LOGGED-IN USER ---
                    console.log("Removing API cart item:", itemUniqueKey);
                    const jData = {
                        customerId: $scope.customerInfo.ID,
                        productId: item.ProductID,
                        // Pass identifying options if needed by API
                        productBottel: item.ProductBottel,
                        selectProductPackaging: item.selectProductPackaging,
                        productColorshade: item.ProductColorshade
                    };

                    Swal.fire({ title: 'Removing...', didOpen: () => Swal.showLoading(), allowOutsideClick: false });

                    ApiCall.PostApiCall("AddToCart", "DeleteCart", jData).then(function (response) {
                        if (response.message === "Cart item deleted successfully") {
                            Swal.fire('Removed!', 'Item removed from your cart.', 'success');
                            // Remove from scope array immediately
                            const scopeItemIndex = $scope.cartItems.findIndex(i => i.uniqueCartKey === itemUniqueKey);
                            if (scopeItemIndex > -1) {
                                $scope.cartItems.splice(scopeItemIndex, 1);
                            }
                            recalculateTotals();
                        } else {
                            Swal.fire('Error!', response.message || 'Unable to remove the item.', 'error');
                        }
                    }, function (error) {
                        console.error("❌ Error deleting API item:", error);
                        Swal.fire('Error!', 'Server error during removal.', 'error');
                    }).finally(() => {
                        if (!$scope.$$phase) { $scope.$applyAsync(); }
                    });
                }
            } // end if result.isConfirmed
        });
    };


    $scope.applyCoupon = function () {
        const codeToApply = $scope.couponCodeInput ? $scope.couponCodeInput.trim().toUpperCase() : '';

        if (!codeToApply) {
            $scope.couponErrorMessage = 'Please enter a coupon code.';
            return;
        }

        // Check if user is guest
        if ($scope.isGuest) {
            $scope.couponErrorMessage = 'Please log in to apply coupons.';
            Swal.fire({
                title: 'Login Required',
                text: 'You need to log in to apply coupons.',
                icon: 'info',
                showCancelButton: true,
                confirmButtonText: 'Go to Login',
                cancelButtonText: 'Continue Shopping'
            }).then((result) => {
                if (result.isConfirmed) {
                    window.location.href = 'login.html';
                }
            });
            return;
        }

        if (!$scope.customerInfo || !$scope.customerInfo.ID) {
            $scope.couponErrorMessage = 'User information missing. Please log in again.';
            return;
        }
        if ($scope.subTotal <= 0 && $scope.cartItems.length === 0) {
            $scope.couponErrorMessage = 'Your cart is empty.';
            return;
        }
        if ($scope.appliedCoupon && $scope.appliedCoupon.code === codeToApply) {
            $scope.couponErrorMessage = 'This coupon is already applied.';
            return;
        }

        $scope.isLoadingCouponApply = true;
        $scope.couponErrorMessage = '';

        const jData = {
            couponCode: codeToApply,
            customerId: $scope.customerInfo.ID,
            subtotal: $scope.subTotal
        };

        ApiCall.PostApiCall("Coupon", "ValidateCouponForCart", jData).then(function (response) {
            console.log("Coupon validation response:", response);

            if (response && response.Retval === "Valid" && response.ValidCouponDetails) {
                // Use ValidCouponDetails instead of direct response properties
                const couponDetails = response.ValidCouponDetails;

                $scope.appliedCoupon = {
                    code: codeToApply,
                    CouponID: couponDetails.CouponID,
                    CouponType: couponDetails.CouponType, 
                    DiscountValue: couponDetails.DiscountValue, 
                    MaximumDiscountAmount: couponDetails.MaximumDiscountAmount, 
                    MinimumPurchaseAmount: couponDetails.MinimumPurchaseAmount || 0
                };

                console.log("Applied coupon with details:", $scope.appliedCoupon);

                // ✅ Recalculate totals immediately after applying coupon
                recalculateTotals();

                //Swal.fire('Success!', `Coupon "${codeToApply}" applied!`, 'success');
                Swal.fire({
                    toast: true, position: 'top-end', icon: 'success',
                    title: `Coupon "${codeToApply}" applied Successfully!.`,
                    showConfirmButton: false, timer: 2500
                });

                $scope.couponCodeInput = '';
                $scope.couponErrorMessage = '';

                // ✅ Show discount amount
                $scope.couponSuccessMessage = `Discount of ₹${$scope.couponDiscount.toFixed(2)} applied.`;
                sessionStorage.setItem('appliedCoupon', JSON.stringify($scope.appliedCoupon));
                sessionStorage.setItem('cartTotals', JSON.stringify({
                    subTotal: $scope.subTotal,
                    couponDiscount: $scope.couponDiscount,
                    finalTotal: $scope.finalTotal
                }));
            } else {
                $scope.couponErrorMessage = response?.Retval || "Invalid coupon code or requirements not met.";
                Swal.fire('Coupon Invalid', $scope.couponErrorMessage, 'warning');
            }
        }, function (error) {
            console.error("❌ API Error validating coupon:", error);
            $scope.couponErrorMessage = 'Error validating coupon. Please try again.';
            Swal.fire('Error!', $scope.couponErrorMessage, 'error');
        }).finally(function () {
            $scope.isLoadingCouponApply = false;
        });
    };


    $scope.removeCoupon = function () {
        if ($scope.appliedCoupon) {
            const removedCode = $scope.appliedCoupon.code;
            $scope.appliedCoupon = null;
            $scope.couponErrorMessage = ''; // Clear any error messages
            recalculateTotals(); // Recalculate totals after removal
            sessionStorage.removeItem('appliedCoupon');
          
            Swal.fire({
                toast: true, position: 'top-end', icon: 'info',
                title: `Coupon "${removedCode}" removed.`,
                showConfirmButton: false, timer: 2500
            });
        }
    };

    $scope.showAvailableCoupons = function () {
        console.log("Showing available coupons modal (API Driven)...");
        // Check if user is not logged in
        if ($scope.isGuest) {
            Swal.fire({
                title: 'Login Required',
                text: 'Please log in to see available coupons.',
                icon: 'info',
                showCancelButton: true,
                confirmButtonText: 'Go to Login',
                cancelButtonText: 'Continue Shopping'
            }).then((result) => {
                if (result.isConfirmed) {
                    window.location.href = 'login.html?redirect=cart'; // Redirect to login page
                }
            });
            return;
        }
        if ($scope.subTotal <= 0 && $scope.cartItems.length === 0) {
            Swal.fire('Cart Empty', 'Add items to your cart to see applicable coupons.', 'info');
            return;
        }
        // Allow check even if subtotal is 0 but items exist

        $scope.isLoadingSeeCoupons = true;
        Swal.fire({
            title: 'Finding Applicable Coupons...',
            text: 'Please wait',
            allowOutsideClick: false,
            didOpen: () => { Swal.showLoading() }
        });

        // Prepare data for SP Action 'GetApplicableCouponsForCart'
        // IMPORTANT: ApiCall service MUST map this key to the correct SP parameter:
        // 'cartSubtotal' -> @MinimumPurchaseAmount (reused parameter)
        const jData = {
            cartSubtotal: $scope.subTotal // Use current client-calculated subtotal
        };

        // Assume ApiCall returns an object { code: 0, message: '...', data: [...] } on success
        // or throws an error / returns { code: 1, message: '...' } on failure/not found
        ApiCall.PostApiCall("Coupon", "GetApplicableCouponsForCart", jData)
            .then(function (response) {
                console.log("GetApplicableCoupons response:", response);

                // Check success Code and that data is an array (adjust 'response.data' based on actual ApiCall structure)
                if (response && response.Retval === "Success" && Array.isArray(response.CouponList) && response.CouponList.length > 0) {
                    const coupons = response.CouponList; // Assuming list is in response.data
                    let couponListHtml = '<p>Click a coupon code below to apply it:</p><ul style="list-style: none; padding: 0; text-align: left; max-height: 300px; overflow-y: auto;">';

                    coupons.forEach(coupon => {
                        let description = coupon.Title || coupon.Description || 'Discount';
                        let details = '';
                        const minPurchase = parseFloat(coupon.MinimumPurchaseAmount);
                        
                        const finalDiscount = parseFloat(coupon.FinalDiscount); // Use the pre-calculated final discount from SP

                        if (!isNaN(minPurchase) && minPurchase > 0) {
                            details += `Min. Spend: ₹${minPurchase.toFixed(2)}. `;
                        }
                        if (coupon.CouponType && coupon.CouponType.toLowerCase() === 'percentage') { // Added check for coupon.CouponType existence
                            details += `Get ${coupon.DiscountValue}% off`;
                            if (coupon.MaximumDiscountAmount && parseFloat(coupon.MaximumDiscountAmount) > 0) {
                                details += ` (up to ₹${parseFloat(coupon.MaximumDiscountAmount).toFixed(2)})`;
                            }
                            // Add the calculated savings if FinalDiscount exists
                            if (!isNaN(finalDiscount)) {
                                details += `. You save ₹${finalDiscount.toFixed(2)}.`;
                            }
                        } else if (coupon.CouponType) { // Handle non-percentage types
                            details += `Get ₹${coupon.DiscountValue} off.`;
                        }
                      
                        couponListHtml += `
    <li style="border-bottom: 1px solid #eee; padding: 12px 8px; transition: background-color 0.2s;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start;">
            <div>
                <strong style="color: #d33; font-size: 1.1em; text-transform: uppercase;">${coupon.CouponCode}</strong><br/>
                <small>${description}</small><br/>
                <small style="color: #555;"><em>${details}</em></small>
            </div>
            <button
                class="btn btn-sm btn-outline-danger copy-coupon-btn"
                data-coupon="${coupon.CouponCode}"
                style="margin-left: 10px; white-space: nowrap;"
                onclick="angular.element(document.querySelector('[ng-controller=AddToCartController]')).scope().copyToClipboard('${coupon.CouponCode}', this)">
                <i class='fa fa-copy'></i>
            </button>
        </div>
    </li>
`;

                    });
                    couponListHtml += '</ul>';

                    Swal.update({
                        title: 'Available Coupons',
                        html: couponListHtml,
                        showConfirmButton: false, // No OK button needed
                        showCloseButton: true,
                        width: '500px',
                        didOpen: () => { Swal.hideLoading() }
                    });

                } else {
                    // Handle "No Applicable Coupons Found" or other non-success responses
                    // Use the Message from the response if available and meaningful
                    let message = 'No coupons are currently applicable to your cart amount.';
                    if (response && response.Message && response.Retval !== "Success") { // Use the message if Retval wasn't success
                        message = response.Message;
                    } else if (response && response.Message && response.CouponList && response.CouponList.length === 0) { // Specific message if list is empty
                        message = response.Message; // Or keep the default 'No coupons...' message
                    }

                    Swal.fire('No Coupons Found', message, 'info');
                }

            }, function (error) {
                console.error("❌ API Error fetching applicable coupons:", error);
                Swal.fire('Error', 'Could not fetch available coupons. Please try again.', 'error');
            })
            .finally(function () {
                $scope.isLoadingSeeCoupons = false;
                // Ensure loading indicator is hidden even if Swal is closed early
                if (Swal.isLoading()) { Swal.hideLoading(); }
            });
    };

    $scope.copyToClipboard = function (code, btnElement) {
        navigator.clipboard.writeText(code).then(() => {
            $scope.couponCodeInput = code;
            if (!$scope.$$phase) {
                $scope.$apply();
            }

            const icon = btnElement.querySelector('i');
            icon.classList.remove('fa-copy');
            icon.classList.add('fa-check');

            btnElement.classList.remove('btn-outline-danger');
            btnElement.classList.add('btn-success');

            setTimeout(() => {
                icon.classList.remove('fa-check');
                icon.classList.add('fa-copy');

                btnElement.classList.remove('btn-success');
                btnElement.classList.add('btn-outline-danger');
            }, 500);
        }).catch(err => {
            console.error('Could not copy text: ', err);
            Swal.fire('Error', 'Failed to copy coupon code', 'error');
        });
    };



    // Function called by the onclick event in the Swal modal HTML
    $scope.selectCouponFromList = function (couponCode) {
        console.log("Coupon selected from modal:", couponCode);
        $scope.couponCodeInput = couponCode; // Populate the input field
        Swal.close(); // Close the modal
        // Trigger digest cycle if needed (though ng-model should handle input update)
        if (!$scope.$$phase) {
            $scope.$apply();
        }
        // Optional: Automatically attempt to apply the selected coupon
        // $scope.applyCoupon();
    };
    $scope.proceedToCheckout = function () {
        // Check if cart is empty
        if (!$scope.cartItems || $scope.cartItems.length === 0) {
            Swal.fire('Empty Cart', 'Your cart is empty. Please add items before checkout.', 'warning');
            return;
        }

        // Check if user is not logged in
        if ($scope.isGuest) {
            // Save current cart to sessionStorage before redirecting
            if ($scope.cartItems.length > 0) {
                try {
                    const guestCart = $scope.cartItems.map(item => ({
                        productId: item.ProductID,
                        productName: item.ProductName,
                        price: item.Price,
                        ProductSavePrice: item.ProductSavePrice,
                        quantity: item.Quantity,
                        options: {
                            ProductBottel: item.ProductBottel,
                            selectProductPackaging: item.selectProductPackaging,
                            ProductColorshade: item.ProductColorshade
                        },
                        image: item.ProductLargimage
                    }));
                    sessionStorage.setItem("tempGuestCart", JSON.stringify(guestCart));
                } catch (e) {
                    console.error("Error saving guest cart:", e);
                }
            }
            window.location.href = 'login.html?redirect=checkout'; // Direct redirect to login
            return;
        }

        // For logged-in users, proceed to checkout
        window.location.href = 'checkout.html';
    };



    // --- Somewhere in your product detail / add-to-cart logic ---

    function addToGuestCart(product, quantity, options) {
        const newItem = {
            productId: product.ID, // Or product.ProductID
            productName: product.Name,
            quantity: quantity,
            // CRITICAL: Include BOTH prices from the product object
            price: product.OriginalPrice, // Or product.MRP, product.Price
            ProductSavePrice: product.DiscountedPrice, // Or product.SellingPrice. Use 0 or original price if no discount.
            image: product.ImageUrl,
            options: options, // e.g., { ProductBottel: '10ml', ... }
            addedAt: Date.now()
        };

        let cart = JSON.parse(sessionStorage.getItem("tempGuestCart") || "[]");
        // ... (logic to find existing item or add new) ...
        cart.push(newItem); // Or update quantity
        sessionStorage.setItem("tempGuestCart", JSON.stringify(cart));
    }



}]);
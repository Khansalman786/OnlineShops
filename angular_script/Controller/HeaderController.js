Brulon.controller("HeaderController", [
    "$scope", "ApiCall", "$http", "$sce", "$window", "$timeout", "$document", // Inject $document
    function ($scope, ApiCall, $http, $sce, $window, $timeout, $document) {
    $scope.trustHTML = function (html) {
        return $sce.trustAsHtml(html || '');
    };
    $scope.auth = {
        isLoggedIn: false,
        userDetails: null,
        profileUrl: ""
        };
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
    $scope.init = function () {
        $scope.ClinicalListindex = [];
        $scope.LaboratoryListindex = [];
        $scope.SelectSubCategoryByCategoryIDListindex = {};
        $scope.SelectSubCategoryByLaboratoryCategoryIDListindex = {};
        $scope.hoveredLaboratoryCategory = null;
        $scope.hoveredCategory = null;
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
        $scope.checkAuthStatus();
        $scope.FetchCategoryForClinical();

        $scope.FetchCategoryForLaboratory();
        $scope.getProductInCart();
        $scope.$on('cartUpdated', function () {
            console.log('HeaderController received cartUpdated event. Refreshing cart data...');
            // Use $timeout to ensure the refresh happens safely within the digest cycle
            // especially if the broadcast came from a different scope potentially outside a digest
            $timeout(function () {
                $scope.getProductInCart();
            });
        });
        $document.on('click', handleDocumentClick);
        console.log("HeaderController: Added document click listener");
    };
  
    $scope.checkAuthStatus = function () {
        try {
            // Read from sessionStorage via $window
            const isLoggedInStr = $window.sessionStorage.getItem("isLoggedin");
            const userDetailsStr = $window.sessionStorage.getItem("UserDetails");

            // Update scope based on sessionStorage
            $scope.auth.isLoggedIn = isLoggedInStr === "true";
            $scope.auth.userDetails = userDetailsStr ? JSON.parse(userDetailsStr) : null;
            $scope.auth.profileUrl = ""; // Reset profile URL

            // Set profile URL only if logged in and user details are valid
            if ($scope.auth.isLoggedIn && $scope.auth.userDetails && $scope.auth.userDetails.ID) {
                $scope.auth.profileUrl = `profile.html?UserId=${encodeURIComponent($scope.auth.userDetails.ID)}`;
                console.log("User is logged in. Profile URL:", $scope.auth.profileUrl);
            } else {
                console.log("User is not logged in or UserDetails missing ID.");
                // Ensure isLoggedIn is false if details are missing/invalid
                if (!$scope.auth.userDetails || !$scope.auth.userDetails.ID) {
                    $scope.auth.isLoggedIn = false;
                }
            }
        } catch (e) {
            console.error("Error checking auth status:", e);
            // Reset auth state on error
            $scope.auth.isLoggedIn = false;
            $scope.auth.userDetails = null;
            $scope.auth.profileUrl = "";
        }
    };
    $scope.logout = function () {
        Swal.fire({
            title: "Are you sure?",
            text: "You will be logged out.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Yes, logout!",
            cancelButtonText: "Cancel",
            customClass: {
                confirmButton: 'tp-btn m-3', // Your custom classes
                cancelButton: 'tp-btn'
            },
            buttonsStyling: false // Important if using customClass
        }).then((result) => {
            if (result.isConfirmed) {
                console.log("Logging out...");
                // Clear session storage via $window
                $window.sessionStorage.removeItem("isLoggedin");
                $window.sessionStorage.removeItem("UserDetails");
                $window.sessionStorage.removeItem("Email"); // Remove email too

                // Update the $scope immediately
                $scope.checkAuthStatus(); // Re-check status to update $scope.auth
                $scope.$applyAsync(); // Ensure Angular notices the scope change if needed

                // Redirect using $window.location.href for full page navigation
                // or $location.path('/login.html'); if login is an Angular route
                $window.location.href = '/login.html';
            }
        });
    };


    $scope.FetchCategoryForClinical = function () {
        ApiCall.PostApiCall("Category", "SelectCategory", {})
            .then(function (dataIN) {
                $scope.ClinicalListindex = dataIN.Listindex || [];

                // Set first category as default selected if available
                if ($scope.ClinicalListindex.length > 0) {
                    $scope.hoveredCategory = $scope.ClinicalListindex[0].ID;
                    // Load and show its subcategories immediately
                    $scope.loadSubCategories($scope.hoveredCategory);
                }
            })
            .catch(function (error) {
                console.error("Error fetching clinical categories:", error);
            });
    };
    // Load Clinical Subcategories
    $scope.loadSubCategories = function (categoryId) {
        if (!$scope.SelectSubCategoryByCategoryIDListindex[categoryId]) {
            var jData = { CategoryID: categoryId };
            ApiCall.PostApiCall("Category", "SelectSubCategoryByCategoryID", jData)
                .then(function (dataIN) {
                    $scope.SelectSubCategoryByCategoryIDListindex[categoryId] = dataIN.Listindex || [];
                })
                .catch(function (error) {
                    console.error("Error loading subcategories:", error);
                    $scope.SelectSubCategoryByCategoryIDListindex[categoryId] = [];
                });
        }
    };




    $scope.FetchCategoryForLaboratory = function () {
        ApiCall.PostApiCall("Category", "SelectCategoryLaboratory", {})
            .then(function (dataIN) {
                $scope.LaboratoryListindex = dataIN.Listindex || [];
                console.log($scope.LaboratoryListindex);
                // Load subcategories for each lab category
                $scope.LaboratoryListindex.forEach(function (category) {
                    $scope.loadLaboratorySubCategories(category.ID);
                });

                // Set first lab category as hovered (optional)
                if ($scope.LaboratoryListindex.length > 0) {
                    $scope.hoveredLaboratoryCategory = $scope.LaboratoryListindex[0].ID;
                }
            })
            .catch(function (error) {
                console.error("Error fetching laboratory categories:", error);
            });
    };

    // Load Laboratory Subcategories
    $scope.loadLaboratorySubCategories = function (categoryId) {
        if (!$scope.SelectSubCategoryByLaboratoryCategoryIDListindex[categoryId]) {
            var jData = { CategoryID: categoryId };
            ApiCall.PostApiCall("Category", "SelectSubCategoryByCategoryID", jData)
                .then(function (dataIN) {
                    $scope.SelectSubCategoryByLaboratoryCategoryIDListindex[categoryId] = dataIN.Listindex || [];
                })
                .catch(function (error) {
                    console.error("Error loading laboratory subcategories:", error);
                    $scope.SelectSubCategoryByLaboratoryCategoryIDListindex[categoryId] = [];
                });
        }
    };
    $scope.FetchProductByCategorySubCategory = function () {
        var queryParams = getQueryStringParams();
        var CategoryID = queryParams["categoryId"];
        var SubCategoryID = queryParams["subCategoryId"];

        if (CategoryID) {
            // Call API to fetch by category + subcategory
            var jData = {
                CategoryID: CategoryID,
                SubCategoryID: SubCategoryID || 0
            };
            ApiCall.PostApiCall("ProductDetails", "GetProductByCategoryandSubCategory", jData)
                .then(function (dataIN) {
                    $scope.ProductDetailsListByCategorySubCat = dataIN.ProductDetailsList;
                    $scope.FilteredProductList = dataIN.ProductDetailsList;
                }).catch(function (error) {
                    console.error("Error in FetchProductByCategorySubCategory:", error);
                    $scope.FilteredProductList = [];
                });

        } else {
            // Call API to fetch all products
            ApiCall.PostApiCall("ProductDetails", "GetAllProduct")
                .then(function (dataIN) {
                    if (dataIN.Code === 201 && dataIN.ProductDetailsList) {
                        $scope.AllProductList = dataIN.ProductDetailsList;
                        $scope.FilteredProductList = dataIN.ProductDetailsList;
                    } else {
                        $scope.AllProductList = [];
                        $scope.FilteredProductList = [];
                        console.warn("No product data received.");
                    }
                }).catch(function (error) {
                    console.error("Error in FetchAllProductData:", error);
                    $scope.FilteredProductList = [];
                });
        }
    };
    $scope.navigateToCategory = function (categoryId) {
        // Example URL: /products?categoryId=12
        window.location.href = '/impression-materials-products.html?categoryId=' + encodeURIComponent(categoryId);
    };

    $scope.navigateToSubCategory = function (categoryId, subCategoryId) {
        // Example URL: /products?categoryId=12&subCategoryId=45
        window.location.href = '/impression-materials-products.html?categoryId=' + encodeURIComponent(categoryId) +
            '&subCategoryId=' + encodeURIComponent(subCategoryId);
    };




    // --- NEW Toggle Functions ---

        $scope.toggleSettingsMenu = function ($event) {
            if ($event) {
                $event.preventDefault();
                $event.stopPropagation();
            }

            // Use $apply instead of $applyAsync for immediate update
            $scope.$apply(function () {
                $scope.isSettingsMenuOpen = !$scope.isSettingsMenuOpen;

                if ($scope.isSettingsMenuOpen) {
                    $scope.isCartOpen = false;
                }
            });
        };

        // Close dropdown when clicking outside
        angular.element(document).on('click', function (event) {
            // Check if the click was outside the menu toggle element
            if (!$(event.target).closest('#tp-header-setting-toggle, #custom-menu').length) {
                $scope.$apply(function () {
                    $scope.isSettingsMenuOpen = false;
                });
            }
        });
        // Helper functions to determine the current page
        $scope.isLoginPage = function () {
            return window.location.pathname.includes('login.html') ||
                window.location.pathname === '/login';
        };

        $scope.isRegisterPage = function () {
            return window.location.pathname.includes('register.html') ||
                window.location.pathname === '/register';
        };

        // Returns "Register" on login page, "Login" on register page, else "Login/Register"
        $scope.getLoginRegisterText = function () {
            if ($scope.isLoginPage()) return "Register";
            if ($scope.isRegisterPage()) return "Login";
            return "Login/Register"; // Default for all other pages
        };

        // Returns the opposite link (for the dropdown)
        $scope.getOppositeAuthLink = function () {
            if ($scope.isLoginPage()) return "register.html";
            if ($scope.isRegisterPage()) return "login.html";
            return "login.html"; // Default fallback
        };

        // Returns the opposite text (for the dropdown)
        $scope.getOppositeAuthText = function () {
            if ($scope.isLoginPage()) return "Register";
            if ($scope.isRegisterPage()) return "Login";
            return "Login"; // Default fallback
        };
     

    $scope.toggleCart = function ($event) {
        $scope.isCartOpen = !$scope.isCartOpen;
        // Close settings menu if cart is opened
        if ($scope.isCartOpen) {
            $scope.isSettingsMenuOpen = false;
        }
        $event?.stopPropagation(); // Prevent click bubbling up to document
    };

    $scope.closeCart = function () {
        if ($scope.isCartOpen) {
            $scope.isCartOpen = false;
            // No need for $timeout typically within ng-click, but safe if called externally
            //$timeout(angular.noop);
        }
    };

    // --- Function to Handle Clicks Outside ---
    var handleDocumentClick = function (event) {
        // Use $timeout to ensure digest cycle runs after checking DOM elements
        $timeout(function () {
            // Check for Settings Menu
            var settingsToggle = document.getElementById("tp-header-setting-toggle");
            var settingsMenu = document.getElementById("custom-menu");
            if ($scope.isSettingsMenuOpen && settingsToggle && settingsMenu &&
                !settingsToggle.contains(event.target) && !settingsMenu.contains(event.target)) {
                console.log("Closing settings menu via document click");
                $scope.isSettingsMenuOpen = false;
            }

            // Check for Cart
            var cartToggle = document.querySelector(".cartmini-open-btn");
            var cartArea = document.querySelector(".cartmini__area");
            if ($scope.isCartOpen && cartToggle && cartArea &&
                !cartToggle.contains(event.target) && !cartArea.contains(event.target)) {
                console.log("Closing cart via document click");
                $scope.isCartOpen = false;
            }
        }, 0); // Run in next digest cycle
    };

        // Add these new properties to your scope
        $scope.search = {
            term: '',
            results: [],
            isLoading: false,
            isDropdownVisible: false,
            minSearchLength: 2, // Minimum characters before searching
            debounceTime: 300  // Delay in ms after typing stops
        };

        // Search timer variable
        var searchTimer;

        // Function to perform the search
        $scope.performSearch = function () {
            // Clear previous timer if exists
            if (searchTimer) {
                $timeout.cancel(searchTimer);
            }

            // Only search if term meets minimum length
            if ($scope.search.term.length >= $scope.search.minSearchLength) {
                $scope.search.isLoading = true;

                // Set a timer to debounce the search
                searchTimer = $timeout(function () {
                    ApiCall.PostApiCall("ProductDetails", "SearchProducts", { searchTerm: $scope.search.term })
                        .then(function (response) {
                            if (response.Success && response.Results && response.Results.ProductDetailsList) {
                                $scope.search.results = response.Results.ProductDetailsList;
                                $scope.search.isDropdownVisible = true;
                            } else {
                                $scope.search.results = [];
                                $scope.search.isDropdownVisible = true;
                            }
                        })
                        .catch(function (error) {
                            console.error("Search error:", error);
                            $scope.search.results = [];
                            $scope.search.isDropdownVisible = false;
                        })
                        .finally(function () {
                            $scope.search.isLoading = false;
                        });
                }, $scope.search.debounceTime);
            } else {
                $scope.search.results = [];
                $scope.search.isDropdownVisible = false;
            }
        };

        // Function to clear search
        $scope.clearSearch = function () {
            $scope.search.term = '';
            $scope.search.results = [];
            $scope.search.isDropdownVisible = false;
        };

        $scope.handleSearchClickOutside = function (event) {
            var searchContainer = document.querySelector('.search-container');
            if (searchContainer && !searchContainer.contains(event.target)) {
                $scope.$apply(function () {
                    $scope.search.isDropdownVisible = false;
                });
            }
        };
        $scope.selectSearchItem = function (categoryID, subCategoryID, productId, productType) {
            var url = '';

            switch (productType) {
                case 'Type2':
                    url = 'epitome-fusionmax.html';
                    break;
                case 'Type1':
                    url = 'epitome-hypoklin.html';
                    break;
                case 'Type3':
                    url = 'pro-biokalgin.html';
                    break;
                default:
                    console.warn('Unknown Product Type:', productType);
                    return;
            }

            // Append query string with ProductID and ProductType
            url += '?categoryId=' + encodeURIComponent(categoryID) + '&subCategoryId=' + encodeURIComponent(subCategoryID) + '&ProductID=' + encodeURIComponent(productId) + '&ProductType=' + encodeURIComponent(productType);

            // Redirect
            window.location.href = url;
        };
        // Add click outside listener
        $document.on('click', $scope.handleSearchClickOutside);


        function getUserIdFromStorage() {
            var userDetails = JSON.parse(sessionStorage.getItem("UserDetails"));
            return userDetails ? userDetails.ID : null;
        }
        $scope.getProductInCart = function () {
            $scope.isLoadingCart = true;
            $scope.cartItems = []; // Clear before fetch

            if ($scope.isGuest) {
                // --- GUEST USER ---
                console.log("Fetching cart for GUEST (only using sessionStorage).");
                try {
                    // Try from sessionStorage
                    let storedCartString = sessionStorage.getItem("tempGuestCart");
                    let itemsToDisplay = [];

                    if (storedCartString) {
                        const storedCartItems = JSON.parse(storedCartString);
                        if (Array.isArray(storedCartItems)) {
                            // Format items for display consistency
                            itemsToDisplay = storedCartItems.map(item => formatCartItemForDisplay(item));
                            console.log(`Guest cart loaded ${itemsToDisplay.length} items.`);
                        } else {
                            console.warn("Stored guest cart is not an array. Clearing.");
                            sessionStorage.removeItem("tempGuestCart");
                        }
                    } else {
                        console.log("No guest cart found in sessionStorage.");
                    }

                    $scope.cartItems = itemsToDisplay; // Assign formatted items (or empty array)

                } catch (e) {
                    console.error("❌ Error parsing guest cart:", e);
                    sessionStorage.removeItem("tempGuestCart"); // Clear corrupted data
                    $scope.cartItems = [];
                    Swal.fire('Error', 'Could not load temporary cart data.', 'error');
                } finally {
                    recalculateTotals(); // Calculate totals AFTER setting $scope.cartItems
                    $scope.isLoadingCart = false;
                }

            } else {
                // --- LOGGED-IN USER ---
                const customerId = new URLSearchParams(window.location.search).get("UserId") || getUserIdFromStorage();
                console.log("Fetching cart from API for user:", customerId);
                const jData = { customerId: customerId };

                ApiCall.PostApiCall("AddToCart", "GetCartByID", jData).then(function (response) {
                    console.log("✅ API Cart response:", response);
                    let itemsToDisplay = [];
                    if (response && Array.isArray(response.Listindex)) {
                        // Format API items for display consistency
                        itemsToDisplay = response.Listindex.map(item => formatCartItemForDisplay(item));
                        console.log(`API cart loaded ${itemsToDisplay.length} items.`);
                    } else {
                        console.warn("API response Listindex is not an array:", response?.Listindex);
                    }
                    $scope.cartItems = itemsToDisplay;

                }, function (error) {
                    console.error("❌ Error fetching API cart:", error);
                    $scope.cartItems = [];
                    Swal.fire('Error', 'Could not load your cart. Please try again.', 'error');
                }).finally(function () {
                    recalculateTotals(); // Calculate totals AFTER setting $scope.cartItems
                    $scope.isLoadingCart = false;
                });
            }
        };


        function formatCartItemForDisplay(item) {
            
            const customerId = new URLSearchParams(window.location.search).get("UserId") || getUserIdFromStorage();
            const formatted = {};
            formatted.ProductID = item.productId || item.ProductID; // Unique ID of the product itself
            formatted.ProductType = item.productType || item.ProductType;
            formatted.Quantity = parseInt(item.quantity || item.Quantity || 0); // Ensure quantity is a number
            formatted.ProductName = item.productName || item.ProductName;

            formatted.ProductSavePrice = parseFloat(item.ProductSavePrice || item.ProductSavePrice || 0); // Original price
/*            formatted.ProductSavePrice = parseFloat(item.ProductSavePrice || 0); // Discounted price (might be 0)*/

            // Image: Use ProductLargimage from API or image from guest cart
            formatted.ProductLargimage = item.ProductLargimage || item.image || null; // Use specific image URL

            // Options: Map from 'options' object (guest) or direct properties (API)
            formatted.ProductBottel = item.options?.ProductBottel ?? item.ProductBottel ?? null;
            formatted.selectProductPackaging = item.options?.selectProductPackaging ?? item.selectProductPackaging ?? null;
            formatted.ProductColorshade = item.options?.ProductColorshade ?? item.ProductColorshade ?? null;

            // --- Add fields needed for internal logic or potential API calls ---
            formatted.Customer_ID = customerId || null; // Logged-in user ID or null for guest
            formatted.addedAt = item.addedAt || null; // Preserve timestamp from guest cart if exists
            formatted.updating = false; // Initialize updating flag for quantity controls

            // --- Identify the unique key for this specific configuration in the cart ---
            // Useful for updates/removals, especially for guests
            // Combine ProductID and sorted option values to create a unique identifier
            const optionsKey = [
                formatted.ProductBottel,
                formatted.selectProductPackaging,
                formatted.ProductColorshade
            ].filter(opt => opt != null).sort().join('|'); // Filter nulls, sort, join
            formatted.uniqueCartKey = `${formatted.ProductID}::${optionsKey}`;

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
                const originalPrice = parseFloat(item.Price) || 0;
                const effectivePrice = (item.ProductSavePrice && parseFloat(item.ProductSavePrice) > 0)
                    ? parseFloat(item.ProductSavePrice)
                    : originalPrice;
                const quantity = parseInt(item.Quantity) || 0;

                if (isNaN(originalPrice) || isNaN(effectivePrice) || isNaN(quantity)) return;

                // Subtotal: effective price * quantity
                newSubTotal += (effectivePrice * quantity);

                // Item discount: difference between MRP and effective price
                if (effectivePrice < originalPrice) {
                    newItemDiscount += (originalPrice - effectivePrice) * quantity;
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
                $scope.couponDiscount = 0;
            }

            $scope.couponDiscountAmount = Math.max(0, newCouponDiscountAmount);

            // Step 3: Calculate final total
            $scope.finalTotal = $scope.subTotal - $scope.couponDiscountAmount;

            // Step 4: Add platformFee & shippingFee safely
            $scope.platformFee = parseFloat($scope.platformFee) || 0;
            $scope.shippingFee = parseFloat($scope.shippingFee) || 0;

            $scope.finalTotal += $scope.platformFee;
            $scope.finalTotal += $scope.shippingFee;
            $scope.finalTotal = Math.max(0, $scope.finalTotal);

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

        $scope.removeFromCart = function (item) {
            const itemUniqueKey = item.uniqueCartKey; // Use pre-calculated key
            console.log(`Attempting to remove item [${itemUniqueKey}]`);

            if ($scope.isGuest) {
                // --- GUEST ---
                console.log("Removing GUEST cart item:", itemUniqueKey);
                try {
                    let storageCart = [];

                    // Fallback: try sessionStorage first, then localStorage
                    const storedCartString = sessionStorage.getItem("tempGuestCart") || localStorage.getItem("tempGuestCart");

                    if (storedCartString) storageCart = JSON.parse(storedCartString);
                    if (!Array.isArray(storageCart)) storageCart = [];

                    let itemRemoved = false;

                    const newStorageCart = storageCart.filter(storeItem => {
                        const storeOptionsKey = [
                            storeItem.options?.ProductBottel,
                            storeItem.options?.selectProductPackaging,
                            storeItem.options?.ProductColorshade
                        ].filter(opt => opt != null).sort().join('|');
                        const storeUniqueKey = `${storeItem.productId}::${storeOptionsKey}`;

                        if (storeUniqueKey === itemUniqueKey) {
                            itemRemoved = true;
                            return false; // remove this item
                        }
                        return true; // keep others
                    });

                    if (itemRemoved) {
                        // Save updated cart back to both storage locations
                        sessionStorage.setItem("tempGuestCart", JSON.stringify(newStorageCart));
                        localStorage.setItem("tempGuestCart", JSON.stringify(newStorageCart)); // optional

                        console.log("Guest cart updated in session/local storage after removal.");

                        // Remove from scope array
                        const scopeItemIndex = $scope.cartItems.findIndex(i => i.uniqueCartKey === itemUniqueKey);
                        if (scopeItemIndex > -1) {
                            $scope.cartItems.splice(scopeItemIndex, 1);
                        }

                        Swal.fire('Removed!', 'Item removed from your temporary bag.', 'success');
                        recalculateTotals();
                    } else {
                        console.error("Could not find item in guest cart to remove:", itemUniqueKey);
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
                    productBottel: item.ProductBottel,
                    selectProductPackaging: item.selectProductPackaging,
                    productColorshade: item.ProductColorshade
                };

                ApiCall.PostApiCall("AddToCart", "DeleteCart", jData).then(function (response) {
                    if (response.message === "Cart item deleted successfully") {
                        // A. Hide the cart modal if needed
                        $scope.isCartOpen = false;

                        // B. Update the cartItems array on the client side
                        const scopeItemIndex = $scope.cartItems.findIndex(cartItem => cartItem.uniqueCartKey === itemUniqueKey);
                        if (scopeItemIndex > -1) {
                            $scope.cartItems.splice(scopeItemIndex, 1);
                        }

                        Swal.fire('Removed!', 'Item removed from your cart.', 'success');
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
        };


    // --- Cleanup Listener on Scope Destroy ---
    $scope.$on('$destroy', function () {
        $document.off('click', handleDocumentClick);
        console.log("HeaderController: Removed document click listener");
    });
}]);
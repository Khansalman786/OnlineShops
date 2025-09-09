//Brulon.controller("WishListController", ["$scope", "ApiCall", function ($scope, ApiCall) {

//    $scope.txt = "Hi!";

//    function getUserIdFromStorage() {
//        var userDetails = JSON.parse(sessionStorage.getItem("UserDetails"));
//        return userDetails ? userDetails.ID : null;
//    }

//    $scope.WishList = function () {
//        var urlParams = new URLSearchParams(window.location.search);
//        var ID = urlParams.get("UserId") || getUserIdFromStorage();

//        if (!ID) {
//            console.error("❌ Customer ID not found.");
//            return;
//        }

//        var jData = { Customer_ID: parseInt(ID) };
//        console.log("💖 Fetching wishlist for ID:", jData);

//        ApiCall.PostApiCall("WishList", "GetWishListByID", jData).then(function (dataIN) {
//            if (dataIN && dataIN.Listindex && dataIN.Listindex.length > 0) {
//                $scope.wishlistItems = dataIN.Listindex;
//                $scope.wishlistCount = $scope.wishlistItems.length;
//            } else {
//                $scope.wishlistItems = [];
//                $scope.wishlistCount = 0;
//            }
//        }).catch(function (error) {
//            console.error("❌ Error fetching wishlist:", error);
//            $scope.wishlistItems = [];
//        });
//    };

//    $scope.removeFromWishlist = function (productId) {
//        var urlParams = new URLSearchParams(window.location.search);
//        var ID = urlParams.get("UserId") || getUserIdFromStorage();

//        if (!ID || !productId) {
//            Swal.fire("Error!", "Missing customer or product ID.", "error");
//            return;
//        }

//        Swal.fire({
//            title: 'Are you sure?',
//            text: "Do you want to remove this item from your wishlist?",
//            icon: 'warning',
//            showCancelButton: true,
//            confirmButtonColor: '#3085d6',
//            cancelButtonColor: '#d33',
//            confirmButtonText: 'Yes, remove it!'
//        }).then((result) => {
//            if (result.isConfirmed) {
//                //var jData = {
//                //    Customer_ID: parseInt(ID),
//                //    ProductID: productId
//                //};

//                //ApiCall.PostApiCall("WishList", "DeleteWishList", jData).then(function (dataIN) {
//                //    if (dataIN.success) {
//                //        Swal.fire("Removed!", "Item removed from wishlist.", "success");
//                //        $scope.WishList();
//                //    } else {
//                //        Swal.fire("Error!", dataIN.message || "Could not remove item.", "error");
//                //    }
//                //}).catch(function (error) {
//                //    console.error("❌ Error removing item:", error);
//                //    Swal.fire("Error!", "Server error occurred.", "error");
//                //});
//                const jData = {
//                    Customer_ID: parseInt(ID),
//                    ProductID: item.ProductID,
//                    // Pass identifying options if needed by API
//                    ProductBottel: item.ProductBottel,
//                    selectProductPackaging: item.selectProductPackaging,
//                    ProductColorshade: item.ProductColorshade
//                };

//                Swal.fire({ title: 'Removing...', didOpen: () => Swal.showLoading(), allowOutsideClick: false });

//                ApiCall.PostApiCall("WishList", "DeleteWishList", jData).then(function (response) {
//                    if (dataIN.success) {
//                        Swal.fire("Removed!", "Item removed from wishlist.", "success");
//                        $scope.WishList();
//                    } else {
//                        Swal.fire("Error!", dataIN.message || "Could not remove item.", "error");
//                    }
//                }, function (error) {
//                    console.error("❌ Error deleting API item:", error);
//                    Swal.fire('Error!', 'Server error during removal.', 'error');
//                }).finally(() => {
//                    if (!$scope.$$phase) { $scope.$applyAsync(); }
//                });
//            }
//        });
//    };


//    $scope.addToCart = function (productId) {
//        const customerId = new URLSearchParams(window.location.search).get("UserId") || getUserIdFromStorage();

//        //// Allow guest users to add to cart, but make sure productId exists
//        //const finalProductId = productId || ($scope.product && $scope.product.ProductID);
//        //if (!finalProductId) {
//        //    Swal.fire('Error!', 'Invalid product ID.', 'error');
//        //    return;
//        //}

//        //const quantity = parseInt($scope.selectedQuantity || 1);

//        //const jData = {
//        //    customerId: customerId || 0, // Send 0 or null for guest user
//        //    productId: finalProductId,
//        //    quantity: quantity
//        //};

//        //ApiCall.PostApiCall("AddToCart", "AddToCart", jData)
//        //    .then(function (dataIN) {
//        //        const retval = dataIN.cart?.Retval;
//        //        const msg = dataIN.cart?.Message || dataIN.message;

//        //        switch (retval) {
//        //            case "Inserted":
//        //                Swal.fire('Added!', msg || 'Product added to your bag.', 'success');
//        //                break;
//        //            case "AlreadyExists":
//        //                Swal.fire('Already in Cart!', msg || 'This product is already in your bag.', 'info');
//        //                break;
//        //            default:
//        //                Swal.fire('Error!', msg || 'Unexpected response from server.', 'error');
//        //                break;
//        //        }
//        //    })
//        const params = getQueryStringParams(); // Use your helper function
//        const productId = params["ProductID"];
//        const productType = params["ProductType"];
//        const customerId = getUserIdFromStorage(); // Check if logged in

//        // --- 1. Basic Product Info Validation ---
//        if (!productId || !productType) {
//            Swal.fire('Error!', 'Product ID or Type missing.', 'error');
//            console.error("Missing ProductID or ProductType in URL:", params);
//            return;
//        }
//        // Ensure product details are loaded before proceeding
//        if (!$scope.ProductList || $scope.ProductList.length === 0) {
//            Swal.fire('Error!', 'Product details not loaded yet. Please wait or refresh.', 'error');
//            console.error("Attempted addToCart before ProductList was loaded.");
//            return;
//        }
//        const productDetails = $scope.ProductList[0]; // Get current product info

//        // --- 2. Get Quantity ---
//        let quantity = parseInt($scope.selectedQuantity);
//        if (isNaN(quantity) || quantity < 1) {
//            console.warn("Invalid quantity input, defaulting to 1:", $scope.selectedQuantity);
//            quantity = 1;
//            $scope.selectedQuantity = 1; // Correct the model value
//        }

//        // --- 3. Get Selected Options based on Product Type ---
//        // (Using scope models bound with ng-model in your HTML)
//        let ProductBottel = null;
//        let selectProductPackaging = null;
//        let ProductColorshade = null;

//        if (productType === "Type1") {
//            ProductBottel = $scope.selectedCapacity;
//            if (!ProductBottel) {
//                Swal.fire('Selection Required', 'Please select a bottle size.', 'warning');
//                return;
//            }
//        } else if (productType === "Type2") {
//            ProductColorshade = $scope.selectedColor; // The KEY ('A1', 'Pink')
//            selectProductPackaging = $scope.selectProductPackaging;
//            if (!ProductColorshade) {
//                Swal.fire('Selection Required', 'Please select a shade.', 'warning');
//                return;
//            }
//            if (!selectProductPackaging) {
//                Swal.fire('Selection Required', 'Please select packaging.', 'warning');
//                return;
//            }
//        }
//        // Add logic for Type3 options if needed

//        // --- 4. Branch Logic: Logged In vs. Guest ---
//        if (customerId) {
//            // --- USER IS LOGGED IN ---
//            // Keep your existing API call logic here
//            console.log("User logged in (ID:", customerId, "). Calling AddToCart API.");
//            const jData = {
//                customerId: customerId,
//                productId: productId,
//                quantity: document.getElementById("quantity").value.trim(),
//                ProductType: productType,
//                ProductBottel: productType === "Type1" ? ProductBottel : null,
//                selectProductPackaging: productType === "Type2" ? selectProductPackaging : null,
//                ProductColorshade: productType === "Type2" ? ProductColorshade : null
//                // Add other type options here if needed
//            };

//            ApiCall.PostApiCall("AddToCart", "AddToCart", jData)
//                .then(function (dataIN) {
//                    // Handle API response (Success, AlreadyExists, Updated, Error)
//                    const retval = dataIN.cart?.Retval;
//                    const msg = dataIN.cart?.Message || dataIN.message || "Action completed.";

//                    switch (retval) {
//                        case "Inserted":
//                            Swal.fire('Added!', msg, 'success');
//                            //Swal.fire({
//                            //    icon: "success",
//                            //    title: "Added!",
//                            //    text: msg,
//                            //    confirmButtonText: 'OK',
//                            //    customClass: { confirmButton: 'tp-btn' }
//                            //});
//                            var success = true;




//                            break;
//                        case "AlreadyExists":
//                            if (msg.toLowerCase().includes("updated")) {
//                                Swal.fire('Quantity Updated!', msg, 'success');
//                            } else {
//                                Swal.fire('Already in Cart', msg, 'info');
//                            }
//                            break;
//                        case "Updated":
//                            Swal.fire('Quantity Updated!', msg, 'success');
//                            break;
//                        default:
//                            Swal.fire('Notice', msg, retval?.toLowerCase().includes("error") ? 'error' : 'info');
//                            console.warn("AddToCart API Response (LoggedIn):", dataIN);
//                            break;
//                    }
//                    // ***** BROADCAST EVENT ON SUCCESS *****
//                    if (success) {
//                        console.log("Broadcasting cartUpdated event (Logged In User)");
//                        $rootScope.$broadcast('cartUpdated');
//                    }
//                    // ***** END BROADCAST *****

//                })
//                .catch(function (error) {
//                    console.error("❌ Error adding to server cart:", error);
//                    Swal.fire('Error!', 'Could not connect to server. Please try again.', 'error');
//                });

//        }
//    };


//    $scope.init = function () {
//        console.log("✅ Initializing WishListController...");
//        $scope.WishList();
//    };

//    $scope.init();

//}]);


// Brulon.controller("WishListController", ["$scope", "$rootScope", "ApiCall", function ($scope, $rootScope, ApiCall) {
// ... (rest of your initial code) ...

Brulon.controller("WishListController", ["$scope", "$rootScope", "ApiCall", function ($scope, $rootScope, ApiCall) {

    $scope.txt = "Hi!";

    function getUserIdFromStorage() {
        var userDetails = JSON.parse(sessionStorage.getItem("UserDetails"));
        return userDetails ? userDetails.ID : null;
    }

    $scope.WishList = function () {
        var urlParams = new URLSearchParams(window.location.search);
        var ID = urlParams.get("UserId") || getUserIdFromStorage();

        if (!ID) {
            console.error("❌ Customer ID not found.");
            // Optionally, inform the user or redirect
            // Swal.fire("Error", "Could not load wishlist. User not identified.", "error");
            $scope.wishlistItems = [];
            $scope.wishlistCount = 0;
            return;
        }

        var jData = { Customer_ID: parseInt(ID) };
        console.log("💖 Fetching wishlist for ID:", jData);

        ApiCall.PostApiCall("WishList", "GetWishListByID", jData).then(function (dataIN) {
            if (dataIN && dataIN.Retval === "Success" && dataIN.Listindex && dataIN.Listindex.length > 0) {
                $scope.wishlistItems = dataIN.Listindex;
                $scope.wishlistCount = $scope.wishlistItems.length;
            } else {
                $scope.wishlistItems = [];
                $scope.wishlistCount = 0;
                // Consider showing the message from dataIN.Message if Retval is NotFound
                // if(dataIN.Retval === "NotFound") { console.log(dataIN.Message); }
            }
        }).catch(function (error) {
            console.error("❌ Error fetching wishlist:", error);
            $scope.wishlistItems = [];
            $scope.wishlistCount = 0;
            Swal.fire("Error", "Could not load wishlist. Please try again.", "error");
        });
    };

    //$scope.removeFromWishlist = function (item) {
    //    var ID = new URLSearchParams(window.location.search).get("UserId") || getUserIdFromStorage();

    //    if (!ID || !item || !item.ProductID) {
    //        Swal.fire("Error!", "Missing customer or product ID.", "error");
    //        return;
    //    }

    //    Swal.fire({
    //        title: 'Are you sure?',
    //        text: "Do you want to remove this item from your wishlist?",
    //        icon: 'warning',
    //        showCancelButton: true,
    //        confirmButtonColor: '#3085d6',
    //        cancelButtonColor: '#d33',
    //        confirmButtonText: 'Yes, remove it!'
    //    }).then((result) => {
    //        if (result.isConfirmed) {
    //            const jData = {
    //                Customer_ID: parseInt(ID),
    //                ProductID: item.ProductID,
    //                ProductBottel: item.ProductBottel,
    //                selectProductPackaging: item.selectProductPackaging,
    //                ProductColorshade: item.ProductColorshade
    //                // Note: ProductPackaging (general) is not sent, matching SP's DeleteWishList logic
    //            };

    //            Swal.fire({ title: 'Removing...', didOpen: () => Swal.showLoading(), allowOutsideClick: false });

    //            ApiCall.PostApiCall("WishList", "DeleteWishList", jData).then(function (dataIN) {
    //                // Check Retval and Message from your DAL
    //                if (dataIN.success) {
    //                    Swal.fire("Removed!", dataIN.Message || "Item removed from wishlist.", "success");
    //                    $scope.WishList(); // Refresh the wishlist
    //                    $rootScope.$broadcast('wishlistChanged'); // Optional: broadcast for header updates
    //                } else {
    //                    Swal.fire("Error!", dataIN.Message || "Could not remove item.", "error");
    //                }
    //            }).catch(function (error) {
    //                console.error("❌ Error deleting wishlist item:", error);
    //                Swal.fire('Error!', 'Server error during removal. Please try again.', 'error');
    //            }).finally(() => {
    //                // Angular might automatically handle $applyAsync in newer versions with $q promises
    //                // but explicitly calling if needed, though $timeout is safer.
    //                if (!$scope.$$phase) { $scope.$applyAsync(); }
    //            });
    //        }
    //    });
    //};
    // WishListController.js

    // ... (other functions like WishList, getUserIdFromStorage) ...

    $scope.removeFromWishlist = function (item, suppressConfirmation = false) { // Added suppressConfirmation
        var ID = new URLSearchParams(window.location.search).get("UserId") || getUserIdFromStorage();

        if (!ID || !item || !item.ProductID) {
            // Don't show Swal if it's an internal call without UI interaction
            if (!suppressConfirmation) {
                Swal.fire("Error!", "Missing customer or product ID for removal.", "error");
            } else {
                console.error("Internal Call: Missing customer or product ID for wishlist removal.", item);
            }
            return;
        }

        const performRemove = function () {
            const jData = {
                Customer_ID: parseInt(ID),
                ProductID: item.ProductID,
                ProductBottel: item.ProductBottel,
                selectProductPackaging: item.selectProductPackaging,
                ProductColorshade: item.ProductColorshade
            };

            // Show loading only if not suppressed (i.e., user initiated)
            if (!suppressConfirmation) {
                Swal.fire({ title: 'Removing from Wishlist...', didOpen: () => Swal.showLoading(), allowOutsideClick: false });
            } else {
                console.log("Removing item from wishlist silently:", jData);
            }


            ApiCall.PostApiCall("WishList", "DeleteWishList", jData).then(function (dataIN) {
                if (dataIN && dataIN.success) {
                    if (!suppressConfirmation) {
                        Swal.fire("Removed!", dataIN.Message || "Item removed from wishlist.", "success");
                    } else {
                        console.log("Wishlist item removed successfully after adding to cart.");
                    }
                    $scope.WishList(); // Refresh the wishlist
                    $rootScope.$broadcast('wishlistChanged'); // Optional
                } else {
                    if (!suppressConfirmation) {
                        Swal.fire("Error!", dataIN.Message || "Could not remove item from wishlist.", "error");
                    } else {
                        console.error("Error removing item from wishlist after cart add:", dataIN.Message || "Unknown error");
                    }
                }
            }).catch(function (error) {
                console.error("❌ API Error deleting wishlist item:", error);
                if (!suppressConfirmation) {
                    Swal.fire('Error!', 'Server error during wishlist removal.', 'error');
                }
            }).finally(() => {
                if (!$scope.$$phase) { $scope.$applyAsync(); }
            });
        };

        if (suppressConfirmation) {
            performRemove(); // Directly remove without asking
        } else {
            Swal.fire({
                title: 'Are you sure?',
                text: "Do you want to remove this item from your wishlist?",
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#3085d6',
                cancelButtonColor: '#d33',
                confirmButtonText: 'Yes, remove it!'
            }).then((result) => {
                if (result.isConfirmed) {
                    performRemove();
                }
            });
        }
    };

    $scope.addToCart = function (item) {
        const customerId = new URLSearchParams(window.location.search).get("UserId") || getUserIdFromStorage();

        if (!customerId) {
            Swal.fire("Login Required", "Please log in to add items to your cart.", "info").then(() => {
                // Optionally redirect to login page
                // window.location.href = '/login.html';
            });
            return;
        }

        const productType = item.ProductType;
        const productId = item.ProductID;

        if (!productId) { // ProductType might be less critical for AddToCart if ProductID implies type implicitly
            Swal.fire('Error!', 'Product ID missing.', 'error');
            return;
        }

        // Quantity: Default to 1 if not specified in wishlist item.
        // Wishlist items usually don't store quantity; it's decided upon adding to cart.
        let quantity = 1; // Or if item has a quantity from somewhere: parseInt(item.quantity || 1);
        // Ensure it's at least 1: if (isNaN(quantity) || quantity < 1) quantity = 1;


        // --- Prepare product options based on the item from the wishlist ---
        let chosenProductBottel = null;
        let chosenSelectProductPackaging = null;
        let chosenProductColorshade = null;

        // General product packaging - this should always come from the item
        const generalProductPackaging = item.ProductPackaging;

        if (productType === "Type1") {
            chosenProductBottel = item.ProductBottel; // This was the choice stored in wishlist
            if (!chosenProductBottel) {
                // This implies an issue with how Type1 was added to wishlist or data integrity
                Swal.fire('Data Error', 'Bottle information missing for this Type1 product in wishlist.', 'warning');
                return;
            }
        } else if (productType === "Type2") {
            chosenProductColorshade = item.ProductColorshade; // Choice stored in wishlist
            chosenSelectProductPackaging = item.selectProductPackaging; // Choice stored in wishlist
            if (!chosenProductColorshade || !chosenSelectProductPackaging) {
                // This implies an issue with how Type2 was added to wishlist or data integrity
                Swal.fire('Data Error', 'Shade or selected packaging missing for this Type2 product in wishlist.', 'warning');
                return;
            }
        }
        // Add more `else if` for other product types if they exist and have specific options

        const jData = {
            customerId: customerId,
            productId: productId,
            quantity: quantity, // Typically 1 when moving from wishlist
            ProductType: productType, // Pass the product type

            // Pass the specific options as they were stored in the wishlist
            ProductBottel: chosenProductBottel,
            ProductColorshade: chosenProductColorshade,
            selectProductPackaging: chosenSelectProductPackaging, // The user's *selected* packaging option

            // Crucially, also pass the general ProductPackaging
            //ProductPackaging: generalProductPackaging
        };

        console.log("Adding to cart from wishlist:", jData);


        ApiCall.PostApiCall("AddToCart", "AddToCart", jData)
            .then(function (dataIN) {
                // Handle API response (Success, AlreadyExists, Updated, Error)
                const retval = dataIN.cart?.Retval;
                const msg = dataIN.cart?.Message || dataIN.message || "Action completed.";

                switch (retval) {
                    case "Inserted":
                        Swal.fire('Added!', msg, 'success');
                        //Swal.fire({
                        //    icon: "success",
                        //    title: "Added!",
                        //    text: msg,
                        //    confirmButtonText: 'OK',
                        //    customClass: { confirmButton: 'tp-btn' }
                        //});
                        var success = true;




                        break;
                    case "AlreadyExists":
                        if (msg.toLowerCase().includes("updated")) {
                            Swal.fire('Quantity Updated!', msg, 'success');
                        } else {
                            Swal.fire('Already in Cart', msg, 'info');
                        }
                        break;
                    case "Updated":
                        Swal.fire('Quantity Updated!', msg, 'success');
                        break;
                    default:
                        Swal.fire('Notice', msg, retval?.toLowerCase().includes("error") ? 'error' : 'info');
                        console.warn("AddToCart API Response (LoggedIn):", dataIN);
                        break;
                }
                // ***** BROADCAST EVENT ON SUCCESS *****
                if (success) {
                    console.log("Broadcasting cartUpdated event (Logged In User)");
                    $rootScope.$broadcast('cartUpdated');
                }
                // ***** END BROADCAST *****

            })
            .catch(function (error) {
                console.error("❌ Error adding to server cart:", error);
                Swal.fire('Error!', 'Could not connect to server. Please try again.', 'error');
            });
        // } // End of if(customerId) - covered by early return now
    };

    $scope.init = function () {
        console.log("✅ Initializing WishListController...");
        $scope.WishList();
    };

    $scope.init();

}]);
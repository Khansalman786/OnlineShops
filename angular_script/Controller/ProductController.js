Brulon.controller("ProductController", [
  "$scope",
  "ApiCall",
  "$http",
  "$sce",
  "$filter",
  "$rootScope",
  "$timeout",
  function ($scope, ApiCall, $http, $sce, $filter, $rootScope, $timeout) {
    $scope.trustHTML = function (html) {
      return $sce.trustAsHtml(html || "");
    };
    $scope.breadcrumb = {
      categoryName: null, // Will be set by lookup function
      categoryId: null,
      subCategoryName: null, // Will be set by lookup function
      subCategoryId: null,
      productName: "Loading...",
    };

    $scope.accordion = {
      description: false,
      directions: false,
      additionalInfo: false,
    };

    // Create a function to control the accordion
    $scope.toggleAccordion = function (section) {
      // Check if the clicked section is already open
      const wasOpen = $scope.accordion[section];

      // First, close all sections
      Object.keys($scope.accordion).forEach((key) => {
        $scope.accordion[key] = false;
      });

      // If the clicked section was NOT open, then open it.
      // This makes it so clicking an already open section will just close it.
      if (!wasOpen) {
        $scope.accordion[section] = true;
      }
    };

    $scope.initSwiper = function () {
      $timeout(function () {
        // Destroy existing Swiper instance if it exists
        if ($scope.mySwiper) {
          $scope.mySwiper.destroy(true, true);
        }

        // Initialize new Swiper instance
        $scope.mySwiper = new Swiper(".similar-products-swiper", {
          // Autoplay settings
          autoplay: {
            delay: 5000,
            disableOnInteraction: false,
            pauseOnMouseEnter: true,
            waitForTransition: true,
          },
          loop: true, // Infinite loop
          loopAdditionalSlides: 2,
          speed: 600,
          slidesPerView: 1,
          spaceBetween: 20,

          // Navigation & pagination
          navigation: {
            nextEl: ".swiper-button-next",
            prevEl: ".swiper-button-prev",
          },
          pagination: {
            el: ".swiper-pagination",
            clickable: true,
            type: "bullets",
            dynamicBullets: false, // Disable dynamic bullets if enabled
            dynamicMainBullets: 0, // Disable dynamic main bullets
          },

          // Responsive breakpoints
          breakpoints: {
            576: { slidesPerView: 1 },
            768: { slidesPerView: 3 },
            992: { slidesPerView: 4 },
            1200: { slidesPerView: 4 },
          },

          // Event handlers
          on: {
            init: function () {
              const slides = document.querySelectorAll(".swiper-slide");
              slides.forEach((slide) => {
                slide.classList.add("swiper-slide-visible");
              });
            },
            // Force autoplay to continue after reaching the end
            slideChange: function () {
              if (this.autoplay && this.autoplay.running === false) {
                this.autoplay.start();
              }
            },
            // Optional: Debugging
            transitionEnd: function () {
              console.log("Slide transition complete");
            },
          },
        });

        console.log("Swiper initialized with infinite loop:", $scope.mySwiper);
      });
    };

    // Call this when your data loads
    $scope.$watch(
      "SmilarProductDetailsListByCategorySubCat",
      function (newVal) {
        if (newVal && newVal.length) {
          $scope.initSwiper();
        }
      }
    );

    // Clean up when scope is destroyed
    $scope.$on("$destroy", function () {
      if ($scope.mySwiper) {
        $scope.mySwiper.destroy(true, true);
      }
    });

    $scope.init = function () {
      console.log("Initializing ProductController..."); // Corrected controller name
      $scope.txt = "hii";

      $scope.SelectSubCategoryByCategoryIDListindex = {};
      $scope.FilteredProductList = [];
      $scope.hoveredLaboratoryCategory = null;
      $scope.hoveredCategory = null;

      $scope.selectedQuantity = 1;
      $scope.sortOptions = [
        { value: "rating-desc", label: "Rating (High to Low)" },
        { value: "rating-asc", label: "Rating (Low to High)" },
      ];

      var queryParams = getQueryStringParams();
      var defaultSort = queryParams["sort"] || "rating-desc";
      var isValidSort = $scope.sortOptions.some(
        (option) => option.value === defaultSort
      );
      $scope.selectedSort = isValidSort ? defaultSort : "rating-desc"; // Set selectedSort here
      console.log("Initial selected sort:", $scope.selectedSort);

      $scope.reviewList = [];
      $scope.averageRating = 0;
      $scope.totalReviews = 0;
      $scope.showReviewForm = false;
      $scope.newReview = {
        Rating: null,
        ReviewTitle: "",
        ReviewComment: "",
      };

      $scope.minPrice = 0;
      $scope.maxPrice = 0;
      $scope.filterMinPrice = null;
      $scope.filterMaxPrice = null;

      $scope.currentRatingHover = 0;
      $scope.reviewSubmitInProgress = false;
      $scope.reviewFormMessage = "";
      $scope.reviewFormError = "";
      $scope.zoomScale = 1;
      $scope.isZoomed = false;
      $scope.zoomLevel = 2.5;

      $scope.availableCapacities = [];
      $scope.priceByCapacity = {};
      $scope.ProductcodeByCapacity = {}; // <<< ADDED: For mapping capacity to specific product code
      $scope.selectedCapacity = null;
      $scope.currentDisplayPrice = null;
      $scope.currentProductCode = null; // <<< ADDED: To hold the currently displayed product code

      $scope.FetchProductDataByID();
      $scope.FetchProductByCategorySubCategory();
      $scope.FetchCategoryAndSubCategory();
      $scope.FetchAllProductData();
      $scope.FetchCategory();
      $scope.SmilarProducts();

      $scope.FetchCategoryForClinical();
      $scope.FetchCategoryForLaboratory();
      $scope.FetchAllProductsForCounting();
      $scope.fetchReviews();
      $scope.initZoom();
      $scope.initializePriceFilter();
      $scope.tooltipInit();
      $scope.copyPageUrl();
    };

    function getQueryStringParams() {
      var params = {};
      var queryString = window.location.search.substring(1);
      var vars = queryString.split("&");

      for (var i = 0; i < vars.length; i++) {
        var pair = vars[i].split("=");
        params[decodeURIComponent(pair[0])] = decodeURIComponent(pair[1]);
      }

      return params;
    }

    $scope.FetchProductDataByID = function () {
      var queryParams = getQueryStringParams();
      var productId = queryParams["ProductID"];
      var jData = { ProductID: productId };

      ApiCall.PostApiCall("ProductDetails", "GetProductById", jData)
        .then(function (dataIN) {
          $scope.ProductList = dataIN.ProductDetailsList;
          $scope.selectedQuantity = 1;
          console.log("dataIN", dataIN);

          if ($scope.ProductList && $scope.ProductList.length > 0) {
            const product = $scope.ProductList[0];

            // Breadcrumb setup
            $scope.breadcrumb.categoryId = product.CategoryID;
            $scope.breadcrumb.subCategoryId = product.SubCategoryID || null;
            $scope.breadcrumb.productName = product.ProductName || "Product";

            // Product type handling
            if (product.ProductType === "Type1") {
              $scope.processCapacitiesAndPrices();
              $scope.selectedCapacity =
                $scope.availableCapacities.length > 0
                  ? $scope.availableCapacities[0]
                  : null;
            } else if (product.ProductType === "Type2") {
              var colors = $scope.getColorOptions();
              var firstColor = Object.keys(colors)[0];
              if (firstColor)
                $scope.selectColor(firstColor, colors[firstColor]);
              var selectpackaging = $scope.getSelectedPackaging();
              if (selectpackaging.length)
                $scope.selectProductPackaging = selectpackaging[0];
              $scope.availableCapacities = [];
              $scope.priceByCapacity = {};
              $scope.ProductcodeByCapacity = {};
              $scope.selectedCapacity = null;
              $scope.currentDisplayPrice = null;
              $scope.currentProductCode = product.ProductCode;
            } else {
              $scope.availableCapacities = [];
              $scope.priceByCapacity = {};
              $scope.ProductcodeByCapacity = {};
              $scope.selectedCapacity = null;
              $scope.currentDisplayPrice = parseFloat(product.Price) || null;
              $scope.currentProductCode = product.ProductCode;
            }

            $scope.updatePriceByCapacity();

            $scope.mainImage = product.ProductLargimage;

            $timeout(function () {
              const allImages = [product.ProductLargimage]
                .concat($scope.getSmallImagesArray())
                .filter((img) => img && img.trim() !== "");

              if ($scope.myMainImageSwiper) {
                $scope.myMainImageSwiper.destroy(true, true);
              }

              $scope.myMainImageSwiper = new Swiper(".myMainImageSwiper", {
                slidesPerView: 1,
                loop: allImages.length > 1,
                autoplay:
                  allImages.length > 1
                    ? {
                        delay: 5500,
                        disableOnInteraction: true,
                      }
                    : false,
                effect: "fade",
                navigation: {
                  nextEl: ".swiper-button-next",
                  prevEl: ".swiper-button-prev",
                },

                pagination: {
                  el: ".swiper-pagination",
                  clickable: true,
                },

                on: {
                  slideChange: function (swiper) {
                    $timeout(function () {
                      const activeImage = allImages[swiper.realIndex];
                      if (activeImage) {
                        $scope.mainImage = activeImage;
                      }
                    });
                  },
                },
              });

              console.log(
                "Main image Swiper initialized with Arrows, Autoplay, and Pagination."
              ); // लॉग मैसेज अपडेट किया गया
            }, 200);
          }
        })
        .catch(function (error) {
          console.error("Error fetching product:", error);
        });

      $scope.updateSwiper = function (image, index) {
        $scope.mainImage = image;

        if ($scope.myMainImageSwiper) {
          $scope.myMainImageSwiper.autoplay.stop();
          $scope.myMainImageSwiper.slideToLoop(index);
        }
      };
    };

    // ✅ Function to update main image
    $scope.setMainImage = function (img) {
      $scope.mainImage = img;
    };

    $scope.getCategoryNameById = function (categoryId) {
      if (!categoryId) return "Category";
      let foundCategory = null;
      if ($scope.ClinicalListindex && $scope.ClinicalListindex.length > 0) {
        foundCategory = $scope.ClinicalListindex.find(
          (cat) => String(cat.ID) === String(categoryId)
        );
      }
      if (
        !foundCategory &&
        $scope.LaboratoryListindex &&
        $scope.LaboratoryListindex.length > 0
      ) {
        foundCategory = $scope.LaboratoryListindex.find(
          (cat) => String(cat.ID) === String(categoryId)
        );
      }
      if (!foundCategory && $scope.Listindex && $scope.Listindex.length > 0) {
        foundCategory = $scope.Listindex.find(
          (cat) => String(cat.ID) === String(categoryId)
        );
      }
      return foundCategory ? foundCategory.CategoryName : "Category";
    };

    $scope.getSubCategoryNameById = function (categoryId, subCategoryId) {
      if (!categoryId || !subCategoryId) return null;
      let subCategoryList = undefined;
      let foundSubCategory = null;
      if (
        angular.isArray(
          $scope.SelectSubCategoryByCategoryIDListindex[categoryId]
        )
      ) {
        subCategoryList =
          $scope.SelectSubCategoryByCategoryIDListindex[categoryId];
        foundSubCategory = subCategoryList.find(
          (subCat) => String(subCat.ID) === String(subCategoryId)
        );
      }
      if (
        !foundSubCategory &&
        angular.isArray(
          $scope.SelectSubCategoryByLaboratoryCategoryIDListindex[categoryId]
        )
      ) {
        subCategoryList =
          $scope.SelectSubCategoryByLaboratoryCategoryIDListindex[categoryId];
        foundSubCategory = subCategoryList.find(
          (subCat) => String(subCat.ID) === String(subCategoryId)
        );
      }
      return foundSubCategory ? foundSubCategory.SubCategoryName : null;
    };

    $scope.getSmallImagesArray = function () {
      if ($scope.ProductList && $scope.ProductList.length > 0) {
        var images = $scope.ProductList[0].ProductSmallimage;
        return images ? images.split(",") : [];
      }
      return [];
    };

    $scope.setMainImage = function (image) {
      $scope.mainImage = image;
      $scope.initZoom();
      angular
        .element("#productDetailsNavThumb .nav-link")
        .removeClass("active");
      angular.element(event.currentTarget).addClass("active");
    };

    $scope.initZoom = function () {
      $scope.zoomScale = 1;
      $scope.panX = 0;
      $scope.panY = 0;
      $scope.updateZoomStyle();
    };

    $scope.updateZoomStyle = function () {
      $scope.zoomStyle = {
        transform: `scale(${$scope.zoomScale}) translate(${$scope.panX}px, ${$scope.panY}px)`,
        "transform-origin": "center center",
      };
    };

    $scope.toggleZoom = function () {
      $scope.isZoomed = !$scope.isZoomed;
      $scope.zoomScale = $scope.isZoomed ? 2 : 1;
      $scope.panX = 0;
      $scope.panY = 0;
      $scope.updateZoomStyle();
    };

    $scope.zoomIn = function (event) {
      event.stopPropagation();
      if ($scope.zoomScale < $scope.maxScale) {
        $scope.zoomScale += $scope.scaleStep;
        $scope.isZoomed = true;
        $scope.updateZoomStyle();
      }
    };

    $scope.zoomOut = function (event) {
      event.stopPropagation();
      if ($scope.zoomScale > $scope.minScale) {
        $scope.zoomScale -= $scope.scaleStep;
        $scope.isZoomed = $scope.zoomScale > $scope.minScale;
        $scope.updateZoomStyle();
      }
    };

    $scope.resetZoom = function (event) {
      event.stopPropagation();
      $scope.zoomScale = $scope.minScale;
      $scope.isZoomed = false;
      $scope.panX = 0;
      $scope.panY = 0;
      $scope.updateZoomStyle();
    };

    $scope.panImage = function (event) {
      if (!$scope.isZoomed) return;
      event.preventDefault();
      const container = event.currentTarget;
      const rect = container.getBoundingClientRect();
      const img = container.querySelector("img");
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const xPercent = (x / rect.width) * 100;
      const yPercent = (y / rect.height) * 100;
      img.style.transformOrigin = `${xPercent}% ${yPercent}%`;
    };

    // priceByCapacity, ProductcodeByCapacity, currentDisplayPrice, currentProductCode, availableCapacities are initialized in $scope.init

    // ========================================================================
    // ========= MODIFIED processCapacitiesAndPrices Function START ===========
    // ========================================================================
    $scope.processCapacitiesAndPrices = function () {
      if (
        !$scope.ProductList?.length ||
        $scope.ProductList[0].ProductType !== "Type1"
      ) {
        $scope.priceByCapacity = {};
        $scope.ProductcodeByCapacity = {}; // Clear this as well
        $scope.availableCapacities = [];
        // currentDisplayPrice and currentProductCode will be set by updatePriceByCapacity or FetchProductDataByID for non-Type1
        return;
      }

      try {
        const product = $scope.ProductList[0];
        const capacityStr = product.ProductBottel || "";
        const pricesStr = product.Price || ""; // This might be a single price or a comma-separated list for Type1
        const productCodeListStr = product.Productcode || ""; // This is the field like "{CODE1,CODE2}" for Type1 variants

        const parsedCapacities = capacityStr
          .replace(/[{}]/g, "")
          .split(",")
          .map((item) => item.trim())
          .filter((item) => item);
        const parsedPrices = pricesStr
          .replace(/[{}]/g, "")
          .split(",")
          .map((item) => parseFloat(item.trim()))
          .filter((item) => !isNaN(item));
        // IMPORTANT FIX: Product codes are strings. Filter empty strings.
        const parsedVariantProductCodes = productCodeListStr
          .replace(/[{}]/g, "")
          .split(",")
          .map((item) => item.trim())
          .filter((item) => item);

        $scope.priceByCapacity = {}; // Clear before populating
        $scope.ProductcodeByCapacity = {}; // Clear before populating
        $scope.availableCapacities = []; // Clear before populating

        if (parsedCapacities.length > 0) {
          parsedCapacities.forEach((cap, index) => {
            const currentCapTrimmed = cap.trim();
            $scope.availableCapacities.push(currentCapTrimmed);

            // Map prices if the parsedPrices array has a corresponding entry (matches length)
            if (parsedPrices.length === parsedCapacities.length) {
              $scope.priceByCapacity[currentCapTrimmed] = parsedPrices[index];
            }

            // Map product codes if the parsedVariantProductCodes array has a corresponding entry (matches length)
            if (parsedVariantProductCodes.length === parsedCapacities.length) {
              $scope.ProductcodeByCapacity[currentCapTrimmed] =
                parsedVariantProductCodes[index];
            }
          });

          // Fallback for prices: If priceByCapacity is still empty after the loop
          // (e.g., parsedPrices was not a list or didn't match parsedCapacities in length)
          // AND there's a single valid price string in product.Price (not comma-separated), use it for all capacities.
          if (
            Object.keys($scope.priceByCapacity).length === 0 &&
            parsedCapacities.length > 0 &&
            !isNaN(parseFloat(product.Price)) &&
            !product.Price.includes(",")
          ) {
            //console.warn(`PROCESS_CAPACITIES (ProductID: ${product.ProductID}): Prices per capacity not found or mismatch. Using single product price as fallback for all capacities.`);
            const singlePrice = parseFloat(product.Price);
            $scope.availableCapacities.forEach((cap) => {
              $scope.priceByCapacity[cap] = singlePrice; // cap is already trimmed here
            });
          }
          // Note: Fallback for Product Codes is primarily handled in updatePriceByCapacity.
          // If ProductcodeByCapacity remains empty, updatePriceByCapacity will use product.ProductCode (base SKU) + capacity.

          //console.log(`PROCESS_CAPACITIES (ProductID: ${product.ProductID}): Populated priceByCapacity:`, angular.copy($scope.priceByCapacity));
          //console.log(`PROCESS_CAPACITIES (ProductID: ${product.ProductID}): Populated ProductcodeByCapacity:`, angular.copy($scope.ProductcodeByCapacity));
          //console.log("Available Capacities:", $scope.availableCapacities);
        } else {
          //console.error(`PROCESS_CAPACITIES (ProductID: ${product.ProductID}): No valid capacities found in ProductBottel string for Type1 product.`);
        }
      } catch (e) {
        //console.error("Error in processCapacitiesAndPrices:", e);
        $scope.priceByCapacity = {};
        $scope.ProductcodeByCapacity = {};
        $scope.availableCapacities = [];
      }
    };
    // ========================================================================
    // ========= MODIFIED processCapacitiesAndPrices Function END =============
    // ========================================================================

    $scope.handleCapacityChangeManually = function (selectedValue) {
      //console.log("MANUAL_CHANGE: `onchange` fired. DOM selectedValue:", selectedValue);
      //console.log("MANUAL_CHANGE: Before manual update, $scope.selectedCapacity was:", $scope.selectedCapacity);

      if ($scope.selectedCapacity !== selectedValue) {
        $scope.selectedCapacity = selectedValue;
        //console.log("MANUAL_CHANGE: After manual update, $scope.selectedCapacity is now:", $scope.selectedCapacity);
        $scope.updatePriceByCapacity(); // This will now also update product code
      } else {
        //console.log("MANUAL_CHANGE: selectedValue is the same as $scope.selectedCapacity. No update triggered.");
      }
    };

    // ========================================================================
    // ========= MODIFIED updatePriceByCapacity Function START ================
    // ========================================================================
    $scope.updatePriceByCapacity = function () {
      $timeout(function () {
        if (!$scope.ProductList || !$scope.ProductList.length) {
          $scope.currentDisplayPrice = null;
          $scope.currentProductCode = null; // Also clear/set product code
          //console.log("UPDATE_PRICE: No product list or product. Price & code set to null.");
          return;
        }

        const product = $scope.ProductList[0];
        //console.log(`UPDATE_PRICE: Called. selectedCapacity: '${$scope.selectedCapacity}', ProductType: ${product.ProductType}`);

        if (product.ProductType === "Type1") {
          if ($scope.selectedCapacity) {
            // Set Price
            if (
              $scope.priceByCapacity &&
              $scope.priceByCapacity.hasOwnProperty($scope.selectedCapacity)
            ) {
              $scope.currentDisplayPrice =
                $scope.priceByCapacity[$scope.selectedCapacity];
              //console.log(`UPDATE_PRICE (Type1): Price set to ${$scope.currentDisplayPrice} for '${$scope.selectedCapacity}' from priceByCapacity.`);
            } else {
              // Fallback if specific price for capacity not found, use general product price
              $scope.currentDisplayPrice = parseFloat(product.Price) || null;
              //console.warn(`UPDATE_PRICE (Type1): Price not found for '${$scope.selectedCapacity}' in priceByCapacity. Fallback to base product price: ${$scope.currentDisplayPrice}`);
            }

            // Set Product Code
            if (
              $scope.ProductcodeByCapacity &&
              $scope.ProductcodeByCapacity.hasOwnProperty(
                $scope.selectedCapacity
              )
            ) {
              $scope.currentProductCode =
                $scope.ProductcodeByCapacity[$scope.selectedCapacity];
              //console.log(`UPDATE_PRICE (Type1): ProductCode set to ${$scope.currentProductCode} from ProductcodeByCapacity for '${$scope.selectedCapacity}'`);
            } else {
              // Fallback for product code if not found in ProductcodeByCapacity map
              // Use base product code (product.ProductCode - singular, uppercase C) and append capacity if base code exists
              if (
                product.ProductCode &&
                typeof product.ProductCode === "string" &&
                product.ProductCode.trim() !== ""
              ) {
                $scope.currentProductCode =
                  product.ProductCode + "-" + $scope.selectedCapacity;
              } else {
                // If even product.ProductCode (base SKU) is missing, this might indicate a data issue.
                // Default to a generic prefix or just the capacity.
                $scope.currentProductCode = "SKU-" + $scope.selectedCapacity; // Example placeholder
                //console.warn(`UPDATE_PRICE (Type1): Base product.ProductCode (SKU) is missing. Using generated SKU: ${$scope.currentProductCode}`);
              }
              console.warn(
                `UPDATE_PRICE (Type1): Product code not found in ProductcodeByCapacity for '${$scope.selectedCapacity}'. Fallback to: ${$scope.currentProductCode}`
              );
            }
          } else {
            // No capacity selected for Type1 product (e.g., on initial load before default is set, or if data is missing)
            $scope.currentDisplayPrice = parseFloat(product.Price) || null; // Show base price or null
            $scope.currentProductCode = product.ProductCode; // Show base product code
            console.log(
              "UPDATE_PRICE (Type1): No capacity selected. Using base product price/null and base product code."
            );
          }
        } else {
          // For non-Type1 products (Type2, Type3, etc.)
          $scope.currentDisplayPrice = parseFloat(product.Price) || null;
          $scope.currentProductCode = product.ProductCode; // Use the main product code for these types
          console.log(
            `UPDATE_PRICE (Non-Type1): General Price: ${$scope.currentDisplayPrice}, Code: ${$scope.currentProductCode}`
          );
        }
      }, 0); // $timeout ensures digest cycle runs
    };
    // ========================================================================
    // ========= MODIFIED updatePriceByCapacity Function END ==================
    // ========================================================================

    $scope.getSelectedPackaging = function () {
      if (!$scope.ProductList?.length) return [];
      try {
        return $scope.ProductList[0].selectProductPackaging
          .replace(/[{}]/g, "")
          .split(",")
          .map((item) => item.trim())
          .filter((item) => item);
      } catch (e) {
        return [];
      }
    };

    $scope.getColorTitle = function () {
      if (!$scope.ProductList?.length) return "Color";
      try {
        const data = $scope.ProductList[0].ProductColorshade;
        const match = data.match(/{(.*?):/);
        return match ? match[1] : "Color";
      } catch (e) {
        return "Color";
      }
    };
    $scope.selectedColor = null;

    $scope.selectColor = function (key, color) {
      //console.log("Selected Title:", key);
      //console.log("Selected Color Shade:", color);
      $scope.selectedColor = key;
    };

    $scope.getColorOptions = function () {
      if (!$scope.ProductList?.length) return {};
      try {
        const data = $scope.ProductList[0].ProductColorshade;
        // console.log("Raw Color Data:", data); // Keep for debugging if needed

        const colorDataMatch = data.match(/{(.*?)}/);
        if (!colorDataMatch) return {};

        const colorData = colorDataMatch[1];
        const tileEntries = colorData.split(",");
        const colors = tileEntries.reduce((acc, entry) => {
          let titleMatch = entry.match(/tile\d+:([\w\s-]+)=/);
          let colorMatch = entry.match(/color\d+:#([0-9a-fA-F]+)/);

          if (titleMatch && colorMatch) {
            let title = titleMatch[1].trim();
            let colorCode = `#${colorMatch[1]}`;
            acc[title] = colorCode;
            // console.log("Title:", title, "| Color:", colorCode); // Keep for debugging
          }
          return acc;
        }, {});
        return colors;
      } catch (e) {
        //console.error("Error parsing colors:", e);
        return {};
      }
    };

    $scope.getColorName = function (key) {
      if (
        !$scope.ProductList ||
        !$scope.ProductList.length ||
        !$scope.ProductList[0].ProductColorshade
      )
        return key;
      const colorStr = $scope.ProductList[0].ProductColorshade;
      const colorMatch = colorStr.match(new RegExp(key + ":(.*?)="));
      return colorMatch ? colorMatch[1].trim() : key;
    };

    $scope.getTimeData = function () {
      if (
        !$scope.ProductList ||
        !$scope.ProductList.length ||
        !$scope.ProductList[0].MixingTime
      ) {
        return {
          mixtime: { value: "N/A", color: "#000000" },
          totalworking: { value: "N/A", color: "#000000" },
          settingtime: { value: "N/A", color: "#000000" },
        };
      }
      try {
        return JSON.parse($scope.ProductList[0].MixingTime);
      } catch (e) {
        //console.error("Error parsing MixingTime:", e);
        return {
          mixtime: { value: "N/A", color: "#000000" },
          totalworking: { value: "N/A", color: "#000000" },
          settingtime: { value: "N/A", color: "#000000" },
        };
      }
    };

    $scope.viewProductDetails = function (
      categoryID,
      subCategoryID,
      productId,
      productType
    ) {
      var url = "";
      switch (productType) {
        case "Type2":
          url = "epitome-fusionmax.html";
          break;
        case "Type1":
          url = "epitome-hypoklin.html";
          break;
        case "Type3":
          url = "pro-biokalgin.html";
          break;
        default:
          console.warn("Unknown Product Type:", productType);
          return;
      }
      url +=
        "?categoryId=" +
        encodeURIComponent(categoryID) +
        "&subCategoryId=" +
        encodeURIComponent(subCategoryID) +
        "&ProductID=" +
        encodeURIComponent(productId) +
        "&ProductType=" +
        encodeURIComponent(productType);
      window.location.href = url;
    };

    $scope.FetchCategory = function () {
      ApiCall.PostApiCall("Category", "SelectAllCategory", {}).then(function (
        dataIN
      ) {
        $scope.Listindex = dataIN.Listindex;
        // Breadcrumb categoryName is resolved later after product loads and category lists are available
      });
    };

    $scope.FetchCategoryForLaboratory = function () {
      ApiCall.PostApiCall("Category", "SelectCategoryLaboratory", {})
        .then(function (dataIN) {
          $scope.LaboratoryListindex = dataIN.Listindex;
          if ($scope.LaboratoryListindex?.length > 0) {
            $scope.LaboratoryListindex.forEach(function (category) {
              $scope.loadLaboratorySubCategories(category.ID);
            });
          }
        })
        .catch(function (error) {
          //console.error("Error fetching laboratory categories:", error);
        });
    };

    $scope.FetchAllProductsForCounting = function () {
      ApiCall.PostApiCall("ProductDetails", "GetAllProduct", {})
        .then(function (dataIN) {
          if (dataIN.Code === 201 && dataIN.ProductDetailsList) {
            $scope.AllProductListForCounts = dataIN.ProductDetailsList;
          } else {
            //console.warn("No product data received for counting.");
            $scope.AllProductListForCounts = [];
          }
        })
        .catch(function (error) {
          //console.error("Error in FetchAllProductsForCounting:", error);
          $scope.AllProductListForCounts = [];
        });
    };

    $scope.getProductCountForCategory = function (categoryId) {
      if (
        !$scope.AllProductListForCounts ||
        $scope.AllProductListForCounts.length === 0
      )
        return 0;
      return $scope.AllProductListForCounts.filter(
        (p) => String(p.CategoryID) === String(categoryId)
      ).length;
    };

    $scope.getProductCountForSubCategory = function (
      mainCategoryId,
      subCategoryId
    ) {
      if (
        !$scope.AllProductListForCounts ||
        $scope.AllProductListForCounts.length === 0
      )
        return 0;
      return $scope.AllProductListForCounts.filter(
        (p) =>
          String(p.CategoryID) === String(mainCategoryId) &&
          String(p.SubCategoryID) === String(subCategoryId)
      ).length;
    };

    $scope.FetchCategoryForClinical = function () {
      ApiCall.PostApiCall("Category", "SelectCategory", {})
        .then(function (dataIN) {
          $scope.ClinicalListindex = dataIN.Listindex;
          if ($scope.ClinicalListindex?.length > 0) {
            $scope.ClinicalListindex.forEach(function (category) {
              $scope.loadSubCategories(category.ID);
            });
          }
        })
        .catch(function (error) {
          //console.error("Error fetching clinical categories:", error);//console.error("Error fetching clinical categories:", error);
          $scope.ClinicalListindex = [];
        });
    };

    $scope.loadSubCategories = function (categoryId) {
      if (!$scope.SelectSubCategoryByCategoryIDListindex[categoryId]) {
        // Check if not already loaded
        ApiCall.PostApiCall("Category", "SelectSubCategoryByCategoryID", {
          CategoryID: categoryId,
        })
          .then(function (dataIN) {
            $scope.SelectSubCategoryByCategoryIDListindex[categoryId] =
              dataIN.Listindex || [];
          })
          .catch(function (error) {
            //console.error("Error loading clinical subcategories for category " + categoryId + ":", error);
            $scope.SelectSubCategoryByCategoryIDListindex[categoryId] = [];
          });
      }
    };

    $scope.setActiveCategory = function (categoryId) {
      $scope.activeCategoryId = categoryId; // For UI state if needed
      $scope.loadSubCategories(categoryId); // Ensure subcategories are loaded
    };

    $scope.SelectSubCategoryByLaboratoryCategoryIDListindex = {};
    $scope.loadLaboratorySubCategories = function (categoryId) {
      $scope.hoveredLaboratoryCategory = categoryId; // For UI state if needed
      if (
        !$scope.SelectSubCategoryByLaboratoryCategoryIDListindex[categoryId]
      ) {
        // Check if not already loaded
        ApiCall.PostApiCall("Category", "SelectSubCategoryByCategoryID", {
          CategoryID: categoryId,
        })
          .then(function (dataIN) {
            $scope.SelectSubCategoryByLaboratoryCategoryIDListindex[
              categoryId
            ] = dataIN.Listindex || [];
          })
          .catch(function (error) {
            //console.error("Error loading laboratory subcategories for " + categoryId + ":", error);
            $scope.SelectSubCategoryByLaboratoryCategoryIDListindex[
              categoryId
            ] = [];
          });
      }
    };

    $scope.navigateToCategory = function (categoryId) {
      window.location.href =
        "/impression-materials-products.html?categoryId=" +
        encodeURIComponent(categoryId);
    };

    $scope.navigateToSubCategory = function (categoryId, subCategoryId) {
      window.location.href =
        "/impression-materials-products.html?categoryId=" +
        encodeURIComponent(categoryId) +
        "&subCategoryId=" +
        encodeURIComponent(subCategoryId);
    };

    $scope.FetchAllProductData = function () {
      ApiCall.PostApiCall("ProductDetails", "GetAllProduct")
        .then(function (dataIN) {
          if (dataIN.Code === 201 && dataIN.ProductDetailsList) {
            $scope.AllProductList = dataIN.ProductDetailsList;
          } else {
            console.warn("No product data received in FetchAllProductData.");
            $scope.AllProductList = [];
          }
        })
        .catch(function (error) {
          console.error("Error in FetchAllProductData:", error);
          $scope.AllProductList = [];
        });
    };

    $scope.FetchProductByCategorySubCategory = function () {
      var queryParams = getQueryStringParams();
      var CategoryID = queryParams["categoryId"];
      var SubCategoryID = queryParams["subCategoryId"];

      $scope.originalProductList = [];
      $scope.FilteredProductList = [];
      console.log(
        "Fetching products. CategoryID:",
        CategoryID,
        "SubCategoryID:",
        SubCategoryID
      );

      let apiCallPromise;
      if (CategoryID) {
        var jData = {
          CategoryID: CategoryID,
          SubCategoryID:
            SubCategoryID && SubCategoryID !== "0" && SubCategoryID !== ""
              ? SubCategoryID
              : 0,
        };
        console.log(
          "Calling GetProductByCategoryandSubCategory with payload:",
          JSON.stringify(jData)
        );
        apiCallPromise = ApiCall.PostApiCall(
          "ProductDetails",
          "GetProductByCategoryandSubCategory",
          jData
        );
      } else {
        console.log("No CategoryID in URL. Calling GetAllProduct.");
        apiCallPromise = ApiCall.PostApiCall(
          "ProductDetails",
          "GetAllProduct",
          {}
        );
      }

      apiCallPromise
        .then(function (dataIN) {
          console.log("API Response for product list:", dataIN);
          if (dataIN && dataIN.Code === 201 && dataIN.ProductDetailsList) {
            $scope.originalProductList = dataIN.ProductDetailsList;
            // Format prices for display (take first price if multiple)
            const processedList = dataIN.ProductDetailsList.map((product) => {
              let displayPrice = product.Price;
              if (product.Price && product.Price.includes(",")) {
                displayPrice = product.Price.split(",")[0].trim();
              }
              return { ...product, Price: displayPrice }; // Create new object with modified price
            });
            $scope.FilteredProductList = angular.copy(processedList);
          } else if (dataIN && dataIN.Code === 404) {
            console.log("No products found (404) for the criteria.");
          } else {
            console.warn("Unexpected API response or error. Response:", dataIN);
          }
          $scope.initializePriceFilter();
          $scope.applySort(); // Apply initial sort after data is fetched and processed
        })
        .catch(function (error) {
          console.error(
            "API Call Error in FetchProductByCategorySubCategory:",
            error
          );
          $scope.initializePriceFilter(); // Still init filter UI
        });
    };

    $scope.SmilarProducts = function () {
      var queryParams = getQueryStringParams();
      var CategoryID = queryParams["categoryId"];
      var SubCategoryID = queryParams["subCategoryId"];
      var ProductID = queryParams["ProductID"];

      var jData = {
        CategoryID: CategoryID || 0,
        SubCategoryID: SubCategoryID || 0,
        ProductID: ProductID,
      };
      ApiCall.PostApiCall(
        "ProductDetails",
        "GetSimilarProductByCategoryandSubCategory",
        jData
      )
        .then(function (dataIN) {
          $scope.SmilarProductDetailsListByCategorySubCat =
            dataIN.ProductDetailsList;
        })
        .catch(function (error) {
          console.error("Error in SmilarProducts:", error);
          $scope.SmilarProductDetailsListByCategorySubCat = [];
        });
    };

    $scope.fetchReviews = function () {
      var queryParams = getQueryStringParams();
      var productId = queryParams["ProductID"];
      if (!productId || isNaN(parseInt(productId))) {
        console.warn("Cannot fetch reviews: Invalid ProductID.");
        return;
      }
      var jData = { ProductID: parseInt(productId) };

      ApiCall.PostApiCall("Review", "GetReviewsByProductId", jData)
        .then(function (dataIN) {
          if (
            dataIN &&
            dataIN.Code === 201 &&
            angular.isArray(dataIN.ReviewList)
          ) {
            $scope.reviewList = dataIN.ReviewList;
          } else {
            $scope.reviewList = [];
            console.log(
              dataIN && dataIN.Code === 404
                ? "No reviews found."
                : "Unexpected response for reviews."
            );
          }
        })
        .catch((error) => {
          console.error("API Error fetching reviews:", error);
          $scope.reviewList = [];
        });

      ApiCall.PostApiCall("Review", "GetAverageRatingByProductId", jData)
        .then(function (dataIN) {
          if (dataIN && dataIN.Code === 201) {
            $scope.averageRating = dataIN.AverageRating || 0;
            $scope.totalReviews = dataIN.TotalReviews || 0;
          } else {
            $scope.averageRating = 0;
            $scope.totalReviews = 0;
            console.warn("Could not fetch average rating.");
          }
        })
        .catch((error) => {
          console.error("API Error fetching average rating:", error);
          $scope.averageRating = 0;
          $scope.totalReviews = 0;
        });
    };

    $scope.getStarsArray = function (rating) {
      var stars = [];
      var fullStars = Math.floor(rating);
      var halfStar = rating % 1 >= 0.5 ? 0.5 : 0;
      for (var i = 0; i < fullStars; i++) stars.push(1);
      if (halfStar > 0) stars.push(0.5);
      while (stars.length < 5) stars.push(0);
      return stars.slice(0, 5);
    };

    $scope.toggleReviewForm = function () {
      var userDetails = JSON.parse(sessionStorage.getItem("UserDetails"));
      if (!userDetails || !userDetails.ID) {
        Swal.fire({
          title: "Login Required",
          text: "Please log in to write a review.",
          icon: "warning",
          showCancelButton: true,
          confirmButtonColor: "#d33",
          confirmButtonText: "Login Now",
          cancelButtonText: "Cancel",
        }).then((result) => {
          if (result.isConfirmed) window.location.href = "/login.html";
        });
        return;
      }
      $scope.showReviewForm = !$scope.showReviewForm;
      $scope.reviewFormMessage = "";
      $scope.reviewFormError = "";
      if ($scope.showReviewForm) {
        $scope.newReview = { Rating: null, ReviewTitle: "", ReviewComment: "" };
        $scope.currentRatingHover = 0;
        if ($scope.reviewForm) {
          $scope.reviewForm.$setPristine();
          $scope.reviewForm.$setUntouched();
        }
      }
    };

    $scope.sortByDate = function () {
      $scope.sortOrder = "-ReviewDate";
    };
    $scope.sortByRatingDesc = function () {
      $scope.sortOrder = "-RatingNum";
    };
    $scope.sortByRatingAsc = function () {
      $scope.sortOrder = "RatingNum";
    };
    $scope.setRating = function (rating) {
      $scope.newReview.Rating = rating;
      $scope.currentRatingHover = 0;
    };
    $scope.hoverRating = function (rating) {
      $scope.currentRatingHover = rating;
    };
    $scope.resetHoverRating = function () {
      $scope.currentRatingHover = 0;
    };

    $scope.submitReview = function (reviewForm) {
      $scope.reviewFormMessage = "";
      $scope.reviewFormError = "";
      if (reviewForm) {
        reviewForm.$setSubmitted();
      } else {
        $scope.reviewFormError = "Internal error. Please refresh.";
        return;
      }

      if (!$scope.newReview.Rating) {
        $scope.reviewFormError = "Please select a rating.";
        return;
      }
      if (!$scope.newReview.ReviewComment?.trim()) {
        $scope.reviewFormError = "Please enter your review comment.";
        return;
      }

      var productId = getQueryStringParams()["ProductID"];
      if (!productId || isNaN(parseInt(productId))) {
        $scope.reviewFormError = "Product ID missing/invalid.";
        return;
      }

      var userId = JSON.parse(sessionStorage.getItem("UserDetails"))?.ID;
      if (!userId) {
        $scope.reviewFormError = "User not logged in.";
        Swal.fire("Error", "User session not found.", "error");
        return;
      }

      $scope.reviewSubmitInProgress = true;
      var jData = {
        ProductID: parseInt(productId),
        UserID: parseInt(userId),
        Rating: $scope.newReview.Rating,
        ReviewTitle: $scope.newReview.ReviewTitle,
        ReviewComment: $scope.newReview.ReviewComment,
      };

      ApiCall.PostApiCall("Review", "AddReview", jData)
        .then(function (dataIN) {
          if (dataIN.Code === 201) {
            $scope.reviewFormMessage = "Review submitted successfully!";
            if (reviewForm) {
              reviewForm.$setPristine();
              reviewForm.$setUntouched();
            }
            $scope.newReview = {
              Rating: null,
              ReviewTitle: "",
              ReviewComment: "",
            };
            $scope.showReviewForm = false;
            $scope.fetchReviews();
          } else {
            $scope.reviewFormError =
              dataIN.Message || "Failed to submit review.";
          }
        })
        .catch((error) => {
          console.error("API Error submitting review:", error);
          $scope.reviewFormError = "Error submitting review. Please try again.";
        })
        .finally(() => {
          $scope.reviewSubmitInProgress = false;
        });
    };

    $scope.toggleImageZoom = function ($event) {
      $scope.isZoomed = !$scope.isZoomed;
      $scope.zoomScale = $scope.isZoomed ? $scope.zoomLevel : 1;
      if ($scope.isZoomed && $event) {
        const containerElement = document.getElementById("zoom-container");
        const imgElement = containerElement?.querySelector("img");
        if (containerElement && imgElement) {
          const rect = containerElement.getBoundingClientRect();
          const x = $event.clientX - rect.left;
          const y = $event.clientY - rect.top;
          angular.element(imgElement).css("transform-origin", `${x}px ${y}px`);
        }
      }
      console.log("Zoom toggled:", {
        isZoomed: $scope.isZoomed,
        scale: $scope.zoomScale,
      });
    };

    $scope.initializePriceFilter = function () {
      if (
        !$scope.originalProductList ||
        $scope.originalProductList.length === 0
      ) {
        $scope.minPrice = 0;
        $scope.maxPrice = 0;
        $scope.filterMinPrice = null;
        $scope.filterMaxPrice = null;
        console.log("Price filter: No products, range 0-0.");
        return;
      }
      let min = Infinity,
        max = -Infinity,
        validPriceFound = false;
      $scope.originalProductList.forEach((product) => {
        const price = parseFloat(product.Price); // Uses the potentially modified price (first of list)
        if (!isNaN(price)) {
          validPriceFound = true;
          if (price < min) min = price;
          if (price > max) max = price;
        }
      });
      if (!validPriceFound) {
        $scope.minPrice = 0;
        $scope.maxPrice = 0;
        $scope.filterMinPrice = null;
        $scope.filterMaxPrice = null;
        console.log("Price filter: No valid prices, range 0-0.");
      } else {
        $scope.minPrice = Math.floor(min);
        $scope.maxPrice = Math.ceil(max);
        if ($scope.maxPrice < $scope.minPrice)
          $scope.maxPrice = $scope.minPrice;
        $scope.filterMinPrice = $scope.minPrice;
        $scope.filterMaxPrice = $scope.maxPrice;
        console.log(
          "Price filter init. Range:",
          $scope.minPrice,
          "-",
          $scope.maxPrice,
          "Filters:",
          $scope.filterMinPrice,
          "-",
          $scope.filterMaxPrice
        );
      }
    };

    $scope.applyPriceFilter = function () {
      if (
        !$scope.originalProductList ||
        $scope.originalProductList.length === 0
      ) {
        $scope.FilteredProductList = [];
        return;
      }
      let filterMin =
        $scope.filterMinPrice !== null && $scope.filterMinPrice !== ""
          ? parseFloat($scope.filterMinPrice)
          : -Infinity;
      let filterMax =
        $scope.filterMaxPrice !== null && $scope.filterMaxPrice !== ""
          ? parseFloat($scope.filterMaxPrice)
          : Infinity;
      if (isNaN(filterMin)) filterMin = -Infinity;
      if (isNaN(filterMax)) filterMax = Infinity;
      const actualMin = Math.min(filterMin, filterMax);
      const actualMax = Math.max(filterMin, filterMax);

      let tempFilteredList = $filter("filter")(
        $scope.originalProductList,
        function (product) {
          const price = parseFloat(product.Price); // Uses the potentially modified price
          return !isNaN(price) && price >= actualMin && price <= actualMax;
        }
      );
      // Apply current sort preference to the price-filtered list
      $scope.FilteredProductList = tempFilteredList; // Assign to FilteredProductList first
      $scope.applySort(); // Then apply the current sort criteria
      console.log(
        "Price filter applied. Input:",
        $scope.filterMinPrice,
        "-",
        $scope.filterMaxPrice,
        "Filtered count:",
        $scope.FilteredProductList.length
      );
    };

    function getUserIdFromStorage() {
      var userDetails = JSON.parse(sessionStorage.getItem("UserDetails"));
      return userDetails ? userDetails.ID : null;
    }
    $scope.selectedQuantity = 1;

    function checkUserCountry($scope) {
      fetch("https://ipapi.co/json/")
        .then((response) => response.json())
        .then((data) => {
          $scope.userCountry = data.country_name;
          $scope.allowed = data.country_name === "India"; // true if from India
          $scope.$apply(); // Needed because fetch is outside Angular digest
        })
        .catch((error) => {
          console.error("Error fetching location:", error);
          $scope.allowed = false; // Default to false on error
          $scope.$apply();
        });
    }

    checkUserCountry($scope);

    $scope.addToCart = function () {
      if (!$scope.allowed) {
        Swal.fire(
          "Access Denied",
          "Cart functionality is only available in India.",
          "error"
        );
        return;
      }
      const params = getQueryStringParams();
      const productId = params["ProductID"];
      const productType = params["ProductType"];
      const customerId = getUserIdFromStorage();

      if (!productId || !productType) {
        Swal.fire("Error!", "Product ID or Type missing.", "error");
        console.error("Missing ProductID or ProductType in URL:", params);
        return;
      }

      if (!$scope.ProductList || $scope.ProductList.length === 0) {
        Swal.fire(
          "Error!",
          "Product details not loaded yet. Please wait or refresh.",
          "error"
        );
        console.error("Attempted addToCart before ProductList was loaded.");
        return;
      }
      const productDetails = $scope.ProductList[0];

      let quantity = parseInt($scope.selectedQuantity);
      if (isNaN(quantity) || quantity < 1) {
        console.warn(
          "Invalid quantity input, defaulting to 1:",
          $scope.selectedQuantity
        );
        quantity = 1;
        $scope.selectedQuantity = 1;
      }
      let ProductBottel = null;
      let selectProductPackaging = null;
      let ProductColorshade = null;

      if (productType === "Type1") {
        const bottleElement = document.getElementById("bottle");
        if (bottleElement) {
          ProductBottel = bottleElement.value;
          if (!ProductBottel || ProductBottel === "") {
            Swal.fire(
              "Selection Required",
              "Please select a bottle size.",
              "warning"
            );
            isValidSelection = false;
          }
          console.log("Bottle read via ID:", ProductBottel);
        } else {
          console.error(
            "Bottle select with id='bottleSelect' not found for Type 1!"
          );
          isValidSelection = false;
        }
      } else if (productType === "Type2") {
        ProductColorshade = $scope.selectedColor;
        if (!ProductColorshade) {
          Swal.fire("Selection Required", "Please select a shade.", "warning");
          isValidSelection = false;
        }
        console.log("Color read from $scope.selectedColor:", ProductColorshade);

        const packagingElement = document.getElementById("packagingDropdown");
        if (packagingElement) {
          selectProductPackaging = packagingElement.value;

          if (
            selectProductPackaging &&
            selectProductPackaging.includes("string:")
          ) {
            const parts = selectProductPackaging.split("string:");
            selectProductPackaging = parts[1]?.trim(); // Get the part after 'string:'
            console.log(
              "Packaging after splitting 'string:':",
              selectProductPackaging
            );
          }

          if (!selectProductPackaging || selectProductPackaging === "") {
            Swal.fire(
              "Selection Required",
              "Please select packaging.",
              "warning"
            );
            isValidSelection = false;
          } else {
            console.log("Final Packaging to send:", selectProductPackaging);
          }
        } else {
          console.error(
            "Packaging dropdown with id='packagingDropdown' not found!"
          );
          isValidSelection = false;
        }
      }
      if (customerId) {
        console.log(
          "User logged in (ID:",
          customerId,
          "). Calling AddToCart API."
        );
        const jData = {
          customerId: customerId,
          productId: productId,
          quantity: document.getElementById("quantity").value.trim(),
          ProductType: productType,
          ProductBottel: productType === "Type1" ? ProductBottel : null,
          selectProductPackaging:
            productType === "Type2" ? selectProductPackaging : null,
          ProductColorshade: productType === "Type2" ? ProductColorshade : null,
        };
        ApiCall.PostApiCall("AddToCart", "AddToCart", jData)
          .then(function (dataIN) {
            // Handle API response (Success, AlreadyExists, Updated, Error)
            const retval = dataIN.cart.Retval;
            const msg =
              dataIN.cart?.Message || dataIN.message || "Action completed.";

            switch (retval) {
              case "Inserted":
                Swal.fire("Added!", msg, "success");
                var success = true;
                break;
              case "AlreadyExists":
                if (msg.toLowerCase().includes("updated")) {
                  Swal.fire("Quantity Updated!", msg, "success");
                } else {
                  Swal.fire("Already in Cart", msg, "info");
                }
                break;
              case "Updated":
                Swal.fire("Quantity Updated!", msg, "success");
                break;
              default:
                Swal.fire(
                  "Notice",
                  msg,
                  retval?.toLowerCase().includes("error") ? "error" : "info"
                );
                console.warn("AddToCart API Response (LoggedIn):", dataIN);
                break;
            }
            // ***** BROADCAST EVENT ON SUCCESS *****
            if (success) {
              console.log("Broadcasting cartUpdated event (Logged In User)");
              $rootScope.$broadcast("cartUpdated");
            }
            // ***** END BROADCAST *****
          })
          .catch(function (error) {
            console.error("❌ Error adding to server cart:", error);
            Swal.fire(
              "Error!",
              "Could not connect to server. Please try again.",
              "error"
            );
          });
      } else {
        console.log("--- GUEST CART LOGIC ---");

        let quantity = 1;
        let ProductBottel = null;
        let selectProductPackaging = null;
        let ProductColorshade = null;
        let isValidSelection = true;

        const quantityInput = document.getElementById("quantity");
        if (quantityInput) {
          quantity = parseInt(quantityInput.value);
          if (isNaN(quantity) || quantity < 1) quantity = 1;
        } else {
          console.warn(
            "Quantity input with id='quantity' not found! Defaulting to 1."
          );
        }

        if (productType === "Type1") {
          const bottleElement = document.getElementById("bottle");
          if (bottleElement) {
            ProductBottel = bottleElement.value;
            if (!ProductBottel) {
              Swal.fire(
                "Selection Required",
                "Please select a bottle size.",
                "warning"
              );
              isValidSelection = false;
            }
          } else {
            console.error("Bottle select with id='bottle' not found!");
            isValidSelection = false;
          }
        } else if (productType === "Type2") {
          ProductColorshade = $scope.selectedColor;
          if (!ProductColorshade) {
            Swal.fire(
              "Selection Required",
              "Please select a shade.",
              "warning"
            );
            isValidSelection = false;
          }

          const packagingElement = document.getElementById("packagingDropdown");
          if (packagingElement) {
            selectProductPackaging = packagingElement.value;
            if (selectProductPackaging.includes("string:")) {
              selectProductPackaging = selectProductPackaging
                .split("string:")[1]
                ?.trim();
            }
            if (!selectProductPackaging) {
              Swal.fire(
                "Selection Required",
                "Please select packaging.",
                "warning"
              );
              isValidSelection = false;
            }
          } else {
            console.error(
              "Packaging dropdown with id='packagingDropdown' not found!"
            );
            isValidSelection = false;
          }
        }

        if (!isValidSelection) {
          console.log("Invalid product selection. Aborting add to cart.");
          return;
        }

        // ✅ Assign ProductSavePrice
        const finalPrice =
          productType === "Type1" && $scope.currentDisplayPrice !== null
            ? $scope.currentDisplayPrice
            : productDetails?.ProductSavePrice > 0
            ? productDetails.ProductSavePrice
            : productDetails?.Price || 0;

        const newItem = {
          productId: productId,
          productType: productType,
          quantity: quantity,
          productName: productDetails?.ProductName || "Product",
          ProductSavePrice: finalPrice, // ✅ Use this instead of `price`
          image: productDetails?.ProductListimage || $scope.mainImage || null,
          options: {
            ProductBottel: ProductBottel,
            selectProductPackaging: selectProductPackaging,
            ProductColorshade: ProductColorshade,
          },
          addedAt: new Date().toISOString(),
        };

        try {
          let tempGuestCart = [];
          const storedCart = sessionStorage.getItem("tempGuestCart");

          if (storedCart) {
            try {
              tempGuestCart = JSON.parse(storedCart);
              if (!Array.isArray(tempGuestCart)) tempGuestCart = [];
            } catch (e) {
              console.error("❌ Error parsing existing guest cart:", e);
              tempGuestCart = [];
            }
          }

          const existingIndex = tempGuestCart.findIndex(
            (item) =>
              item.productId === newItem.productId &&
              (item.options?.ProductBottel || null) ===
                (newItem.options.ProductBottel || null) &&
              (item.options?.selectProductPackaging || null) ===
                (newItem.options.selectProductPackaging || null) &&
              (item.options?.ProductColorshade || null) ===
                (newItem.options.ProductColorshade || null)
          );

          if (existingIndex !== -1) {
            Swal.fire({
              title: "Already in Bag",
              text: "This product with the selected options is already in your temporary bag.",
              icon: "info",
            });
          } else {
            tempGuestCart.push(newItem);
            sessionStorage.setItem(
              "tempGuestCart",
              JSON.stringify(tempGuestCart)
            );

            $rootScope.$broadcast("cartUpdated");

            Swal.fire({
              title: "Added to Cart",
              text: "Item added. Log in or sign up to save your bag.",
              icon: "success",
              showCancelButton: true,
              confirmButtonText: "Login / Sign Up",
              cancelButtonText: "Continue Shopping",
            }).then((result) => {
              if (result.isConfirmed) {
                window.location.href = "login.html";
              }
            });
          }
        } catch (err) {
          console.error("❌ Error with session storage:", err);
          Swal.fire("Error!", "Could not update the temporary bag.", "error");
        }

        console.log("--- GUEST CART LOGIC END ---");
      }
    };

    // ================================================================
    // ========= MODIFIED addToCart Function END ======================
    // ================================================================

    $scope.addToWishList = function () {
      if (!$scope.allowed) {
        Swal.fire(
          "Access Denied",
          "Wishlist functionality is only available in India.",
          "error"
        );
        return;
      }

      const params = getQueryStringParams(); // Use your helper function
      const productId = params["ProductID"];
      const productTypeParams = params["ProductType"]; // ProductType from URL
      const customerId = getUserIdFromStorage();

      if (!customerId) {
        Swal.fire({
          title: "Please Login",
          text: "You need to sign in to add items to your wishlist.",
          icon: "warning",
          confirmButtonText: "Go to Login",
        }).then((result) => {
          if (result.isConfirmed) {
            window.location.href = "login.html"; // Or your login route
          }
        });

        return;
      }

      if (!productId) {
        Swal.fire("Error!", "Product ID missing.", "error");
        console.error("ProductID missing from URL for addToWishList.");
        return;
      }

      // Ensure product details are loaded
      if (!$scope.ProductList || $scope.ProductList.length === 0) {
        Swal.fire(
          "Error!",
          "Product details not loaded yet. Please wait or refresh.",
          "error"
        );
        console.error("Attempted addToWishList before ProductList was loaded.");
        return;
      }
      const productDetails = $scope.ProductList[0];

      const productType = productDetails.ProductType || productTypeParams;
      if (!productType) {
        Swal.fire("Error!", "Product Type is missing.", "error");
        console.error("ProductType missing for addToWishList.");
        return;
      }

      let selectedProductBottel = null;
      let selectedProductPackagingChoice = null;
      let selectedProductColorshade = null;
      let generalProductPackaging = productDetails.ProductPackaging || null;

      if (productType === "Type1") {
        // Assuming $scope.selectedCapacity is bound to the user's selection for Type1
        selectedProductBottel = $scope.selectedCapacity;
        if (!selectedProductBottel) {
          Swal.fire(
            "Selection Required",
            "Please select a bottle size to add to wishlist.",
            "warning"
          );
          return;
        }
      } else if (productType === "Type2") {
        // Assuming $scope.selectedColor is for the color/shade
        selectedProductColorshade = $scope.selectedColor;
        if (!selectedProductColorshade) {
          Swal.fire(
            "Selection Required",
            "Please select a shade to add to wishlist.",
            "warning"
          );
          return;
        }
        // Assuming $scope.selectProductPackaging is for the user's packaging choice for Type2
        selectedProductPackagingChoice = $scope.selectProductPackaging;
        if (!selectedProductPackagingChoice) {
          Swal.fire(
            "Selection Required",
            "Please select packaging to add to wishlist.",
            "warning"
          );
          return;
        }
      }
      // Add 'else if' for other ProductTypes if they have specific options

      const jData = {
        Customer_ID: customerId,
        ProductID: parseInt(productId), // Ensure it's an integer
        ProductType: productType,
        ProductBottel: selectedProductBottel,
        ProductPackaging: generalProductPackaging, // The general packaging for the product
        selectProductPackaging: selectedProductPackagingChoice, // User's specific choice
        ProductColorshade: selectedProductColorshade,
      };

      console.log("Adding to Wishlist with data:", jData);

      ApiCall.PostApiCall("WishList", "AddToWishList", jData)
        .then(function (dataIN) {
          // Check the Retval from WishListDTO
          if (dataIN && dataIN.success) {
            switch (dataIN.wishlist.Retval) {
              case "Inserted":
                Swal.fire(
                  "Added!",
                  dataIN.Message || "Product added to your wishlist.",
                  "success"
                );
                // Optionally broadcast an event if other parts of UI need to update (e.g., wishlist icon)
                $rootScope.$broadcast("wishlistChanged");
                break;
              case "AlreadyExists":
                Swal.fire(
                  "Already Exists!",
                  dataIN.Message ||
                    "This product (with these options) is already in your wishlist.",
                  "info"
                );
                break;
              default: // "Failed" or other unexpected Retval
                Swal.fire(
                  "Error!",
                  dataIN.Message ||
                    "Could not add item to wishlist. Unexpected response.",
                  "error"
                );
                console.warn("AddToWishList API - Unexpected Retval:", dataIN);
                break;
            }
          } else {
            // This case handles if dataIN is null, undefined, or doesn't have Retval
            Swal.fire(
              "Error!",
              "An unexpected error occurred while adding to wishlist. (No Retval)",
              "error"
            );
            console.error(
              "Error adding to wishlist: Invalid API response format",
              dataIN
            );
          }
        })
        .catch(function (error) {
          console.error("❌ API Error adding to wishlist:", error);
          Swal.fire(
            "Error!",
            "Server error occurred while adding to wishlist. Please try again.",
            "error"
          );
        });
    };

    $scope.setSort = function (sortValue) {
      if ($scope.selectedSort !== sortValue) {
        console.log("Setting sort to:", sortValue);
        $scope.selectedSort = sortValue;
        $scope.applySort();
      }
    };

    $scope.applySort = function () {
      if (
        !$scope.FilteredProductList ||
        $scope.FilteredProductList.length === 0
      ) {
        return;
      }
      console.log(
        "Applying sort:",
        $scope.selectedSort,
        `to ${$scope.FilteredProductList.length} products.`
      );
      const sortKey = $scope.selectedSort.startsWith("rating")
        ? "AverageRating"
        : "Price";
      const isDesc = $scope.selectedSort.endsWith("-desc");

      $scope.FilteredProductList.sort((a, b) => {
        let valA =
          (sortKey === "Price" ? parseFloat(a[sortKey]) : a[sortKey]) || 0;
        let valB =
          (sortKey === "Price" ? parseFloat(b[sortKey]) : b[sortKey]) || 0;
        if (isNaN(valA)) valA = 0; // Handle NaN for price after parseFloat
        if (isNaN(valB)) valB = 0;

        let comparison = 0;
        if (valA < valB) comparison = -1;
        if (valA > valB) comparison = 1;
        return isDesc ? comparison * -1 : comparison;
      });
      // No $applyAsync needed here typically, Angular's digest should pick it up.
    };

    function getUserDetailsFromStorage() {
      var userDetails = JSON.parse(sessionStorage.getItem("UserDetails"));
      return userDetails
        ? {
            ID: userDetails.ID,
            Name: userDetails.Name,
            Email: userDetails.Email,
            Phone: userDetails.Phone_Number, // Assuming your object uses Phone_Number
          }
        : null;
    }

    // Initialize empty quote form
    $scope.quote = {
      Name: "",
      Email: "",
      Phone: "",
      Location: "",
      Message: "",
    };

    // Submit quote function
    $scope.submitQuote = function () {
      const productId = getQueryStringParams()["ProductID"];
      const customerId = getUserDetailsFromStorage()?.ID; // ✅ FIXED: using correct function

      // Check login
      if (!customerId) {
        Swal.fire({
          title: "Please Login",
          text: "Sign in to submit a quote.",
          icon: "warning",
          confirmButtonText: "Go to Login",
        }).then((r) => {
          if (r.isConfirmed) window.location.href = "login.html";
        });
        return;
      }

      // Get user info again for consistency
      var userDetails = getUserDetailsFromStorage();
      if (userDetails) {
        // Pre-fill missing values only (don’t overwrite user input)
        $scope.quote.Name = $scope.quote.Name || userDetails.Name;
        $scope.quote.Email = $scope.quote.Email || userDetails.Email;
        $scope.quote.Phone = $scope.quote.Phone || userDetails.Phone;
      }

      // Check all fields
      if (
        !$scope.quote.Name ||
        !$scope.quote.Email ||
        !$scope.quote.Phone ||
        !$scope.quote.Location ||
        !$scope.quote.Message
      ) {
        Swal.fire("Missing Fields", "Please fill all details.", "warning");
        return;
      }

      // Prepare data to send
      const jData = {
        customerID: customerId,
        productID: parseInt(productId),
        Name: $scope.quote.Name,
        Email: $scope.quote.Email,
        Phone: $scope.quote.Phone,
        Location: $scope.quote.Location,
        Message: $scope.quote.Message,
      };

      // Submit API call
      ApiCall.PostApiCall("RequestQuote", "InsertQuote", jData)
        .then(function (dataIN) {
          if (dataIN.success) {
            Swal.fire("Submitted!", "Quote request submitted.", "success");

            // Reset form
            $scope.quote = {
              Name: "",
              Email: "",
              Phone: "",
              Location: "",
              Message: "",
            };

            // Hide modal
            const modalEl = document.getElementById("RequestForQuote");
            const modalInstance = bootstrap.Modal.getInstance(modalEl);
            if (modalInstance) modalInstance.hide();

            // If Angular digest is not triggered, use $scope.$apply()
            // $scope.$apply();
          } else {
            Swal.fire(
              "Error!",
              dataIN.message || "Could not submit quote.",
              "error"
            );
          }
        })
        .catch((error) => {
          console.error("Error submitting quote:", error);
          Swal.fire("Error!", "Server error.", "error");
        });
    };

    $scope.checkQuoteAccess = function () {
      const userDetails = JSON.parse(sessionStorage.getItem("UserDetails"));
      const customerId = userDetails?.ID;

      if (!customerId) {
        Swal.fire({
          title: "Please Login",
          text: "Sign in to request a quote.",
          icon: "warning",
          confirmButtonText: "Go to Login",
        }).then((r) => {
          if (r.isConfirmed) window.location.href = "login.html";
        });
      } else {
        // Pre-fill form for logged-in user
        $scope.quote = {
          Name: userDetails.Name || "",
          Email: userDetails.Email || "",
          Phone: userDetails.Phone || "",
          Location: "",
          Message: "",
        };
        const modalEl = document.getElementById("RequestForQuote");
        const modal = new bootstrap.Modal(modalEl);
        modal.show();
      }
    };

    $scope.FetchTooltips = function () {
      ApiCall.PostApiCall("Tooltip", "GetAllTooltips", {}) // No input
        .then(function (Response) {
          console.log("📦 Fetched Tooltips:", Response);

          var res = Response;

          if (res && res.Code === 200 && res.Retval === "Success") {
            var tooltips = res.Listindex || [];

            // Filter duplicates by TooltipID, keep first occurrence only
            var uniqueTooltips = [];
            var seenIds = {};

            tooltips.forEach(function (item) {
              if (!seenIds[item.TooltipID]) {
                seenIds[item.TooltipID] = true;
                uniqueTooltips.push(item);
              }
            });

            $scope.TooltipList = uniqueTooltips;
          } else {
            Swal.fire({
              icon: "info",
              title: "No Data",
              text: res.Message || "No tooltips found.",
            });
          }
        })
        .catch(function (error) {
          console.error("API Error:", error);
          Swal.fire({
            icon: "error",
            title: "Error",
            text: "Failed to fetch tooltips.",
          });
        });
    };

    $scope.FetchTooltips();

    //$scope.tooltipInit = function (isLast) {
    //    if (isLast) {
    //        setTimeout(function () {
    //            document.querySelectorAll('[data-bs-toggle="tooltip"]').forEach(function (el) {
    //                new bootstrap.Tooltip(el);
    //            });
    //        }, 0);
    //    }
    //};

    $scope.tooltipInit = function (isLast) {
      if (isLast) {
        setTimeout(() => {
          // Clear existing tooltips (prevent duplicates)
          document
            .querySelectorAll('[data-bs-toggle="tooltip"]')
            .forEach((el) => {
              const tooltip = bootstrap.Tooltip.getInstance(el);
              if (tooltip) tooltip.dispose(); // destroy existing
              new bootstrap.Tooltip(el); // re-init
            });
          console.log("Tooltips initialized.");
        }, 0);
      }
    };

    $scope.FetchCategoryAndSubCategory = function () {
      function getQueryParams() {
        var params = {};
        window.location.search
          .substring(1)
          .split("&")
          .forEach(function (pair) {
            var kv = pair.split("=");
            if (kv[0]) params[kv[0]] = decodeURIComponent(kv[1] || "");
          });
        return params;
      }

      var p = getQueryParams(),
        cat = parseInt(p.categoryId, 10),
        sub = parseInt(p.subCategoryId, 10);

      if (!cat || !sub) {
        return console.error("categoryId or subCategoryId missing in URL");
      }

      ApiCall.PostApiCall(
        "CategorySubcategory",
        "GetCategoryAndSubCategoryName",
        { categoryId: cat, subCategoryId: sub }
      )
        .then(function (response) {
          // Make sure you read the same place you checked:
          var dto = response.data || response;
          if (dto.Listindex && dto.Listindex.length) {
            // assign the fetched array directly
            $scope.CategorySubCategoryList = dto.Listindex;
          } else {
            console.log("No category or subcategory data found.");
          }
        })
        .catch(function (error) {
          console.error("Error fetching category and subcategory:", error);
        });
    };

    // ...existing code...
    $scope.copyPageUrl = function () {
      const url = window.location.href;
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(url).then(function () {
          // Show SweetAlert2 popup
          Swal.fire({
            icon: "success",
            title: "Link Copied!",
            // text: 'The page URL has been copied to your clipboard.',
            timer: 1200,
            showConfirmButton: false,
          });
        });
      } else {
        // Fallback for older browsers
        const tempInput = document.createElement("input");
        tempInput.value = url;
        document.body.appendChild(tempInput);
        tempInput.select();
        try {
          document.execCommand("copy");
          Swal.fire({
            icon: "success",
            title: "Link Copied!",
            // text: 'The page URL has been copied to your clipboard.',
            timer: 1200,
            showConfirmButton: false,
          });
        } catch (err) {
          Swal.fire({
            icon: "error",
            title: "Copy Failed",
            text: "Could not copy the link.",
            timer: 1200,
            showConfirmButton: false,
          });
        }
        document.body.removeChild(tempInput);
      }
    };
    // ...existing code...
  },
]);

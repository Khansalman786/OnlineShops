Brulon.controller("indexController", ["$scope", "ApiCall", "$http", "$sce", "$window", function ($scope, ApiCall, $http, $sce, $window) {

    $scope.trustHTML = function (html) {
        return $sce.trustAsHtml(html || '');
    };
    $scope.auth = {
        isLoggedIn: false,
        userDetails: null,
        profileUrl: ""
    };

    $scope.init = function () {
        $scope.ClinicalListindex = [];
        $scope.LaboratoryListindex = [];
        $scope.SelectSubCategoryByCategoryIDListindex = {};
        $scope.SelectSubCategoryByLaboratoryCategoryIDListindex = {};
        $scope.hoveredLaboratoryCategory = null;
        $scope.hoveredCategory = null;
     
        // Load initial auth state
        //$scope.checkAuthStatus();

        // Load data
        $scope.FetchCategory();
        //$scope.FetchCategoryForClinical();
        //$scope.FetchCategoryForLaboratory();
        $scope.FetchAllProductData();
   
    };

    $scope.FetchAllProductData = function () {
        ApiCall.PostApiCall("ProductDetails", "GetAllProduct").then(function (dataIN) {
            if (dataIN.Code === 201 && dataIN.ProductDetailsList) {
                $scope.AllProductList = dataIN.ProductDetailsList;
            } else {
                console.warn("No product data received.");
                $scope.AllProductList = [];
            }
        }).catch(function (error) {
            console.error("Error in FetchAllProductData:", error);
        });
    };
    $scope.viewProductDetails = function (categoryID, subCategoryID, productId, productType) {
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
    
    $scope.FetchCategory = function () {
        var jData = {}
        ApiCall.PostApiCall("Category", "SelectAllCategory", jData).then(function (dataIN) {
            $scope.Listindex = dataIN.Listindex;
        });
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
    

    // Fetch Laboratory Categories and Subcategories
 


   
   
}]);
Brulon.controller("HomePageController", ["$scope", "ApiCall", "$http", "$sce", function ($scope, ApiCall, $http, $sce) {

    // Inject $scope, ApiService, $sce (for trustHTML), $timeout (for slider init)
    HomePageController.$inject = ['$scope', 'ApiService', '$sce', '$timeout'];

    function HomePageController($scope, ApiService, $sce, $timeout) {
        $scope.homeData = {}; // Object to hold all fetched data
        $scope.loading = true;
        $scope.error = false;
        $scope.errorMessage = '';
        $scope.currentYear = new Date().getFullYear();

        // Function to trust HTML content from the API
        $scope.trustHTML = function (html) {
            return $sce.trustAsHtml(html || '');
        };

        // Function to initialize the controller
        $scope.init = function () {
            console.log("Initializing HomePageController...");
            $scope.loadHomePageData();
        };

        // Function to load data from the API
        $scope.loadHomePageData = function () {
            $scope.loading = true;
            $scope.error = false;

            ApiService.get('HomePage/GetData').then(function (data) {
                console.log("API Data Received:", data);
                if (data && data.Code === 200) { // Check for success code from your API DTO
                    $scope.homeData = data;

                    // IMPORTANT: Initialize sliders AFTER data is loaded and Angular has rendered the elements
                    // Use $timeout to ensure DOM is updated before initializing Slick
                    $timeout(function () {
                        // Let the slickDirective handle initialization now
                        console.log("Triggering slider initialization via broadcast");
                        $scope.$broadcast('init-slick');
                    }, 0); // 0ms timeout pushes execution to end of digest cycle

                } else {
                    // Handle cases where API returns success status but custom code indicates an issue (e.g., 404 DTO code)
                    $scope.error = true;
                    $scope.errorMessage = data.Message || 'Failed to load data.';
                    console.error("API returned success status but non-success code:", data);
                }
                $scope.loading = false;
            }).catch(function (errorInfo) {
                // Handle API call failure (network error, 500 status etc.)
                console.error("API call failed:", errorInfo);
                $scope.error = true;
                $scope.errorMessage = errorInfo.message || 'Could not connect to the server.';
                $scope.loading = false;
            });
        };

        // Call init function when controller loads
        $scope.init();
    }
}]);
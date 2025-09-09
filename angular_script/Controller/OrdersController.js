Brulon.controller("OrdersController", function ($scope, $http) {
    const params = new URLSearchParams(window.location.search);
    const orderId = params.get("orderId");

    $scope.orderDetails = [];
    $scope.shippingChecked = true; // shipping checkbox default

    if (orderId) {
        const data = { orderID: orderId };

        $http.post("http://localhost:44336/ManageOrders/GetOrdersByOrderID", data)
            .then(function (response) {
                $scope.orderDetails = response.data.Listindex;
            })
            .catch(function (error) {
                console.error("Error fetching order details:", error);
            });
    }

    $scope.getSubTotal = function () {
        let total = 0;
        angular.forEach($scope.orderDetails, function (item) {
            total += parseFloat(item.SubTotal || 0);
        });
        return total.toFixed(2);
    };

    $scope.getTotal = function () {
        const subtotal = parseFloat($scope.getSubTotal());
        const shipping = $scope.shippingChecked ? 20.00 : 0.00;
        return (subtotal + shipping).toFixed(2);
    };
});



//Brulon.controller("OrdersController", function ($scope, $http) {
//    const params = new URLSearchParams(window.location.search);
//    const orderId = params.get("orderId");

//    $scope.orderDetails = [];
//    $scope.shippingChecked = true; // shipping checkbox default

//    if (orderId) {
//        const data = { orderID: orderId };

//        $http.post("http://localhost:44336/ManageOrders/GetOrdersByOrderID", data)
//            .then(function (response) {
//                $scope.orderDetails = response.data.Listindex;
//            })
//            .catch(function (error) {
//                console.error("Error fetching order details:", error);
//            });
//    }

//    $scope.getSubTotal = function () {
//        let total = 0;
//        angular.forEach($scope.orderDetails, function (item) {
//            total += parseFloat(item.SubTotal || 0);
//        });
//        return total.toFixed(2);
//    };

//    $scope.getTotal = function () {
//        const subtotal = parseFloat($scope.getSubTotal());
//        const shipping = $scope.shippingChecked ? 20.00 : 0.00;
//        return (subtotal + shipping).toFixed(2);
//    };
//});
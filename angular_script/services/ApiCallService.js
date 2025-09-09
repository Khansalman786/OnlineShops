
Brulon.service('ApiCall', ['$http', function ($http) {
    var result;
    var retResult;
    var data;

    this.PostApiCall = function (controller, method, jData) {
        //return $http.post('https://brulon-api.designaccentindia.com/' + controller + '/' + method, jData)
        return $http.post('https://brulon-api.designaccentindia.com/' + controller + '/' + method, jData)
            .then(function (response) {

                return response.data;
            })
            .catch(function (error) {
                console.error("API Error:", error);
                throw error;
            });
    };


}]);


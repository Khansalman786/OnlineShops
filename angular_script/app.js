
'use strict';
var Brulon = angular.module('Brulon', []);


Brulon.controller('rootController', ['$scope', '$state', '$stateParams', '$rootScope', '$document', '$timeout',
    function ($scope, $state, $stateParams, $rootScope, $document, $timeout) {


        // Run functions when the page loads
        persistUserId();
        updateLinksWithUserId();
        $rootScope.loader = true;

        $rootScope.Pathurl = "https://brulon-api.designaccentindia.comContent/";

        //  $rootScope.Pathurl = "https://eps-expo-api.Brulon.in/Content/";
        // Ensure UserId is always present in the URL
        function getUserIdFromStorage() {
            var userDetails = JSON.parse(sessionStorage.getItem("UserDetails"));
            return userDetails ? userDetails.ID : null;
        }

        function persistUserId() {
            var params = new URLSearchParams(window.location.search);
            var userId = params.get("UserId") || getUserIdFromStorage();

            if (userId) {
                params.set("UserId", userId);
                window.history.replaceState({}, "", `${window.location.pathname}?${params.toString()}`);
            }
        }

        function updateLinksWithUserId() {
            var params = new URLSearchParams(window.location.search);
            var userId = params.get("UserId");

            if (userId) {
                document.querySelectorAll("a").forEach(function (link) {
                    if (link.href && link.href.startsWith(window.location.origin)) {
                        var linkURL = new URL(link.href);
                        linkURL.searchParams.set("UserId", userId);
                        link.href = linkURL.toString();
                    }
                });
            }
        }



        $rootScope.$on("$viewContentLoaded", function () {
            updateLinksWithUserId();
            //var includeForScrollTop = ['parcos.indexBody', 'parcos.brand', 'parcos.fragranceDetalis', 'parcos.typeDetalis'];
            var includeForScrollTop = ['', '', '', ''];

            var curretnState = $state.current.name;
            if (includeForScrollTop.indexOf(curretnState) !== -1) { // if exsists
                $timeout(function () {
                    // $document.scrollTopAnimated(0);
                    jQuery("html,body").animate({
                        scrollTop: 0
                    }, 1000);
                },
                    300);
            }
        });
    }
]);


Brulon.filter('html', ['$sce', function ($sce) {
    return function (text) {
        return $sce.trustAsHtml(text);
    };
}])


Brulon.directive('fileModel', ['$parse', function ($parse) {
    return {
        restrict: 'A',
        link: function (scope, element, attrs) {
            var model = $parse(attrs.fileModel);
            var modelSetter = model.assign;

            element.bind('change', function () {
                scope.$apply(function () {
                    modelSetter(scope, element[0].files[0]);
                });
            });
        }
    };
}]);
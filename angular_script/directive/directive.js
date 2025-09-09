Brulon.filter('myDateFormat', function myDateFormat($filter) {
    return function (text) {

        var tempdate = new Date(text.replace(/-/g, "/"));
        return $filter('date')(tempdate, "yyyy-MM-dd");
    }
});

Brulon.filter('unique', function () {
    return function (collection, keyname) {
        var output = [],
            keys = [];
        angular.forEach(collection, function (item) {
            var key = item[keyname];
            if (keys.indexOf(key) === -1) {
                keys.push(key);
                output.push(item);
            }
        });
        return output;
    };
});

/* Directive */
Brulon.directive('excelExport',
    function () {
        return {
            restrict: 'A',
            scope: {
                fileName: "@",
                data: "&exportData"
            },
            replace: true,
            //template: '<button class="btn btn-primary btn-ef btn-ef-3 btn-ef-3c mb-10" ng-click="download()">Export to Excel <i class="fa fa-download"></i></button>',
            template: ' <a href="#" class="btn btn-info btn-round" ng-click="download()">Export to Excel</a>',
            link: function (scope, element) {

                scope.download = function () {
                    var XLSX = require('xlsx');




                    function randomOTP() {
                        var a = Math.floor(100000 + Math.random() * 900000);
                        a = String(a);
                        a = a.substring(0, 4);
                        alert("OTP :" + a);

                    }

                    function datenum(v, date1904) {
                        if (date1904) v += 1462;
                        var epoch = Date.parse(v);
                        return (epoch - new Date(Date.UTC(1899, 11, 30))) / (24 * 60 * 60 * 1000);
                    };

                    function getSheet(data, opts) {
                        var ws = {};
                        var range = { s: { c: 10000000, r: 10000000 }, e: { c: 0, r: 0 } };
                        for (var R = 0; R != data.length; ++R) {
                            for (var C = 0; C != data[R].length; ++C) {
                                if (range.s.r > R) range.s.r = R;
                                if (range.s.c > C) range.s.c = C;
                                if (range.e.r < R) range.e.r = R;
                                if (range.e.c < C) range.e.c = C;
                                var cell = { v: data[R][C] };
                                if (cell.v == null) continue;
                                var cell_ref = XLSX.utils.encode_cell({ c: C, r: R });

                                if (typeof cell.v === 'number') cell.t = 'n';
                                else if (typeof cell.v === 'boolean') cell.t = 'b';
                                else if (cell.v instanceof Date) {
                                    cell.t = 'n'; cell.z = XLSX.SSF._table[14];
                                    cell.v = datenum(cell.v);
                                }
                                else cell.t = 's';

                                ws[cell_ref] = cell;
                            }
                        }
                        if (range.s.c < 10000000) ws['!ref'] = XLSX.utils.encode_range(range);
                        return ws;
                    };

                    function Workbook() {
                        if (!(this instanceof Workbook)) return new Workbook();
                        this.SheetNames = [];
                        this.Sheets = {};
                    }

                    var wb = new Workbook(), ws = getSheet(scope.data());
                    /* add worksheet to workbook */
                    wb.SheetNames.push(scope.fileName);
                    wb.Sheets[scope.fileName] = ws;
                    var wbout = XLSX.write(wb, { bookType: 'xlsx', bookSST: true, type: 'binary' });

                    function s2ab(s) {
                        var buf = new ArrayBuffer(s.length);
                        var view = new Uint8Array(buf);
                        for (var i = 0; i != s.length; ++i) view[i] = s.charCodeAt(i) & 0xFF;
                        return buf;
                    }

                    saveAs(new Blob([s2ab(wbout)], { type: "application/octet-stream" }), scope.fileName + '.xlsx');

                };

            }
        };
    }
);

// Inside angular_script/directive/directive.js (or similar)

Brulon.directive('imageZoom', function () {
    return {
        restrict: 'A', // Apply as an attribute
        scope: {
            // Use '&' for expressions/functions, '=' for two-way binding
            zoomScale: '=', // Bind to controller's zoomScale variable
            isZoomed: '='   // Bind to controller's isZoomed variable
            // Optional: Add '&' binding for a click handler if needed directly in directive
            // onZoomToggle: '&'
        },
        link: function (scope, element, attrs) {
            // Get the raw DOM element for the container DIV
            const containerElement = element[0];
            // Find the image element INSIDE this container using querySelector
            const imgElement = containerElement.querySelector('img');

            if (!imgElement) {
                console.error("ImageZoom Directive: Could not find child <img> element within", containerElement);
                return; // Stop if no image found
            }

            // Wrap the raw imgElement with angular.element for jqLite methods like .css()
            const img = angular.element(imgElement);

            // Function to apply styles based on scope variables
            function applyZoomStyles(scale, zoomed) {
                if (!img) return; // Safety check

                // Check if scale is a valid number, default to 1 if not
                const effectiveScale = (typeof scale === 'number' && !isNaN(scale)) ? scale : 1;

                img.css({
                    'transform': `scale(${effectiveScale})`,
                    'cursor': zoomed ? 'zoom-out' : 'zoom-in', // Change cursor based on state
                    'transition': 'transform 0.2s ease-out', // Add smooth transition
                    'transform-origin': 'center center' // Default origin when not zoomed or moving
                });

                // Ensure container clips the zoomed image
                element.css('overflow', 'hidden');
            }

            // Watch the scope variables passed from the controller
            scope.$watchGroup(['zoomScale', 'isZoomed'], function (newValues) {
                const [scale, isZoomed] = newValues;
                console.log("Zoom Directive Watch:", { scale, isZoomed });
                applyZoomStyles(scale, isZoomed);

                // Reset origin when zooming out
                if (!isZoomed && img) {
                    img.css('transform-origin', 'center center');
                }
            });

            // Mouse move handler on the CONTAINER element
            const handleMouseMove = function (e) {
                // Only adjust origin if currently zoomed
                if (!scope.isZoomed || !img) return;

                // No preventDefault needed here unless it interferes with other actions

                const rect = containerElement.getBoundingClientRect();
                // Calculate mouse position relative to the container element
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;

                // Set the transform origin based on mouse position within the container
                img.css('transform-origin', `${x}px ${y}px`);
            };

            // Mouse leave handler on the CONTAINER element
            const handleMouseLeave = function () {
                // Optionally reset origin to center when mouse leaves,
                // or keep the last origin if preferred when zoomed.
                // Resetting might feel more natural if zoom toggles on click.
                if (scope.isZoomed && img) {
                    //img.css('transform-origin', 'center center');
                }
            };

            // Attach event listeners to the container element (the element with the directive)
            element.on('mousemove', handleMouseMove);
            element.on('mouseleave', handleMouseLeave);

            // --- Initial Apply ---
            // Apply initial styles based on the initial scope values
            applyZoomStyles(scope.zoomScale, scope.isZoomed);


            // --- Cleanup ---
            // Remove event listeners when the directive's scope is destroyed
            scope.$on('$destroy', function () {
                console.log("Zoom directive: Cleaning up listeners.");
                element.off('mousemove', handleMouseMove);
                element.off('mouseleave', handleMouseLeave);
            });
        }
    };
});
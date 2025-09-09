Brulon.controller("ProfileController", ["$scope", "ApiCall", "$http", "$sce", "$window", function ($scope, ApiCall, $http, $sce, $window) {
    $scope.trustHTML = function (html) {
        return $sce.trustAsHtml(html || '');
    };

    $scope.auth = {
        isLoggedIn: false,
        userDetails: null,
        profileUrl: ""
    };

    $scope.init = function () {
        console.log("Initializing TableBookingController...");
        $scope.txt = "hii";
        $scope.ListData = {};
        $scope.countriesList = [];
        $scope.emailenterend = sessionStorage.getItem("Email") || "";
        $scope.isLoggedin = sessionStorage.getItem('isLoggedin');
        var userDetails = JSON.parse(sessionStorage.getItem("UserDetails"));
        $scope.countryid = userDetails.Country;
        $scope.FetchProfileData();
        $scope.CountryName();
        $scope.CountryNames();
        $scope.StateName();
        $scope.StateNames();
        $scope.CityName();
        $scope.CityNames();
        $scope.Addressess();
        $scope.getCustomerOrders();
    };

    $scope.FetchProfileData = function () {
        let storedData = sessionStorage.getItem('UserDetails');
        if (storedData) {
            $scope.ListData = JSON.parse(storedData);
            console.log($scope.ListData.Gender);
        } else {
            $scope.ListData = {};
        }
    };

    // Add logout function
    //$scope.logout = function () {
    //    sessionStorage.removeItem('isLoggedin');
    //    sessionStorage.removeItem('UserDetails');
    //    sessionStorage.removeItem('Email');
    //    $scope.isLoggedin = false;
    //    window.location.href = '/login.html'; // Redirect to login page
    //};


    $scope.CountryNames = function () {

        var jData =
        {
        }
        ApiCall.PostApiCall("CountryStateCity", "SelectAllCountry", jData).then(function (dataIN) {
            $scope.ListOFCountrys = dataIN.CountryStateCityList;


        });
    };


    //$scope.StateNames = function () {
    //    var jData = { CountryID: $scope.txtcountry };
    //    console.log("Fetching states for CountryID:", jData);

    //    ApiCall.PostApiCall("CountryStateCity", "SelectAllStateAccordingToCountry", jData)
    //        .then(function (dataIN) {

    //            $scope.ListOFStates = dataIN.CountryStateCityList;
    //        });
    //};
   

    //$scope.CityNames = function () {

    //    var jData =
    //    {
    //        StateID: $scope.txtState
    //    }
    //    ApiCall.PostApiCall("CountryStateCity", "SelectAllCityAccordingToState", jData).then(function (dataIN) {
    //        $scope.ListOFCitys = dataIN.CountryStateCityList;

    //    });
    //};
   

    $scope.Addressess = function () {
        var urlParams = new URLSearchParams(window.location.search);
        var userDetailsID = JSON.parse(sessionStorage.getItem("UserDetails"));
        var ID = urlParams.get("UserId") || userDetailsID.ID;

        if (!ID) {
            console.error("ID not found in query string or local storage.");
            return;
        }

        var jData = { ID: parseInt(ID) };
        console.log("Fetching addresses for ID:", jData);

       

        ApiCall.PostApiCall("CustomerAuthentication", "SelectAddressById", jData)
            .then(function (dataIN) {
                if (dataIN.Code === 0 && dataIN.Listindex.length > 0) {
                    $scope.addressesList = dataIN.Listindex.map(function (item) {
                        return {
                            address_ID: item.address_ID,
                            Address: item.Address,
                            AddressFor: item.AddressFor,
                            Phone_Number: item.Phone_Number,
                            City: item.City,
                            State: item.State,
                            postal_code: item.postal_code,
                            Country: item.Country,
                            isDefault: item.isDefault
                        };
                    });

                    // Store country IDs and state IDs for all addresses
                    $scope.countryIds = [...new Set(dataIN.Listindex.map(item => item.Country))]; // Unique Country IDs
                    $scope.stateIds = [...new Set(dataIN.Listindex.map(item => item.State))]; // Unique State IDs

                    console.log("Country IDs:", $scope.countryIds, "State IDs:", $scope.stateIds);

                    // Call StateName and CityName after data is set
                    $scope.$applyAsync(() => {
                        $scope.StateName();
                        $scope.CityName();
                    });

                } else {
                    $scope.addressesList = [];
                }
            })
            .catch(function (error) {
                console.error("Error fetching addresses:", error);
                $scope.addressesList = [];
            });
    };
    $scope.CountryName = function () {

        var jData =
        {
        }
        ApiCall.PostApiCall("CountryStateCity", "SelectAllCountry", jData).then(function (dataIN) {
            $scope.ListOFCountry = dataIN.CountryStateCityList;



        });
    };
    //$scope.StateName = function () {
    //    var userDetails = sessionStorage.getItem('UserDetails');

    //    if (userDetails) {
    //        userDetails = JSON.parse(userDetails); // Parse the string to JSON
    //        console.log($scope.countryid);
    //        var jData = { CountryID: $scope.countryid }; // Correctly access CountryID
    //        console.log("Fetching states for CountryID:", jData);

    //        ApiCall.PostApiCall("CountryStateCity", "SelectAllStateAccordingToCountry", jData)
    //            .then(function (dataIN) {
    //                $scope.ListOFState = dataIN.CountryStateCityList || []; // Ensure it's an array
    //            })
    //            .catch(function (error) {
    //                console.error("Error fetching states:", error);
    //                $scope.ListOFState = [];
    //            });
    //    } else {
    //        console.error("UserDetails not found in sessionStorage");
    //    }
    //};

    $scope.StateName = function () {
        if ($scope.countryIds && $scope.countryIds.length > 0) {
            $scope.ListOFState = [];
            $scope.countryIds.forEach(countryId => {
                var jData = { CountryID: countryId };
                console.log("Fetching states for CountryID:", jData);

                ApiCall.PostApiCall("CountryStateCity", "SelectAllStateAccordingToCountry", jData)
                    .then(function (dataIN) {
                        $scope.ListOFState = [...$scope.ListOFState, ...dataIN.CountryStateCityList || []];
                    })
                    .catch(function (error) {
                        console.error("Error fetching states:", error);
                    });
            });
        } else {
            console.error("Country IDs are not set");
        }
    };


    //$scope.CityName = function () {
    //    var userDetails = JSON.parse( sessionStorage.getItem('UserDetails'));
    //    var jData =
    //    {
    //        StateID: $scope.stateid
    //    }
    //    ApiCall.PostApiCall("CountryStateCity", "SelectAllCityAccordingToState", jData).then(function (dataIN) {
    //        $scope.ListOFCity = dataIN.CountryStateCityList;

    //    });
    //};
    $scope.CityName = function () {
        if ($scope.stateIds && $scope.stateIds.length > 0) {
            $scope.ListOFCity = [];
            $scope.stateIds.forEach(stateId => {
                var jData = { StateID: stateId };
                console.log("Fetching cities for StateID:", jData);

                ApiCall.PostApiCall("CountryStateCity", "SelectAllCityAccordingToState", jData)
                    .then(function (dataIN) {
                        $scope.ListOFCity = [...$scope.ListOFCity, ...dataIN.CountryStateCityList || []];
                    })
                    .catch(function (error) {
                        console.error("Error fetching cities:", error);
                    });
            });
        } else {
            console.error("State IDs are not set");
        }
    };

    // Fetch Addresses

    $scope.updateFile = function () {
        const fileInput = document.getElementById('serviceIconedit');
        const file = fileInput.files[0];

        if (file) {
            const reader = new FileReader();
            reader.onload = function (e) {
                $scope.$apply(function () {
                    try {
                        // Extract Base64 string (remove metadata part)
                        const base64String = e.target.result.split(',')[1].trim();

                        // Assign Base64 string to both variables
                        $scope.fileBase64edit = base64String;
                        $scope.UploadedImage = base64String;

                        // Debugging logs
                        console.log("✅ Base64 String (First 50 chars): ", base64String.substring(0, 50));
                    } catch (err) {
                        console.error("❌ Error processing file:", err);
                        swal.fire("Error", "An error occurred while processing the file", "error");
                    }
                });
            };

            reader.onerror = function (error) {
                console.error("❌ Error reading file:", error);
                swal.fire("Error", "An error occurred while reading the file", "error");
            };

            reader.readAsDataURL(file);
        } else {
            swal.fire("Error", "No file selected", "error");
        }
    };





 
    $scope.UpdateProfile = function () {
        var userDetails = JSON.parse(sessionStorage.getItem("UserDetails"));

        if (!userDetails) {
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: 'User details not found in session storage.',
                confirmButtonText: 'OK',
                customClass: { confirmButton: 'tp-btn' },
                buttonsStyling: false
            });
            return;
        }

        var updatedFields = {
            Name: document.getElementById("updateName").value.trim(),
            Email: document.getElementById("updateEmail").value.trim(),
            Phone_Number: document.getElementById("updatePhone_Number").value.trim(),
            Gender: document.getElementById("updateGender").value.trim(),
            Facebook_Link: document.getElementById("updateFacebook_Link").value.trim(),
            Twitter_Link: document.getElementById("updateTwitter_Link").value.trim(),
            Bio: document.getElementById("updateBio").value.trim(),
        };
        $scope.selectedImage = "http://localhost:44336/Content/Images/Profile_Images/" + userDetails.Profile_Image;
        console.log($scope.selectedImage);
         $scope.Profile_Image= $scope.UploadedImage ? $scope.UploadedImage : null
    
        // Merge updated fields with existing userDetails
        Object.assign(userDetails, updatedFields);

        var jData = {
            ID: userDetails.ID,
            Name: userDetails.Name,
            Email: userDetails.Email,
            Phone_Number: userDetails.Phone_Number,
            Gender: userDetails.Gender,
            FacebookLink: userDetails.Facebook_Link,
            TwitterLink: userDetails.Twitter_Link,
            Bio: userDetails.Bio,
            Profile_Image: $scope.Profile_Image
        };

        ApiCall.PostApiCall("CustomerAuthentication", "UpdateRegisteredUser", jData)
            .then(function (response) {
                if (response && response.Retval === "Updated" && response.Listindex && response.Listindex.length > 0) {
                    Swal.fire({
                        icon: 'success',
                        title: 'Updated successfully',
                        text: 'Info has been saved!',
                        confirmButtonText: 'OK',
                        customClass: { confirmButton: 'tp-btn' },
                        buttonsStyling: false
                    }).then((result) => {
                        if (result.isConfirmed) {
                            window.location.reload(true); // Force reload from server
                        }
                    });

                    $("#editProfileModal").modal("hide");
                    // Get only Profile_Image from API response
                    var updatedProfileImage = response.Listindex[0].Profile_Image;

                    // Update only the Profile_Image field in session storage
                    userDetails.Profile_Image = updatedProfileImage;
                    sessionStorage.setItem("UserDetails", JSON.stringify(userDetails));
                    
                } else {
                    Swal.fire({
                        icon: 'error',
                        title: 'Error occurred',
                        text: 'Update failed.',
                        confirmButtonText: 'OK',
                        customClass: { confirmButton: 'tp-btn' },
                        buttonsStyling: false
                    });
                }
            })
            .catch(function (error) {
                console.error("API Error:", error);
                Swal.fire({
                    icon: 'error',
                    title: 'API Error',
                    text: 'An error occurred while processing your request.',
                    confirmButtonText: 'OK',
                    customClass: { confirmButton: 'tp-btn' },
                    buttonsStyling: false
                });
            });
    };


    //$scope.editAddress = function (address) {
    //    $scope.selectedAddress = angular.copy(address); // Create a copy to avoid direct modification
    //};
   $scope.ListOFCountrys = [];
$scope.ListOFStates = [];
$scope.ListOFCitys = [];
$scope.selectedAddress = null;

// Function to load all countries (call this once during initialization)
//$scope.loadCountries = function() {
//    ApiCall.PostApiCall("CountryStateCity", "SelectAllCountry", {})
//        .then(function(response) {
//            $scope.ListOFCountrys = response.CountryStateCityList || [];
//        });
//};

// Edit Address Function (called when clicking edit button)
$scope.editAddress = function(address) {
    // Create a deep copy of the address
    $scope.selectedAddress = angular.copy(address);
    
    // Convert IDs to numbers (critical for ng-options matching)
    $scope.selectedAddress.Country = +address.Country;
    $scope.selectedAddress.State = +address.State;
    $scope.selectedAddress.City = +address.City;
    console.log($scope.selectedAddress.Country);
    console.log($scope.selectedAddress.State);
    console.log($scope.selectedAddress.City);

    // Load states for the selected country
    $scope.loadStates($scope.selectedAddress.Country).then(function() {
        // Load cities for the selected state
        return $scope.loadCities($scope.selectedAddress.State);
    }).then(function() {
        // Open modal after data is loaded
        //$('#editAddressModal').modal('show');
    });
};

// Country Change Handler
$scope.onCountryChange = function() {
    $scope.selectedAddress.State = null;
    $scope.selectedAddress.City = null;
    $scope.ListOFCitys = [];
    
    if ($scope.selectedAddress.Country) {
        $scope.loadStates($scope.selectedAddress.Country);
    } else {
        $scope.ListOFStates = [];
    }
};

// State Change Handler
$scope.onStateChange = function() {
    $scope.selectedAddress.City = null;
    
    if ($scope.selectedAddress.State) {
        $scope.loadCities($scope.selectedAddress.State);
    } else {
        $scope.ListOFCitys = [];
    }
};

// Helper function to load states
//$scope.loadStates=function(countryId) {
// return  ApiCall.PostApiCall("CountryStateCity", "SelectAllStateAccordingToCountry", {
//        CountryID: countryId
//    }).then(function(response) {
//        $scope.ListOFStates = response.CountryStateCityList || [];
//    });
    //}
    $scope.loadStates = function (countryId) {
        return ApiCall.PostApiCall("CountryStateCity", "SelectAllStateAccordingToCountry", {
            CountryID: countryId
        }).then(function (response) {
            $scope.ListOFStates = (response.CountryStateCityList || []).map(function (state) {
                return {
                    StateID: parseInt(state.StateID), // Ensure number type
                    StateName: state.StateName
                };
            });
        });
    };

// Helper function to load cities
$scope.loadCities=function(stateId) {
    //return ApiCall.PostApiCall("CountryStateCity", "SelectAllCityAccordingToState", {
    //    StateID: stateId
    //}).then(function(response) {
    //    $scope.ListOFCitys = response.CountryStateCityList || [];
    //});
    return ApiCall.PostApiCall("CountryStateCity", "SelectAllCityAccordingToState", {
        StateID: stateId
    }).then(function (response) {
        $scope.ListOFCitys = response.CountryStateCityList || [];

        // Convert CityID to number if needed
        $scope.ListOFCitys = $scope.ListOFCitys.map(function (city) {
            return {
                CityID: parseInt(city.CityID),
                CityName: city.CityName
            };
        });
    }).catch(function (error) {
        console.error('Error loading cities:', error);
        $scope.ListOFCitys = [];
    });
}
    $scope.StateNames = function () {
        if (!$scope.selectedAddress || !$scope.selectedAddress.Country) return;

        var jData = { CountryID: $scope.selectedAddress.Country };
        ApiCall.PostApiCall("CountryStateCity", "SelectAllStateAccordingToCountry", jData)
            .then(function (dataIN) {
                $scope.ListOFStates = dataIN.CountryStateCityList;
                // Reset state and city when country changes
                $scope.selectedAddress.State = null;
                $scope.selectedAddress.City = null;
                $scope.ListOFCitys = [];
            })
            .catch(function (error) {
                console.error("Error loading states:", error);
            });
    };

     $scope.CityNames = function () {
     if (!$scope.selectedAddress || !$scope.selectedAddress.State) return;

     var jData = { StateID: $scope.selectedAddress.State };
     ApiCall.PostApiCall("CountryStateCity", "SelectAllCityAccordingToState", jData)
         .then(function (dataIN) {
             $scope.ListOFCitys = dataIN.CountryStateCityList;
             // Reset city when state changes
             $scope.selectedAddress.City = null;
         })
         .catch(function (error) {
             console.error("Error loading cities:", error);
         });
 };
    // Function to update the address
    $scope.updateAddress = function () {
        if (!$scope.selectedAddress || !$scope.selectedAddress.address_ID) {
            console.error("Invalid address data for update.");
            return;
        }
        var userDetails = JSON.parse(sessionStorage.getItem("UserDetails"));
        var updatedData = {
            ID: userDetails.ID,
            Address_Line1_Home: document.getElementById("txtAddressLine").value.trim(),
            City_Home: parseInt($scope.selectedAddress.City) || 0,
            Postal_Code_Home: document.getElementById("txtPostalCode").value.trim(),
            Country_Home: parseInt($scope.selectedAddress.Country) || 0,
            State_Home: parseInt($scope.selectedAddress.State) || 0,
            Phone_Number: document.getElementById("txtPhoneNumber").value.trim(),
            AddressFor: $scope.selectedAddress.AddressFor
        };
      
        console.log(updatedData);
        ApiCall.PostApiCall("CustomerAuthentication", "UpdateAddress", updatedData)
            .then(function (response) {
                if (response.Code === 0 && response.Retval === "Updated") {
                    Swal.fire({
                        icon: "success",
                        title: "Updated Successfully!",
                        text: "Information saved!! " ,
                        confirmButtonText: 'OK',
                        customClass: { confirmButton: 'tp-btn' }
                    })
                    $scope.Addressess(); // Refresh list
                    $("#editAddressModal").modal("hide"); // Hide modal after update
                } else {
                    alert("Failed to update address. Please try again.");
                }
            })
            .catch(function (error) {
                console.error("Error updating address:", error);
                alert("An error occurred while updating.");
            });
    };  

    // Function to update the address
    $scope.InsertAddress = function () {
        if (!$scope.selectedAddress.Country && !$scope.selectedAddress.State) {
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: 'All fields are required',
                confirmButtonText: 'OK',
                customClass: { confirmButton: 'tp-btn' },
                buttonsStyling: false
            });
            return;
        }
        var userDetails = JSON.parse(sessionStorage.getItem("UserDetails"));
        var updatedData = {
            ID: userDetails.ID,
            Address_Line1_Home: document.getElementById("txtAddressLineAdd").value.trim(),
            City: parseInt($scope.selectedAddress.City) || 0,
            Postal_Code: document.getElementById("txtPostalCodeAdd").value.trim(),
            Country: parseInt($scope.selectedAddress.Country) || 0,
            State: parseInt($scope.selectedAddress.State) || 0,
            Phone_Number: document.getElementById("txtPhoneNumberAdd").value.trim(),
            AddressFor: document.getElementById("AddressForAdd").value.trim()
        };
        if (!updatedData.Address_Line1_Home  || !updatedData.Postal_Code || !$scope.selectedAddress.Country || !$scope.selectedAddress.State || !updatedData.Phone_Number || !updatedData.AddressFor) {
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: 'All fields are required',
                confirmButtonText: 'OK',
                customClass: { confirmButton: 'tp-btn' },
                buttonsStyling: false
            });
            return;
        }
        console.log(updatedData);
        ApiCall.PostApiCall("CustomerAuthentication", "InsertAddressOfCustomer", updatedData)
            .then(function (response) {
                if (response.Code === 0 && response.Retval === "Inserted") {
                    Swal.fire({
                        icon: "success",
                        title: "Inserted Successfully!",
                        text: "Information saved!! ",
                        confirmButtonText: 'OK',
                        customClass: { confirmButton: 'tp-btn' }
                    })
                    $scope.Addressess(); // Refresh list
                    $("#AddAddressModal").modal("hide"); // Hide modal after update
                } else if (response.Retval === "MaxAddressReached") {
                    Swal.fire({
                        icon: "warning",
                        title: "You can add only 3 address",
                        text: "You can add only 3 address!! ",
                        confirmButtonText: 'OK',
                        customClass: { confirmButton: 'tp-btn' }
                    })
                    $scope.Addressess(); // Refresh list
                    $("#AddAddressModal").modal("hide"); // Hide modal after update
                } else if (response.Retval === "DuplicateAddressFor") {
                    Swal.fire({
                        icon: "warning",
                        title: "You can not add same Address For",
                        text: "Please enter different address for!! ",
                        confirmButtonText: 'OK',
                        customClass: { confirmButton: 'tp-btn' }
                    })
                    $scope.Addressess(); // Refresh list
                    $("#AddAddressModal").modal("hide"); // Hide modal after update
                }



                else {
                    alert("Failed to update address. Please try again.");
                }
            })
            .catch(function (error) {
                console.error("Error updating address:", error);
                alert("An error occurred while updating.");
            });
    };  

    $scope.DeleteAddress = function (address) {
        Swal.fire({
            title: "Are you sure?",
            text: "You won't be able to revert this!",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#3085d6",
            cancelButtonColor: "#d33",
            confirmButtonText: "Yes, delete it!"
        }).then((result) => {
            if (result.isConfirmed) {
                var userDetails = JSON.parse(sessionStorage.getItem("UserDetails"));
                $scope.selectedAddress = JSON.parse(JSON.stringify(address));

                var updatedData = {
                    ID: userDetails.ID,
                    AddressFor: $scope.selectedAddress.AddressFor
                };

                console.log(updatedData);

                ApiCall.PostApiCall("CustomerAuthentication", "DeleteAddress", updatedData)
                    .then(function (response) {
                        if (response.Code === 0 && response.Retval === "Deleted") {
                            Swal.fire({
                                icon: "success",
                                title: "Deleted Successfully!",
                                text: "Address has been removed.",
                                confirmButtonText: "OK",
                                customClass: { confirmButton: "tp-btn" }
                            });
                            $scope.Addressess();
                        } else {
                            Swal.fire({
                                icon: "error",
                                title: "Error!",
                                text: "Failed to delete address. Please try again.",
                                confirmButtonText: "OK"
                            });
                        }
                    })
                    .catch(function (error) {
                        console.error("Error deleting address:", error);
                        Swal.fire({
                            icon: "error",
                            title: "Error!",
                            text: "An error occurred while deleting.",
                            confirmButtonText: "OK"
                        });
                    });
            }
        });
    };

    // Function to get User ID from sessionStorage VIKAS
    // Function to get User ID from sessionStorage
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
    $scope.getCustomerOrders = function () {
        const customerId = new URLSearchParams(window.location.search).get("UserId") || getUserIdFromStorage();

        if (!customerId) {
            console.error("❌ Customer ID not found.");
            return;
        }

        const updatedData = {
            customerId: customerId
        };

        ApiCall.PostApiCall("ManageOrders", "GetOrdersByCustomerID", updatedData)
            .then(function (response) {
                console.log("✅ Orders fetched:", response.Listindex);


                $scope.orders = response.Listindex;


                $scope.uniqueOrders = [...new Set($scope.orders.map(order => order.Order_ID))];
            })
            .catch(function (error) {
                console.error("❌ Error fetching orders:", error);
            });
    };

    $scope.openOrderModal = function (orderId) {
        console.log("Opening modal for order ID:", orderId); // Debug log

        $scope.selectedOrderId = orderId;
        $scope.filteredOrderDetails = $scope.orders.filter(o => o.Order_ID === orderId);

        if ($scope.filteredOrderDetails.length > 0) {
            var order = $scope.filteredOrderDetails[0];
            $scope.selectedCustomer = {
                Customer_Name: order.Customer_Name,
                Customer_Email: order.Customer_Email,
                Customer_Phone: order.Customer_Phone,
                BillingName: order.BillingName,
                BillingEmail: order.BillingEmail,
                BillingMobile: order.BillingMobile,
                FinalTotal: order.FinalTotal
            };
            $scope.selectedOrder = angular.copy(order);

            // Add coupon information
            $scope.selectedCoupon = {
                CouponID: order.CouponID,
                CouponCode: order.CouponCode,
                DiscountType: order.DiscountType,
                DiscountValue: order.DiscountValue
            };
        } else {
            $scope.selectedCustomer = {};
            $scope.selectedOrder = {};
            $scope.selectedCoupon = {};
        }

        setTimeout(function () {
            $('#orderDetailsModal').modal('show');
        }, 100);
    };



    $scope.calculateSubTotal = function () {
        if (!$scope.filteredOrderDetails) return 0;
        return $scope.filteredOrderDetails.reduce(function (total, item) {
            return total + (parseFloat(item.Price || 0) * parseInt(item.Quantity || 0));
        }, 0);
    };


    $scope.downloadInvoice = function () {
        const invoiceElement = document.getElementById('invoice-content');

        html2canvas(invoiceElement).then(canvas => {
            const imgData = canvas.toDataURL('image/png');
            const { jsPDF } = window.jspdf;
            const pdf = new jsPDF();

            const imgProps = pdf.getImageProperties(imgData);
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            pdf.save('Invoice_' + $scope.selectedOrderId + '.pdf');
        }).catch(err => {
            console.error("❌ Error generating invoice PDF:", err);
            Swal.fire("Error", "Failed to generate invoice PDF.", "error");
        });
    };


    $scope.cancelOrderStatus = function (order) {
        Swal.fire({
            title: "Are you sure?",
            text: "Do you want to cancel the order and delivery status?",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Yes, cancel it!",
            cancelButtonText: "No, keep it"
        }).then(function (result) {
            if (result.isConfirmed) {
                // Set statuses to "Cancelled"
                order.Order_Status = "Cancelled";
                order.Delivery_Status = "Cancelled";

                var jData = {
                    orderId: order.Order_ID,
                    orderStatus: order.Order_Status,
                    deliveryStatus: order.Delivery_Status,
                    paymentMethod: order.Payment_Method,
                    paymentStatus: order.Payment_Status
                };

                ApiCall.PostApiCall("ManageOrders", "UpdateOrder", jData).then(function (response) {
                    if (response.order.Retval == "Success") {
                        // Reflect changes
                        $scope.filteredOrderDetails.forEach(function (item) {
                            if (item.Order_ID === order.Order_ID) {
                                item.Order_Status = "Cancelled";
                                item.Delivery_Status = "Cancelled";
                            }
                        });

                        $scope.selectedOrder.Order_Status = "Cancelled";
                        $scope.selectedOrder.Delivery_Status = "Cancelled";

                        Swal.fire("Cancelled", "Order cancelled successfully!", "success");
                    } else {
                        Swal.fire("Error", response.Message || "Failed to update.", "error");
                    }
                });
            }
        });
    };






    $scope.ForgetPassword = function () {

            // Step 3: Reset Password
           var oldPassword = $scope.oldPassword;
            var newPassword = $scope.newPassword;
            var confirmPassword = $scope.confirmPassword;

            if (!newPassword || !confirmPassword) {
                Swal.fire({
                    icon: 'error',
                    title: 'Missing Password',
                    text: 'Please enter and confirm your new password.',
                    confirmButtonText: 'OK',
                    customClass: { confirmButton: 'tp-btn' },
                    buttonsStyling: false
                });
                return;
            }

        if (newPassword.toString() !== confirmPassword.toString()) {
            Swal.fire({
                icon: 'error',
                title: 'Passwords Do Not Match',
                text: 'Please enter the same password in both fields.',
                confirmButtonText: 'OK',
                customClass: { confirmButton: 'tp-btn' },
                buttonsStyling: false
            });
            return;
        }


            var jData = {
                Email: sessionStorage.getItem("Email"),
                newpassword: newPassword,
                oldpassword: oldPassword,
                //ConfirmPassword: confirmPassword,
                //OTP: sessionStorage.getItem("OTP")
            };

           ApiCall.PostApiCall("CustomerAuthentication", "ResetPasswordProfile", jData)
                .then(function (response) {
                    if (!response) {
                        console.error("API Response is undefined.");
                        return;
                    }

                    if (response.Retval == "Updated") {
                        Swal.fire({
                            icon: 'success',
                            title: 'Password Updated',
                            text: 'Your password has been successfully updated.',
                            confirmButtonText: 'OK',
                            customClass: { confirmButton: 'tp-btn' },
                            buttonsStyling: false
                        });
                    } else if (response.Retval == "IncorrectOldPassword") {
                        Swal.fire({
                            icon: 'error',
                            title: 'Incorrect Old Password',
                            text: 'The old password you entered is incorrect. Please try again.',
                            confirmButtonText: 'OK',
                            customClass: { confirmButton: 'tp-btn' },
                            buttonsStyling: false
                        });
                    } else if (response.Retval == "SamePassword") {
                        Swal.fire({
                            icon: 'error',
                            title: 'New Password Must Be Different',
                            text: 'Please choose a new password different from the old one.',
                            confirmButtonText: 'OK',
                            customClass: { confirmButton: 'tp-btn' },
                            buttonsStyling: false
                        });
                    }


                    else {
                        console.error("Unexpected API response:", response);
                    }
                })
                .catch(function (error) {
                    console.error("API Error:", error);
                });
    
    };













}]);
Brulon.controller("RegisterController", ["$scope", "ApiCall", "$http", function ($scope, ApiCall, $http) {


        $scope.init = function () {
            console.log("Initializing TableBookingController...");
            $scope.txt = "hii";
            $scope.emailenterend = sessionStorage.getItem("Email") || "";
            $scope.CountryName();

    };


    $scope.CountryName = function () {

        var jData =
        {
        }
        ApiCall.PostApiCall("CountryStateCity", "SelectAllCountry", jData).then(function (dataIN) {
            $scope.ListOFCountry = dataIN.CountryStateCityList;


        });
    };


    $scope.StateName = function () {
        var jData = { CountryID: $scope.txtcountry };
        console.log("Fetching states for CountryID:", jData);

      ApiCall.PostApiCall("CountryStateCity", "SelectAllStateAccordingToCountry", jData)
            .then(function (dataIN) {

                $scope.ListOFState = dataIN.CountryStateCityList;
            });
    };


    $scope.CityName = function () {

        var jData =
        {
            StateID: $scope.txtState
        }
        ApiCall.PostApiCall("CountryStateCity", "SelectAllCityAccordingToState", jData).then(function (dataIN) {
            $scope.ListOFCity = dataIN.CountryStateCityList;

        });
    };

    //$scope.startTimer = function () {
    //    $scope.countdown = 30;
    //    $scope.disableResendBtn = true; // Disable Resend OTP

    //    let timer = setInterval(function () {
    //        $scope.countdown--;

    //        $scope.$applyAsync(); // Update UI

    //        if ($scope.countdown <= 0) {
    //            clearInterval(timer);
    //            $scope.disableResendBtn = false; // Enable Resend OTP button

    //            $scope.$applyAsync();

    //        }
    //    }, 1000);


    //    setTimeout(function () {
    //        if (!sessionStorage.getItem("OTP_Verified")) {
    //            sessionStorage.removeItem("OTP");
    //        }
    //    }, 30000); // 30 seconds

    //};
    $scope.startTimer = function () {
        $scope.countdown = 30;
        $scope.disableResendBtn = true; // Disable Resend OTP

        let timer = setInterval(function () {
            $scope.countdown--;

            $scope.$applyAsync(); // Update UI

            if ($scope.countdown <= 0) {
                clearInterval(timer);
                $scope.disableResendBtn = false; // Enable Resend OTP button

                // Remove OTP only if not verified
                if (!sessionStorage.getItem("OTP_Verified")) {
                    sessionStorage.removeItem("OTP");
                }

                $scope.$applyAsync();
            }
        }, 2000);
    };


    $scope.ResendOTP = function () {
        $scope.RegisterWithEmail(); // Resend OTP
        $scope.startTimer(); 
    };
    var secretKey = CryptoJS.lib.WordArray.random(32).toString(CryptoJS.enc.Hex);

    function encryptOTP(otp) {
        return CryptoJS.AES.encrypt(otp, secretKey).toString();
    }

    // ✅ AES Decryption Function
    function decryptOTP(encryptedOtp) {
        var bytes = CryptoJS.AES.decrypt(encryptedOtp, secretKey);
        return bytes.toString(CryptoJS.enc.Utf8);
    }
    $scope.RegisterWithEmail = function () {
   
        var Email = document.getElementById("Email").value.trim();

        if (Email === "") {
            Swal.fire({
                icon: 'warning',
                title: 'Missing Email',
                text: 'Please enter your email.',
                confirmButtonText: 'OK',
                customClass: {
                    confirmButton: 'tp-btn' // This applies your existing .tp-btn styles
                },
                buttonsStyling: false // Prevents SweetAlert2's default styling
            });


            return;
        }

        var jData = { Email: Email };

        ApiCall.PostApiCall("CustomerAuthentication", "ForgetPasswordOtp", jData)
            .then(function (response) {

                if (response && response.Retval) {
                    if (response.Retval === "AlreadyRegistered") {
                        Swal.fire({
                            icon: 'warning',
                            title: 'The email already exists!!',
                            text: 'Please proceed to login',
                            confirmButtonText: 'OK',
                            customClass: {
                                confirmButton: 'tp-btn'
                            },
                            buttonsStyling: false
                        });
                        return;
                    }
                    Swal.fire({
                        icon: 'success',
                        title: 'OTP Sent!',
                        text: 'OTP sent successfully to ' + Email,
                        confirmButtonText: 'OK',
                        customClass: {
                            confirmButton: 'tp-btn'
                        },
                        buttonsStyling: false
                    }).then(() => {
                        $scope.$apply(function () {
                            $scope.showOtpInput = true;
                            $scope.showSubmitButton = false;
                        });
                    });

                    var encryptedOtp = encryptOTP(response.Retval);
                    sessionStorage.setItem("Email", Email);
                    sessionStorage.setItem("OTP", encryptedOtp);

                    // ✅ Show OTP input field
                    $scope.showOtpInput = true;
                    $scope.startTimer();
                } else {
                    console.error("Unexpected API response structure:", response);
                    alert("Error! Unexpected response structure.");
                }
            })
            .catch(function (error) {
                console.error("API Error:", error);
                alert("Error! " + error);
            });
    };
    $scope.showOtpInput = false;   // Initially hidden
    $scope.showSubmitButton = true; // Initially visible
    $scope.showPasswordInput = false; // Initially hidden

    // ✅ Function to verify OTP
    $scope.VerifyOTP = function () {

        var enteredOTP = document.getElementById("Otp").value.trim();
        var encryptedOTP = sessionStorage.getItem("OTP");
       
        if (enteredOTP === "") {
            Swal.fire({
                icon: "error",
                title: "Please enter OTP!",
                text: "",

                confirmButtonText: 'OK',
                customClass: {
                    confirmButton: 'tp-btn'
                }
            });

            return;
        }
        var decryptedOTP = decryptOTP(encryptedOTP);
        console.log(decryptedOTP);
        if (enteredOTP !== decryptedOTP) {
            Swal.fire({
                icon: "error",
                title: "Invalid OTP!",
                text: "Please try again.",
                confirmButtonText: 'OK',
                showConfirmButton: false,
                customClass: {
                    confirmButton: 'tp-btn'
                }
            });


            return;
        }
        Swal.fire({
            icon: "success",
            title: "OTP Verified!",
            text: "Please set your password.",
            confirmButtonText: "OK",
            customClass: { confirmButton: "tp-btn" }
        }).then(() => {
            sessionStorage.removeItem("OTP");

            $scope.$apply(function () {
                $scope.showOtpInput = false; // Hide OTP input
                $scope.showSubmitButton = false;
                $scope.showPasswordInput = true; // Show password fields
                $scope.$apply();
            });
        });


    };
    var secretKeyPassword = CryptoJS.enc.Utf8.parse("1234567890123456"); // 16-byte key

    // ✅ AES Encryption Function
    function encryptPassword(password) {
        var encrypted = CryptoJS.AES.encrypt(CryptoJS.enc.Utf8.parse(password), secretKeyPassword, {
            mode: CryptoJS.mode.ECB,
            padding: CryptoJS.pad.Pkcs7
        });
        return encrypted.toString();
    }

    // ✅ AES Decryption Function
    function decryptPassword(encryptedPassword) {
        try {
            if (!encryptedPassword) {
                console.error("❌ No encrypted password provided.");
                return "";
            }

            var bytes = CryptoJS.AES.decrypt(encryptedPassword, secretKeyPassword, {
                mode: CryptoJS.mode.ECB,
                padding: CryptoJS.pad.Pkcs7
            });

            if (!bytes || bytes.sigBytes <= 0) {
                console.error("❌ Decryption failed: Invalid data.");
                return "";
            }

            var decryptedText = bytes.toString(CryptoJS.enc.Utf8);

            if (!decryptedText) {
                console.error("❌ Decryption failed: Empty string.");
                return "";
            }

            return decryptedText;
        } catch (error) {
            console.error("❌ Decryption error:", error);
            return "";
        }
    }

    $scope.StorePassword = function () {
        var password = document.getElementById("password").value.trim();
        var confirmPassword = document.getElementById("confirmpassword").value.trim();

        //if (password === "" || confirmPassword === "") {
        //    Swal.fire({
        //        icon: "error",
        //        title: "Password Required!",
        //        text: "Both password fields must be filled.",
        //        confirmButtonText: "OK",
        //        customClass: { confirmButton: "tp-btn" }
        //    });
        //    return;
        //}

        //// Check password length
        //if (password.length < 6) {
        //    Swal.fire({
        //        icon: "error",
        //        title: "Weak Password!",
        //        text: "Password must be at least 6 characters long.",
        //        confirmButtonText: "OK",
        //        customClass: { confirmButton: "tp-btn" }
        //    });
        //    return;
        //}

        //// Check if passwords match
        //if (password !== confirmPassword) {
        //    Swal.fire({
        //        icon: "error",
        //        title: "Passwords Do Not Match!",
        //        text: "Please enter the same password in both fields.",
        //        confirmButtonText: "OK",
        //        customClass: { confirmButton: "tp-btn" }
        //    });
        //    return;
        //}
        var encryptedPassword = encryptPassword(confirmPassword);
        sessionStorage.setItem('password', encryptedPassword);
        // Store password in $scope variable
        $scope.storedPassword = confirmPassword;

        Swal.fire({
            icon: "success",
            title: "Password Set!",
            text: "Your password has been stored successfully.",
            confirmButtonText: "OK",
            customClass: { confirmButton: "tp-btn" }
        }).then((result) => {
            if (result.isConfirmed) { // ✅ Redirect only when OK is clicked
                sessionStorage.setItem("isLoggedin", true);
                $scope.Register();
                window.location.href = "profile.html";
            }
        });


    };

    //$scope.Register = function () {
    //    var Email = document.getElementById("Email").value.trim();
    //    var Name = document.getElementById("Name").value.trim();
    //    var phone = document.getElementById("phone").value.trim();
    //    var gender = document.getElementById("gender").value.trim();
    //   var pincode = document.getElementById("pincode").value.trim();
    //    var address = document.getElementById("address").value.trim();
    //    //var password = document.getElementById("password").value.trim();
    //    //var confirmpassword = document.getElementById("confirmpassword").value.trim();

    //    $scope.emailenterend = sessionStorage.getItem("Email") || "";
    //    $scope.confirmpassword = sessionStorage.getItem("password") || "";

    //    //if (Email === "" || Name === "" || phone === "" || gender === "" || pincode === "" || address === "") {
    //    //    Swal.fire({
    //    //        icon: "error",
    //    //        title: "All fields are required",
    //    //        text: "Please enter all fields data.",
    //    //        confirmButtonText: "OK",

    //    //        customClass: {
    //    //            confirmButton: 'tp-btn'
    //    //        }
    //    //    });

    //    //    return;
    //    //}



    //    //var jData = {
    //    //    Email: Email,
    //    //    Name: Name,
    //    //    Gender: gender,
    //    //    Address_Line1: address,
    //    //    Phone_Number:phone,
    //    //    City: parseInt(city),
    //    //    Postal_Code: parseInt(pincode),
    //    //    Country:$scope.txtcountry,
    //    //    State: parseInt(state),
    //    //    AddressFor: 'Home',
    //    //    Password: $scope.confirmpassword
    //    //};

    //    var jData = {
    //        Email: Email,
    //        Name: Name,
    //        Gender: gender,
    //        Address_Line1: address,
    //        Phone_Number: phone,
    //        City: parseInt($scope.txtCity) || 0,  // Ensure it's a number, default to 0 if null
    //        Postal_Code: parseInt(pincode) || 0,
    //        Country: parseInt($scope.txtcountry) || 0,  // Ensure integer value
    //        State: parseInt($scope.txtState) || 0,  // Ensure integer value
    //        AddressFor: 'Home',
    //        Password: $scope.confirmpassword
    //    };

    //    console.log("All Data" + jData)

    //    ApiCall.PostApiCall("CustomerAuthentication", "RegisterCustomer", jData)
    //        .then(function (response) {
    //            if (!response) {
    //                console.error("API Response is undefined.");
    //                return;
    //            }
    //            else if (response.Retval == 'Exists') {
    //                Swal.fire({
    //                    icon: "error",
    //                    title: "Please Login!",
    //                    text: "This email already exists. Please login instead.",
    //                    confirmButtonText: 'OK',


    //                    customClass: {
    //                        confirmButton: 'tp-btn'
    //                    }
    //                }).then((result) => {
    //                    if (result.isConfirmed) {

    //                        window.location.href = "login.html";
    //                    }
    //                });

    //            }
    //            else if (response.Retval == 'Inserted') {

    //                Swal.fire({
    //                    icon: "success",
    //                    title: "Registered Successfully!",
    //                    text: "Welcome, " + Email,
    //                    confirmButtonText: 'OK',

    //                    customClass: {
    //                        confirmButton: 'tp-btn'
    //                    }
    //                }).then((result) => {
    //                    if (result.isConfirmed) { // ✅ Redirect only when OK is clicked
    //                        sessionStorage.setItem("isLoggedin", true);
    //                        sessionStorage.removeItem("password");
    //                        window.location.href = "index.html";
    //                    }
    //                });

    //            }
    //            else if (response.Retval == 'Login') {
    //                sessionStorage.removeItem("password");
    //                Swal.fire({
    //                    icon: "info",
    //                    title: "Please Login",
    //                    text: "The Email already Exists please login",
    //                    confirmButtonText: 'OK',
    //                    showConfirmButton: false,
    //                    customClass: {
    //                        confirmButton: 'tp-btn'
    //                    }
    //                });

    //            }

    //        })
    //        .catch(function (error) {
    //            console.error("API Error:", error);
    //            alert("Error! " + error);
    //        });

    //};
    $scope.Register = function () {

        var password = document.getElementById("password").value.trim();
        var confirmPassword = document.getElementById("confirmpassword").value.trim();

        //if (password === "" || confirmPassword === "") {
        //    Swal.fire({
        //        icon: "error",
        //        title: "Password Required!",
        //        text: "Both password fields must be filled.",
        //        confirmButtonText: "OK",
        //        customClass: { confirmButton: "tp-btn" }
        //    });
        //    return;
        //}

        //// Check password length
        //if (password.length < 6) {
        //    Swal.fire({
        //        icon: "error",
        //        title: "Weak Password!",
        //        text: "Password must be at least 6 characters long.",
        //        confirmButtonText: "OK",
        //        customClass: { confirmButton: "tp-btn" }
        //    });
        //    return;
        //}

        //// Check if passwords match
        //if (password !== confirmPassword) {
        //    Swal.fire({
        //        icon: "error",
        //        title: "Passwords Do Not Match!",
        //        text: "Please enter the same password in both fields.",
        //        confirmButtonText: "OK",
        //        customClass: { confirmButton: "tp-btn" }
        //    });
        //    return;
        //}
        $scope.validationError = "";
        $scope.passwordError = "";

        // Basic form field validations in sequence
        if (!$scope.Name || $scope.Name.trim() === "") {
            $scope.validationError = "Please enter your name.";
            return;
        }

        var trimmedEmail = $scope.emailenterend ? $scope.emailenterend.trim() : "";

        if (trimmedEmail === "") {
            $scope.validationError = "Please enter your email.";
            return;
        }

        // Email format validation
        var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
        if (!emailPattern.test(trimmedEmail)) {
            $scope.validationError = "Please enter a valid email address.";
            return;
        }


        var password = $scope.password ? $scope.password.trim() : "";
        var confirmPassword = $scope.confirmPassword ? $scope.confirmPassword.trim() : "";

        // Check if the password is entered
        if (password === "") {
            $scope.passwordError = "Please enter your password.";
            return;
        }

        // Check if the password length is less than 6 characters
        if (password.length < 6) {
            $scope.passwordError = "Password must be at least 6 characters long.";
            return;
        }

        // Now, check if the confirm password is entered
        if (confirmPassword === "") {
            $scope.passwordError = "Please confirm your password.";
            return;
        }

        // Check if the passwords match
        if (password !== confirmPassword) {
            $scope.passwordError = "Passwords do not match.";
            return;
        }

        // Continue with the rest of the validation or API call...


        var trimmedPhone = $scope.phone ? $scope.phone.trim() : "";

        if (trimmedPhone === "") {
            $scope.validationError = "Please enter your mobile number.";
            return;
        }

        var phoneRegex = /^[1-9][0-9]{9}$/; // Starts with 1-9, total 10 digits
        if (!phoneRegex.test(trimmedPhone)) {
            $scope.validationError = "Please enter a valid 10-digit mobile number.";
            return;
        }


        if (!$scope.gender) {
            $scope.validationError = "Please select your gender.";
            return;
        }

        if (!$scope.txtcountry) {
            $scope.validationError = "Please select your country.";
            return;
        }

        if (!$scope.txtState) {
            $scope.validationError = "Please select your state.";
            return;
        }

        //if (!$scope.txtCity) {
        //    $scope.validationError = "Please select your city.";
        //    return;
        //}

        var trimmedPincode = $scope.pincode ? $scope.pincode.trim() : "";

        if (trimmedPincode === "") {
            $scope.validationError = "Please enter your pincode.";
            return;
        }

        var pincodeRegex = /^[1-9][0-9]{5}$/;
        if (!pincodeRegex.test(trimmedPincode)) {
            $scope.validationError = "Please enter a valid 6-digit pincode.";
            return;
        }


        if (!$scope.address || $scope.address.trim() === "") {
            $scope.validationError = "Please enter your address.";
            return;
        }
        var encryptedPassword = encryptPassword(confirmPassword);
        sessionStorage.setItem('password', encryptedPassword);
        // Store password in $scope variable
        $scope.storedPassword = confirmPassword;

        Swal.fire({
            icon: "success",
            title: "Password Set!",
            text: "Your password has been stored successfully.",
            confirmButtonText: "OK",
            customClass: { confirmButton: "tp-btn" }
        }).then((result) => {
            if (result.isConfirmed) { // ✅ Redirect only when OK is clicked
                //sessionStorage.setItem("isLoggedin", true);
                $scope.Register();
                window.location.href = "profile.html";
            }
        });

        // Access form data from $scope
        var Email = $scope.emailenterend;
        var Name = $scope.Name;
        var phone = $scope.phone;
        var gender = $scope.gender;
        var pincode = $scope.pincode;
        var address = $scope.address;

        //// Validate required fields
        //if (!Email || !Name || !phone || !gender || !pincode || !address) {
        //    Swal.fire({
        //        icon: "error",
        //        title: "All fields are required",
        //        text: "Please fill in all fields.",
        //        confirmButtonText: "OK",
        //        customClass: { confirmButton: 'tp-btn' }
        //    });
        //    return;
        //}

        // Prepare data for API call
        //var password = sessionStorage.getItem('password');
        var encryptedPassword = sessionStorage.getItem('password');
        var decryptedPassword = decryptPassword(encryptedPassword);

        var jData = {
            Email: Email,
            Name: Name,
            Gender: gender,
            Address_Line1: address,
            Phone_Number: phone,
            City: parseInt($scope.txtCity) || 0,
            Postal_Code: parseInt(pincode) || 0,
            Country: parseInt($scope.txtcountry) || 0,
            State: parseInt($scope.txtState) || 0,
            AddressFor: 'Delivery',
            Password: decryptedPassword
        };

        console.log("All Data", jData);

        // Make API call
        ApiCall.PostApiCall("CustomerAuthentication", "RegisterCustomer", jData)
            .then(function (response) {
                if (!response) {
                    console.error("API Response is undefined.");
                    return;
                }
                if (response.Retval == 'Exists') {
                    Swal.fire({
                        icon: "error",
                        title: "Please Login!",
                        text: "This email already exists. Please login instead.",
                        confirmButtonText: 'OK',
                        customClass: { confirmButton: 'tp-btn' }
                    }).then((result) => {
                        if (result.isConfirmed) {
                            window.location.href = "login.html";
                        }
                    });
                } else if (response.Retval == 'Inserted') {
                    Swal.fire({
                        icon: "success",
                        title: "Registered Successfully!",
                        text: "Welcome, " + Email,
                        confirmButtonText: 'OK',
                        customClass: { confirmButton: 'tp-btn' }
                    }).then((result) => {
                        if (result.isConfirmed) {
          

                            sessionStorage.removeItem("password");
                            window.location.href = "login.html";
                        }
                    });
                } else if (response.Retval == 'Login') {
                    sessionStorage.removeItem("password");
                    Swal.fire({
                        icon: "info",
                        title: "Please Login",
                        text: "The Email already Exists please login",
                        confirmButtonText: 'OK',
                        showConfirmButton: false,
                        customClass: { confirmButton: 'tp-btn' }
                    });
                }
            })
            .catch(function (error) {
                console.error("API Error:", error);
                alert("Error! " + error);
            });
    };



    }]);


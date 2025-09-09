Brulon.controller("LoginController", ["$scope", "ApiCall", "$http", "$q", "$window", function ($scope, ApiCall, $http, $q, $window) {
    // *** CRITICAL: Ensure an EXACT AES key length (16 or 32 bytes for UTF-8 strings) ***
    const OTP_SECRET_KEY_STRING = "R9k!zP6wE#2sQ7vX"; // Example: This is 16 characters.

    // This key is exactly 16 characters long, which translates to 16 bytes
    // when parsed by CryptoJS.enc.Utf8.parse (assuming standard ASCII/UTF-8 characters).

    const otpSecretKey = CryptoJS.enc.Utf8.parse(OTP_SECRET_KEY_STRING);
   

    $scope.init = function () {
        console.log("Initializing TableBookingController...");
        $scope.txt = "hii";
        $scope.emailenterend = sessionStorage.getItem("Email") || "";
    

    };

    $scope.login = function () {
        var email = document.getElementById("email").value.trim();
        var password = document.getElementById("password").value.trim();

        if (!email || !password) {
            Swal.fire({
                icon: 'warning',
                title: 'Missing Information',
                text: 'Please enter both email and password.',
                confirmButtonText: 'OK',
                customClass: {
                    confirmButton: 'tp-btn'
                },
                buttonsStyling: false
            });
            return;
        }

        var jData = {
            Email: email,
            Password: password
        };

        ApiCall.PostApiCall("CustomerAuthentication", "Login", jData)
            .then(function (response) {
                if (response && response.Retval) {
                    if (response.Retval === "Fetched" && response.Listindex && response.Listindex.length > 0) {
                        // --- LOGIN SUCCESS ---
                        Swal.close();
                        console.log("Login successful:", response.Listindex[0]);

                        const userDetails = response.Listindex[0];
                        const customerId = userDetails.ID;

                        // 1. Store User Details
                        sessionStorage.setItem("Email", email);
                        sessionStorage.setItem("isLoggedin", true);
                        sessionStorage.setItem("UserDetails", JSON.stringify(userDetails));

                        // 2. Check for redirect parameter
                        const urlParams = new URLSearchParams(window.location.search);
                        const redirect = urlParams.get('redirect');

                        // 3. Check for guest cart transfer
                        const guestCart = sessionStorage.getItem("tempGuestCart");
                        if (guestCart) {
                            try {
                                // Save the redirect destination in case we need it after cart transfer
                                const postLoginAction = {
                                    transferCart: true,
                                    redirectTo: redirect === 'checkout' ? 'checkout.html' : 'cart' ? 'cart.html' : null
                                };
                                sessionStorage.setItem('postLoginAction', JSON.stringify(postLoginAction));

                                // Initiate cart transfer
                                transferGuestCartToApi(customerId, postLoginAction);
                                return;
                            } catch (e) {
                                console.error("Error setting up cart transfer:", e);
                                // Fall through to normal redirect
                            }
                        }

                        // 4. Handle direct redirect (no cart transfer needed)
                        if (redirect === 'checkout') {
                            // Direct redirect to checkout with user ID
                            $window.location.href = `checkout.html?UserId=${customerId}`;
                        } else if (redirect === 'cart') {
                            $window.location.href = `cart.html?UserId=${customerId}`;
                        } else {
                            // Default redirect to profile
                            $window.location.href = `profile.html?UserId=${customerId}`;
                        }

                    } else if (response.Retval === "Email_does_not_exist") {
                        Swal.fire({
                            icon: 'error',
                            title: 'Login Failed',
                            text: 'The entered email does not exist.',
                            confirmButtonText: 'OK',
                            customClass: { confirmButton: 'tp-btn' },
                            buttonsStyling: false
                        });
                    } else if (response.Retval === "Incorrect_password") {
                        Swal.fire({
                            icon: 'error',
                            title: 'Login Failed',
                            text: 'The entered password is incorrect.',
                            confirmButtonText: 'OK',
                            customClass: { confirmButton: 'tp-btn' },
                            buttonsStyling: false
                        });
                    } else {
                        Swal.fire({
                            icon: 'warning',
                            title: 'Login Failed',
                            text: 'Please enter correct email or password.',
                            confirmButtonText: 'OK',
                            customClass: { confirmButton: 'tp-btn' },
                            buttonsStyling: false
                        });
                    }
                } else {
                    console.error("Unexpected API response structure:", response);
                    Swal.fire({
                        icon: 'error',
                        title: 'Error',
                        text: 'Unexpected response structure. Please try again later.',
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

        $scope.VerifyOTP = function () {

            var enteredOTP = document.getElementById("Otp").value.trim();
            var storedOTP = sessionStorage.getItem("OTP");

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

            if (enteredOTP !== storedOTP) {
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
    };










  

    //$scope.ResetPasswordUser = function () {
    //    // Step 1: Send OTP to the user's email
    //    if (!$scope.showOtpInput && !$scope.showPasswordInput) {
    //        var Email = $scope.Email;

    //        if (!Email) {
    //            Swal.fire({
    //                icon: 'warning',
    //                title: 'Missing Email',
    //                text: 'Please enter your email.',
    //                confirmButtonText: 'OK',
    //                customClass: { confirmButton: 'tp-btn' },
    //                buttonsStyling: false
    //            });
    //            return;
    //        }

    //        var jData = {
    //            Email: Email,
    //        };

    //        // Use EmailOTPSend API to send OTP
    //        ApiCall.PostApiCall("CustomerAuthentication", "EmailOTPSend", jData)
    //            .then(function (response) {
    //                if (!response) {
    //                    console.error("API Response is undefined.");
    //                    return;
    //                }

    //                if (response.Message === "OTP sent successfully") {
    //                    Swal.fire({
    //                        icon: 'success',
    //                        title: 'OTP Sent!',
    //                        text: 'OTP sent successfully to ' + Email,
    //                        confirmButtonText: 'OK',
    //                        customClass: { confirmButton: 'tp-btn' },
    //                        buttonsStyling: false
    //                    }).then(() => {
    //                        $scope.$apply(function () {
    //                            $scope.showOtpInput = true; // Show OTP input field
    //                            $scope.showSubmitButton = false; // Hide submit button
    //                        });
    //                    });

    //                    sessionStorage.setItem("Email", Email);
    //                    sessionStorage.setItem("OTP", response.Retval); // Store OTP in sessionStorage
    //                    $scope.startTimer(); // Start OTP countdown timer
    //                } else if (response.Retval === "EmailNotFound") {
    //                    Swal.fire({
    //                        icon: 'error',
    //                        title: 'Email Not Found',
    //                        text: 'This email does not exist. Please register instead.',
    //                        confirmButtonText: 'OK',
    //                        customClass: { confirmButton: 'tp-btn' },
    //                        buttonsStyling: false
    //                    }).then(() => {
    //                        window.location.href = "RegisterEmail.html";
    //                    });
    //                } else {
    //                    console.error("Unexpected API response:", response);
    //                    alert("Error! Unexpected response structure.");
    //                }
    //            })
    //            .catch(function (error) {
    //                console.error("API Error:", error);
    //                alert("Error! " + error);
    //            });
    //    }

    //    // Step 2: Verify OTP
    //    else if ($scope.showOtpInput && !$scope.showPasswordInput) {
    //        var enteredOTP = $scope.Otp;
    //        var storedOTP = sessionStorage.getItem("OTP");

    //        if (!enteredOTP) {
    //            Swal.fire({
    //                icon: 'error',
    //                title: 'Missing OTP',
    //                text: 'Please enter the OTP.',
    //                confirmButtonText: 'OK',
    //                customClass: { confirmButton: 'tp-btn' },
    //                buttonsStyling: false
    //            });
    //            return;
    //        }

    //        if (enteredOTP !== storedOTP) {
    //            Swal.fire({
    //                icon: 'error',
    //                title: 'Invalid OTP',
    //                text: 'Please enter the correct OTP.',
    //                confirmButtonText: 'OK',
    //                customClass: { confirmButton: 'tp-btn' },
    //                buttonsStyling: false
    //            });
    //            return;
    //        }

    //        Swal.fire({
    //            icon: 'success',
    //            title: 'OTP Verified!',
    //            text: 'Please set your new password.',
    //            confirmButtonText: 'OK',
    //            customClass: { confirmButton: 'tp-btn' },
    //            buttonsStyling: false
    //        }).then(() => {
    //            $scope.$apply(function () {
    //                $scope.showOtpInput = false; // Hide OTP input field
    //                $scope.showPasswordInput = true; // Show password fields
    //            });
    //        });
    //    }

    //    // Step 3: Reset Password
    //    else if ($scope.showPasswordInput) {
    //        var newPassword = $scope.newPassword;
    //        var confirmPassword = $scope.confirmPassword;

    //        if (!newPassword || !confirmPassword) {
    //            Swal.fire({
    //                icon: 'error',
    //                title: 'Missing Password',
    //                text: 'Please enter and confirm your new password.',
    //                confirmButtonText: 'OK',
    //                customClass: { confirmButton: 'tp-btn' },
    //                buttonsStyling: false
    //            });
    //            return;
    //        }

    //        if (newPassword !== confirmPassword) {
    //            Swal.fire({
    //                icon: 'error',
    //                title: 'Passwords Do Not Match',
    //                text: 'Please enter the same password in both fields.',
    //                confirmButtonText: 'OK',
    //                customClass: { confirmButton: 'tp-btn' },
    //                buttonsStyling: false
    //            });
    //            return;
    //        }

    //        var jData = {
    //            Email: sessionStorage.getItem("Email"),
    //            NewPassword: newPassword,
    //            ConfirmPassword: confirmPassword, // Include confirmPassword in the API call
    //            OTP: sessionStorage.getItem("OTP")
    //        };

    //        // Use ResetPassword API to reset the password
    //        ApiCall.PostApiCall("CustomerAuthentication", "ResetPassword", jData)
    //            .then(function (response) {
    //                if (!response) {
    //                    console.error("API Response is undefined.");
    //                    return;
    //                }

    //                if (response.Message === "Updated Succefully.") {
    //                    Swal.fire({
    //                        icon: 'success',
    //                        title: 'Password Reset Successfully!',
    //                        text: 'Your password has been updated.',
    //                        confirmButtonText: 'OK',
    //                        customClass: { confirmButton: 'tp-btn' },
    //                        buttonsStyling: false
    //                    }).then(() => {
    //                        sessionStorage.removeItem("Email");
    //                        sessionStorage.removeItem("OTP");
    //                        window.location.href = "index.html";
    //                    });
    //                } else {
    //                    console.error("Unexpected API response:", response);
    //                    alert("Error! Unexpected response structure.");
    //                }
    //            })
    //            .catch(function (error) {
    //                console.error("API Error:", error);
    //                alert("Error! " + error);
    //            });
    //    }
    //};





    $scope.buttonText = "Send OTP";
    $scope.showOtpInput = false;
    $scope.showPasswordInput = false;
    $scope.disableResendBtn = false;
    $scope.countdown = 0;

    $scope.ResetPasswordUser = function () {
        console.log("ResetPasswordUser called. Current state:", {
            showOtpInput: $scope.showOtpInput,
            showPasswordInput: $scope.showPasswordInput,
            buttonText: $scope.buttonText
        });

        // Step 1: Send OTP
        if (!$scope.showOtpInput && !$scope.showPasswordInput) {
            var emailForOtp = $scope.Email;
            if (!emailForOtp || !(/^\S+@\S+\.\S+$/.test(emailForOtp))) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Invalid Email',
                    text: 'Please enter a valid email address.',
                    customClass: { confirmButton: 'tp-btn' },
                    buttonsStyling: false
                });
                return;
            }

            //console.log("Step 1: Sending OTP to", emailForOtp);
            var jData = { Email: emailForOtp };

            // Show loading indicator
            Swal.fire({
                title: 'Sending OTP',
                allowOutsideClick: false,
                didOpen: () => { Swal.showLoading() }
            });

            ApiCall.PostApiCall("CustomerAuthentication", "EmailOTPSend", jData)
                .then(function (response) {
                    Swal.close();
                    //console.log("EmailOTPSend API response:", response);

                    if (response && response.Message === "OTP sent SUCCESSfully" && response.Retval) {
                        const otpFromApi = response.Retval.toString();

                        // For production: Encrypt the OTP before storing
                        const encryptedOtp = CryptoJS.AES.encrypt(
                            CryptoJS.enc.Utf8.parse(otpFromApi),
                            otpSecretKey,
                            {
                                mode: CryptoJS.mode.ECB,
                                padding: CryptoJS.pad.Pkcs7
                            }
                        ).toString();

                        //console.log("OTP from API:", otpFromApi, "Encrypted OTP:", encryptedOtp);

                        if (encryptedOtp) {
                            // Store both encrypted and plain OTP (remove plain OTP in production)
                            sessionStorage.setItem("EncryptedOTP", encryptedOtp);
                            //sessionStorage.setItem("PlainOTP", otpFromApi); // Remove this in production
                            sessionStorage.setItem("Email", emailForOtp);

                            Swal.fire({
                                icon: 'success',
                                title: 'OTP Sent!',
                                text: 'OTP sent to ' + emailForOtp,
                                customClass: { confirmButton: 'tp-btn' },
                                buttonsStyling: false
                            }).then(() => {
                                $scope.$apply(() => {
                                    $scope.showOtpInput = true;
                                    $scope.buttonText = "Verify OTP";
                                    $scope.otpVerifiedFlag = false;
                                    $scope.startTimer();
                                });
                            });
                        } else {
                            throw new Error("Failed to encrypt OTP");
                        }
                    } else if (response && response.Retval === "EmailNotFound") {
                        Swal.fire({
                            icon: 'error',
                            title: 'Email Not Found',
                            text: 'This email is not registered. Please sign up first.',
                            customClass: { confirmButton: 'tp-btn' },
                            buttonsStyling: false
                        });
                    } else {
                        throw new Error(response?.Message || 'Failed to send OTP');
                    }
                })
                .catch(function (error) {
                    console.error("API Error (EmailOTPSend):", error);
                    Swal.fire({
                        icon: 'error',
                        title: 'Error',
                        text: error.message || 'Failed to send OTP. Please try again.',
                        customClass: { confirmButton: 'tp-btn' },
                        buttonsStyling: false
                    });
                });
        }

        // Step 2: Verify OTP
        else if ($scope.showOtpInput && !$scope.showPasswordInput) {
            var enteredOTP = $scope.Otp;
            if (!enteredOTP || enteredOTP.length < 4) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Invalid OTP',
                    text: 'Please enter a valid 6-digit OTP.',
                    customClass: { confirmButton: 'tp-btn' },
                    buttonsStyling: false
                });
                return;
            }

            //console.log("Step 2: Verifying OTP", enteredOTP);

            //// First try with plain OTP (for debugging - remove in production)
            //const plainOTP = sessionStorage.getItem("PlainOTP");
            //if (plainOTP && enteredOTP === plainOTP) {
            //    console.log("OTP verified successfully (plain text)");
            //    $scope.handleSuccessfulOTPVerification();
            //    return;
            //}

            // Then try with encrypted OTP
            const encryptedOtpFromSession = sessionStorage.getItem("EncryptedOTP");
            if (!encryptedOtpFromSession) {
                Swal.fire({
                    icon: 'error',
                    title: 'OTP Expired',
                    text: 'OTP has expired. Please request a new one.',
                    customClass: { confirmButton: 'tp-btn' },
                    buttonsStyling: false
                }).then(() => {
                    $scope.$apply(() => {
                        $scope.showOtpInput = false;
                        $scope.buttonText = "Send OTP";
                    });
                });
                return;
            }

            try {
                const decryptedBytes = CryptoJS.AES.decrypt(
                    encryptedOtpFromSession,
                    otpSecretKey,
                    {
                        mode: CryptoJS.mode.ECB,
                        padding: CryptoJS.pad.Pkcs7
                    }
                );

                const decryptedStoredOTP = decryptedBytes.toString(CryptoJS.enc.Utf8);
                //console.log("Decrypted OTP:", decryptedStoredOTP);

                if (enteredOTP === decryptedStoredOTP) {
                    $scope.handleSuccessfulOTPVerification();
                } else {
                    Swal.fire({
                        icon: 'error',
                        title: 'Invalid OTP',
                        text: 'The OTP you entered is incorrect. Please try again.',
                        customClass: { confirmButton: 'tp-btn' },
                        buttonsStyling: false
                    });
                }
            } catch (decryptError) {
                console.error("Decryption error:", decryptError);
                Swal.fire({
                    icon: 'error',
                    title: 'Verification Error',
                    text: 'Could not verify OTP. Please try again or request a new OTP.',
                    customClass: { confirmButton: 'tp-btn' },
                    buttonsStyling: false
                });
            }
        }

        // Step 3: Reset Password
        else if ($scope.showPasswordInput) {
            var newPassword = $scope.newPassword;
            var confirmPassword = $scope.confirmPassword;

            if (!newPassword || newPassword.length < 6) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Weak Password',
                    text: 'Password must be at least 6 characters long.',
                    customClass: { confirmButton: 'tp-btn' },
                    buttonsStyling: false
                });
                return;
            }

            if (newPassword !== confirmPassword) {
                Swal.fire({
                    icon: 'error',
                    title: 'Passwords Mismatch',
                    text: 'Passwords do not match. Please enter the same password in both fields.',
                    customClass: { confirmButton: 'tp-btn' },
                    buttonsStyling: false
                });
                return;
            }

            // Get stored values
            const email = sessionStorage.getItem("Email");
            //const plainOTP = sessionStorage.getItem("PlainOTP"); // For debugging - remove in production

            //if (!email || !plainOTP) {
            //    Swal.fire({
            //        icon: 'error',
            //        title: 'Session Expired',
            //        text: 'Your session has expired. Please start the password reset process again.',
            //        customClass: { confirmButton: 'tp-btn' },
            //        buttonsStyling: false
            //    }).then(() => {
            //        $scope.initiateForgotPasswordReset();
            //    });
            //    return;
            //}

            // Encrypt the new password
            const encryptedNewPassword = $scope.confirmPassword;
            if (!encryptedNewPassword) {
                Swal.fire({
                    icon: 'error',
                    title: 'Encryption Error',
                    text: 'Could not secure your password. Please try again.',
                    customClass: { confirmButton: 'tp-btn' },
                    buttonsStyling: false
                });
                return;
            }

            // Prepare API data
            var jData = {
                Email: email,
                NewPassword: encryptedNewPassword,
                //OTP: decryptedStoredOTP // In production, use decrypted OTP instead
            };

            //console.log("Sending password reset request with:", {
            //    Email: jData.Email,
            //    OTP: "******", // Don't log actual OTP
            //    NewPassword: "ENCRYPTED"
            //});

            // Show loading indicator
            Swal.fire({
                title: 'Resetting Password',
                allowOutsideClick: false,
                didOpen: () => { Swal.showLoading() }
            });

            ApiCall.PostApiCall("CustomerAuthentication", "ResetPassword", jData)
                .then(function (response) {
                    Swal.close();
                    //console.log("ResetPassword API response:", response);

                    if (response && (response.Message === "Updated Succefully." || response.Message === "Password updated successfully")) {
                        Swal.fire({
                            icon: 'success',
                            title: 'Password Reset!',
                            text: 'Your password has been updated successfully.',
                            customClass: { confirmButton: 'tp-btn' },
                            buttonsStyling: false
                        }).then(() => {
                            // Clear session and redirect
                            $scope.initiateForgotPasswordReset();
                            $window.location.href = "login.html";
                        });
                    } else {
                        throw new Error(response?.Message || 'Password reset failed');
                    }
                })
                .catch(function (error) {
                    //console.error("API Error (ResetPassword):", error);
                    Swal.fire({
                        icon: 'error',
                        title: 'Reset Failed',
                        text: error.message || 'Could not reset password. Please try again.',
                        customClass: { confirmButton: 'tp-btn' },
                        buttonsStyling: false
                    });
                });
        }
    };

    // Helper function to reset the password reset flow
    $scope.initiateForgotPasswordReset = function () {
        sessionStorage.removeItem("EncryptedOTP");
        sessionStorage.removeItem("PlainOTP");
        sessionStorage.removeItem("Email");

        $scope.$apply(() => {
            $scope.Email = '';
            $scope.Otp = '';
            $scope.newPassword = '';
            $scope.confirmPassword = '';
            $scope.showOtpInput = false;
            $scope.showPasswordInput = false;
            $scope.buttonText = "Send OTP";
            $scope.otpVerifiedFlag = false;
            $scope.disableResendBtn = false;
            if ($scope.otpTimer) {
                clearInterval($scope.otpTimer);
                $scope.otpTimer = null;
            }
        });
    };

    // Helper function for successful OTP verification
    $scope.handleSuccessfulOTPVerification = function () {
        $scope.otpVerifiedFlag = true;
        if ($scope.otpTimer) {
            clearInterval($scope.otpTimer);
        }

        Swal.fire({
            icon: 'success',
            title: 'OTP Verified!',
            text: 'Please set your new password.',
            customClass: { confirmButton: 'tp-btn' },
            buttonsStyling: false
        }).then(() => {
            $scope.$apply(() => {
                $scope.showOtpInput = false;
                $scope.showPasswordInput = true;
                $scope.buttonText = "Reset Password";
            });
        });
    };

    // Timer function
    $scope.startTimer = function () {
        $scope.countdown = 30;
        $scope.disableResendBtn = true;

        if ($scope.otpTimer) {
            clearInterval($scope.otpTimer);
        }

        $scope.otpTimer = setInterval(function () {
            $scope.$apply(function () {
                $scope.countdown--;
                if ($scope.countdown <= 0) {
                    clearInterval($scope.otpTimer);
                    $scope.disableResendBtn = false;
                    if (!$scope.otpVerifiedFlag) {
                        sessionStorage.removeItem("EncryptedOTP");
                        sessionStorage.removeItem("PlainOTP");
                        //console.log("OTP expired and removed from session.");
                    }
                }
            });
        }, 1000);
    };

    // Resend OTP function
    $scope.ResendOTP = function () {
        $scope.initiateForgotPasswordReset();
        $scope.ResetPasswordUser();
    };

    // --- NEW: Async Function to Transfer Guest Cart ---
    async function transferGuestCartToApi(customerId, postLoginAction) {
        //console.log("Initiating guest cart transfer for customer ID:", customerId);

        // Show a specific loading indicator for the transfer process
        Swal.fire({
            title: 'Syncing Your Cart...',
            text: 'Please wait while we add your items.',
            allowOutsideClick: false,
            didOpen: () => { Swal.showLoading() }
        });

        const guestCartString = sessionStorage.getItem("tempGuestCart");
        sessionStorage.removeItem("tempGuestCart"); // Clear guest cart data now

        if (!guestCartString) {
            console.log("No guest cart data found to transfer.");
            Swal.close(); // Close loading
            // Redirect immediately as there's nothing to transfer
            $window.location.href = postLoginAction.redirectTo || 'profile.html?UserId=' + customerId; // Redirect to target or profile
            return;
        }

        let guestItems = [];
        try {
            guestItems = JSON.parse(guestCartString);
            if (!Array.isArray(guestItems) || guestItems.length === 0) {
                console.log("Guest cart was empty or invalid.");
                Swal.close(); // Close loading
                $window.location.href = postLoginAction.redirectTo || 'profile.html?UserId=' + customerId; // Redirect
                return;
            }
        } catch (e) {
            console.error("Error parsing guest cart for transfer:", e);
            Swal.close(); // Close loading
            Swal.fire({ // Show error before redirecting
                icon: 'error',
                title: 'Cart Sync Error',
                text: 'Could not read your temporary cart data.',
            }).then(() => {
                $window.location.href = postLoginAction.redirectTo || 'profile.html?UserId=' + customerId; // Redirect
            });
            return;
        }

        console.log(`Attempting to transfer ${guestItems.length} items...`);
        const transferPromises = []; // Array to hold promises

        guestItems.forEach(item => {
            // Map guest item structure to AddToCart API structure
            const jData = {
                customerId: customerId,
                productId: item.productId, // from guest cart
                quantity: item.quantity,   // from guest cart
                ProductType: item.productType, // from guest cart
                // Map options carefully - provide null if not present
                Price: item.price,
                ProductBottel: item.options?.ProductBottel || null,
                selectProductPackaging: item.options?.selectProductPackaging || null,
                ProductColorshade: item.options?.ProductColorshade || null
                // Add any other fields your AddToCart API requires
            };
            console.log("Queueing AddToCart API call for:", jData);

            // Add the promise from the ApiCall to the array
            transferPromises.push(
                ApiCall.PostApiCall("AddToCart", "AddToCart", jData)
                    .then(response => {
                        console.log(`Item transfer SUCCESS for product ${item.productId}:`, response?.cart?.Retval || response?.message || 'OK');
                        return { success: true, item: item.productId }; // Return success indicator
                    })
                    .catch(error => {
                        console.error(`Item transfer FAILED for product ${item.productId}:`, error);
                        return { success: false, item: item.productId, error: error }; // Return failure indicator
                    })
            );
        });

        // Wait for all API calls to attempt completion using $q.all
        try {
            const results = await $q.all(transferPromises);
            console.log("Guest cart transfer API calls finished.");

            const failedItems = results.filter(r => !r.success);
            if (failedItems.length > 0) {
                console.warn(`${failedItems.length} item(s) failed to transfer.`);
                // Optionally show a summary message about failures
                Swal.fire({
                    icon: 'warning',
                    title: 'Cart Sync Partially Complete',
                    text: `We tried adding your items, but ${failedItems.length} item(s) couldn't be added automatically. Please check your cart.`,
                    confirmButtonText: 'OK',
                    customClass: { confirmButton: 'tp-btn' },
                    buttonsStyling: false
                }).then(() => {
                    // Redirect AFTER showing the warning
                    $window.location.href = postLoginAction.redirectTo || 'profile.html?UserId=' + customerId;
                });
            } else {
                // All items transferred (or attempted successfully - API might return "AlreadyExists")
                Swal.close(); // Close the 'Syncing' loading indicator
                Swal.fire({ // Show brief success feedback before redirect
                    icon: 'success',
                    title: 'Login Successful!',
                    text: 'Your cart items have been synced.',
                    showConfirmButton: false,
                    timer: 1800 // Shorter timer as it's just feedback
                }).then(() => {
                    // Redirect AFTER success feedback
                    $window.location.href = postLoginAction.redirectTo || 'profile.html?UserId=' + customerId;
                });
            }
        } catch (overallError) {
            // This might happen if $q.all itself encounters an issue, less common
            console.error("Error during $q.all for cart transfer:", overallError);
            Swal.fire({
                icon: 'error',
                title: 'Cart Sync Error',
                text: 'An unexpected error occurred while syncing your cart.',
                confirmButtonText: 'OK',
                customClass: { confirmButton: 'tp-btn' },
                buttonsStyling: false
            }).then(() => {
                // Redirect even on overall error
                $window.location.href = postLoginAction.redirectTo || 'profile.html?UserId=' + customerId;
            });
        }

    } // --- End of transferGuestCartToApi ---










}]);
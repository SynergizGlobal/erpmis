import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom'; // Add this import
import styles from './Login.module.css';
import { API_BASE_URL } from "../../config";

import logo from "../../assets/images/swr-logo.png";

import slide1 from "../../assets/images/train1.jpg";
import slide2 from "../../assets/images/train2.jpg";
import slide3 from "../../assets/images/train3.jpg";
import slide4 from "../../assets/images/train4.jpg";
import slide5 from "../../assets/images/train5.jpg";

export default function Login() {

  const navigate = useNavigate(); 

  const slides = [
        slide1,
        slide2,
        slide3,
        slide4,
        slide5
    ];

  const [currentSlide, setCurrentSlide] = useState(0);


  const [formData, setFormData] = useState({
    username: "",
    password: "",
    rememberMe: false,
  });

  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);

   useEffect(() => {

        const timer = setInterval(() => {

            setCurrentSlide(prev =>
                prev === slides.length - 1
                    ? 0
                    : prev + 1
            );

        }, 3500);

        return () => clearInterval(timer);

    }, []);

    const previousSlide = () => {

        setCurrentSlide(prev =>
            prev === 0
                ? slides.length - 1
                : prev - 1
        );

    };

    const nextSlide = () => {

        setCurrentSlide(prev =>
            prev === slides.length - 1
                ? 0
                : prev + 1
        );

    };

  const handleChange = (e) =>{
    const { name, type, value, checked} = e.target;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  const handleSubmit = async(e) => {
    e.preventDefault();
    setErrorMessage("");
    setLoading(true);

     try{
        const response = await fetch(`${API_BASE_URL}/login`,{
          method: "POST",
          headers: {"Content-Type": "application/json"},
          credentials: "include",
          body: JSON.stringify({
            userId: formData.username,
            password: formData.password,
          })
          
        });

        if(!response.ok){
          const errorData = await response.json();
          throw new Error(errorData.message || "Invalid credentials");
        }
        const data = await response.json();

        localStorage.setItem("token", "SESSION_AUTH");
        localStorage.setItem("user", JSON.stringify(data));
        localStorage.setItem("userName", data.userName);
		localStorage.setItem("userId", data.userId);
        localStorage.setItem("designation", data.designation);
		localStorage.setItem("userRoleNameFk", data.userRoleNameFk);
		localStorage.setItem("userTypeFk", data.userTypeFk);
		localStorage.setItem("departmentFk", data.departmentFk);
        

        window.location.href = "/swrpmis/home";
    }
    catch(error){
      console.error("Login error:", error);
      setErrorMessage(error.message || "Login failed. Please try again later.")
    }
    finally{
      setLoading(false);
    }
  };

  // Add this function to handle forgot password click
  const handleForgotPassword = (e) => {
    e.preventDefault();
    navigate('/forgot-password'); // Navigate to forgot password page
  };

  return (
    // <div className={styles.container}>
    //   <div className={styles.loginSection}>
    //     <div className={styles.loginSectionOverlay}>
    //       <div className={styles.loginBox}>
    //         <div className={styles.loginboxInner}>
    //           <div className={styles.logo}>
    //             <img src={logo} alt="Logo" />
    //             <h5>Login</h5>
    //           </div>
    //           <div className={styles.loginForm}>
    //             <form onSubmit={handleSubmit}>
    //               <div className="formField">
    //                 <label>Username: </label>
    //                 <input 
    //                 type="text" 
    //                 name="username"
    //                 value={formData.username}
    //                 onChange={handleChange}
    //                 required
    //                 />
    //               </div>
    //               <div className="formField">
    //                 <label>Password: </label>
    //                 <input 
    //                 type="password" 
    //                 name="password"
    //                 value={formData.password}
    //                 onChange={handleChange}
    //                 required
    //                 />
    //               </div>
    //               <div className="formField">
    //                 <div className="checkboxRow">
    //                   <input 
    //                   type="checkbox" 
    //                   name="rememberMe"
    //                   checked={formData.rememberMe}
    //                   onChange={handleChange}
    //                   />
    //                   <span>Remember Me</span>
    //                 </div>
    //               </div>

    //               {errorMessage && (
    //                 <div className={styles.error}>{errorMessage}</div>
    //               )}

    //               <div className="formField align-center">
    //                 <button type="submit" className="btn btn-primary" disabled={loading}>
    //                   {loading ? "Logging in..." : "LOGIN"}
    //                 </button>
    //               </div>
    //               <div className="formField align-center">
    //                   {/* Update this line to use onClick instead of href */}
    //                   <a href="#" onClick={handleForgotPassword}>Forgot Password?</a>
    //               </div>
    //             </form>
    //           </div>
    //         </div>
    //       </div>
    //     </div>
    //   </div>
    // </div>


      <div className={styles.page}>

            <div className={styles.header}>

                Welcome to South Western Railway PMIS

            </div>

            <div className={styles.mainCard}>

                {/* LEFT IMAGE SLIDER */}

                <div className={styles.sliderSection}>

                    <img

                        src={slides[currentSlide]}

                        alt="Railway"

                        className={styles.sliderImage}

                    />

                    <button
                        className={`${styles.arrow} ${styles.left}`}
                        onClick={previousSlide}
                    >
                        &#10094;
                    </button>

                    <button
                        className={`${styles.arrow} ${styles.right}`}
                        onClick={nextSlide}
                    >
                        &#10095;
                    </button>

                    <div className={styles.dots}>

                        {slides.map((_, index) => (

                            <span

                                key={index}

                                onClick={() =>
                                    setCurrentSlide(index)
                                }

                                className={
                                    index === currentSlide
                                        ? styles.activeDot
                                        : styles.dot
                                }

                            />

                        ))}

                    </div>

                </div>

                {/* RIGHT LOGIN */}

                <div className={styles.loginSection}>

                    <div className={styles.logoCircle}>

                        <img
                            src={logo}
                            alt="logo"
                        />

                    </div>

                    <h2>
                        South Western Railways
                    </h2>

                    <h3>
                        SIGN IN
                    </h3>

                    <form onSubmit={handleSubmit}>

                        <div className={styles.formGroup}>

                            <label>
                                Username
                            </label>

                            <input
                                type="text"
                                name="username"
                                value={formData.username}
                                onChange={handleChange}
                                required
                            />

                        </div>

                        <div className={styles.formGroup}>

                            <label>
                                Password
                            </label>

                            <input
                                type="password"
                                name="password"
                                value={formData.password}
                                onChange={handleChange}
                                required
                            />

                        </div>

                        <div className={styles.checkboxRow}>

                            <input
                                type="checkbox"
                                name="rememberMe"
                                checked={formData.rememberMe}
                                onChange={handleChange}
                            />

                            <span>
                                Remember Me
                            </span>

                        </div>

                        {errorMessage && (

                            <div className={styles.error}>

                                {errorMessage}

                            </div>

                        )}

                        <button
                            className={styles.loginBtn}
                            disabled={loading}
                        >

                            {
                                loading
                                    ? "Logging In..."
                                    : "LOGIN"
                            }

                        </button>

                        <a
                            href="#"
                            onClick={handleForgotPassword}
                            className={styles.forgot}
                        >

                            Forgot Password?

                        </a>

                    </form>

                </div>

            </div>

        </div>
  );
}
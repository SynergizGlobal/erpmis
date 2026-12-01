import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './ForgotPassword.module.css';
import logo from "../../assets/images/swr-logo.png";
import { API_BASE_URL } from "../../config";

export default function ForgotPassword() {
  const navigate = useNavigate();

  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/forgot/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emailId: email })
      });

      const data = await res.json(); 

      if (!res.ok || !data.success) {
        throw new Error(data.message);
      }

      setMessage(data.message); 
      setStep('otp');

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  
  
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/forgot/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emailId: email, otp: otp })
      });

      const data = await res.json(); 

      if (!res.ok || !data.success) {
        throw new Error(data.message);
      }

      setMessage(data.message);
      setStep('reset');

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  
  
  const handleResetPassword = async (e) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (newPassword.length < 4) {
      setError("Password must be at least 4 characters");
      return;
    }

    setError('');
    setMessage('');
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/forgot/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emailId: email,
          newPassword,
          confirmPassword
        })
      });

      const data = await res.json(); 

      if (!res.ok || !data.success) {
        throw new Error(data.message);
      }

      setMessage(data.message);

      setTimeout(() => {
        navigate('/login');
      }, 2000);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.forgotSection}>
        <div className={styles.forgotSectionOverlay}>
          <div className={styles.forgotBox}>
            <div className={styles.forgotBoxInner}>

              <div className={styles.logo}>
                <img src={logo} alt="Logo" />
                <h5>Forgot Password</h5>
              </div>

              <div className={styles.forgotForm}>

                {/* STEP 1 */}
                {step === 'email' && (
                  <form onSubmit={handleSendOtp}>
                    <div className={styles.formField}>
                      <label>Email Address</label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Enter your registered email"
                        required
                      />
                      <small>We'll send you an OTP to reset your password</small>
                    </div>

                    {error && <div className={styles.error}>{error}</div>}
                    {message && <div className={styles.success}>{message}</div>}

                    <div className={styles.formField}>
                      <button type="submit" className={styles.submitBtn} disabled={loading}>
                        {loading ? "Sending..." : "Send OTP"}
                      </button>
                    </div>

                    <div className={styles.formField}>
                      <button type="button" onClick={() => navigate('/login')} className={styles.backBtn}>
                        Back to Login
                      </button>
                    </div>
                  </form>
                )}

                {/* STEP 2 */}
                {step === 'otp' && (
                  <form onSubmit={handleVerifyOtp}>
                    <div className={styles.formField}>
                      <label>Email: {email}</label>
                      <input
                        type="text"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                        placeholder="Enter 6-digit OTP"
                        maxLength="6"
                        required
                      />
                      <small>Enter the OTP sent to your email</small>
                    </div>

                    {error && <div className={styles.error}>{error}</div>}
                    {message && <div className={styles.success}>{message}</div>}

                    <div className={styles.formField}>
                      <button type="submit" className={styles.submitBtn} disabled={loading}>
                        {loading ? "Verifying..." : "Verify OTP"}
                      </button>
                    </div>

                    <div className={styles.buttonGroup}>
                      <button type="button" onClick={() => setStep('email')} className={styles.secondaryBtn}>
                        Back
                      </button>
                      <button type="button" onClick={handleSendOtp} className={styles.resendBtn}>
                        Resend OTP
                      </button>
                    </div>
                  </form>
                )}

                {/* STEP 3 */}
                {step === 'reset' && (
                  <form onSubmit={handleResetPassword}>
                    <div className={styles.formField}>
                      <label>New Password</label>
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Enter new password"
                        required
                      />
                    </div>

                    <div className={styles.formField}>
                      <label>Confirm Password</label>
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Confirm new password"
                        required
                      />
                      <small>Password must be at least 4 characters</small>
                    </div>

                    {error && <div className={styles.error}>{error}</div>}
                    {message && <div className={styles.success}>{message}</div>}

                    <div className={styles.formField}>
                      <button type="submit" className={styles.submitBtn} disabled={loading}>
                        {loading ? "Resetting..." : "Reset Password"}
                      </button>
                    </div>

                    <div className={styles.formField}>
                      <button type="button" onClick={() => setStep('otp')} className={styles.backBtn}>
                        Back
                      </button>
                    </div>
                  </form>
                )}

              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
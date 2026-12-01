import React, { useRef } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import styles from "./RfiHome.module.css";
import greentick from "../../../assets/images/rfi/check-icon.png";

export default function RfiHome() {
  const menuRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  const isSubRoute =
    !location.pathname.endsWith("/rfi") &&
    !location.pathname.endsWith("/rfi/");

  return (
    <div
      className={`${styles.container} ${
        isSubRoute ? styles.noStyle : ""
      }`}
      ref={menuRef}
    >
      {!isSubRoute && (
        <div className={styles.rfiHomeElemenets}>
          <div className={styles.cardsSection}>

            {/* Card 1 */}
            <div className={styles.cards}>
              <div className={styles.cardInner}>
                <div className={styles.cardTop}>
                  <div className={styles.cardCount}>
                    <span className={styles.cardNumber}>5</span>
                  </div>
                  <div className={styles.cardIcon}>
                    <img src={greentick} alt="Green Tick" />
                  </div>
                </div>
                <div className={styles.cardBottom}>
                  <div className={styles.cardTitle}>
                    <span className={styles.cardText}>RFI Created</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 2 */}
            <div className={styles.cards}>
              <div className={styles.cardInner}>
                <div className={styles.cardTop}>
                  <div className={styles.cardCount}>
                    <span className={styles.cardNumber}>5</span>
                  </div>
                  <div className={styles.cardIcon}>
                    <img src={greentick} alt="Green Tick" />
                  </div>
                </div>
                <div className={styles.cardBottom}>
                  <div className={styles.cardTitle}>
                    <span className={styles.cardText}>RFI Created</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 3 */}
            <div className={styles.cards}>
              <div className={styles.cardInner}>
                <div className={styles.cardTop}>
                  <div className={styles.cardCount}>
                    <span className={styles.cardNumber}>5</span>
                  </div>
                  <div className={styles.cardIcon}>
                    <img src={greentick} alt="Green Tick" />
                  </div>
                </div>
                <div className={styles.cardBottom}>
                  <div className={styles.cardTitle}>
                    <span className={styles.cardText}>RFI Created</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 4 */}
            <div className={styles.cards}>
              <div className={styles.cardInner}>
                <div className={styles.cardTop}>
                  <div className={styles.cardCount}>
                    <span className={styles.cardNumber}>5</span>
                  </div>
                  <div className={styles.cardIcon}>
                    <img src={greentick} alt="Green Tick" />
                  </div>
                </div>
                <div className={styles.cardBottom}>
                  <div className={styles.cardTitle}>
                    <span className={styles.cardText}>RFI Created</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 5 */}
            <div className={styles.cards}>
              <div className={styles.cardInner}>
                <div className={styles.cardTop}>
                  <div className={styles.cardCount}>
                    <span className={styles.cardNumber}>5</span>
                  </div>
                  <div className={styles.cardIcon}>
                    <img src={greentick} alt="Green Tick" />
                  </div>
                </div>
                <div className={styles.cardBottom}>
                  <div className={styles.cardTitle}>
                    <span className={styles.cardText}>RFI Created</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 6 */}
            <div className={styles.cards}>
              <div className={styles.cardInner}>
                <div className={styles.cardTop}>
                  <div className={styles.cardCount}>
                    <span className={styles.cardNumber}>5</span>
                  </div>
                  <div className={styles.cardIcon}>
                    <img src={greentick} alt="Green Tick" />
                  </div>
                </div>
                <div className={styles.cardBottom}>
                  <div className={styles.cardTitle}>
                    <span className={styles.cardText}>RFI Created</span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      <Outlet />
    </div>
  );
}

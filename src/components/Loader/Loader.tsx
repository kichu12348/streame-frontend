import styles from "./Loader.module.css";

const Loader = () => {
  return (
    <div className={styles.loaderContainer}>
      <div className={styles.glowOrb}></div>
      <div className={styles.loaderContent}>
        <div className={styles.waves}>
          <div className={styles.wave}></div>
          <div className={styles.wave}></div>
          <div className={styles.wave}></div>
          <div className={styles.wave}></div>
          <div className={styles.wave}></div>
        </div>
        <span className={styles.loadingText}>Loading...</span>
      </div>
    </div>
  );
};

export default Loader;

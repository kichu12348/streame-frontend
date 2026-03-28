import styles from "./Navbar.module.css";
import { Link, useSearchParams } from "react-router-dom";

export default function Navbar() {
  const [searchParams] = useSearchParams();
  const filter = searchParams.get("filter") || "all";

  return (
    <nav className={styles.navbar}>
      <div className={styles.left}>
        <div className={styles.links}>
          <Link
            to="/"
            className={`${styles.navLink} ${filter === "all" ? styles.active : ""}`}
            id="nav-home"
          >
            Home
          </Link>
          <Link
            to="/?filter=movies"
            className={`${styles.navLink} ${filter === "movies" ? styles.active : ""}`}
            id="nav-movies"
          >
            Movies
          </Link>
          <Link
            to="/?filter=series"
            className={`${styles.navLink} ${filter === "series" ? styles.active : ""}`}
            id="nav-series"
          >
            Series
          </Link>
        </div>
      </div>
    </nav>
  );
}

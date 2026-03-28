import { Link } from "react-router-dom";
import styles from "./MediaCard.module.css";
import { FaPlay } from "react-icons/fa";
import { API } from "../../api";

interface MediaCardProps {
  id: string;
  title: string;
  type: "movie" | "series";
  coverImage: string;
  status?: string;
}

export default function MediaCard({
  id,
  title,
  type,
  coverImage,
  status,
}: MediaCardProps) {
  const isReady = status === "ready" || type === "series";
  const href = type === "movie" ? `/movie/${id}` : `/series/${id}`;

  return (
    <div className={styles.card} id={`media-card-${id}`}>
      <Link
        to={isReady ? href : "#"}
        className={styles.link}
        onClick={(e) => (isReady ? undefined : e.preventDefault())}
      >
        <div className={styles.imageWrap}>
          <img
            src={API.cover(coverImage)}
            alt={title}
            className={styles.image}
            loading="lazy"
          />
          <div className={styles.gradient} />

          <div className={styles.overlay}>
            <div className={styles.playBtn}>
              <FaPlay className={styles.playIcon} />
            </div>
          </div>

          {/* Status badge */}
          {status && status !== "ready" && (
            <div className={`${styles.badge} ${styles[status as string]}`}>
              {status === "processing" ? "Processing…" : "Pending"}
            </div>
          )}

          {/* Type tag */}
          <div className={styles.typeTag}>
            {type === "movie" ? "Movie" : "Series"}
          </div>
        </div>

        <div className={styles.info}>
          <h3 className={styles.title}>{title}</h3>
          {isReady && <span className={styles.watchNow}>Watch now →</span>}
        </div>
      </Link>
    </div>
  );
}

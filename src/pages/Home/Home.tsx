import { useEffect, useState } from "react";
import styles from "./Home.module.css";
import MediaRow from "../../components/MediaRow/MediaRow";
import Navbar from "../../components/Navbar/Navbar";
import { API, type Movie, type Series } from "../../api";
import { Link, useSearchParams } from "react-router-dom";
import { FaPlay } from "react-icons/fa";
import {
  HiOutlineInformationCircle,
  HiOutlineFilm,
  HiOutlineDesktopComputer,
  HiOutlineClock,
} from "react-icons/hi";

export default function Home() {
  const [searchParams] = useSearchParams();
  const filter = searchParams.get("filter") || "all";

  const [movies, setMovies] = useState<Movie[]>([]);
  const [seriesList, setSeriesList] = useState<Series[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [moviesRes, seriesRes] = await Promise.all([
          fetch(API.listMovies),
          fetch(API.listSeries),
        ]);
        const moviesData: Movie[] = await moviesRes.json();
        const seriesData: Series[] = await seriesRes.json();
        setMovies(moviesData);
        setSeriesList(seriesData);
      } catch (err) {
        console.error("Failed to fetch media:", err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const readyMovies = movies.filter((m) => m.status === "ready");
  const processingMovies = movies.filter((m) => m.status !== "ready");

  const showMovies = filter === "all" || filter === "movies";
  const showSeries = filter === "all" || filter === "series";

  // Pick a hero item dynamically based on the current filter
  let heroItem: Movie | Series | null = null;
  let heroType: "movie" | "series" = "movie";

  if (filter === "series") {
    heroItem = seriesList[0] || null;
    heroType = "series";
  } else {
    heroItem = readyMovies[0] || movies[0] || seriesList[0] || null;
    heroType =
      heroItem && movies.some((m) => m.id === heroItem?.id)
        ? "movie"
        : "series";
  }

  return (
    <div className={styles.page}>
      <Navbar />

      <section className={styles.hero} id="hero-section">
        {heroItem ? (
          <>
            <div className={styles.heroBg}>
              <img
                src={API.cover(heroItem.coverImage)}
                alt=""
                className={styles.heroBgImg}
              />
              <div className={styles.heroOverlay} />
              <div className={styles.heroVignette} />
            </div>
            <div className={styles.heroContent}>
              <div className={styles.heroTag}>
                Featured {heroType === "series" ? "Series" : "Movie"}
              </div>
              <h1 className={styles.heroTitle}>{heroItem.title}</h1>
              <p className={styles.heroSub}>
                Stream in high quality with multi-audio and subtitle support
              </p>
              <div className={styles.heroBtns}>
                <Link
                  to={
                    heroType === "series"
                      ? `/series/${heroItem.id}`
                      : `/movie/${heroItem.id}`
                  }
                  className={styles.heroPlayBtn}
                  id="hero-play-btn"
                >
                  <FaPlay />{" "}
                  {heroType === "series" ? "View Episodes" : "Play Now"}
                </Link>
                <button className={styles.heroInfoBtn} id="hero-info-btn">
                  <HiOutlineInformationCircle size={20} /> More Info
                </button>
              </div>
            </div>
          </>
        ) : loading ? (
          <div className={styles.heroSkeleton}>
            <div className={`skeleton ${styles.skeletonTitle}`} />
            <div className={`skeleton ${styles.skeletonSub}`} />
            <div className={`skeleton ${styles.skeletonBtn}`} />
          </div>
        ) : (
          <div className={styles.heroEmpty}>
            <h1 className={styles.heroTitle}>Welcome to StreamE</h1>
            <p className={styles.heroSub}>
              Upload some movies or series to get started
            </p>
          </div>
        )}
      </section>

      {/* Content Rows */}
      <div className={styles.content}>
        {loading ? (
          <div className={styles.loadingRows}>
            {[1, 2].map((i) => (
              <div key={i} className={styles.skeletonRow}>
                <div className={`skeleton ${styles.skeletonRowTitle}`} />
                <div className={styles.skeletonCards}>
                  {[1, 2, 3, 4, 5].map((j) => (
                    <div
                      key={j}
                      className={`skeleton ${styles.skeletonCard}`}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <>
            {showMovies && readyMovies.length > 0 && (
              <MediaRow
                title={
                  <>
                    <HiOutlineFilm
                      size={24}
                      style={{
                        marginRight: "8px",
                        verticalAlign: "middle",
                        marginTop: "-4px",
                      }}
                    />{" "}
                    Movies
                  </>
                }
                items={readyMovies.map((m) => ({
                  ...m,
                  type: "movie" as const,
                }))}
                delay={100}
              />
            )}

            {showSeries && seriesList.length > 0 && (
              <MediaRow
                title={
                  <>
                    <HiOutlineDesktopComputer
                      size={24}
                      style={{
                        marginRight: "8px",
                        verticalAlign: "middle",
                        marginTop: "-4px",
                      }}
                    />{" "}
                    Series
                  </>
                }
                items={seriesList.map((s) => ({
                  ...s,
                  type: "series" as const,
                }))}
                delay={200}
              />
            )}

            {showMovies && processingMovies.length > 0 && (
              <MediaRow
                title={
                  <>
                    <HiOutlineClock
                      size={24}
                      style={{
                        marginRight: "8px",
                        verticalAlign: "middle",
                        marginTop: "-4px",
                      }}
                    />{" "}
                    Processing
                  </>
                }
                items={processingMovies.map((m) => ({
                  ...m,
                  type: "movie" as const,
                }))}
                delay={300}
              />
            )}

            {((showMovies && movies.length === 0) ||
              (showSeries && seriesList.length === 0)) &&
              !loading &&
              movies.length === 0 &&
              seriesList.length === 0 && (
                <div className={styles.emptyState}>
                  <div className={styles.emptyIcon}>
                    <HiOutlineFilm />
                  </div>
                  <h2>Nothing here yet</h2>
                  <p>
                    Upload movies and series using the upload dashboard to see
                    them here.
                  </p>
                </div>
              )}
          </>
        )}
      </div>
    </div>
  );
}

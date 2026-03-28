import { useParams, Link } from "react-router-dom";
import styles from "./SeriesDetail.module.css";
import { useEffect, useState, useRef } from "react";
import { API, type Series, type Episode } from "../../api";
import { HiArrowLeft, HiOutlineEmojiSad, HiChevronDown } from "react-icons/hi";
import { FaPlay } from "react-icons/fa";

export default function SeriesDetail() {
  const { id } = useParams<{ id: string }>();
  const [seriesData, setSeriesData] = useState<Series | null>(null);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [availableSeasons, setAvailableSeasons] = useState<number[]>([]);
  const [totalEpisodes, setTotalEpisodes] = useState<number>(0);
  const [lastWatchedEpisode, setLastWatchedEpisode] = useState<string | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedSeason, setSelectedSeason] = useState<number | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSeriesEpisodeClick = (episodeId: string) => {
    // this stores to local storage the last episode the user
    // clicked on for this series, so that when they come back to
    //  the series page, we can highlight that episode or show a "Continue Watching" button
    // also the last season they were on, so we can open that season by default
    const lastWatched = {
      episodeId,
      seasonNumber: selectedSeason,
    };
    localStorage.setItem(`lastWatched_${id}`, JSON.stringify(lastWatched));
  };

  const loadLastWatched = () => {
    const data = localStorage.getItem(`lastWatched_${id}`);
    if (data) {
      try {
        const { episodeId, seasonNumber } = JSON.parse(data);
        setLastWatchedEpisode(episodeId);
        return seasonNumber;
      } catch {
        // ignore parsing errors
      }
    }
    return null;
  };

  useEffect(() => {
    if (!id) return;

    const load = async () => {
      try {
        const savedSeason = loadLastWatched();

        const [seriesRes, seasonsRes] = await Promise.all([
          fetch(API.getSeries(id)),
          fetch(API.getSeasonsSeries(id)),
        ]);

        if (seriesRes.ok) {
          const allSeries: Series = await seriesRes.json();
          setSeriesData(allSeries);

          let seasonNumbers: number[] = [];
          let totalCount = 0;

          if (seasonsRes.ok) {
            const seasonsData = await seasonsRes.json();
            const seasonsArr = Array.isArray(seasonsData)
              ? seasonsData
              : [seasonsData];
            seasonNumbers = seasonsArr.map((s: any) => s.seasonNumber);
            totalCount = seasonsArr.reduce(
              (acc: number, s: any) => acc + (s.episodeCount || 0),
              0,
            );

            setAvailableSeasons(seasonNumbers);
            setTotalEpisodes(totalCount);
          }

          let targetSeason = savedSeason;
          if (seasonNumbers.length > 0) {
            if (!targetSeason || !seasonNumbers.includes(targetSeason)) {
              targetSeason = Math.min(...seasonNumbers);
            }
          }

          if (targetSeason !== null) {
            setSelectedSeason(targetSeason);
          }
        } else {
          setError("Series not found");
        }
      } catch {
        setError("Failed to load series");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  // When selectedSeason changes, fetch new episodes for that season
  useEffect(() => {
    if (id && selectedSeason !== null) {
      const fetchEpisodesForSeason = async () => {
        try {
          const epsRes = await fetch(
            API.getSeriesEpisodesBySeason(id, selectedSeason),
          );
          if (epsRes.ok) {
            const eps = await epsRes.json();
            setEpisodes(eps);
          }
        } catch (err) {
          console.error("Failed to fetch episodes for season", err);
        }
      };

      fetchEpisodesForSeason();
    }
  }, [id, selectedSeason]);

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles.container}>
          <div className={`skeleton ${styles.skeletonHero}`} />
          <div className={`skeleton ${styles.skeletonTitle}`} />
          <div className={styles.skeletonEps}>
            {[1, 2, 3].map((i) => (
              <div key={i} className={`skeleton ${styles.skeletonEp}`} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !seriesData) {
    return (
      <div className={styles.page}>
        <div className={styles.errorState}>
          <h2
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              justifyContent: "center",
            }}
          >
            <HiOutlineEmojiSad /> {error || "Something went wrong"}
          </h2>
          <Link to="/" className={styles.backBtn}>
            <HiArrowLeft /> Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      {/* Hero */}
      <div className={styles.hero}>
        <div className={styles.heroBg}>
          <img
            src={API.cover(seriesData.coverImage)}
            alt=""
            className={styles.heroBgImg}
          />
          <div className={styles.heroOverlay} />
        </div>
        <div className={styles.heroContent}>
          <Link to="/" className={styles.backLink} id="series-back-btn">
            <HiArrowLeft />
            <span>Back</span>
          </Link>
          <h1 className={styles.title}>{seriesData.title}</h1>
          {seriesData.description && (
            <p className={styles.description}>{seriesData.description}</p>
          )}
          <div className={styles.metaRow}>
            <span className={styles.metaTag}>
              {availableSeasons.length} Season
              {availableSeasons.length !== 1 ? "s" : ""}
            </span>
            <span className={styles.metaTag}>
              {totalEpisodes} Episode{totalEpisodes !== 1 ? "s" : ""}
            </span>
          </div>
        </div>
      </div>

      {/* Episodes */}
      <div className={styles.container}>
        {availableSeasons.length === 0 && (
          <div className={styles.emptyEpisodes}>
            <p>No episodes uploaded yet.</p>
          </div>
        )}
        {availableSeasons.length > 0 && selectedSeason !== null && (
          <section className={styles.seasonSection}>
            <div className={styles.seasonDropdownContainer}>
              <h2 className={styles.seasonTitle} style={{ margin: 0 }}>
                Season
              </h2>
              <div className={styles.customDropdown} ref={dropdownRef}>
                <button
                  className={styles.dropdownToggle}
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                >
                  Season {selectedSeason}{" "}
                  <HiChevronDown
                    className={`${styles.dropdownIcon} ${isDropdownOpen ? styles.open : ""}`}
                  />
                </button>
                {isDropdownOpen && (
                  <div className={styles.dropdownMenu}>
                    {availableSeasons.map((sNumber) => (
                      <button
                        key={sNumber}
                        className={`${styles.dropdownItem} ${selectedSeason === sNumber ? styles.activeItem : ""}`}
                        onClick={() => {
                          setSelectedSeason(sNumber);
                          setIsDropdownOpen(false);
                        }}
                      >
                        Season {sNumber}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className={styles.episodeGrid}>
              {[...episodes]
                .sort((a, b) => a.episodeNumber - b.episodeNumber)
                .map((ep) => (
                  <Link
                    key={ep.id}
                    to={`/episode/${ep.id}`}
                    className={`${styles.episodeCard} ${ep.status !== "ready" ? styles.notReady : ""}`}
                    id={`episode-${ep.id}`}
                    onClick={() =>
                      ep.status === "ready" && handleSeriesEpisodeClick(ep.id)
                    }
                    state={{
                      seriesId: id,
                      type: "episode",
                    }}
                  >
                    <div className={styles.epNumber}>
                      E{String(ep.episodeNumber).padStart(2, "0")}
                    </div>
                    <div className={styles.epInfo}>
                      <span className={styles.epTitle}>
                        Episode {ep.episodeNumber}
                      </span>
                      {ep.status !== "ready" && (
                        <span
                          className={styles.epStatus}
                          data-status={ep.status}
                        >
                          {ep.status === "pending" ? "Processing…" : "Pending"}
                        </span>
                      )}
                      {lastWatchedEpisode === ep.id && (
                        <div className={styles.continueBadge}>
                          <span>Continue Watching</span>
                        </div>
                      )}
                    </div>
                    {ep.status === "ready" && (
                      <div className={styles.epPlay}>
                        <FaPlay />
                      </div>
                    )}
                  </Link>
                ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

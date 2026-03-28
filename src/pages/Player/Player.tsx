import { useParams, Link, useLocation } from "react-router-dom";
import { lazy, Suspense } from "react";
import styles from "./Player.module.css";
import { useEffect, useState, useRef } from "react";
import { API, type Movie, type Episode } from "../../api";
import { HiArrowLeft, HiOutlineEmojiSad, HiChevronDown } from "react-icons/hi";
import { FaPlay } from "react-icons/fa";

const VideoPlayer = lazy(
  () => import("../../components/VideoPlayer/VideoPlayer"),
);

export default function Player() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const seriesId = location.state?.seriesId;
  const type = location.pathname.startsWith("/episode") ? "episode" : "movie";

  const [media, setMedia] = useState<Movie | Episode | null>(null);
  const [seriesTitle, setSeriesTitle] = useState<string | null>(null);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [availableSeasons, setAvailableSeasons] = useState<number[]>([]);
  const [selectedSeason, setSelectedSeason] = useState<number | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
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

  useEffect(() => {
    if (!id) return;

    const load = async () => {
      try {
        const url = type === "movie" ? API.getMovie(id) : API.getEpisode(id);
        const res = await fetch(url);
        if (!res.ok) {
          setError("Media not found");
          return;
        }
        const data = await res.json();
        setMedia(data);

        // Fetch series title and episodes if it's an episode
        if (type === "episode" && data.seriesId) {
          const sId = seriesId || data.seriesId;

          const seriesRes = await fetch(API.getSeries(sId));
          if (seriesRes.ok) {
            const seriesData = await seriesRes.json();
            setSeriesTitle(seriesData.title);
          }

          // Fetch available seasons
          const seasonsRes = await fetch(API.getSeasonsSeries(sId));
          if (seasonsRes.ok) {
            const seasonsData = await seasonsRes.json();
            // backend returns [{ seasonNumber: 1, episodeCount: N }, ...]
            const seasonNumbers: number[] = (
              Array.isArray(seasonsData) ? seasonsData : [seasonsData]
            ).map((s: { seasonNumber: number }) => s.seasonNumber);
            setAvailableSeasons(seasonNumbers);

            // Set initial selected season to the current episode's season
            const initialSeason = data.seasonNumber;
            setSelectedSeason(initialSeason);

            // Fetch episodes for the current season
            const epsRes = await fetch(
              API.getSeriesEpisodesBySeason(sId, initialSeason),
            );
            if (epsRes.ok) {
              const eps = await epsRes.json();
              setEpisodes(eps);
            }
          }
        }
      } catch (err) {
        console.error("Failed to load media data", err);
        setError("Failed to load media data");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [type, id]);

  // When selectedSeason changes, fetch new episodes for that season
  useEffect(() => {
    if (
      type === "episode" &&
      selectedSeason !== null &&
      media &&
      "seriesId" in media
    ) {
      const fetchEpisodesForSeason = async () => {
        try {
          const epsRes = await fetch(
            API.getSeriesEpisodesBySeason(media.seriesId, selectedSeason),
          );
          if (epsRes.ok) {
            const eps = await epsRes.json();
            setEpisodes(eps);
          }
        } catch (err) {
          console.error("Failed to fetch episodes for season", err);
        }
      };

      // We only want to fetch if the newly selected season episodes are not already loaded
      // Actually we're clearing and reloading.
      fetchEpisodesForSeason();
    }
  }, [selectedSeason]);

  const handleSeriesEpisodeClick = (episodeId: string) => {
    // this stores to local storage the last episode the user
    // clicked on for this series, so that when they come back to
    //  the series page, we can highlight that episode or show a "Continue Watching" button
    // also the last season they were on, so we can open that season by default
    const lastWatched = {
      episodeId,
      seasonNumber: selectedSeason,
    };
    localStorage.setItem(
      `lastWatched_${seriesId}`,
      JSON.stringify(lastWatched),
    );
  };

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles.container}>
          <div className={`skeleton ${styles.skeletonPlayer}`} />
          <div className={`skeleton ${styles.skeletonTitle}`} />
          <div className={`skeleton ${styles.skeletonMeta}`} />
        </div>
      </div>
    );
  }

  if (error || !media) {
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

  const isMovie = type === "movie";
  const movie = media as Movie;
  const episode = media as Episode;

  // Build streaming URL (M3U8)
  const videoSrc = isMovie
    ? `${API.streamMovie(media.id)}/hls/playlist.m3u8`
    : `${API.streamEpisode(media.id)}/hls/playlist.m3u8`;

  // Build subtitle tracks
  const subtitleTracks =
    media.subtitles?.map((file) => ({
      kind: "subtitles",
      src: isMovie
        ? API.streamMovieSubs(media.id, file)
        : API.streamEpisodeSubs(media.id, file),
      srcLang: file.replace(".vtt", "").replace(".srt", ""),
      label: file.replace(".vtt", "").replace(".srt", ""),
    })) || [];

  const title = isMovie
    ? movie.title
    : seriesTitle
      ? `${seriesTitle} - S${episode.seasonNumber} E${episode.episodeNumber}`
      : `Season ${episode.seasonNumber} Episode ${episode.episodeNumber}`;

  // We no longer group episodes by season since `episodes` only contains the currently selected season's episodes
  const sortedEpisodes = [...episodes].sort(
    (a, b) => a.episodeNumber - b.episodeNumber,
  );

  return (
    <div className={styles.page}>
      {/* Back navigation */}
      <div className={styles.topBar}>
        <Link
          to={isMovie ? "/" : `/series/${episode.seriesId}`}
          className={styles.backLink}
          id="player-back-btn"
        >
          <HiArrowLeft />
          <span>Back</span>
        </Link>
      </div>

      <div className={styles.container}>
        {/* Player */}
        <div className={styles.playerSection}>
          <Suspense
            fallback={<div className={`skeleton ${styles.skeletonPlayer}`} />}
          >
            <VideoPlayer
              src={videoSrc}
              vidId={id}
              poster={isMovie ? API.cover(movie.coverImage) : undefined}
              tracks={subtitleTracks}
              seriesId={!isMovie ? seriesId : undefined}
            />
          </Suspense>
        </div>

        {/* Info */}
        <div className={styles.infoSection}>
          <div className={styles.infoMain}>
            <h1 className={styles.title} id="player-title">
              {title}
            </h1>
            <div className={styles.metaRow}>
              <span className={styles.statusBadge} data-status={media.status}>
                {media.status === "ready" ? "● Streaming" : media.status}
              </span>
            </div>
          </div>
        </div>

        {!isMovie && availableSeasons.length > 0 && selectedSeason !== null && (
          <div style={{ marginTop: "2rem" }}>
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
                      {availableSeasons
                        .sort((a, b) => a - b)
                        .map((sNumber) => (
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
                {sortedEpisodes.map((ep) => {
                  const isCurrent = media.id === ep.id;
                  return (
                    <Link
                      key={ep.id}
                      to={isCurrent ? "#" : `/episode/${ep.id}`}
                      className={`${styles.episodeCard} ${ep.status !== "ready" ? styles.notReady : ""} ${isCurrent ? styles.playing : ""}`}
                      id={`episode-${ep.id}`}
                      onClick={
                        isCurrent
                          ? (e) => {
                              e.preventDefault();
                            }
                          : () => {
                              if (ep.status === "ready") {
                                handleSeriesEpisodeClick(ep.id);
                              }
                            }
                      }
                      state={{
                        seriesId: episode.seriesId,
                        type: "episode",
                      }}
                    >
                      <div className={styles.epNumber}>
                        {isCurrent ? (
                          <div className={styles.playingAnim}>
                            <span></span>
                            <span></span>
                            <span></span>
                            <span></span>
                          </div>
                        ) : (
                          `E${String(ep.episodeNumber).padStart(2, "0")}`
                        )}
                      </div>
                      <div className={styles.epInfo}>
                        <span className={styles.epTitle}>
                          Episode {ep.episodeNumber}
                        </span>
                        <span
                          className={styles.epStatus}
                          data-status={ep.status}
                        >
                          {ep.status === "ready"
                            ? isCurrent
                              ? "Now Playing"
                              : "Ready to watch"
                            : ep.status === "pending"
                              ? "Processing…"
                              : "Pending"}
                        </span>
                      </div>
                      {ep.status === "ready" && !isCurrent && (
                        <div className={styles.epPlay}>
                          <FaPlay />
                        </div>
                      )}
                    </Link>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

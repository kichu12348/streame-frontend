import { useRef, useEffect, useState, useCallback } from "react";
import styles from "./VideoPlayer.module.css";
import {
  HiPlay,
  HiPause,
  HiVolumeUp,
  HiVolumeOff,
  HiOutlineArrowsExpand,
  HiOutlineChatAlt2,
  HiOutlineMusicNote,
  HiFastForward,
  HiRewind,
} from "react-icons/hi";
import { MdFullscreenExit } from "react-icons/md";
import { FaPlay } from "react-icons/fa";

import Hls from "hls.js";

interface Track {
  kind: string;
  src: string;
  srcLang: string;
  label: string;
}

interface VideoPlayerProps {
  src: string;
  vidId: string | undefined;
  seriesId?: string;
  poster?: string;
  tracks?: Track[];
}

function formatTime(seconds: number) {
  if (isNaN(seconds)) return "0:00";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) {
    return `${h}:${m < 10 ? "0" : ""}${m}:${s < 10 ? "0" : ""}${s}`;
  }
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

function Debounce(func: Function, timeout = 300) {
  let timer: ReturnType<typeof setTimeout>;
  return (...args: unknown[]) => {
    clearTimeout(timer);
    timer = setTimeout(() => func(...args), timeout);
  };
}

function SaveProgress(time: number, key: string) {
  localStorage.setItem(`vid-p-${key}`, time.toString());
}

const DebouncedSaveProgress = Debounce(SaveProgress, 1000);

export default function VideoPlayer({
  src,
  vidId,
  poster,
  tracks,
  seriesId,
}: VideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const timelineRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controlsTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [isDragging, setIsDragging] = useState(false);
  const [hoverPosition, setHoverPosition] = useState<number | null>(null);

  const [showSubtitlesMenu, setShowSubtitlesMenu] = useState(false);
  const [activeSubtitle, setActiveSubtitle] = useState<number>(-1);

  const [showAudioMenu, setShowAudioMenu] = useState(false);
  const [hlsAudioTracks, setHlsAudioTracks] = useState<
    { id: number; name: string; lang: string }[]
  >([]);
  const [activeAudio, setActiveAudio] = useState<number>(-1);

  const [showControls, setShowControls] = useState(true);

  const [indicator, setIndicator] = useState<{
    id: number;
    type: "volume" | "forward" | "backward";
    value?: number;
  } | null>(null);
  const indicatorTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  const showIndicator = useCallback(
    (type: "volume" | "forward" | "backward", value?: number) => {
      setIndicator({ id: Date.now() + Math.random(), type, value });
      if (indicatorTimeoutRef.current)
        clearTimeout(indicatorTimeoutRef.current);
      indicatorTimeoutRef.current = setTimeout(() => setIndicator(null), 800);
    },
    [],
  );

  const scheduleHide = useCallback(() => {
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      if (!showSubtitlesMenu && !showAudioMenu) setShowControls(false);
    }, 2800);
  }, [showSubtitlesMenu, showAudioMenu]);

  const handleMouseMove = useCallback(() => {
    setShowControls(true);
    if (isPlaying) scheduleHide();
  }, [isPlaying, scheduleHide]);

  const handleMouseLeave = () => {
    if (isPlaying && !showSubtitlesMenu && !showAudioMenu)
      setShowControls(false);
  };

  useEffect(() => {
    if (!videoRef.current) return;
    const video = videoRef.current;

    setIsPlaying(false);
    setShowControls(true);

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    if (Hls.isSupported() && src.endsWith(".m3u8")) {
      const hls = new Hls();
      hlsRef.current = hls;

      hls.loadSource(src);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (hls.audioTracks && hls.audioTracks.length > 1) {
          setHlsAudioTracks(
            hls.audioTracks.map((t, i) => ({
              id: t.id,
              name: t.name,
              lang: t.lang || `track-${i}`,
            })),
          );
          setActiveAudio(hls.audioTrack);
        } else {
          setHlsAudioTracks([]);
        }
      });

      hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, () => {
        if (hls.audioTracks && hls.audioTracks.length > 1) {
          setHlsAudioTracks(
            hls.audioTracks.map((t, i) => ({
              id: t.id,
              name: t.name,
              lang: t.lang || `track-${i}`,
            })),
          );
        } else {
          setHlsAudioTracks([]);
        }
      });

      hls.on(Hls.Events.AUDIO_TRACK_SWITCHED, (_, data) => {
        setActiveAudio(data.id);
      });
    } else {
      video.src = src;
      video.load();
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [src]);

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setShowControls(true);
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    } else {
      videoRef.current.play().catch(console.error);
      scheduleHide();
      drawAmbientBlur();
    }
    setIsPlaying((p) => !p);
  };

  const drawAmbientBlur = useCallback(() => {
    if (
      videoRef.current &&
      canvasRef.current &&
      !videoRef.current.paused &&
      !videoRef.current.ended
    ) {
      const ctx = canvasRef.current.getContext("2d");
      if (ctx) {
        ctx.drawImage(
          videoRef.current,
          0,
          0,
          canvasRef.current.width,
          canvasRef.current.height,
        );
      }
      animationFrameRef.current = requestAnimationFrame(drawAmbientBlur);
    }
  }, []);

  useEffect(() => {
    if (isPlaying) {
      drawAmbientBlur();
    } else if (animationFrameRef.current !== null) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    return () => {
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying, drawAmbientBlur]);

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const time = videoRef.current.currentTime;
      setCurrentTime(time);

      // Save progress to local storage
      try {
        DebouncedSaveProgress(time, vidId || "unknown");
      } catch (e) {
        console.error("Could not save video progress", e);
      }
    }
  };

  const handleSubtitleLoaded = (idx: number) => {
    if (!videoRef.current) return;
    const trackElements = videoRef.current.querySelectorAll("track");
    for (let i = 0; i < trackElements.length; i++) {
      if (trackElements[i].track) {
        trackElements[i].track.mode = i === idx ? "showing" : "hidden";
      }
    }
    setActiveSubtitle(idx);
  };

  const handleAudioLoaded = (idx: number) => {
    setActiveAudio(idx);
    if (hlsRef.current) {
      hlsRef.current.audioTrack = idx;
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);

      // Hide all text tracks initially
      const textTracks = videoRef.current.textTracks;
      for (let i = 0; i < textTracks.length; i++) {
        textTracks[i].mode = "hidden";
      }

      // Restore progress from local storage
      try {
        const savedTime = localStorage.getItem(`vid-p-${vidId}`);
        if (savedTime) {
          const parsedTime = parseFloat(savedTime);
          // Don't restore if video was basically finished (less than 2s remaining)
          if (
            !isNaN(parsedTime) &&
            parsedTime > 0 &&
            parsedTime < videoRef.current.duration - 2
          ) {
            videoRef.current.currentTime = parsedTime;
            setCurrentTime(parsedTime);
          }
        }

        const $_id = seriesId || vidId;
        if ($_id) {
          const savedAudio = localStorage.getItem(`vid-a-${$_id}`);
          if (savedAudio) handleAudioLoaded(parseInt(savedAudio));
          const savedSubtitle = localStorage.getItem(`vid-s-${$_id}`);
          if (savedSubtitle) handleSubtitleLoaded(parseInt(savedSubtitle));
        }
      } catch (e) {
        console.error("Could not restore video progress", e);
      }

      videoRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  };

  const updateTimelineProgress = useCallback(
    (e: React.MouseEvent | MouseEvent) => {
      if (!timelineRef.current || !videoRef.current) return;
      const bounds = timelineRef.current.getBoundingClientRect();
      const pct = Math.max(
        0,
        Math.min(1, (e.clientX - bounds.left) / bounds.width),
      );
      const newTime = pct * duration;

      setCurrentTime(newTime);
      videoRef.current.currentTime = newTime;
    },
    [duration],
  );

  const handleTimelineMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    setIsDragging(true);
    updateTimelineProgress(e);
  };

  const handleTimelineMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineRef.current) return;
    const bounds = timelineRef.current.getBoundingClientRect();
    const pct = Math.max(
      0,
      Math.min(1, (e.clientX - bounds.left) / bounds.width),
    );
    setHoverPosition(pct);
  };

  const handleTimelineMouseLeave = () => {
    if (!isDragging) {
      setHoverPosition(null);
    }
  };

  useEffect(() => {
    const handleWindowMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      if (timelineRef.current) {
        const bounds = timelineRef.current.getBoundingClientRect();
        const pct = Math.max(
          0,
          Math.min(1, (e.clientX - bounds.left) / bounds.width),
        );
        setHoverPosition(pct);
      }
      updateTimelineProgress(e);
    };

    const handleWindowMouseUp = (e: MouseEvent) => {
      if (!isDragging) return;
      setIsDragging(false);
      updateTimelineProgress(e);
      setHoverPosition(null);
    };

    if (isDragging) {
      window.addEventListener("mousemove", handleWindowMouseMove);
      window.addEventListener("mouseup", handleWindowMouseUp);
    }

    return () => {
      window.removeEventListener("mousemove", handleWindowMouseMove);
      window.removeEventListener("mouseup", handleWindowMouseUp);
    };
  }, [isDragging, updateTimelineProgress]);

  const toggleMute = () => {
    if (!videoRef.current) return;
    const next = !isMuted;
    setIsMuted(next);
    videoRef.current.muted = next;

    if (volume === 0 && !next) {
      setVolume(1);
      videoRef.current.volume = 1;
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    const mute = val === 0;
    setIsMuted(mute);

    if (videoRef.current) {
      videoRef.current.volume = val;
      videoRef.current.muted = mute;
    }
  };

  const changeVolume = (delta: number) => {
    let newVol = Math.max(0, Math.min(1, volume + delta));
    setVolume(newVol);
    const mute = newVol === 0;
    setIsMuted(mute);
    showIndicator("volume", Math.round(newVol * 100));

    if (videoRef.current) {
      videoRef.current.volume = newVol;
      videoRef.current.muted = mute;
    }
  };

  const skipTime = (amount: number) => {
    if (videoRef.current) {
      let newTime = Math.max(
        0,
        Math.min(duration, videoRef.current.currentTime + amount),
      );
      videoRef.current.currentTime = newTime;
      setCurrentTime(newTime);
      showIndicator(amount > 0 ? "forward" : "backward");
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen().catch(console.error);
    } else {
      document.exitFullscreen().catch(console.error);
    }
  };

  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const changeSubtitle = (idx: number) => {
    if (!videoRef.current) return;
    const trackElements = videoRef.current.querySelectorAll("track");
    for (let i = 0; i < trackElements.length; i++) {
      if (trackElements[i].track) {
        trackElements[i].track.mode = i === idx ? "showing" : "hidden";
      }
    }
    setActiveSubtitle(idx);
    const $_id = seriesId || vidId;
    if ($_id) {
      localStorage.setItem(`vid-s-${$_id}`, idx.toString());
    }
    setShowSubtitlesMenu(false);
  };

  const changeAudio = (idx: number) => {
    setActiveAudio(idx);
    const $_id = seriesId || vidId;
    if ($_id) {
      localStorage.setItem(`vid-a-${$_id}`, idx.toString());
    }
    setShowAudioMenu(false);

    if (hlsRef.current) {
      hlsRef.current.audioTrack = idx;
    }
  };

  const actionsRef = useRef({
    togglePlay,
    toggleFullscreen,
    toggleMute,
    skipTime,
    changeVolume,
  });
  actionsRef.current = {
    togglePlay,
    toggleFullscreen,
    toggleMute,
    skipTime,
    changeVolume,
  };

  useEffect(() => {
    // buttons
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return;

      const {
        togglePlay,
        toggleFullscreen,
        toggleMute,
        skipTime,
        changeVolume,
      } = actionsRef.current;

      switch (e.code) {
        case "Space":
          e.preventDefault();
          togglePlay();
          break;
        case "KeyF":
          e.preventDefault();
          toggleFullscreen();
          break;
        case "KeyM":
          e.preventDefault();
          toggleMute();
          break;
        case "ArrowRight":
          e.preventDefault();
          skipTime(10);
          break;
        case "ArrowLeft":
          e.preventDefault();
          skipTime(-10);
          break;
        case "ArrowUp":
          e.preventDefault();
          changeVolume(0.05); // Increase volume by 5%
          break;
        case "ArrowDown":
          e.preventDefault();
          changeVolume(-0.05); // Decrease volume by 5%
          break;
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const progressPct = (currentTime / (duration || 1)) * 100;

  const containerClass = [
    styles.playerContainer,
    isFullscreen ? styles.fullscreen : "",
    showControls ? styles.showControls : "",
    !isPlaying ? styles.paused : "",
    !showControls ? styles.hideCursor : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={containerClass}
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <canvas
        ref={canvasRef}
        className={styles.ambientCanvas}
        width={320}
        height={180}
        aria-hidden="true"
      />
      <div className={styles.contentWrapper}>
        <video
          ref={videoRef}
          className={styles.video}
          poster={poster}
          crossOrigin="anonymous"
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onPlay={() => {
            setIsPlaying(true);
            scheduleHide();
          }}
          onPause={() => {
            setIsPlaying(false);
            setShowControls(true);
          }}
          onClick={togglePlay}
          onDoubleClick={toggleFullscreen}
        >
          {tracks?.map((track, idx) => (
            <track
              key={`${track.srcLang}-${idx}`}
              id={`sub-${idx}`}
              kind={track.kind as any}
              src={track.src}
              srcLang={track.srcLang}
              label={track.label}
            />
          ))}
          Your browser does not support the video tag.
        </video>

        {/* Visual Indicators Overlay */}
        {indicator && (
          <div
            key={indicator.id}
            className={`${styles.indicatorOverlay} ${styles[indicator.type]}`}
          >
            {indicator.type === "volume" && (
              <div className={styles.volumeIndicator}>
                {indicator.value === 0 ? (
                  <HiVolumeOff size={48} />
                ) : (
                  <HiVolumeUp size={48} />
                )}
                <div className={styles.volumeBarContainer}>
                  <div
                    className={styles.volumeBarFill}
                    style={{ width: `${indicator.value}%` }}
                  />
                </div>
              </div>
            )}
            {indicator.type === "forward" && (
              <div className={styles.skipIndicator}>
                <HiFastForward size={56} />
                <span>+10</span>
              </div>
            )}
            {indicator.type === "backward" && (
              <div className={styles.skipIndicator}>
                <HiRewind size={56} />
                <span>-10</span>
              </div>
            )}
          </div>
        )}

        {/* Center play button */}
        <button
          className={styles.centerPlayButton}
          onClick={togglePlay}
          aria-label="Play"
        >
          <FaPlay />
        </button>

        {/* Controls overlay */}
        <div className={styles.controlsOverlay}>
          <div className={styles.scrim} />

          <div className={styles.controlsBar}>
            {/* Timeline */}
            <div
              className={`${styles.timelineContainer} ${isDragging ? styles.dragging : ""}`}
              ref={timelineRef}
              onMouseDown={handleTimelineMouseDown}
              onMouseMove={handleTimelineMouseMove}
              onMouseLeave={handleTimelineMouseLeave}
              role="slider"
              aria-label="Seek"
              aria-valuenow={Math.round(currentTime)}
              aria-valuemin={0}
              aria-valuemax={Math.round(duration)}
            >
              {/* Hover Tooltip */}
              {hoverPosition !== null && duration > 0 && (
                <div
                  className={styles.timelineTooltip}
                  style={{ left: `${hoverPosition * 100}%` }}
                >
                  {formatTime(hoverPosition * duration)}
                </div>
              )}
              {/* Hover Progress (optional subtle track) */}
              {hoverPosition !== null && (
                <div
                  className={styles.timelineHoverProgress}
                  style={{ width: `${hoverPosition * 100}%` }}
                />
              )}
              <div
                className={styles.timelineProgress}
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {/* Buttons */}
            <div className={styles.buttonRow}>
              <div className={styles.leftControls}>
                <button
                  className={styles.controlButton}
                  onClick={togglePlay}
                  aria-label={isPlaying ? "Pause" : "Play"}
                >
                  {isPlaying ? <HiPause /> : <HiPlay />}
                </button>

                {/* Backward 10s */}
                <button
                  className={styles.controlButton}
                  onClick={() => skipTime(-10)}
                  aria-label="Backward 10 seconds"
                  title="Backward 10 seconds"
                >
                  <HiRewind />
                </button>

                {/* Forward 10s */}
                <button
                  className={styles.controlButton}
                  onClick={() => skipTime(10)}
                  aria-label="Forward 10 seconds"
                  title="Forward 10 seconds"
                >
                  <HiFastForward />
                </button>

                <div className={styles.volumeContainer}>
                  <button
                    className={styles.controlButton}
                    onClick={toggleMute}
                    aria-label={isMuted ? "Unmute" : "Mute"}
                  >
                    {isMuted || volume === 0 ? <HiVolumeOff /> : <HiVolumeUp />}
                  </button>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={isMuted ? 0 : volume}
                    onChange={handleVolumeChange}
                    className={styles.volumeSlider}
                    aria-label="Volume"
                  />
                </div>

                <span className={styles.timeDisplay}>
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>

              <div className={styles.rightControls}>
                {/* Audio Tracks Menu */}
                {hlsAudioTracks && hlsAudioTracks.length > 1 && (
                  <div
                    style={{ position: "relative" }}
                    onMouseLeave={() => setShowAudioMenu(false)}
                  >
                    <button
                      className={styles.controlButton}
                      onClick={() => {
                        setShowAudioMenu((v) => !v);
                        setShowSubtitlesMenu(false);
                      }}
                      aria-label="Audio Tracks"
                      title="Audio Tracks"
                    >
                      <HiOutlineMusicNote />
                    </button>

                    {showAudioMenu && (
                      <div className={styles.menusContainer}>
                        <span className={styles.menuTitle}>Audio</span>
                        {hlsAudioTracks.map((track) => (
                          <button
                            key={track.id}
                            className={`${styles.menuItem} ${activeAudio === track.id ? styles.active : ""}`}
                            onClick={() => changeAudio(track.id)}
                          >
                            {track.lang}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Subtitles Menu */}
                {tracks && tracks.length > 0 && (
                  <div
                    style={{ position: "relative" }}
                    onMouseLeave={() => setShowSubtitlesMenu(false)}
                  >
                    <button
                      className={styles.controlButton}
                      onClick={() => {
                        setShowSubtitlesMenu((v) => !v);
                        setShowAudioMenu(false);
                      }}
                      aria-label="Subtitles"
                      title="Subtitles"
                    >
                      <HiOutlineChatAlt2 />
                    </button>

                    {showSubtitlesMenu && (
                      <div className={styles.menusContainer}>
                        <span className={styles.menuTitle}>Subtitles</span>
                        <button
                          className={`${styles.menuItem} ${activeSubtitle === -1 ? styles.active : ""}`}
                          onClick={() => changeSubtitle(-1)}
                        >
                          Off
                        </button>
                        {tracks.map((track, idx) => (
                          <button
                            key={idx}
                            className={`${styles.menuItem} ${activeSubtitle === idx ? styles.active : ""}`}
                            onClick={() => changeSubtitle(idx)}
                          >
                            {track.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <button
                  className={styles.controlButton}
                  onClick={toggleFullscreen}
                  aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                  title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                >
                  {isFullscreen ? (
                    <MdFullscreenExit />
                  ) : (
                    <HiOutlineArrowsExpand />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

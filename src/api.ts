const API_BASE = import.meta.env.VITE_API_BASE!;

export const API = {
  base: API_BASE,

  // Manage routes
  listMovies: `${API_BASE}/api/manage/movies`,
  getMovie: (id: string) => `${API_BASE}/api/manage/movies/${id}`,
  listSeries: `${API_BASE}/api/manage/series`,
  listEpisodes: (seriesId: string) =>
    `${API_BASE}/api/manage/series/${seriesId}/episodes`,
  getEpisode: (id: string) => `${API_BASE}/api/manage/episodes/${id}`,
  getSeries: (id: string) => `${API_BASE}/api/manage/series/${id}`,
  getSeasonsSeries: (seriesId: string) =>
    `${API_BASE}/api/manage/series/${seriesId}/seasons`,
  getSeriesEpisodesBySeason: (seriesId: string, seasonNumber: number) =>
    `${API_BASE}/api/manage/series/${seriesId}/${seasonNumber}`,

  // Streaming routes
  streamMovie: (id: string) => `${API_BASE}/api/media/${id}`,
  streamMovieSubs: (id: string, file: string) =>
    `${API_BASE}/api/media/subs/${id}/${file}`,
  streamMovieAudios: (id: string, file: string) =>
    `${API_BASE}/api/media/audios/${id}/${file}`,
  streamEpisode: (id: string) => `${API_BASE}/api/media/episodes/${id}`,
  streamEpisodeSubs: (id: string, file: string) =>
    `${API_BASE}/api/media/episodes/subs/${id}/${file}`,
  streamEpisodeAudios: (id: string, file: string) =>
    `${API_BASE}/api/media/episodes/audios/${id}/${file}`,

  // Cover images
  cover: (filename: string) => `${API_BASE}${filename}`,
};

export interface Movie {
  id: string;
  title: string;
  coverImage: string;
  status: "pending" | "processing" | "ready";
  audios: string[] | null;
  subtitles: string[] | null;
}

export interface Series {
  id: string;
  title: string;
  description: string | null;
  coverImage: string;
}

export interface Episode {
  id: string;
  seriesId: string;
  seasonNumber: number;
  episodeNumber: number;
  status: "pending" | "processing" | "ready";
  audios: string[] | null;
  subtitles: string[] | null;
}

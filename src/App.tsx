import { BrowserRouter, Route, Routes } from "react-router-dom";
import { lazy, Suspense as RSuspense } from "react";
import Loader from "./components/Loader/Loader";

const SeriesDetail = lazy(() => import("./pages/SeriesDetail/SeriesDetail"));
const Player = lazy(() => import("./pages/Player/Player"));
const Home = lazy(() => import("./pages/Home/Home"));

function Suspense({ children }: { children: React.ReactNode }) {
  return <RSuspense fallback={<Loader />}>{children}</RSuspense>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <Suspense>
              <Home />
            </Suspense>
          }
        />
        <Route
          path="/movie/:id"
          element={
            <Suspense>
              <Player />
            </Suspense>
          }
        />
        <Route
          path="/series/:id"
          element={
            <Suspense>
              <SeriesDetail />
            </Suspense>
          }
        />
        <Route
          path="/episode/:id"
          element={
            <Suspense>
              <Player />
            </Suspense>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

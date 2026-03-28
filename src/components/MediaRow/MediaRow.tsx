import { useRef, useState, useEffect } from "react";
import type { ReactNode } from "react";
import styles from "./MediaRow.module.css";
import { HiChevronLeft, HiChevronRight } from "react-icons/hi";
import MediaCard from "../MediaCard/MediaCard";

interface MediaRowItem {
  id: string;
  title: string;
  type: "movie" | "series";
  coverImage: string;
  status?: string;
}

interface MediaRowProps {
  title: ReactNode;
  items: MediaRowItem[];
  delay?: number;
}

export default function MediaRow({ title, items, delay = 0 }: MediaRowProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkScroll = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setCanScrollLeft(scrollLeft > 10);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
  };

  useEffect(() => {
    checkScroll();
    const el = scrollRef.current;
    if (el) {
      el.addEventListener("scroll", checkScroll, { passive: true });
      window.addEventListener("resize", checkScroll);
    }
    return () => {
      el?.removeEventListener("scroll", checkScroll);
      window.removeEventListener("resize", checkScroll);
    };
  }, [items]);

  const scroll = (dir: "left" | "right") => {
    if (!scrollRef.current) return;
    const amount = scrollRef.current.clientWidth * 0.75;
    scrollRef.current.scrollBy({
      left: dir === "left" ? -amount : amount,
      behavior: "smooth",
    });
  };

  if (items.length === 0) return null;

  return (
    <section
      className={styles.section}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className={styles.header}>
        <h2 className={styles.title}>{title}</h2>
        <span className={styles.count}>{items.length} titles</span>
      </div>

      <div className={styles.rowWrap}>
        {canScrollLeft && (
          <button
            className={`${styles.arrow} ${styles.arrowLeft}`}
            onClick={() => scroll("left")}
            aria-label="Scroll left"
          >
            <HiChevronLeft />
          </button>
        )}

        <div className={styles.row} ref={scrollRef}>
          {items.map((item) => (
            <MediaCard key={item.id} {...item} />
          ))}
        </div>

        {canScrollRight && (
          <button
            className={`${styles.arrow} ${styles.arrowRight}`}
            onClick={() => scroll("right")}
            aria-label="Scroll right"
          >
            <HiChevronRight />
          </button>
        )}
      </div>
    </section>
  );
}

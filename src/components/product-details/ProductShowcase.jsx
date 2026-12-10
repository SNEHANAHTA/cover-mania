import { useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { SHOWCASE_VIDEOS } from '../../utils/showcaseVideos';

const SLOTS = ['is-left', 'is-center', 'is-right'];

const ProductShowcase = ({ videos = SHOWCASE_VIDEOS }) => {
  const sectionRef = useRef(null);
  const [nearView, setNearView] = useState(() => typeof IntersectionObserver === 'undefined');

  // Videos only start downloading once the section is about to scroll into view
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || nearView) return;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setNearView(true); io.disconnect(); }
    }, { rootMargin: '300px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [nearView]);

  return (
    <section className="pdp-section pdp-showcase" ref={sectionRef}>
      <div className="pdp-container">
        <div className="pdp-section-head">
          <h2 className="pdp-section-title"><span>Product Showcase</span></h2>
        </div>
        <div className="pdp-showcase-row">
          {SLOTS.map((slot, i) => {
            const video = videos[i] || {};
            return (
              <div className={`pdp-showcase-card ${slot}`} key={slot}>
                {video.src && nearView ? (
                  <video
                    src={video.src}
                    poster={video.poster || undefined}
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                  />
                ) : (
                  <div className="pdp-showcase-placeholder" aria-hidden="true">
                    <Play size={30} />
                    {!video.src && <span>Video {i + 1}</span>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default ProductShowcase;

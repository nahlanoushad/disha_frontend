import { useEffect, useRef } from 'react';

/**
 * useScrollReveal Hook
 * 
 * Automatically attaches an IntersectionObserver to elements matching the provided
 * selector (default: '.reveal-on-scroll') within the container ref.
 * When scrolled into view, it adds '.is-revealed' class once.
 * Respects 'prefers-reduced-motion'.
 */
export const useScrollReveal = (options = {}) => {
  const containerRef = useRef(null);

  useEffect(() => {
    // Check if user prefers reduced motion
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      // Reveal immediately without transition
      const root = containerRef.current || document;
      const elements = root.querySelectorAll('.reveal-on-scroll');
      elements.forEach(el => el.classList.add('is-revealed'));
      return;
    }

    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          // Disconnect once revealed so it doesn't re-trigger unnecessarily
          obs.unobserve(entry.target);
        }
      });
    }, {
      threshold: options.threshold || 0.12,
      rootMargin: options.rootMargin || '0px 0px -40px 0px'
    });

    const root = containerRef.current || document;
    const elements = root.querySelectorAll('.reveal-on-scroll');
    elements.forEach(el => observer.observe(el));

    return () => {
      observer.disconnect();
    };
  }, [options.threshold, options.rootMargin]);

  return containerRef;
};

export default useScrollReveal;

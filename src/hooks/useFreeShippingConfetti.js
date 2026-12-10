import { useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';

// canvasRef (optional): a ref to a <canvas> to confine the burst to (e.g. over the cart drawer)
// instead of the default full-viewport canvas.
export function useFreeShippingConfetti(isFreeShipping, canvasRef) {
  const wasFree = useRef(isFreeShipping);

  useEffect(() => {
    if (isFreeShipping && !wasFree.current) {
      const fire = canvasRef?.current
        ? confetti.create(canvasRef.current, { resize: true, useWorker: false })
        : confetti;

      fire({
        particleCount: 120,
        spread: 90,
        startVelocity: 45,
        origin: { x: 0.5, y: canvasRef ? 0.2 : 0.7 },
        colors: ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#ff8fab'],
      });
    }
    wasFree.current = isFreeShipping;
  }, [isFreeShipping, canvasRef]);
}

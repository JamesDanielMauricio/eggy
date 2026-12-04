import { AnimatePresence, motion, useIsPresent, useReducedMotion } from 'motion/react';

const EASE = [0.22, 1, 0.36, 1];

// Keep the outgoing screen long enough to leave, without allowing its
// controls to receive another click or keyboard focus during the exit.
function Screen({ children, direction }) {
  const reducedMotion = useReducedMotion();
  const present = useIsPresent();
  return (
    <motion.div
      inert={!present}
      aria-hidden={!present || undefined}
      custom={direction}
      variants={{
        enter: (dir) => ({ opacity: reducedMotion ? 1 : 0, x: reducedMotion ? 0 : dir * 14 }),
        visible: { opacity: 1, x: 0, transition: { duration: reducedMotion ? 0 : 0.36, ease: EASE } },
        leave: (dir) => ({
          opacity: reducedMotion ? 1 : 0,
          x: reducedMotion ? 0 : dir * -8,
          transition: { duration: reducedMotion ? 0 : 0.13, ease: 'easeOut' },
        }),
      }}
      initial="enter"
      animate="visible"
      exit="leave"
    >
      {children}
    </motion.div>
  );
}

export function ScreenTransition({ viewKey, direction = 1, resetScroll = false, children }) {
  return (
    <AnimatePresence
      initial={false}
      mode="wait"
      custom={direction}
      onExitComplete={resetScroll ? () => window.scrollTo({ top: 0, behavior: 'instant' }) : undefined}
    >
      <Screen key={viewKey} direction={direction}>{children}</Screen>
    </AnimatePresence>
  );
}

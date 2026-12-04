// The app's icon, drawn from the same favicon.svg the browser tab uses, so
// there is one source for it. alt="" because the heading beside it already
// names the app; a screen reader would only hear the name twice.
export default function AppIcon({ size = 72 }) {
  return <img src="/favicon.svg" width={size} height={size} alt="" />;
}

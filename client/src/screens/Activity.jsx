import { LargeTitle } from '../components/LargeTitle';

// Every entry, newest first. For now only its title and the shell's notice
// (see Overview); the filters, search and list are built on this.
export function Activity({ notice }) {
  return <LargeTitle title="Activity" below={notice} />;
}

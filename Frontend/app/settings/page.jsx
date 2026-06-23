import ProtectedPage from '../../src/route-components/ProtectedPage';
import Settings from '../../src/views/Settings';

export default function Page() {
  return <ProtectedPage Component={Settings} />;
}

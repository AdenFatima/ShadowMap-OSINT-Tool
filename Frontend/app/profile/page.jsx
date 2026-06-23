import ProtectedPage from '../../src/route-components/ProtectedPage';
import Profile from '../../src/views/Profile';

export default function Page() {
  return <ProtectedPage Component={Profile} />;
}

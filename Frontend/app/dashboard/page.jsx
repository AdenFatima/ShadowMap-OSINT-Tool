import ProtectedPage from '../../src/route-components/ProtectedPage';
import Dashboard from '../../src/views/Dashboard';

export default function Page() {
  return <ProtectedPage Component={Dashboard} />;
}

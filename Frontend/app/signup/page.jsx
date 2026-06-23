import ProtectedPage from '../../src/route-components/ProtectedPage';
import Auth from '../../src/views/Auth';

export default function Page() {
  return <ProtectedPage Component={Auth} extraProps={{ mode: 'signup' }} />;
}

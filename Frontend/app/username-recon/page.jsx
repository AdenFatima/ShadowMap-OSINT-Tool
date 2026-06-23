import ProtectedPage from '../../src/route-components/ProtectedPage';
import UsernameRecon from '../../src/views/UsernameRecon';

export default function Page() {
  return <ProtectedPage Component={UsernameRecon} />;
}

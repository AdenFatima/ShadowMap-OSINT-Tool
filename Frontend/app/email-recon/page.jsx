import ProtectedPage from '../../src/route-components/ProtectedPage';
import EmailRecon from '../../src/views/EmailRecon';

export default function Page() {
  return <ProtectedPage Component={EmailRecon} />;
}

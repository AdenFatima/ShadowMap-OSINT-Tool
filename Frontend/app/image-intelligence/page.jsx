import ProtectedPage from '../../src/route-components/ProtectedPage';
import ImageRecon from '../../src/views/ImageRecon';

export default function Page() {
  return <ProtectedPage Component={ImageRecon} />;
}

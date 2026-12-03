import { useRouter } from 'expo-router';
import { MaterialIconButton } from './MaterialOverlay';
import { useNavigationLayout } from './OrganizerNavigation';

export function SecondaryBackButton({ compactOnly = false }: { compactOnly?: boolean }) {
  const router = useRouter();
  const { layout } = useNavigationLayout();

  if (layout === 'drawer' || (compactOnly && layout !== 'bar')) return null;
  return <MaterialIconButton label="Go back" icon="arrow_back" onPress={() => {
    if (router.canGoBack()) router.back();
    else router.replace(layout === 'rail' ? '/more' : '/');
  }} />;
}

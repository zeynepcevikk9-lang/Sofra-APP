import { Link, Stack } from 'expo-router';

import { Screen } from '@/src/components/Screen';
import { Empty } from '@/src/components/ui';
import { appScreenMetadata } from '@/src/seo/config';

export function generateMetadata() {
  return appScreenMetadata('Sayfa bulunamadı', 'Bu sayfa yok.');
}

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Sayfa yok', headerShown: true }} />
      <Screen>
        <Empty icon="alert-circle-outline" title="Bu sayfa yok" text="Bağlantı eski ya da hatalı olabilir.">
          <Link href="/" style={{ marginTop: 8 }}>
            Ana sayfaya dön
          </Link>
        </Empty>
      </Screen>
    </>
  );
}

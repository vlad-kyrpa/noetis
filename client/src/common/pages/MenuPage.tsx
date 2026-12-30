import {
  Box,
  BoxSurface,
  Button,
  Container,
  ContainerSize,
  Heading,
  Space,
  Stack,
  Text,
  TextTone,
} from 'myralios-ui';
import { useState, type ReactElement } from 'react';
import { useModuleClient } from '../backend-client/useModuleClient';
import { useAuth } from '../../modules/auth/context/useAuth';
import { createRecordsExport } from '../../modules/export/create-records-export';
import { downloadRecordsExport } from '../../modules/export/download-records-export';
import { exportClientModule } from '../../modules/export/export-client';
import { TimeZoneForm } from '../../modules/preferences/components/TimeZoneForm';

// Shows who is signed in and lets them end the session; the route guard handles the redirect.
export function MenuPage(): ReactElement {
  const { logout, user } = useAuth();
  const exportClient = useModuleClient(exportClientModule);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  // Collects bounded API pages before asking the browser to save the resulting private backup.
  const exportRecords = async (): Promise<void> => {
    setIsExporting(true);
    setExportError(null);
    const exportResult = await createRecordsExport({
      client: exportClient,
      exportedAt: new Date().toISOString(),
    });
    setIsExporting(false);

    if (!exportResult.ok) {
      setExportError('Your export could not be completed. Please try again.');
      return;
    }

    downloadRecordsExport({ recordsExport: exportResult.value });
  };

  return (
    <Container aria-labelledby="menu-page-title" as="section" py={Space.S7} size={ContainerSize.Sm}>
      <Box bordered p={Space.S6} surface={BoxSurface.Muted}>
        <Stack>
          <Heading.H1 id="menu-page-title">Menu</Heading.H1>
          <Text tone={TextTone.Muted}>
            signed in as <strong>{user?.username}</strong>
          </Text>
          <TimeZoneForm />
          <Button disabled={isExporting} onClick={() => void exportRecords()}>
            {isExporting ? 'Preparing export…' : 'Export all data (.json)'}
          </Button>
          {exportError === null ? null : <Text>{exportError}</Text>}
          <Button onClick={() => void logout()}>Log out</Button>
        </Stack>
      </Box>
    </Container>
  );
}

import type { DownloadRecordsExportParams } from './types';

const JSON_MIME_TYPE = 'application/json';
const JSON_FILE_EXTENSION = '.json';
const EXPORT_FILE_PREFIX = 'noetis-export-';
const FILE_NAME_UNSAFE_CHARACTERS = /[:.]/g;
const FILE_NAME_REPLACEMENT = '-';

// Starts a browser download without sending the user's private backup anywhere else.
export const downloadRecordsExport = ({ recordsExport }: DownloadRecordsExportParams): void => {
  const jsonBlob = new Blob([JSON.stringify(recordsExport, null, 2)], { type: JSON_MIME_TYPE });
  const objectUrl = URL.createObjectURL(jsonBlob);
  const downloadLink = document.createElement('a');
  const fileTimestamp = recordsExport.exportedAt.replace(
    FILE_NAME_UNSAFE_CHARACTERS,
    FILE_NAME_REPLACEMENT,
  );

  downloadLink.download = `${EXPORT_FILE_PREFIX}${fileTimestamp}${JSON_FILE_EXTENSION}`;
  downloadLink.href = objectUrl;
  document.body.append(downloadLink);
  downloadLink.click();
  downloadLink.remove();
  URL.revokeObjectURL(objectUrl);
};

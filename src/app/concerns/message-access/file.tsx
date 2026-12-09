import { useLocalSearchParams } from 'expo-router';

import { DocumentViewer } from '@/components/document-viewer';
import { accessedFileUrl } from '@/lib/chat-files';

/**
 * A PDF or photo from a chat post, shown inside the app to a safeguarding
 * officer reading a member's messages under approved access (SG-9). Nothing
 * is saved on the phone, as for the post's text.
 */
export default function AccessedFileScreen() {
  const { path, name } = useLocalSearchParams<{ path: string; name?: string }>();
  return <DocumentViewer path={path} name={name} fallbackName="File" signedUrl={accessedFileUrl} />;
}

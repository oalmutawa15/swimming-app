import fs from 'node:fs';
import path from 'node:path';
import AquaKidsApp from './AquaKidsApp';

// The registration UI (template + logic) lives in app-markup.html.
// We read it on the server and hand it to the client component, which
// injects it and boots the runtime in the browser.
export default function Page() {
  const markup = fs.readFileSync(
    path.join(process.cwd(), 'app', 'app-markup.html'),
    'utf8'
  );
  return <AquaKidsApp markup={markup} />;
}

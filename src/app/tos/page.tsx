import { permanentRedirect } from 'next/navigation';

export default function TosRedirectPage() {
  permanentRedirect('/terms');
}

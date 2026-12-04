import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth';
import { getClaimedSlugsForUserInD1, updateUserProfileInD1 } from '@/lib/d1';
import { sanitizeText } from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ ok: true, authenticated: false, user: null, claimedSlugs: [] });
  }
  const claimedSlugs = await getClaimedSlugsForUserInD1(user.id);
  return NextResponse.json({ ok: true, authenticated: true, user, claimedSlugs });
}

export async function PATCH(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = (await request.json()) as { name?: string; roleTitle?: string };
    const name = sanitizeText(body.name, 80);
    const roleTitle = sanitizeText(body.roleTitle, 80);
    if (name.length < 2) {
      return NextResponse.json({ error: 'Name must be at least 2 characters.' }, { status: 400 });
    }
    const updated = await updateUserProfileInD1({ userId: user.id, name, roleTitle });
    return NextResponse.json({ ok: true, user: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Update failed.' },
      { status: 400 }
    );
  }
}

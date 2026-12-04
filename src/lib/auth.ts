import { NextResponse } from 'next/server';
import { getUserByIdInD1, type PublicUser } from '@/lib/d1';
import {
  ADMIN_COOKIE_NAME,
  getAdminSecret,
  getCookieFromRequest,
  getUserSessionFromRequest,
  verifyAdminSession,
} from '@/lib/security';

export async function getAuthenticatedUser(request: Request): Promise<PublicUser | null> {
  const session = await getUserSessionFromRequest(request);
  if (!session) return null;
  const user = await getUserByIdInD1(session.userId);
  if (!user || user.status !== 'active') return null;
  return user;
}

export async function isAdminRequest(request: Request): Promise<{ ok: boolean; actor: string }> {
  const secret = await getAdminSecret();
  const adminToken = getCookieFromRequest(request, ADMIN_COOKIE_NAME);
  if (await verifyAdminSession(adminToken, secret)) {
    return { ok: true, actor: 'editor' };
  }

  const user = await getAuthenticatedUser(request);
  if (user && user.role === 'admin' && user.status === 'active') {
    return { ok: true, actor: `admin:${user.email}` };
  }

  return { ok: false, actor: 'anonymous' };
}

export async function requireAdminResponse(request: Request): Promise<NextResponse | null> {
  const auth = await isAdminRequest(request);
  if (!auth.ok) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return null;
}

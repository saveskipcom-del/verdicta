import { getCloudflareContext } from '@opennextjs/cloudflare';
import { sanitizeText } from '@/lib/security';

export interface SmtpConfig {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
  fromEmail: string;
}

interface CfSocket {
  readable: ReadableStream<Uint8Array>;
  writable: WritableStream<Uint8Array>;
  close: () => Promise<void>;
}

async function readEnvVar(key: string): Promise<string> {
  try {
    const ctx = await getCloudflareContext({ async: true });
    const envMap = ctx.env as unknown as Record<string, unknown>;
    const v = envMap?.[key];
    if (typeof v === 'string' && v.trim()) return v.trim();
  } catch {
    // fallback to process.env
  }
  const p = process.env[key];
  return typeof p === 'string' ? p.trim() : '';
}

function extractAddress(fromHeader: string): string {
  const match = fromHeader.match(/<([^>]+)>/);
  return (match?.[1] || fromHeader).trim();
}

function cleanHeaderValue(val: string): string {
  return val.replace(/[\r\n]+/g, ' ').trim();
}

function toBase64Utf8(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export async function getSmtpConfig(): Promise<SmtpConfig | null> {
  const [hostRaw, portRaw, user, pass, fromRaw] = await Promise.all([
    readEnvVar('SMTP_HOST'),
    readEnvVar('SMTP_PORT'),
    readEnvVar('SMTP_USER'),
    readEnvVar('SMTP_PASS'),
    readEnvVar('SMTP_FROM'),
  ]);

  if (!user || !pass) {
    return null;
  }

  const host = hostRaw || 'email-smtp.us-west-2.amazonaws.com';
  const port = Number(portRaw || '465') || 465;
  const from = cleanHeaderValue(fromRaw || 'Verdicta <noreply@verdicta.org>');
  const fromEmail = cleanHeaderValue(extractAddress(from) || 'noreply@verdicta.org');

  return { host, port, user, pass, from, fromEmail };
}

class SmtpLineReader {
  private reader: ReadableStreamDefaultReader<Uint8Array>;
  private decoder = new TextDecoder();
  private buffer = '';

  constructor(readable: ReadableStream<Uint8Array>) {
    this.reader = readable.getReader();
  }

  private async readChunkWithTimeout(timeoutMs = 10000): Promise<string | null> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const result = await Promise.race([
        this.reader.read(),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('SMTP response timed out')), timeoutMs);
        }),
      ]);
      if (result.done) return null;
      return this.decoder.decode(result.value, { stream: true });
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async readResponse(): Promise<{ code: number; lines: string[] }> {
    const lines: string[] = [];
    while (true) {
      let nlIndex = this.buffer.indexOf('\n');
      while (nlIndex === -1) {
        const chunk = await this.readChunkWithTimeout();
        if (chunk === null) {
          throw new Error('SMTP connection closed unexpectedly');
        }
        this.buffer += chunk;
        nlIndex = this.buffer.indexOf('\n');
      }

      const line = this.buffer.slice(0, nlIndex).replace(/\r$/, '');
      this.buffer = this.buffer.slice(nlIndex + 1);
      lines.push(line);

      // Final line of SMTP reply has space at index 3 (e.g. "250 Ok"), continuation has '-'
      if (/^\d{3} /.test(line) || /^\d{3}$/.test(line)) {
        return {
          code: Number(line.slice(0, 3)),
          lines,
        };
      }
    }
  }

  release() {
    try {
      this.reader.releaseLock();
    } catch {
      // ignore
    }
  }
}

async function expectSmtpCode(
  smtpReader: SmtpLineReader,
  expectedCodes: number[],
  stage: string
): Promise<void> {
  const res = await smtpReader.readResponse();
  if (!expectedCodes.includes(res.code)) {
    throw new Error(`SMTP ${stage} failed (${res.code}): ${res.lines.join(' | ')}`);
  }
}

export async function sendSmtpEmail(params: {
  to: string;
  subject: string;
  textBody: string;
  htmlBody: string;
}): Promise<{ ok: true; messageId: string } | { ok: false; error: string }> {
  const cfg = await getSmtpConfig();
  if (!cfg) {
    return { ok: false, error: 'SMTP credentials are not configured.' };
  }

  const toEmail = cleanHeaderValue(params.to);
  if (!toEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(toEmail)) {
    return { ok: false, error: 'Invalid recipient email address.' };
  }

  let socket: CfSocket | null = null;
  let smtpReader: SmtpLineReader | null = null;
  let writer: WritableStreamDefaultWriter<Uint8Array> | null = null;

  try {
    const mod = (await import(/* webpackIgnore: true */ 'cloudflare:sockets')) as {
      connect: (
        address: { hostname: string; port: number },
        options?: { secureTransport?: 'on' | 'off' | 'starttls' }
      ) => CfSocket;
    };

    socket = mod.connect(
      { hostname: cfg.host, port: cfg.port },
      { secureTransport: 'on' }
    );

    smtpReader = new SmtpLineReader(socket.readable);
    writer = socket.writable.getWriter();
    const encoder = new TextEncoder();

    const sendLine = async (line: string) => {
      await writer!.write(encoder.encode(`${line}\r\n`));
    };

    await expectSmtpCode(smtpReader, [220], 'greeting');

    await sendLine('EHLO verdicta.org');
    await expectSmtpCode(smtpReader, [250], 'EHLO');

    await sendLine('AUTH LOGIN');
    await expectSmtpCode(smtpReader, [334], 'AUTH LOGIN');

    await sendLine(toBase64Utf8(cfg.user));
    await expectSmtpCode(smtpReader, [334], 'AUTH username');

    await sendLine(toBase64Utf8(cfg.pass));
    await expectSmtpCode(smtpReader, [235], 'AUTH password');

    await sendLine(`MAIL FROM:<${cfg.fromEmail}>`);
    await expectSmtpCode(smtpReader, [250], 'MAIL FROM');

    await sendLine(`RCPT TO:<${toEmail}>`);
    await expectSmtpCode(smtpReader, [250, 251], 'RCPT TO');

    await sendLine('DATA');
    await expectSmtpCode(smtpReader, [354], 'DATA');

    const boundary = `verdicta_${crypto.randomUUID().replace(/-/g, '')}`;
    const messageId = `<${crypto.randomUUID()}@verdicta.org>`;
    const subject = cleanHeaderValue(params.subject);
    const dateHeader = new Date().toUTCString();

    const mimeLines = [
      `From: ${cfg.from}`,
      `Reply-To: ${cfg.fromEmail}`,
      `To: <${toEmail}>`,
      `Subject: ${subject}`,
      `Date: ${dateHeader}`,
      `Message-ID: ${messageId}`,
      'MIME-Version: 1.0',
      `Content-Type: multipart/alternative; boundary="${boundary}"`,
      '',
      `--${boundary}`,
      'Content-Type: text/plain; charset=UTF-8',
      'Content-Transfer-Encoding: 8bit',
      '',
      params.textBody.replace(/\r?\n/g, '\r\n').replace(/^\./gm, '..'),
      '',
      `--${boundary}`,
      'Content-Type: text/html; charset=UTF-8',
      'Content-Transfer-Encoding: 8bit',
      '',
      params.htmlBody.replace(/\r?\n/g, '\r\n').replace(/^\./gm, '..'),
      '',
      `--${boundary}--`,
      '.',
    ];

    await writer.write(encoder.encode(`${mimeLines.join('\r\n')}\r\n`));
    await expectSmtpCode(smtpReader, [250], 'DATA end');

    try {
      await sendLine('QUIT');
      await expectSmtpCode(smtpReader, [221], 'QUIT');
    } catch {
      // ignore QUIT close errors after 250 queued
    }

    return { ok: true, messageId };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'SMTP delivery failed.',
    };
  } finally {
    smtpReader?.release();
    try {
      writer?.releaseLock();
    } catch {
      // ignore
    }
    try {
      await socket?.close();
    } catch {
      // ignore
    }
  }
}

export async function sendSignupConfirmationEmail(params: {
  to: string;
  name: string;
  verifyUrl: string;
}) {
  const safeName = sanitizeText(params.name, 80) || 'there';
  const htmlSafeName = safeName
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const htmlSafeUrl = params.verifyUrl
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;');

  const subject = 'Confirm your Verdicta account email';

  const textBody = [
    `Hi ${safeName},`,
    '',
    'Welcome to Verdicta! Please confirm your email address to activate full account verification:',
    params.verifyUrl,
    '',
    'This confirmation link expires in 24 hours.',
    'If you did not create a Verdicta account, you can safely ignore this email.',
    '',
    '— Verdicta Reviews (https://verdicta.org)',
    'This is an automated no-reply message from noreply@verdicta.org.',
  ].join('\n');

  const htmlBody = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /></head>
<body style="margin:0;padding:0;background-color:#F8FAFC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0F172A;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F8FAFC;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="padding:24px 28px;border-bottom:1px solid #E2E8F0;">
              <span style="font-size:20px;font-weight:800;letter-spacing:-0.02em;color:#0F172A;">Verdicta</span>
              <span style="font-size:12px;font-weight:700;color:#047857;margin-left:4px;">reviews</span>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;font-weight:800;color:#0F172A;">Confirm your email address</h1>
              <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#475569;">
                Hi ${htmlSafeName}, thanks for joining <strong>Verdicta</strong>. Click the button below to confirm your email address and complete your account setup.
              </p>
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0;">
                <tr>
                  <td style="border-radius:10px;background-color:#2548E8;">
                    <a href="${htmlSafeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 26px;font-size:14px;font-weight:700;color:#FFFFFF;text-decoration:none;border-radius:10px;">
                      Confirm Email Address
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 10px;font-size:13px;line-height:1.5;color:#64748B;">
                Or copy and paste this link into your browser:
              </p>
              <p style="margin:0 0 20px;font-size:12px;line-height:1.5;color:#2548E8;word-break:break-all;">
                ${htmlSafeUrl}
              </p>
              <p style="margin:0;font-size:12px;line-height:1.5;color:#94A3B8;">
                This link expires in 24 hours. Please do not reply to this email — messages sent to noreply@verdicta.org are not monitored.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return sendSmtpEmail({
    to: params.to,
    subject,
    textBody,
    htmlBody,
  });
}

import { Injectable, Logger } from '@nestjs/common';
import { createTransport, Transporter } from 'nodemailer';
import { PrismaService } from '../../prisma/prisma.service';

export interface MailResult {
  sent: boolean;
  skipped?: boolean;
  error?: string;
}

type VendorLike = { id?: string; registrationId?: string; businessName?: string; contactPerson?: string; email: string };
type VehicleLike = { id?: string; slug?: string; year?: number; variant?: string | null; registrationNumber?: string | null };

const BRAND = 'PrimeDrive4U';

/**
 * Transactional email for the vendor module. Uses SMTP when SMTP_HOST is
 * configured; otherwise every message is logged and recorded in the audit log
 * so the rest of the workflow keeps working in local/dev environments.
 */
@Injectable()
export class VendorMailService {
  private readonly logger = new Logger(VendorMailService.name);
  private readonly transporter: Transporter | null;
  private readonly apiKey: string | null;
  private readonly from: string;
  private readonly portalBase: string;

  constructor(private readonly prisma: PrismaService) {
    this.from = process.env.SMTP_FROM || process.env.MAIL_FROM || `${BRAND} <no-reply@primedrive4u.com>`;
    this.portalBase = (process.env.VENDOR_APP_URL || process.env.FRONTEND_URL || 'http://localhost:3210').replace(/\/$/, '');
    // Many hosts block outbound SMTP ports; Render blocks 25, 465 and 587 on
    // its free services, where a send fails as a connection timeout. Brevo
    // also accepts mail over HTTPS, which nobody blocks, so an API key is
    // preferred when one is set and SMTP remains the fallback.
    this.apiKey = process.env.BREVO_API_KEY || null;
    const host = process.env.SMTP_HOST;
    if (host) {
      const port = Number(process.env.SMTP_PORT || 587);
      this.transporter = createTransport({
        host,
        port,
        secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465,
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || '' } : undefined,
      });
    } else {
      this.transporter = null;
    }
  }

  /** Splits `Name <a@b.c>` into the pair Brevo's HTTPS API expects. */
  private sender() {
    const match = /^\s*(.*?)\s*<\s*([^>]+)\s*>\s*$/.exec(this.from);
    return match
      ? { name: match[1] || BRAND, email: match[2] }
      : { name: BRAND, email: this.from.trim() };
  }

  /** Hands one message to Brevo over HTTPS. Throws on anything but success. */
  private async sendOverHttps(to: string, subject: string, html: string, text: string) {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': this.apiKey as string, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ sender: this.sender(), to: [{ email: to }], subject, htmlContent: html, textContent: text }),
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      // Brevo explains a refusal in the body; without it the status alone
      // says little, and an unverified sender is the usual cause.
      throw new Error(`Brevo refused the message (${response.status}): ${detail.slice(0, 300) || 'no detail given'}`);
    }
  }

  portalPath(path: string) {
    return `${this.portalBase}${path.startsWith('/') ? '' : '/'}${path}`;
  }

  private escape(text: string) {
    return text.replace(/[&<>"']/g, (char) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] as string),
    );
  }

  private layout(heading: string, paragraphs: string[], action?: { label: string; path?: string; url?: string }) {
    const escape = (text: string) => this.escape(text);
    const link = action ? action.url || (action.path ? this.portalPath(action.path) : undefined) : undefined;
    const html = `<!doctype html>
<html><body style="margin:0;padding:0;background:#f3f8ef;font-family:Arial,Helvetica,sans-serif;color:#151b17;">
  <div style="max-width:600px;margin:0 auto;padding:24px 16px;">
    <div style="background:#0b0e0c;border-radius:16px 16px 0 0;padding:22px 28px;">
      <span style="color:#c8ff19;font-size:20px;font-weight:800;letter-spacing:-0.02em;">${BRAND}</span>
      <span style="color:#ffffff;font-size:20px;font-weight:300;margin-left:6px;">Vendor Portal</span>
    </div>
    <div style="background:#ffffff;border:1px solid #dcebd5;border-top:0;border-radius:0 0 16px 16px;padding:28px;">
      <h1 style="margin:0 0 16px;font-size:20px;line-height:1.35;color:#151b17;">${escape(heading)}</h1>
      ${paragraphs.map((p) => `<p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#3b443d;">${escape(p).replace(/\n/g, '<br/>')}</p>`).join('')}
      ${action && link ? `<p style="margin:22px 0 8px;"><a href="${escape(link)}" style="display:inline-block;background:#c8ff19;color:#0b0e0c;font-weight:700;text-decoration:none;padding:12px 22px;border-radius:999px;font-size:14px;">${escape(action.label)}</a></p>
      <p style="margin:0 0 14px;font-size:12px;line-height:1.6;color:#68716a;word-break:break-all;">If the button does not work, copy this link into your browser:<br/>${escape(link)}</p>` : ''}
      <p style="margin:18px 0 0;font-size:12px;color:#68716a;">This is an automated message from ${BRAND}. Please do not reply to this email.</p>
    </div>
  </div>
</body></html>`;
    const text = [
      heading,
      '',
      ...paragraphs,
      ...(action && link ? ['', `${action.label}: ${link}`] : []),
      '',
      `— ${BRAND}`,
    ].join('\n');
    return { html, text };
  }

  private async audit(action: string, entityId: string | undefined, metadata: Record<string, unknown>) {
    try {
      await this.prisma.auditLog.create({
        data: { action, entity: 'VendorEmail', entityId: entityId ?? null, metadata: metadata as object },
      });
    } catch (error) {
      this.logger.warn(`Could not write email audit log: ${error instanceof Error ? error.message : 'unknown'}`);
    }
  }

  private async deliver(
    template: string,
    entityId: string | undefined,
    to: string,
    subject: string,
    heading: string,
    paragraphs: string[],
    action?: { label: string; path?: string; url?: string },
  ): Promise<MailResult> {
    const { html, text } = this.layout(heading, paragraphs, action);
    const link = action ? action.url || (action.path ? this.portalPath(action.path) : undefined) : undefined;
    if (!this.apiKey && !this.transporter) {
      this.logger.log(`[email skipped: no mail transport configured] ${template} -> ${to} :: ${subject}`);
      await this.audit('vendor.email.skipped', entityId, { template, to, subject, link: link ?? null });
      return { sent: false, skipped: true };
    }
    const via = this.apiKey ? 'https' : 'smtp';
    try {
      if (this.apiKey) {
        await this.sendOverHttps(to, subject, html, text);
      } else {
        await (this.transporter as Transporter).sendMail({ from: this.from, to, subject, html, text });
      }
      await this.audit('vendor.email.sent', entityId, { template, to, subject, via });
      return { sent: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown mail error';
      this.logger.error(`Email "${template}" to ${to} failed: ${message}`);
      await this.audit('vendor.email.failed', entityId, { template, to, subject, via, error: message });
      return { sent: false, error: message };
    }
  }

  async sendRegistrationReceived(vendor: VendorLike): Promise<MailResult> {
    return this.deliver(
      'vendor.registration.received',
      vendor.id,
      vendor.email,
      `Vendor registration received — ${vendor.registrationId}`,
      'Your vendor registration has been received',
      [
        `Hello ${vendor.contactPerson || vendor.businessName},`,
        `Thank you for registering ${vendor.businessName} with ${BRAND}. Your Vendor Registration ID is ${vendor.registrationId}.`,
        'Your application status is Pending Approval. Our Master Admin team will verify your business details. Once approved, your Vendor Admin login credentials will be sent to this email address.',
      ],
    );
  }

  async sendVendorApproved(vendor: VendorLike, login: { email: string; tempPassword?: string | null; setupPath: string }): Promise<MailResult> {
    const paragraphs = [
      `Hello ${vendor.contactPerson || vendor.businessName},`,
      `Congratulations! ${vendor.businessName} (${vendor.registrationId}) has been approved as a ${BRAND} vendor. Your Vendor Admin account is now active.`,
      `Login email: ${login.email}`,
      login.tempPassword
        ? `Temporary password: ${login.tempPassword}\nPlease change it from Change Password after your first sign-in.`
        : 'Use the password you chose during registration to sign in.',
      'For security, we recommend setting a fresh password using the button below. This secure link expires in 72 hours.',
    ];
    return this.deliver(
      'vendor.approved',
      vendor.id,
      vendor.email,
      'Your vendor account is approved — login details inside',
      'Your vendor account has been approved',
      paragraphs,
      { label: 'Set your password', path: login.setupPath },
    );
  }

  async sendVendorRejected(vendor: VendorLike, reason: string): Promise<MailResult> {
    return this.deliver(
      'vendor.rejected',
      vendor.id,
      vendor.email,
      `Update on your ${BRAND} vendor application`,
      'Your vendor registration was not approved',
      [
        `Hello ${vendor.contactPerson || vendor.businessName},`,
        `Thank you for your interest in partnering with ${BRAND}. After reviewing ${vendor.businessName} (${vendor.registrationId}), your registration was not approved at this time.`,
        `Reason: ${reason}`,
        'You may contact our Master Admin team if you believe this decision needs another look.',
      ],
    );
  }

  async sendVendorInfoRequest(vendor: VendorLike, note: string): Promise<MailResult> {
    return this.deliver(
      'vendor.info_requested',
      vendor.id,
      vendor.email,
      `Additional information needed for your vendor registration — ${vendor.registrationId}`,
      'We need a few more details',
      [
        `Hello ${vendor.contactPerson || vendor.businessName},`,
        `Our Master Admin team is reviewing ${vendor.businessName} (${vendor.registrationId}) and needs some additional information:`,
        note,
        'Please reply to this email with the requested details so we can continue the verification.',
      ],
    );
  }

  async sendVendorPasswordReset(
    vendor: VendorLike,
    details: { tempPassword?: string | null; setupPath: string; expiresInHours: number; requested: boolean },
  ): Promise<MailResult> {
    const paragraphs = [
      `Hello ${vendor.contactPerson || vendor.businessName},`,
      details.requested
        ? 'We received a request to reset your Vendor Admin password.'
        : 'A new password has been generated for your Vendor Admin account by our Master Admin team.',
      ...(details.tempPassword
        ? [`Temporary password: ${details.tempPassword}`]
        : []),
      `Use the secure link below to choose a new password. This link expires in ${details.expiresInHours} hours.`,
      'If you did not request this, please contact our Master Admin team immediately.',
    ];
    return this.deliver(
      'vendor.password_reset',
      vendor.id,
      vendor.email,
      `Reset your ${BRAND} vendor password`,
      details.requested ? 'Reset your vendor password' : 'Your vendor password has been reset',
      paragraphs,
      { label: 'Set a new password', path: details.setupPath },
    );
  }

  async sendVehicleSubmitted(vendor: VendorLike, vehicle: VehicleLike, count = 1): Promise<MailResult> {
    const label = `${vehicle.year ?? ''} ${vehicle.variant || 'vehicle'}${vehicle.registrationNumber ? ` (${vehicle.registrationNumber})` : ''}`.trim();
    return this.deliver(
      'vehicle.submitted',
      vendor.id,
      vendor.email,
      `Vehicle submitted for approval — ${label}`,
      count > 1 ? `${count} vehicles submitted for approval` : 'Your vehicle has been submitted for approval',
      [
        `Hello ${vendor.contactPerson || vendor.businessName},`,
        count > 1
          ? `${count} vehicles were submitted from your vendor account and are now Pending Approval.`
          : `${label} was submitted from your vendor account and is now Pending Approval.`,
        'Our Master Admin team will verify the vehicle details and images. You will be notified once a decision is made.',
      ],
      { label: 'View approval status', path: '/vendor/approval-status' },
    );
  }

  /** Their last available car has gone. Said plainly, with the way back in. */
  async sendStockEmpty(vendor: VendorLike): Promise<MailResult> {
    return this.deliver(
      'vendor.stock.empty',
      vendor.id,
      vendor.email,
      'Your PrimeDrive4U stock list is empty',
      'No cars are showing for your dealership',
      [
        `Hello ${vendor.contactPerson || vendor.businessName},`,
        'You have no cars available on PrimeDrive4U at the moment, so buyers cannot see your dealership in the listings.',
        'Add your latest stock, or mark an existing car available again, to appear in search results.',
      ],
      { label: 'Add a vehicle', url: `${this.portalBase}/vendor/vehicles/new` },
    );
  }

  async sendVehicleApproved(vendor: VendorLike, vehicle: VehicleLike): Promise<MailResult> {
    const label = `${vehicle.year ?? ''} ${vehicle.variant || 'vehicle'}${vehicle.registrationNumber ? ` (${vehicle.registrationNumber})` : ''}`.trim();
    return this.deliver(
      'vehicle.approved',
      vendor.id,
      vendor.email,
      `Vehicle approved — ${label}`,
      'Your vehicle has been approved',
      [
        `Hello ${vendor.contactPerson || vendor.businessName},`,
        `${label} has been verified and approved by our Master Admin team.`,
        'Approved vehicles are published on the PrimeDrive4U customer website once marked available.',
      ],
      vehicle.slug ? { label: 'View on PrimeDrive4U', url: `${this.portalBase}/configurator?vehicle=${encodeURIComponent(vehicle.slug)}` } : undefined,
    );
  }

  async sendVehicleRejected(vendor: VendorLike, vehicle: VehicleLike, reason: string): Promise<MailResult> {
    const label = `${vehicle.year ?? ''} ${vehicle.variant || 'vehicle'}${vehicle.registrationNumber ? ` (${vehicle.registrationNumber})` : ''}`.trim();
    return this.deliver(
      'vehicle.rejected',
      vendor.id,
      vendor.email,
      `Vehicle rejected — ${label}`,
      'Your vehicle was not approved',
      [
        `Hello ${vendor.contactPerson || vendor.businessName},`,
        `${label} was reviewed and rejected by our Master Admin team.`,
        `Reason: ${reason}`,
        'You can correct the details in your vendor dashboard and resubmit the vehicle for approval.',
      ],
      { label: 'Go to My Vehicles', path: '/vendor/vehicles' },
    );
  }

  async sendVehicleCorrectionRequested(vendor: VendorLike, vehicle: VehicleLike, note: string): Promise<MailResult> {
    const label = `${vehicle.year ?? ''} ${vehicle.variant || 'vehicle'}${vehicle.registrationNumber ? ` (${vehicle.registrationNumber})` : ''}`.trim();
    return this.deliver(
      'vehicle.correction_requested',
      vendor.id,
      vendor.email,
      `Corrections required — ${label}`,
      'Corrections required for your vehicle',
      [
        `Hello ${vendor.contactPerson || vendor.businessName},`,
        `Our Master Admin team reviewed ${label} and requested corrections before it can be approved:`,
        note,
        'Edit the vehicle in your dashboard and save it to resubmit for approval.',
      ],
      { label: 'Edit vehicle', path: '/vendor/vehicles' },
    );
  }
}

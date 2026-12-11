import nodemailer from 'nodemailer';
import { BespokeInquiryDoc, QuoteDoc } from '../models/types.js';

function createTransporter() {
  const user = process.env.GMAIL_USER || 'thehomeceylon@gmail.com';
  const pass = process.env.GMAIL_APP_PASSWORD;

  if (!pass) {
    return null;
  }

  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user,
      pass,
    },
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildQuoteHtml(quote: QuoteDoc): string {
  const formattedDate = quote.createdAt.toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const itemRows = quote.items
    .map(
      (item) => `
      <tr>
        <td style="padding:14px 12px;border-bottom:1px solid #EAE0D0;font-family:'Georgia',serif;font-size:16px;color:#231F1B;">
          <strong>${escapeHtml(item.name)}</strong><br/>
          <span style="font-family:Arial,sans-serif;font-size:12px;color:#7A6F63;">Colorway: ${escapeHtml(item.colorway)}</span>
        </td>
        <td style="padding:14px 12px;border-bottom:1px solid #EAE0D0;text-align:center;font-family:Arial,sans-serif;font-size:14px;color:#231F1B;">
          ${item.quantity}
        </td>
        <td style="padding:14px 12px;border-bottom:1px solid #EAE0D0;text-align:right;font-family:Arial,sans-serif;font-size:14px;color:#5D544B;">
          $${item.priceUSD * item.quantity} <br/>
          <span style="font-size:11px;color:#857A6E;">LKR ${(item.priceLKR * item.quantity).toLocaleString('en-US')}</span>
        </td>
      </tr>
    `
    )
    .join('');

  return `
  <!doctype html>
  <html>
  <body style="margin:0;padding:24px;background-color:#F4EFE6;font-family:Arial,Helvetica,sans-serif;color:#231F1B;">
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;margin:0 auto;background:#FCF9F3;border:1px solid #E2D7C5;border-radius:12px;overflow:hidden;">
      <tr>
        <td style="background:#231F1B;padding:28px 32px;text-align:center;">
          <div style="font-family:Georgia,serif;font-size:28px;color:#F8F4EC;letter-spacing:0.5px;">the home ceylon</div>
          <div style="font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#DDB474;margin-top:6px;">
            New Handmade Quote Request
          </div>
        </td>
      </tr>

      <tr>
        <td style="padding:28px 32px 12px;">
          <table width="100%" cellpadding="0" cellspacing="0" style="background:#EFE8DC;border-radius:8px;padding:16px 20px;">
            <tr>
              <td>
                <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.4px;color:#857A6E;">Quote Reference</div>
                <div style="font-family:Georgia,serif;font-size:22px;font-weight:bold;color:#A4523A;margin-top:2px;">${escapeHtml(quote.quoteRef)}</div>
              </td>
              <td style="text-align:right;">
                <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.4px;color:#857A6E;">Received</div>
                <div style="font-size:13px;color:#231F1B;margin-top:4px;">${escapeHtml(formattedDate)}</div>
              </td>
            </tr>
          </table>
        </td>
      </tr>

      <tr>
        <td style="padding:12px 32px;">
          <h2 style="font-family:Georgia,serif;font-size:20px;margin:0 0 12px;color:#231F1B;border-bottom:1px solid #EAE0D0;padding-bottom:8px;">
            Customer Details ${quote.isGuest ? '<span style="font-family:Arial,sans-serif;font-size:11px;background:#EAE0D0;padding:3px 8px;border-radius:12px;font-weight:normal;margin-left:6px;">Guest Checkout</span>' : '<span style="font-family:Arial,sans-serif;font-size:11px;background:#435340;color:#fff;padding:3px 8px;border-radius:12px;font-weight:normal;margin-left:6px;">Registered Account</span>'}
          </h2>
          <table width="100%" cellpadding="4" cellspacing="0" style="font-size:14px;line-height:1.6;">
            <tr><td width="130" style="color:#7A6F63;">Name:</td><td><strong>${escapeHtml(quote.customer.name)}</strong></td></tr>
            <tr><td style="color:#7A6F63;">Email:</td><td><a href="mailto:${escapeHtml(quote.customer.email)}" style="color:#A4523A;">${escapeHtml(quote.customer.email)}</a></td></tr>
            <tr><td style="color:#7A6F63;">Phone / WhatsApp:</td><td>${escapeHtml(quote.customer.phone || 'Not provided')}</td></tr>
            <tr><td style="color:#7A6F63;">Delivery City:</td><td>${escapeHtml(quote.customer.city)}</td></tr>
            ${quote.customer.address ? `<tr><td style="color:#7A6F63;">Address:</td><td>${escapeHtml(quote.customer.address)}</td></tr>` : ''}
            ${quote.note ? `<tr><td style="color:#7A6F63;vertical-align:top;">Customer Note:</td><td style="background:#F7F2E8;padding:8px 10px;border-radius:6px;">${escapeHtml(quote.note)}</td></tr>` : ''}
          </table>
        </td>
      </tr>

      <tr>
        <td style="padding:16px 32px;">
          <h2 style="font-family:Georgia,serif;font-size:20px;margin:0 0 10px;color:#231F1B;">
            Requested Pieces (${quote.totalItems} of 10 max)
          </h2>
          <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
            <thead>
              <tr style="background:#EFE8DC;font-size:11px;text-transform:uppercase;letter-spacing:1.2px;color:#5D544B;">
                <th style="padding:10px 12px;text-align:left;">Item</th>
                <th style="padding:10px 12px;text-align:center;">Qty</th>
                <th style="padding:10px 12px;text-align:right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${itemRows}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="2" style="padding:16px 12px;font-family:Georgia,serif;font-size:18px;font-weight:bold;">
                  Estimated Subtotal (${quote.currency})
                </td>
                <td style="padding:16px 12px;text-align:right;font-family:Georgia,serif;font-size:20px;font-weight:bold;color:#A4523A;">
                  $${quote.subtotalUSD} <br/>
                  <span style="font-family:Arial,sans-serif;font-size:12px;color:#5D544B;font-weight:normal;">LKR ${quote.subtotalLKR.toLocaleString('en-US')}</span>
                </td>
              </tr>
            </tfoot>
          </table>
        </td>
      </tr>

      <tr>
        <td style="padding:10px 32px 30px;text-align:center;">
          <a href="mailto:${escapeHtml(quote.customer.email)}?subject=Your%20the%20home%20ceylon%20Quote%20(${encodeURIComponent(quote.quoteRef)})"
             style="display:inline-block;background:#231F1B;color:#F8F4EC;text-decoration:none;padding:12px 26px;border-radius:999px;font-size:13px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;">
            Reply to ${escapeHtml(quote.customer.name)}
          </a>
        </td>
      </tr>

      <tr>
        <td style="background:#EFE8DC;padding:14px 32px;text-align:center;font-size:11px;color:#7A6F63;">
          Saved automatically to MongoDB · the home ceylon studio
        </td>
      </tr>
    </table>
  </body>
  </html>
  `;
}

export async function sendQuoteEmails(quote: QuoteDoc): Promise<boolean> {
  const transporter = createTransporter();
  if (!transporter) {
    console.warn('GMAIL_APP_PASSWORD not set — skipping email send (quote saved in MongoDB).');
    return false;
  }

  const fromUser = process.env.GMAIL_USER || 'thehomeceylon@gmail.com';
  const notifyTo = process.env.NOTIFY_EMAIL || 'thehomeceylon@gmail.com';

  await transporter.sendMail({
    from: `"the home ceylon Studio" <${fromUser}>`,
    to: notifyTo,
    replyTo: quote.customer.email,
    subject: `New Quote Request ${quote.quoteRef} — ${quote.customer.name} (${quote.totalItems} item${quote.totalItems === 1 ? '' : 's'})`,
    html: buildQuoteHtml(quote),
  });

  if (process.env.SEND_CUSTOMER_CONFIRMATION === 'true') {
    await transporter.sendMail({
      from: `"the home ceylon" <${fromUser}>`,
      to: quote.customer.email,
      subject: `We received your quote request (${quote.quoteRef}) — the home ceylon`,
      html: `
        <div style="font-family:Georgia,serif;background:#F8F4EC;padding:28px;color:#231F1B;max-width:560px;margin:0 auto;border:1px solid #E2D7C5;border-radius:10px;">
          <h1 style="margin:0 0 8px;font-size:26px;">the home ceylon</h1>
          <p style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#5D544B;">
            Ayubowan ${escapeHtml(quote.customer.name)},<br/><br/>
            Thank you for placing your quote request (<strong>${escapeHtml(quote.quoteRef)}</strong>) for ${quote.totalItems} handmade piece${quote.totalItems === 1 ? '' : 's'}.
            We will review availability and reply shortly with payment and delivery details for <strong>${escapeHtml(quote.customer.city)}</strong>.
          </p>
          <p style="font-family:Arial,sans-serif;font-size:13px;color:#857A6E;margin-top:20px;">
            Warmly,<br/>the home ceylon
          </p>
        </div>
      `,
    });
  }

  return true;
}

export async function sendBespokeInquiryEmail(inquiry: BespokeInquiryDoc): Promise<boolean> {
  const transporter = createTransporter();
  if (!transporter) {
    return false;
  }

  const fromUser = process.env.GMAIL_USER || 'thehomeceylon@gmail.com';
  const notifyTo = process.env.NOTIFY_EMAIL || 'thehomeceylon@gmail.com';

  await transporter.sendMail({
    from: `"the home ceylon Studio" <${fromUser}>`,
    to: notifyTo,
    replyTo: inquiry.email,
    subject: `Custom & What Not Inquiry (${inquiry.inquiryRef}) — ${inquiry.name}`,
    html: `
      <div style="font-family:Arial,sans-serif;background:#F8F4EC;padding:24px;color:#231F1B;max-width:580px;margin:0 auto;border:1px solid #E2D7C5;border-radius:10px;">
        <h2 style="font-family:Georgia,serif;margin:0 0 12px;">Custom &amp; What Not Inquiry</h2>
        <p><strong>Reference:</strong> ${escapeHtml(inquiry.inquiryRef)}</p>
        <p><strong>Name:</strong> ${escapeHtml(inquiry.name)}</p>
        <p><strong>Email:</strong> <a href="mailto:${escapeHtml(inquiry.email)}">${escapeHtml(inquiry.email)}</a></p>
        <div style="background:#fff;padding:14px;border-radius:6px;border:1px solid #E2D7C5;margin-top:12px;">
          ${escapeHtml(inquiry.message).replace(/\n/g, '<br/>')}
        </div>
      </div>
    `,
  });

  return true;
}

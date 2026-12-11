const nodemailer = require('nodemailer');

const gmailAppPassword = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: gmailAppPassword,
  },
});

async function sendQuoteNotification(quote) {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
    console.warn('Gmail credentials not set; skipping email dispatch.');
    return;
  }

  const rowsHtml = quote.items
    .map(
      (item) => `
      <tr>
        <td style="padding: 12px; border-bottom: 1px solid #e6dfd5; color: #231f1b;">
          <strong>${item.name}</strong><br/>
          <span style="font-size: 12px; color: #857a6e;">Colorway: ${item.colorway}</span>
        </td>
        <td style="padding: 12px; border-bottom: 1px solid #e6dfd5; text-align: center; color: #231f1b;">${item.quantity}</td>
        <td style="padding: 12px; border-bottom: 1px solid #e6dfd5; text-align: right; color: #231f1b;">
          $${item.unitPriceUSD.toFixed(0)}<br/>
          <span style="font-size: 11px; color: #857a6e;">LKR ${item.unitPriceLKR.toLocaleString()}</span>
        </td>
        <td style="padding: 12px; border-bottom: 1px solid #e6dfd5; text-align: right; font-weight: bold; color: #231f1b;">
          $${(item.unitPriceUSD * item.quantity).toFixed(0)}<br/>
          <span style="font-size: 11px; font-weight: normal; color: #857a6e;">LKR ${(item.unitPriceLKR * item.quantity).toLocaleString()}</span>
        </td>
      </tr>
    `
    )
    .join('');

  const html = `
    <div style="font-family: Georgia, serif; max-width: 640px; margin: 0 auto; background: #f8f4ec; border: 1px solid #dfd6c7; border-radius: 10px; overflow: hidden;">
      <div style="background: #231f1b; color: #f8f4ec; padding: 26px 32px;">
        <h1 style="margin: 0; font-size: 24px; font-weight: 600; letter-spacing: 0.5px;">the home ceylon</h1>
        <p style="margin: 6px 0 0; font-size: 13px; color: #ddb474; font-family: Arial, sans-serif; letter-spacing: 1px; text-transform: uppercase;">
          New Order / Quote Request &bull; #${quote.quoteNumber}
        </p>
      </div>

      <div style="padding: 28px 32px; font-family: Arial, sans-serif;">
        <h2 style="font-family: Georgia, serif; font-size: 18px; color: #231f1b; border-bottom: 1px solid #dfd6c7; padding-bottom: 8px; margin-top: 0;">
          Customer &amp; Delivery Details
        </h2>
        <p style="margin: 6px 0; font-size: 14px; color: #231f1b;">
          <strong>Name:</strong> ${quote.customer.name}
          <span style="display: inline-block; margin-left: 8px; padding: 2px 8px; border-radius: 99px; font-size: 11px; background: #efe8dc; color: #5d544b;">
            ${quote.customer.isGuest ? 'Guest Shopper' : 'Registered Account'}
          </span>
        </p>
        <p style="margin: 6px 0; font-size: 14px; color: #231f1b;">
          <strong>Email:</strong> <a href="mailto:${quote.customer.email}" style="color: #a4523a;">${quote.customer.email}</a>
        </p>
        ${quote.customer.phone ? `<p style="margin: 6px 0; font-size: 14px; color: #231f1b;"><strong>Phone / WhatsApp:</strong> ${quote.customer.phone}</p>` : ''}
        <p style="margin: 6px 0; font-size: 14px; color: #231f1b;">
          <strong>City &amp; Country:</strong> ${quote.customer.shippingCity}
        </p>
        <p style="margin: 6px 0; font-size: 14px; color: #231f1b;">
          <strong>Preferred Currency:</strong> ${quote.currency}
        </p>
        ${
          quote.customer.notes
            ? `<div style="margin: 12px 0; padding: 12px 14px; background: #efe8dc; border-left: 3px solid #a4523a; font-size: 13.5px; color: #231f1b;">
                <strong>Gift Note / Monogram:</strong> ${quote.customer.notes}
              </div>`
            : ''
        }

        <h2 style="font-family: Georgia, serif; font-size: 18px; color: #231f1b; border-bottom: 1px solid #dfd6c7; padding-bottom: 8px; margin-top: 26px;">
          Requested Pieces (${quote.totalItems} / 10 Max)
        </h2>
        <table style="width: 100%; border-collapse: collapse; font-size: 13.5px;">
          <thead>
            <tr style="background: #efe8dc; color: #231f1b;">
              <th style="padding: 10px 12px; text-align: left;">Product</th>
              <th style="padding: 10px 12px; text-align: center;">Qty</th>
              <th style="padding: 10px 12px; text-align: right;">Unit Price</th>
              <th style="padding: 10px 12px; text-align: right;">Subtotal</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>

        <div style="margin-top: 20px; padding: 14px 16px; background: #fcfaf6; border: 1px solid #dfd6c7; border-radius: 6px; text-align: right;">
          <p style="margin: 0; font-size: 16px; color: #231f1b;">
            <strong>Estimated Total: $${quote.estimatedTotalUSD.toLocaleString()} USD</strong>
          </p>
          <p style="margin: 4px 0 0; font-size: 13px; color: #5d544b;">
            (LKR ${quote.estimatedTotalLKR.toLocaleString()})
          </p>
        </div>
      </div>

      <div style="background: #efe8dc; padding: 14px 32px; font-family: Arial, sans-serif; font-size: 12px; color: #5d544b; text-align: center;">
        Reply directly to this email to send payment &amp; courier details to ${quote.customer.name}.
      </div>
    </div>
  `;

  await transporter.sendMail({
    from: `"the home ceylon" <${process.env.GMAIL_USER}>`,
    to: 'thehomeceylon@gmail.com',
    replyTo: quote.customer.email,
    subject: `New Order Request #${quote.quoteNumber} — ${quote.customer.name} (${quote.totalItems} item${quote.totalItems > 1 ? 's' : ''})`,
    html,
  });
}

async function sendBespokeNotification({ name, email, message }) {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) return;

  await transporter.sendMail({
    from: `"the home ceylon" <${process.env.GMAIL_USER}>`,
    to: 'thehomeceylon@gmail.com',
    replyTo: email,
    subject: `Bespoke Studio Inquiry from ${name}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #f8f4ec; border: 1px solid #dfd6c7; border-radius: 8px; padding: 24px;">
        <h2 style="font-family: Georgia, serif; color: #231f1b; margin-top: 0;">Custom &amp; Bespoke Studio Inquiry</h2>
        <p><strong>Name:</strong> ${name}</p>
        <p><strong>Email:</strong> <a href="mailto:${email}">${email}</a></p>
        <div style="padding: 12px; background: #efe8dc; border-left: 3px solid #a4523a; margin-top: 12px;">
          ${message.replace(/\n/g, '<br/>')}
        </div>
      </div>
    `,
  });
}

module.exports = { sendQuoteNotification, sendBespokeNotification };

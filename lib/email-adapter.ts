import "server-only";

import { Resend } from 'resend';

const money = new Intl.NumberFormat("sv-SE", { style: "currency", currency: "SEK" });
const escaped: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => escaped[character]);
}

export interface OrderConfirmationData {
  orderId: string;
  customerEmail: string;
  customerName: string;
  orderDate: string;
  items: Array<{
    productName: string;
    quantity: number;
    unitPrice: number;
  }>;
  subtotal: number;
  tax: number;
  total: number;
  deliveryAddress: {
    street: string;
    postalCode: string;
    city: string;
  };
  deliveryTimeframe?: string;
}

export async function sendOrderConfirmation(
  data: OrderConfirmationData
): Promise<{ success: boolean; error?: string }> {
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const emailHtml = generateOrderConfirmationHtml(data);

    const result = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev',
      to: data.customerEmail,
      subject: `Order Confirmation #${data.orderId} - SOLÉ Studio`,
      html: emailHtml,
    });

    if (result.error) {
      console.error('Resend error:', result.error);
      return {
        success: false,
        error: result.error.message,
      };
    }

    return { success: true };
  } catch (error) {
    console.error('Email sending failed:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

function generateOrderConfirmationHtml(data: OrderConfirmationData): string {
  const itemsList = data.items
    .map(
      (item) => `
    <tr>
      <td style="padding: 12px; border-bottom: 1px solid #e7d8c5; text-align: left;">
        ${escapeHtml(item.productName)}
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #e7d8c5; text-align: center;">
        ${item.quantity}
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #e7d8c5; text-align: right;">
        ${money.format(item.unitPrice * item.quantity)}
      </td>
    </tr>
  `
    )
    .join('');

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body {
            font-family: 'Inter', sans-serif;
            line-height: 1.6;
            color: #49382f;
            background-color: #f7f3eb;
          }
          .container {
            max-width: 600px;
            margin: 0 auto;
            background-color: #ffffff;
            padding: 40px;
            border-radius: 8px;
          }
          .header {
            text-align: center;
            margin-bottom: 32px;
            border-bottom: 2px solid #b87955;
            padding-bottom: 20px;
          }
          .header h1 {
            font-family: 'Playfair Display', serif;
            font-size: 28px;
            margin: 0;
            color: #49382f;
          }
          .header p {
            margin: 8px 0 0 0;
            color: #b87955;
            font-size: 14px;
          }
          .greeting {
            font-size: 16px;
            margin-bottom: 24px;
          }
          .order-details {
            background-color: #f7f3eb;
            padding: 20px;
            border-radius: 6px;
            margin-bottom: 24px;
          }
          .detail-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 8px;
            font-size: 14px;
          }
          .detail-label {
            font-weight: 600;
            color: #49382f;
          }
          .detail-value {
            color: #49382f;
          }
          table {
            width: 100%;
            margin-bottom: 24px;
            border-collapse: collapse;
          }
          table thead {
            background-color: #e7d8c5;
          }
          table th {
            padding: 12px;
            text-align: left;
            font-weight: 600;
            color: #49382f;
            font-size: 14px;
          }
          .totals {
            text-align: right;
            margin-bottom: 24px;
          }
          .totals-row {
            display: flex;
            justify-content: flex-end;
            gap: 40px;
            margin-bottom: 8px;
            font-size: 14px;
          }
          .totals-row.total {
            border-top: 2px solid #b87955;
            padding-top: 12px;
            font-size: 18px;
            font-weight: 600;
            color: #49382f;
          }
          .delivery-address {
            background-color: #f7f3eb;
            padding: 20px;
            border-radius: 6px;
            margin-bottom: 24px;
          }
          .delivery-address h3 {
            margin: 0 0 12px 0;
            font-size: 14px;
            font-weight: 600;
            color: #49382f;
          }
          .delivery-address p {
            margin: 0;
            font-size: 14px;
            color: #49382f;
            line-height: 1.6;
          }
          .footer {
            text-align: center;
            border-top: 1px solid #e7d8c5;
            padding-top: 20px;
            font-size: 12px;
            color: #b87955;
          }
          .footer p {
            margin: 8px 0;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>SOLÉ Studio</h1>
            <p>A little warmth, every day.</p>
          </div>

          <div class="greeting">
            <p>Dear ${escapeHtml(data.customerName)},</p>
            <p>Thank you for your order! We're excited to send your candles your way.</p>
          </div>

          <div class="order-details">
            <div class="detail-row">
              <span class="detail-label">Order ID:</span>
              <span class="detail-value">#${escapeHtml(data.orderId)}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Order Date:</span>
              <span class="detail-value">${escapeHtml(data.orderDate)}</span>
            </div>
            ${
              data.deliveryTimeframe
                ? `
            <div class="detail-row">
              <span class="detail-label">Expected Delivery:</span>
              <span class="detail-value">${escapeHtml(data.deliveryTimeframe)}</span>
            </div>
            `
                : ''
            }
          </div>

          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th style="text-align: center;">Quantity</th>
                <th style="text-align: right;">Price</th>
              </tr>
            </thead>
            <tbody>
              ${itemsList}
            </tbody>
          </table>

          <div class="totals">
            <div class="totals-row">
              <span>Subtotal:</span>
              <span>${money.format(data.subtotal)}</span>
            </div>
            ${
              data.tax > 0
                ? `
            <div class="totals-row">
              <span>Tax:</span>
              <span>${money.format(data.tax)}</span>
            </div>
            `
                : ''
            }
            <div class="totals-row total">
              <span>Total:</span>
              <span>${money.format(data.total)}</span>
            </div>
          </div>

          <div class="delivery-address">
            <h3>Delivery Address</h3>
            <p>
              ${escapeHtml(data.deliveryAddress.street)}<br>
              ${escapeHtml(data.deliveryAddress.postalCode)} ${escapeHtml(data.deliveryAddress.city)}
            </p>
          </div>

          <div class="footer">
            <p>
              Questions? Visit your order history to track your shipment or contact our support team.
            </p>
            <p>&copy; 2024 SOLÉ Studio. All rights reserved.</p>
          </div>
        </div>
      </body>
    </html>
  `;
}

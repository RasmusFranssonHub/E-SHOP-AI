# Resend Email Implementation Guide

## Overview

This guide walks you through implementing the Resend email integration for SOLÉ Studio. You'll set up the Resend API, create an email adapter, and send order confirmation emails.

**Tickets covered:**
- EMAIL-01: Resend Integration Setup
- EMAIL-02: Order Confirmation Email

**Timeline:** ~7-9 hours total
**Owner:** Mohammed

---

## Step 1: Create Resend Account & Get API Key

### 1.1 Create Account
1. Go to [resend.com](https://resend.com)
2. Sign up for a free account
3. Verify your email

### 1.2 Get API Key
1. Go to your Resend dashboard
2. Navigate to **API Keys** section
3. Create a new API key (copy it)
4. Add to `.env.local`:

```env
RESEND_API_KEY=your_actual_key_here
```

**⚠️ Important:** Never commit `.env.local` to Git. Add it to `.gitignore` (should already be there).

### 1.3 Set Up Sender Email
1. In Resend dashboard, go to **Domains**
2. Add your domain OR use Resend's default `onboarding@resend.dev` for testing
3. For MVP, use `onboarding@resend.dev` (pre-configured)

---

## Step 2: Install Resend Package

```bash
npm install resend
```

This adds the Resend SDK to your project.

---

## Step 3: Create Email Adapter

Create a new file: `lib/email-adapter.ts`

This adapter will:
- Initialize Resend client
- Define email sending function
- Handle errors gracefully

```typescript
// lib/email-adapter.ts
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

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
    // Calculate totals for email
    const itemsTotal = data.items.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice,
      0
    );

    // Create HTML email template
    const emailHtml = generateOrderConfirmationHtml(data);

    // Send via Resend
    const result = await resend.emails.send({
      from: 'onboarding@resend.dev', // Update to your domain later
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

    console.log(`Order confirmation sent to ${data.customerEmail}`, result.data);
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
        ${item.productName}
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #e7d8c5; text-align: center;">
        ${item.quantity}
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #e7d8c5; text-align: right;">
        $${(item.unitPrice * item.quantity).toFixed(2)}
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
            <p>Dear ${data.customerName},</p>
            <p>Thank you for your order! We're excited to send your candles your way.</p>
          </div>

          <div class="order-details">
            <div class="detail-row">
              <span class="detail-label">Order ID:</span>
              <span class="detail-value">#${data.orderId}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Order Date:</span>
              <span class="detail-value">${data.orderDate}</span>
            </div>
            ${
              data.deliveryTimeframe
                ? `
            <div class="detail-row">
              <span class="detail-label">Expected Delivery:</span>
              <span class="detail-value">${data.deliveryTimeframe}</span>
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
              <span>$${data.subtotal.toFixed(2)}</span>
            </div>
            ${
              data.tax > 0
                ? `
            <div class="totals-row">
              <span>Tax:</span>
              <span>$${data.tax.toFixed(2)}</span>
            </div>
            `
                : ''
            }
            <div class="totals-row total">
              <span>Total:</span>
              <span>$${data.total.toFixed(2)}</span>
            </div>
          </div>

          <div class="delivery-address">
            <h3>Delivery Address</h3>
            <p>
              ${data.deliveryAddress.street}<br>
              ${data.deliveryAddress.postalCode} ${data.deliveryAddress.city}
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
```

---

## Step 4: Update Orders Adapter

When Rasmus finishes `ORDERS-03` (order creation), you need to call your email function **after** the order is created.

Rasmus will update their order creation code to call your email adapter. Here's what they should import and use:

```typescript
// In Rasmus's checkout Server Action (after creating order)
import { sendOrderConfirmation } from '@/lib/email-adapter';

// After order is created successfully:
const emailResult = await sendOrderConfirmation({
  orderId: order.id,
  customerEmail: userEmail,
  customerName: userProfile.full_name,
  orderDate: new Date().toLocaleDateString('en-US'),
  items: orderItems.map(item => ({
    productName: item.product_name,
    quantity: item.quantity,
    unitPrice: item.unit_price,
  })),
  subtotal: order.subtotal,
  tax: order.tax || 0,
  total: order.total,
  deliveryAddress: {
    street: order.delivery_address,
    postalCode: order.delivery_postal_code,
    city: order.delivery_city || 'Unknown',
  },
  deliveryTimeframe: 'Ships within 2-3 business days',
});

// Log if email failed but don't fail the order
if (!emailResult.success) {
  console.warn(`Email failed for order ${order.id}:`, emailResult.error);
}
```

---

## Step 5: Test the Email Sending

### 5.1 Manual Testing

1. Start your dev server:
   ```bash
   npm run dev
   ```

2. Go through the checkout flow with a test order

3. Check:
   - Order is created in database ✅
   - Email is sent to your email address ✅
   - Email contains correct order details ✅
   - Email is styled nicely ✅

4. Check your email inbox for the confirmation

### 5.2 Troubleshooting

**Email not received?**
- Check RESEND_API_KEY is in `.env.local`
- Restart dev server after adding env var
- Check console for errors
- Check Resend dashboard for failed deliveries

**Wrong email address?**
- Verify customer email is correct in database
- Check it's being passed correctly from checkout

**Missing order details?**
- Verify orderItems array has correct data
- Check product names are stored correctly

---

## Step 6: Styling & Customization

The email template uses SOLÉ Studio's brand colors and typography:
- **Font:** Inter for body, Playfair Display for heading
- **Colors:** #F7F3EB (Warm Cream), #E7D8C5 (Sand), #B87955 (Terracotta), #49382F (Dark Brown)

You can customize the template by editing the `generateOrderConfirmationHtml()` function.

---

## Step 7: Production Setup (Later)

For production:
1. Set up a custom domain in Resend
2. Update sender email from `onboarding@resend.dev` to your domain
3. Add RESEND_API_KEY to your hosting platform's environment variables
4. Test end-to-end

---

## Checklist: EMAIL-01 Complete

- [ ] Resend account created
- [ ] API key obtained and in `.env.local`
- [ ] `npm install resend` done
- [ ] `lib/email-adapter.ts` created with `sendOrderConfirmation()` function
- [ ] Email template styled and working
- [ ] Ready to integrate with order creation (waiting for Rasmus's ORDERS-03)

---

## Checklist: EMAIL-02 Complete (after ORDERS-03)

- [ ] Email adapter integrated into order creation flow
- [ ] Manual testing: order created → email sent
- [ ] Email received with correct details
- [ ] All order items displayed correctly
- [ ] Pricing calculated correctly
- [ ] Delivery address shows correctly
- [ ] Styling looks good
- [ ] Error handling works (email fails gracefully)
- [ ] `npm run build` succeeds
- [ ] No TypeScript errors

---

## Common Issues & Solutions

| Issue | Solution |
|-------|----------|
| "RESEND_API_KEY is undefined" | Restart dev server after adding to `.env.local` |
| Email not received | Check Resend dashboard for delivery status |
| Wrong email address | Verify it's coming from customer profile/checkout |
| Template looks broken | Check HTML is valid and CSS is inline |
| Import errors | Verify resend package is installed with `npm list resend` |

---

## Resources

- [Resend Docs](https://resend.com/docs)
- [Resend React Email](https://react.email/) (optional, for more advanced templates)
- [SOLÉ Studio Brand Guidelines](../design/)

---

## Next Steps

1. Create Resend account
2. Install resend package
3. Create `lib/email-adapter.ts`
4. Wait for Rasmus to finish ORDERS-03
5. Integrate with order creation
6. Test end-to-end
7. Deploy to production

Good luck! 🚀

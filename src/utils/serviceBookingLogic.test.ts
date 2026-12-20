import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PORTFOLIO_DATA } from '../data/portfolioData';
import { resolvePublicAssetUrl } from './portfolioLogic';
import {
  buildClientFinalReceiptWhatsAppUrl,
  buildServiceOrderReceipt,
  buildServiceOrderReceiptHtml,
  buildServiceOrderWhatsAppUrl,
  calculateCustomPackageQuote,
  confirmServiceOrderReceiptPayment,
  filterWorkReferences,
  formatBdt,
  PARTNER_COLLABORATIONS,
  PAYMENT_CHANNELS,
  SERVICE_PACKAGES,
  SERVICE_PROOF_PREVIEWS,
  validateServiceOrderForm,
  WORK_REFERENCES,
} from './serviceBookingLogic';

test('resolvePublicAssetUrl resolves /src/assets/ paths for GitHub Pages relative ./ builds', () => {
  assert.equal(
    resolvePublicAssetUrl('/src/assets/images/work_ref_graphic_1.jpg', './'),
    './src/assets/images/work_ref_graphic_1.jpg'
  );
  assert.equal(
    resolvePublicAssetUrl('/src/assets/images/work_ref_graphic_1.jpg', '/'),
    '/src/assets/images/work_ref_graphic_1.jpg'
  );
});

test('PAYMENT_CHANNELS restricts to bKash and Nagad only on verified 01752736311 Send Money account', () => {
  assert.equal(PAYMENT_CHANNELS.length, 2);
  const bkash = PAYMENT_CHANNELS.find((c) => c.id === 'bkash');
  const nagad = PAYMENT_CHANNELS.find((c) => c.id === 'nagad');
  assert.ok(bkash && bkash.accountNumber === '01752736311' && bkash.copyValue === '01752736311');
  assert.ok(nagad && nagad.accountNumber === '01752736311' && nagad.copyValue === '01752736311');
  assert.equal(
    PAYMENT_CHANNELS.some((c) => (c.id as string) === 'bank'),
    false
  );
});

test('SERVICE_PACKAGES and SERVICE_PROOF_PREVIEWS cover all personal services with matched proof assets', () => {
  assert.ok(SERVICE_PACKAGES.some((p) => p.id === 'pkg-fb-page-setup'));
  assert.ok(SERVICE_PACKAGES.some((p) => p.id === 'pkg-logo-design'));
  assert.ok(SERVICE_PACKAGES.some((p) => p.id === 'pkg-branding-suite'));
  assert.ok(SERVICE_PACKAGES.some((p) => p.id === 'pkg-thumbnail-social'));
  assert.ok(SERVICE_PACKAGES.some((p) => p.category === 'graphic'));
  assert.ok(SERVICE_PACKAGES.some((p) => p.category === 'video'));
  assert.ok(SERVICE_PACKAGES.some((p) => p.category === 'web'));
  for (const pkg of SERVICE_PACKAGES) {
    assert.ok(pkg.priceBdt > pkg.advanceBdt);
    assert.ok(pkg.advanceBdt >= 300);
  }

  for (const srv of DEFAULT_PORTFOLIO_DATA.services) {
    const matched = SERVICE_PROOF_PREVIEWS.find((p) => p.serviceId === srv.id);
    assert.ok(matched, `Missing matched proof preview for ${srv.id}`);
    assert.ok(matched.imageUrl.startsWith('/src/assets/images/'));
  }
});

test('WORK_REFERENCES and PARTNER_COLLABORATIONS provide matched visuals, playable commercial edit video, and zero Behance links', () => {
  assert.equal(WORK_REFERENCES.length, 4);
  assert.equal(filterWorkReferences('all').length, 4);
  assert.equal(filterWorkReferences('graphic').length, 1);
  assert.equal(filterWorkReferences('video').length, 1);
  assert.equal(filterWorkReferences('web').length, 1);
  assert.equal(filterWorkReferences('ecommerce').length, 1);
  for (const ref of WORK_REFERENCES) {
    assert.equal(ref.externalUrl, undefined);
    assert.ok(ref.imageUrl.startsWith('/src/assets/images/work_ref_'));
  }
  const videoRef = WORK_REFERENCES.find((r) => r.id === 'ref-video-promo');
  assert.equal(videoRef?.videoUrl, '/assets/media/rni-commercial-edit-sample.mp4');

  assert.equal(PARTNER_COLLABORATIONS.length, 3);
  assert.ok(PARTNER_COLLABORATIONS.some((c) => c.companyName.en.includes('AirCon Expert')));
  assert.ok(PARTNER_COLLABORATIONS.some((c) => c.companyName.en.includes('TechZafra')));
  assert.ok(PARTNER_COLLABORATIONS.some((c) => c.companyName.en.includes('Gadget Land')));
  for (const collab of PARTNER_COLLABORATIONS) {
    assert.equal(collab.externalUrl, undefined);
    assert.ok(collab.imageUrl.startsWith('/src/assets/images/'));
  }
});

test('calculateCustomPackageQuote computes itemized pricing, logoDesign, thumbnailCount, fbPageSetup, 10% bundle discount, express surcharge, and suggested advance', () => {
  const emptyQuote = calculateCustomPackageQuote({
    graphicCount: 0,
    thumbnailCount: 0,
    videoCount: 0,
    logoDesign: false,
    webTier: 'none',
    fbPageSetup: false,
    ecommerceOps: false,
    expressDelivery: false,
    customNote: '',
  });
  assert.equal(emptyQuote.hasAnySelection, false);
  assert.equal(emptyQuote.totalBdt, 0);

  const fbLogoQuote = calculateCustomPackageQuote({
    graphicCount: 2, // 1000
    thumbnailCount: 2, // 700
    videoCount: 0,
    logoDesign: true, // 1200
    bannerCoverDesign: true, // 500
    cardDesignSuite: true, // 800
    webTier: 'none',
    fbPageSetup: true, // 1800
    ecommerceOps: false,
    expressDelivery: false,
    customNote: 'New Facebook store page',
  });
  // Subtotal = 1000 + 700 + 1200 + 500 + 800 + 1800 = 6000, multi-service discount 10% = 600 -> 5400
  assert.equal(fbLogoQuote.subtotalBdt, 6000);
  assert.equal(fbLogoQuote.discountBdt, 600);
  assert.equal(fbLogoQuote.totalBdt, 5400);

  const bundleQuote = calculateCustomPackageQuote({
    graphicCount: 6, // 3000
    videoCount: 2, // 2800
    webTier: 'landing', // 7500
    ecommerceOps: false,
    expressDelivery: true,
    customNote: 'Rush launch',
  });
  // Subtotal = 3000 + 2800 + 7500 = 13300
  // Bundle discount (10% rounded to 50) = 1350 -> 11950
  // Express (+20% rounded to 50) = 2400 -> 14350
  assert.equal(bundleQuote.hasAnySelection, true);
  assert.equal(bundleQuote.subtotalBdt, 13300);
  assert.equal(bundleQuote.discountBdt, 1350);
  assert.equal(bundleQuote.expressFeeBdt, 2400);
  assert.equal(bundleQuote.totalBdt, 14350);
  assert.ok(bundleQuote.suggestedAdvanceBdt >= 500);
});

test('validateServiceOrderForm enforces client name, valid phone, package title, minimum 300 BDT advance, and Send Money last digits + TrxID', () => {
  const invalid = validateServiceOrderForm(
    {
      clientName: '',
      clientPhone: '123',
      organization: '',
      packageTitle: '',
      packageSummary: '',
      totalBdt: 5500,
      advanceBdt: 100,
      paymentMethod: 'bkash',
      senderNumber: '12',
      transactionId: '123',
      deadlineNote: '',
      projectBrief: '',
    },
    'en'
  );
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.clientName);
  assert.ok(invalid.errors.clientPhone);
  assert.ok(invalid.errors.packageTitle);
  assert.ok(invalid.errors.advanceBdt);
  assert.ok(invalid.errors.senderNumber);
  assert.ok(invalid.errors.transactionId);

  const validBnDigits = validateServiceOrderForm(
    {
      clientName: 'Tariqul Islam',
      clientPhone: '+8801812345678',
      organization: 'Bayview Mart',
      packageTitle: 'RNI Corporate Brand & Social Pack',
      packageSummary: '12 Social Creatives + Brand Kit',
      totalBdt: 5500,
      advanceBdt: 2000,
      paymentMethod: 'nagad',
      senderNumber: '৫৬৭৮',
      transactionId: 'NGD9912AB',
      deadlineNote: '4 Days',
      projectBrief: 'Need Eid campaign creatives',
    },
    'bn'
  );
  assert.equal(validBnDigits.valid, true);
});

test('buildServiceOrderReceipt creates PENDING receipt and confirmServiceOrderReceiptPayment issues Final Received receipt to client WhatsApp', () => {
  const receipt = buildServiceOrderReceipt(
    {
      clientName: 'Mahmudul Hasan',
      clientPhone: '01711223344',
      organization: 'Chattogram Mart',
      packageTitle: 'Flagship Business Website',
      packageSummary: 'Corporate website with WhatsApp & PDF booking',
      totalBdt: 16500,
      advanceBdt: 5500,
      paymentMethod: 'bkash',
      senderNumber: '01711229988',
      transactionId: 'bk89xyz0',
      deadlineNote: '5 Days',
      projectBrief: 'Corporate site in EN/BN',
    },
    'en',
    DEFAULT_PORTFOLIO_DATA
  );

  assert.match(receipt.orderId, /^ORD-\d{6}-\d{4}$/);
  assert.match(receipt.verificationCode, /^SEC-[0-9A-F]{4}-[0-9A-F]{4}$/);
  assert.equal(receipt.paymentStatus, 'pending');
  assert.equal(receipt.dueBdt, 11000);
  assert.equal(receipt.paymentAccount, '01752736311');
  assert.equal(receipt.senderLast4, '9988');
  assert.equal(receipt.transactionId, 'BK89XYZ0');
  assert.match(receipt.whatsappText, /PENDING PAYMENT VERIFICATION/);
  assert.match(receipt.whatsappText, /BK89XYZ0/);
  assert.match(receipt.whatsappText, /9988/);
  assert.match(receipt.whatsappText, /01752736311/);
  assert.match(receipt.whatsappText, /SEC-/);
  assert.match(receipt.whatsappText, /5,500/);
  assert.equal(formatBdt(11000), '৳11,000');

  const waUrl = buildServiceOrderWhatsAppUrl(
    receipt,
    DEFAULT_PORTFOLIO_DATA.contact.whatsappPrimary
  );
  assert.ok(waUrl.startsWith('https://wa.me/8801752736311?text='));

  const finalReceipt = confirmServiceOrderReceiptPayment(
    receipt,
    'en',
    DEFAULT_PORTFOLIO_DATA
  );
  assert.equal(finalReceipt.paymentStatus, 'received');
  assert.match(finalReceipt.whatsappText, /PAYMENT RECEIVED/);
  const clientWaUrl = buildClientFinalReceiptWhatsAppUrl(finalReceipt);
  assert.ok(clientWaUrl.startsWith('https://wa.me/8801711223344?text='));
});

test('Service packages, work references, and partner collaborations maintain zero Bengali script in English fields', () => {
  const BANGLA_SCRIPT = /[\u0980-\u09F2\u09F4-\u09FF]/;
  const checkEnFields = (node: unknown, path = 'root', hits: string[] = []): string[] => {
    if (!node || typeof node !== 'object') return hits;
    if (Array.isArray(node)) {
      node.forEach((v, i) => checkEnFields(v, `${path}[${i}]`, hits));
      return hits;
    }
    const obj = node as Record<string, unknown>;
    if ('en' in obj && 'bn' in obj) {
      const enVal = obj.en;
      if (typeof enVal === 'string' && BANGLA_SCRIPT.test(enVal)) {
        hits.push(`${path}.en -> ${enVal}`);
      } else if (Array.isArray(enVal)) {
        for (const s of enVal) {
          if (typeof s === 'string' && BANGLA_SCRIPT.test(s)) {
            hits.push(`${path}.en[] -> ${s}`);
          }
        }
      }
    }
    for (const [k, v] of Object.entries(obj)) {
      if (k !== 'bn') checkEnFields(v, `${path}.${k}`, hits);
    }
    return hits;
  };

  assert.deepEqual(checkEnFields(SERVICE_PACKAGES, 'SERVICE_PACKAGES'), []);
  assert.deepEqual(checkEnFields(WORK_REFERENCES, 'WORK_REFERENCES'), []);
  assert.deepEqual(checkEnFields(PARTNER_COLLABORATIONS, 'PARTNER_COLLABORATIONS'), []);
});

test('buildServiceOrderReceiptHtml renders complete printable/downloadable HTML sheet with proper escaping', () => {
  const receipt = buildServiceOrderReceipt(
    {
      clientName: 'Sajid <Executive>',
      clientPhone: '01755667788',
      organization: 'Coastal Imports',
      packageTitle: 'Executive Brand Identity Suite',
      packageSummary: 'Logo & Stationery',
      totalBdt: 4500,
      advanceBdt: 1500,
      paymentMethod: 'bkash',
      senderNumber: '01755661234',
      transactionId: 'BKH7712XY',
      deadlineNote: '48 Hours',
      projectBrief: 'Clean minimal monogram',
    },
    'en',
    DEFAULT_PORTFOLIO_DATA
  );

  const html = buildServiceOrderReceiptHtml(receipt, 'en', DEFAULT_PORTFOLIO_DATA);
  assert.ok(html.toLowerCase().includes('<!doctype html>'));
  assert.ok(html.includes(receipt.orderId));
  assert.ok(html.includes(receipt.verificationCode));
  assert.ok(html.includes('Sajid &lt;Executive&gt;'));
  assert.ok(html.includes('01752736311'));
  assert.ok(html.includes('BKH7712XY'));
  assert.ok(html.includes('৳1,500'));
  assert.ok(html.includes('৳3,000'));
});

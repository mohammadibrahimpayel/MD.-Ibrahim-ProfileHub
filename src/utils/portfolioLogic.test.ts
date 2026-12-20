import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PORTFOLIO_DATA } from '../data/portfolioData';
import {
  buildChatHistoryPayload,
  buildChatTranscriptSummary,
  buildEmailMailtoUrl,
  buildMeetingCalendarIcs,
  buildMeetingReceipt,
  buildMeetingReceiptHtml,
  buildMeetingSmsText,
  buildMeetingSummaryText,
  buildAiCallbackGreeting,
  buildCallLanguageSwitchedMessage,
  buildInterviewShareText,
  buildPrintableCvHtml,
  buildSinglePagePdfFromJpeg,
  buildSmsUrl,
  buildVCardContent,
  buildVoiceCallGreeting,
  buildWhatsAppReceiptMessage,
  buildWhatsAppUrl,
  CHAT_ASSISTANT_PERSONAS,
  computeInitials,
  CUSTOMER_CARE_TOPICS,
  detectConversationLanguage,
  escapeXml,
  extractSupportActions,
  filterFaqItems,
  filterGalleryItems,
  formatCallDuration,
  generateHumanVoiceCallReply,
  generateInstantSupportReply,
  getAssistantPersonaByStep,
  getContactEmails,
  getHiringRoleTrackById,
  HIRING_ROLE_TRACKS,
  isStaticHostingRuntime,
  isValidPdfBytes,
  LIVE_CHAT_BRAND_NAME,
  mapTwilioDigitToQuery,
  mergePortfolioDataWithDefaults,
  normalizeBanglaUnicode,
  normalizeExternalUrl,
  normalizeToE164Phone,
  parseChatBlocks,
  parseJsonResponseSafe,
  preparePhoneSpeechText,
  resolvePublicAssetUrl,
  stripMarkdownForSpeech,
  validateCallbackPhone,
  validateMeetingForm,
  validateReviewForm,
  verifyOwnerPasscode,
} from './portfolioLogic';

test('filterGalleryItems returns all items when category is all and filters by category', () => {
  const all = filterGalleryItems(DEFAULT_PORTFOLIO_DATA.gallery, 'all');
  assert.equal(all.length, DEFAULT_PORTFOLIO_DATA.gallery.length);

  const setupOnly = filterGalleryItems(DEFAULT_PORTFOLIO_DATA.gallery, 'setup');
  assert.ok(setupOnly.length >= 1);
  assert.ok(setupOnly.every((item) => item.category === 'setup'));
});

test('validateMeetingForm rejects empty required fields and accepts valid input', () => {
  const invalid = validateMeetingForm(
    {
      name: '',
      organization: '',
      contact: '',
      topic: 'Job Interview',
      date: '',
      timeSlot: '',
      notes: '',
    },
    'en'
  );
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.contact);
  assert.ok(invalid.errors.date);
  assert.ok(invalid.errors.timeSlot);

  const valid = validateMeetingForm(
    {
      name: 'Tariqul Islam',
      organization: 'Apex Commerce',
      contact: '+8801700000000',
      topic: 'E-Commerce & Page Moderation',
      date: '2026-12-01',
      timeSlot: '11:00 AM BST',
      notes: 'Looking for a page admin.',
    },
    'en'
  );
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
});

test('buildWhatsAppUrl and buildEmailMailtoUrl format destinations accurately', () => {
  const summary = buildMeetingSummaryText(
    {
      name: 'Tariqul Islam',
      organization: 'Apex Commerce',
      contact: '+8801700000000',
      topic: 'Graphic Design',
      date: '2026-12-01',
      timeSlot: '03:00 PM BST',
      notes: 'Brand campaign',
    },
    'en'
  );
  const waUrl = buildWhatsAppUrl('+8801752736311', summary);
  assert.ok(waUrl.startsWith('https://wa.me/8801752736311?text='));
  assert.ok(waUrl.includes(encodeURIComponent('Tariqul Islam')));

  const mailUrl = buildEmailMailtoUrl(
    'mohammadibrahimbd23@gmail.com',
    'Meeting Request',
    summary
  );
  assert.ok(mailUrl.startsWith('mailto:mohammadibrahimbd23@gmail.com?subject='));
});

test('courses strictly exclude driving and mobile servicing per user constraint', () => {
  const courseTitles = DEFAULT_PORTFOLIO_DATA.courses
    .map((c) => `${c.title.en} ${c.title.bn}`.toLowerCase())
    .join(' ');
  assert.equal(courseTitles.includes('driving'), false);
  assert.equal(courseTitles.includes('servicing'), false);
  assert.equal(courseTitles.includes('ড্রাইভিং'), false);
  assert.ok(courseTitles.includes('digital marketing'));
  assert.ok(courseTitles.includes('freelancing'));
  assert.ok(courseTitles.includes('photography'));
});

test('generateInstantSupportReply returns accurate bilingual answers with actions', () => {
  const hireReply = generateInstantSupportReply(
    'We want to hire Ibrahim for an office admin role',
    'en',
    DEFAULT_PORTFOLIO_DATA
  );
  assert.ok(hireReply.text.includes('National Polytechnic College'));
  assert.ok(hireReply.actions.some((a) => a.type === 'cv'));

  const bnContactReply = generateInstantSupportReply(
    'হোয়াটসঅ্যাপ ও যোগাযোগ নম্বর দিন',
    'bn',
    DEFAULT_PORTFOLIO_DATA
  );
  assert.ok(bnContactReply.text.includes('+8809611525249'));
  assert.ok(bnContactReply.actions.some((a) => a.type === 'whatsapp'));
});

test('verifyOwnerPasscode validates owner studio access', () => {
  assert.equal(verifyOwnerPasscode('ibrahim2007'), true);
  assert.equal(verifyOwnerPasscode('wrongpass'), false);
});

test('normalizeExternalUrl ensures valid https protocol for social links', () => {
  assert.equal(
    normalizeExternalUrl('www.linkedin.com/in/mohammad-ibrahim-payel'),
    'https://www.linkedin.com/in/mohammad-ibrahim-payel'
  );
  assert.equal(
    normalizeExternalUrl('https://www.linkedin.com/in/mohammad-ibrahim-payel'),
    'https://www.linkedin.com/in/mohammad-ibrahim-payel'
  );
  assert.equal(
    normalizeExternalUrl('http://www.facebook.com/mohammadibrahimpayel1'),
    'http://www.facebook.com/mohammadibrahimpayel1'
  );
});

test('isValidPdfBytes detects %PDF magic header and rejects HTML/corrupt payloads', () => {
  assert.equal(isValidPdfBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d])), true);
  assert.equal(isValidPdfBytes(new TextEncoder().encode('<!doctype html>')), false);
  assert.equal(isValidPdfBytes(new Uint8Array([])), false);
});

test('buildChatHistoryPayload excludes welcome/errors and maps roles cleanly', () => {
  const history = buildChatHistoryPayload([
    { id: 'welcome', sender: 'desk', text: 'Welcome!' },
    { id: 'u1', sender: 'user', text: 'Tell me about RNI Graphics' },
    { id: 'd1', sender: 'desk', text: 'Ibrahim founded RNI Graphics.' },
    { id: 'err1', sender: 'desk', text: 'Network error', isError: true },
  ]);
  assert.deepEqual(history, [
    { role: 'user', text: 'Tell me about RNI Graphics' },
    { role: 'model', text: 'Ibrahim founded RNI Graphics.' },
  ]);
});

test('extractSupportActions derives CV, WhatsApp, and Schedule actions from chat content', () => {
  const actions = extractSupportActions(
    'Tell me about him',
    'You can download his CV or schedule an interview on WhatsApp +8801752736311.',
    'en',
    DEFAULT_PORTFOLIO_DATA
  );
  assert.ok(actions.some((a) => a.type === 'whatsapp'));
  assert.ok(actions.some((a) => a.type === 'cv' || a.type === 'scroll'));
  assert.ok(actions.length <= 3);
});

test('parseChatBlocks parses bold text and bullet lists safely', () => {
  const blocks = parseChatBlocks(
    'Hello **Md. Ibrahim**\n- Graphic Design\n- **Video** Editing'
  );
  assert.equal(blocks.length, 2);
  assert.equal(blocks[0].type, 'paragraph');
  assert.equal(blocks[0].segments?.[1].text, 'Md. Ibrahim');
  assert.equal(blocks[0].segments?.[1].bold, true);
  assert.equal(blocks[1].type, 'list');
  assert.equal(blocks[1].items?.length, 2);
  assert.equal(blocks[1].items?.[1][0].bold, true);
});

test('filterFaqItems filters by category and returns all on all', () => {
  const allFaqs = filterFaqItems(DEFAULT_PORTFOLIO_DATA.faqs, 'all');
  assert.equal(allFaqs.length, DEFAULT_PORTFOLIO_DATA.faqs.length);

  const itFaqs = filterFaqItems(DEFAULT_PORTFOLIO_DATA.faqs, 'it-web');
  assert.ok(itFaqs.length >= 1);
  assert.ok(itFaqs.every((f) => f.category === 'it-web'));
});

test('validateReviewForm rejects short/empty input and accepts valid review', () => {
  const invalid = validateReviewForm(
    {
      authorName: '',
      organization: '',
      serviceTag: 'Design',
      rating: 5,
      quote: 'Good',
    },
    'en'
  );
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.authorName);
  assert.ok(invalid.errors.organization);
  assert.ok(invalid.errors.quote);

  const valid = validateReviewForm(
    {
      authorName: 'Arifur Rahman',
      organization: 'Chattogram Mart',
      serviceTag: 'E-Commerce Moderation',
      rating: 5,
      quote: 'Consistent daily inbox support and clear sales reporting.',
    },
    'en'
  );
  assert.equal(valid.valid, true);
  assert.equal(computeInitials('Arifur Rahman'), 'AR');
});

test('mergePortfolioDataWithDefaults restores missing reviews/faqs from legacy overrides', () => {
  const legacyPartial = {
    profile: DEFAULT_PORTFOLIO_DATA.profile,
  };
  const merged = mergePortfolioDataWithDefaults(legacyPartial);
  assert.ok(merged.reviews.length >= 4);
  assert.ok(merged.faqs.length >= 5);
});

test('DEFAULT_PORTFOLIO_DATA.gallery contains strictly the 6 user photos and removes legacy stock items on upgrade', () => {
  const urls = DEFAULT_PORTFOLIO_DATA.gallery.map((g) => g.imageUrl);
  assert.equal(DEFAULT_PORTFOLIO_DATA.gallery.length, 6);
  assert.equal(new Set(urls).size, 6);
  assert.ok(urls.some((u) => u.includes('db350209.jpeg')));
  assert.ok(urls.some((u) => u.includes('925648e3.jpeg')));
  assert.ok(urls.some((u) => u.includes('f223d853.jpeg')));
  assert.ok(urls.some((u) => u.includes('9d7d3352.jpeg')));
  assert.ok(urls.some((u) => u.includes('3fd4dc21.jpeg')));
  assert.ok(urls.some((u) => u.includes('521926d7.jpeg')));
  assert.equal(urls.some((u) => u.includes('/src/assets/images/')), false);

  const legacyGalleryV2 = {
    galleryVersion: 2,
    gallery: [
      {
        id: 'gal-workstation',
        category: 'setup' as const,
        imageUrl: '/src/assets/images/setup_desk_workstation_1795870871685.jpg',
        title: { en: 'Old Workstation', bn: 'পুরনো' },
        subtitle: { en: 'Old', bn: 'পুরনো' },
        description: { en: 'Old desc', bn: 'পুরনো বিবরণ' },
        dateLabel: { en: '2026', bn: '২০২৬' },
        aspect: 'wide' as const,
      },
      {
        id: 'gal-custom-1',
        category: 'setup' as const,
        imageUrl: '/custom.jpg',
        title: { en: 'Custom Shot', bn: 'কাস্টম' },
        subtitle: { en: 'Custom', bn: 'কাস্টম' },
        description: { en: 'Custom desc', bn: 'কাস্টম বিবরণ' },
        dateLabel: { en: '2026', bn: '২০২৬' },
        aspect: 'standard' as const,
      },
    ],
  };

  const upgraded = mergePortfolioDataWithDefaults(legacyGalleryV2);
  assert.equal(upgraded.galleryVersion, 4);
  assert.equal(upgraded.gallery.some((g) => g.id === 'gal-workstation'), false);
  assert.ok(upgraded.gallery.some((g) => g.id === 'gal-award-ceremony'));
  assert.ok(upgraded.gallery.some((g) => g.id === 'gal-custom-1'));
  assert.ok(upgraded.videoReel?.videoUrl.endsWith('.mp4'));
  assert.equal(upgraded.videoReel?.chapters.length, 6);
});

test('buildPrintableCvHtml outputs complete bilingual printable CV with brand emblem and escapes HTML', () => {
  const htmlEn = buildPrintableCvHtml(DEFAULT_PORTFOLIO_DATA, 'en');
  assert.ok(htmlEn.includes('<!doctype html>'));
  assert.ok(htmlEn.includes('Md. Ibrahim'));
  assert.ok(htmlEn.includes('RNI Graphics Agency'));
  assert.ok(htmlEn.includes('<svg class="mark"'));

  const xssData = {
    ...DEFAULT_PORTFOLIO_DATA,
    profile: {
      ...DEFAULT_PORTFOLIO_DATA.profile,
      name: { en: '<script>alert(1)</script>', bn: 'মোঃ ইব্রাহিম' },
    },
  };
  const escaped = buildPrintableCvHtml(xssData, 'en');
  assert.equal(escaped.includes('<script>alert(1)</script>'), false);
  assert.ok(escaped.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
});

test('enhanced chat concierge handles pricing, turnaround, showreel, and builds WhatsApp summary', () => {
  const pricing = generateInstantSupportReply('What is your monthly pricing rate?', 'en', DEFAULT_PORTFOLIO_DATA);
  assert.ok(pricing.text.includes('Rates and compensation'));
  assert.ok(pricing.actions.some((a) => a.type === 'whatsapp'));

  const turnaroundBn = generateInstantSupportReply('কতদিনে ডেলিভারি ও চট্টগ্রাম অফিসে কাজ করেন?', 'bn', DEFAULT_PORTFOLIO_DATA);
  assert.ok(turnaroundBn.text.includes('২৪ ঘণ্টা'));
  assert.ok(turnaroundBn.actions.some((a) => a.type === 'tel'));

  const transcript = buildChatTranscriptSummary(
    [
      { id: 'welcome', sender: 'desk', text: 'Welcome' },
      { id: 'u1', sender: 'user', text: 'Need a landing page' },
      { id: 'u2', sender: 'user', text: 'What is the timeline?' },
    ],
    'en'
  );
  assert.ok(transcript.includes('- Need a landing page'));
  assert.ok(transcript.includes('- What is the timeline?'));
});

test('detectConversationLanguage detects Bangla Unicode, Banglish, and English regardless of UI toggle', () => {
  assert.equal(detectConversationLanguage('কেমন আছেন? সিভি দেখতে চাই', 'en'), 'bn');
  assert.equal(detectConversationLanguage('kemon achen vai, amar cv lagbe', 'en'), 'bn');
  assert.equal(detectConversationLanguage('Tell me about your IT research since 2016', 'bn'), 'en');
  assert.equal(detectConversationLanguage('2016', 'bn'), 'bn');
});

test('parseJsonResponseSafe rejects HTML <!doctype ...> payloads safely without throwing Unexpected token errors', async () => {
  const htmlResponse = new Response('<!doctype html><html><body>SPA</body></html>', {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
  const parsedHtml = await parseJsonResponseSafe(htmlResponse);
  assert.equal(parsedHtml, null);

  const validJsonResponse = new Response(JSON.stringify({ ok: true, geminiConfigured: false }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
  const parsedJson = await parseJsonResponseSafe<{ ok: boolean }>(validJsonResponse);
  assert.deepEqual(parsedJson, { ok: true, geminiConfigured: false });
});

test('generateInstantSupportReply covers 2016 IT/ICT research journey and CV view/download options in both languages', () => {
  const researchEn = generateInstantSupportReply('Tell me about his IT research since 2016', 'bn', DEFAULT_PORTFOLIO_DATA);
  assert.ok(researchEn.text.includes('2016'));
  assert.ok(researchEn.text.includes('RNI Graphics'));
  assert.ok(researchEn.actions.some((a) => a.type === 'view-cv'));

  const researchBn = generateInstantSupportReply('২০১৬ থেকে আইটি গবেষণা ও অভিজ্ঞতা সম্পর্কে বলুন', 'en', DEFAULT_PORTFOLIO_DATA);
  assert.ok(researchBn.text.includes('২০১৬'));
  assert.ok(researchBn.actions.some((a) => a.type === 'view-cv'));

  const cvBn = generateInstantSupportReply('সিভি দেখতে চাই', 'en', DEFAULT_PORTFOLIO_DATA);
  assert.ok(cvBn.actions.some((a) => a.type === 'view-cv'));
  assert.ok(cvBn.actions.some((a) => a.type === 'cv'));
});

test('detectConversationLanguage accurately detects casual Banglish questions and routes them to Bangla', () => {
  assert.equal(detectConversationLanguage('vai apni ki kaj koren?', 'en'), 'bn');
  assert.equal(detectConversationLanguage('website banate koto taka ar kotodin lagbe?', 'en'), 'bn');
  assert.equal(detectConversationLanguage('apnar boyos koto r basha kothay?', 'en'), 'bn');
  assert.equal(detectConversationLanguage('porashona kothay koren?', 'en'), 'bn');
});

test('generateInstantSupportReply handles multi-intent Banglish queries and personal/urgent inquiries naturally', () => {
  const multiBn = generateInstantSupportReply(
    'vai ki kaj koren? website banate koto taka ar kotodin lagbe?',
    'en',
    DEFAULT_PORTFOLIO_DATA
  );
  assert.ok(multiBn.text.includes('ওয়েবসাইট'));
  assert.ok(multiBn.text.includes('বাজেট'));
  assert.ok(multiBn.text.includes('২–৪ দিন'));
  assert.ok(multiBn.actions.some((a) => a.type === 'whatsapp'));

  const bioUrgentBn = generateInstantSupportReply(
    'apnar boyos koto r basha kothay? urgent kaj ache',
    'en',
    DEFAULT_PORTFOLIO_DATA
  );
  assert.ok(bioUrgentBn.text.includes('২৪ এপ্রিল ২০০৭'));
  assert.ok(bioUrgentBn.text.includes('হালিশহর'));
  assert.ok(bioUrgentBn.text.includes('+8809611525249'));
  assert.ok(bioUrgentBn.actions.some((a) => a.type === 'tel'));

  const setupCount = filterGalleryItems(DEFAULT_PORTFOLIO_DATA.gallery, 'setup').length;
  const designCount = filterGalleryItems(DEFAULT_PORTFOLIO_DATA.gallery, 'design').length;
  const mediaCount = filterGalleryItems(DEFAULT_PORTFOLIO_DATA.gallery, 'media').length;
  assert.equal(setupCount + designCount + mediaCount, DEFAULT_PORTFOLIO_DATA.gallery.length);
});

test('getContactEmails returns both verified Gmail addresses across chat, merge, and CV HTML', () => {
  const emails = getContactEmails(DEFAULT_PORTFOLIO_DATA.contact);
  assert.deepEqual(emails, [
    'mohammadibrahimbd23@gmail.com',
    'rnigraphicsbd@gmail.com',
  ]);

  const contactReply = generateInstantSupportReply(
    'ইমেইল ও যোগাযোগ নম্বর দিন',
    'bn',
    DEFAULT_PORTFOLIO_DATA
  );
  assert.ok(contactReply.text.includes('mohammadibrahimbd23@gmail.com'));
  assert.ok(contactReply.text.includes('rnigraphicsbd@gmail.com'));

  const cvHtml = buildPrintableCvHtml(DEFAULT_PORTFOLIO_DATA, 'en');
  assert.ok(cvHtml.includes('rnigraphicsbd@gmail.com'));
});

test('Live Chat assistant personas include male representatives Aryan Mahmud, Tahmid Hasan & Rayan Chowdhury with male voice only', () => {
  const bnNames = CHAT_ASSISTANT_PERSONAS.map((p) => p.name.bn);
  assert.deepEqual(bnNames, [
    'আরিয়ান মাহমুদ',
    'তাহমিদ হাসান',
    'রায়ান চৌধুরী',
  ]);
  assert.equal(
    CHAT_ASSISTANT_PERSONAS.every((p) => p.voiceGender === 'male'),
    true
  );

  assert.equal(getAssistantPersonaByStep(0).name.bn, 'আরিয়ান মাহমুদ');
  const seenIds = new Set(
    [0, 1, 2, 3, 4, 5].map((step) => getAssistantPersonaByStep(step).id)
  );
  assert.equal(seenIds.has('primary'), true);
  assert.equal(seenIds.has('secondary'), true);
  assert.equal(seenIds.has('tertiary'), true);

  const idReplyBn = generateInstantSupportReply(
    'আপনার নাম কি?',
    'bn',
    DEFAULT_PORTFOLIO_DATA,
    'আরিয়ান মাহমুদ'
  );
  assert.ok(idReplyBn.text.includes('মোহাম্মদ ইব্রাহিমের অ্যাসিস্ট্যান্ট'));
  assert.ok(idReplyBn.text.includes('আরিয়ান মাহমুদ'));

  const idReplySecondary = generateInstantSupportReply(
    'Who are you?',
    'en',
    DEFAULT_PORTFOLIO_DATA,
    'Tahmid Hasan'
  );
  assert.ok(idReplySecondary.text.includes('Tahmid Hasan'));
  assert.ok(idReplySecondary.text.includes('Mohammad Ibrahim'));

  const mergedWithLegacyPersonas = mergePortfolioDataWithDefaults({
    assistantPersonas: [
      {
        id: 'primary',
        name: { en: 'Nadia Rahman', bn: 'নাদিয়া রহমান' },
        title: { en: 'Lead Coordinator', bn: 'লিড কো-অর্ডিনেটর' },
        voiceGender: 'female',
      },
    ],
  });
  assert.equal(mergedWithLegacyPersonas.assistantPersonas?.[0]?.name.en, 'Aryan Mahmud');
  assert.equal(mergedWithLegacyPersonas.assistantPersonas?.[0]?.voiceGender, 'male');
  assert.equal(mergedWithLegacyPersonas.assistantPersonas?.length, 3);
});

test('24/7 voice call helpers strip markdown, format duration, and generate bilingual male assistant greetings', () => {
  const cleaned = stripMarkdownForSpeech(
    'Hello **Md. Ibrahim**\n- Graphic Design\n- See https://example.com/cv.pdf\n*Fast* turnaround'
  );
  assert.equal(cleaned.includes('**'), false);
  assert.equal(cleaned.includes('https://'), false);
  assert.ok(cleaned.includes('Md. Ibrahim'));
  assert.ok(cleaned.includes('Graphic Design'));
  assert.ok(cleaned.includes('Fast turnaround'));

  const bnGreeting = buildVoiceCallGreeting('bn', 'আরিয়ান মাহমুদ');
  assert.ok(bnGreeting.includes('আরিয়ান মাহমুদ'));
  assert.ok(bnGreeting.includes('মোহাম্মদ ইব্রাহিমের'));
  assert.ok(bnGreeting.includes('২৪/৭'));

  const enGreeting = buildVoiceCallGreeting('en', 'Aryan Mahmud');
  assert.ok(enGreeting.includes('Aryan Mahmud'));
  assert.ok(enGreeting.includes('Mohammad Ibrahim'));
  assert.ok(enGreeting.includes('24/7'));

  assert.equal(formatCallDuration(0), '00:00');
  assert.equal(formatCallDuration(65), '01:05');
  assert.equal(formatCallDuration(-12), '00:00');
  assert.equal(formatCallDuration(Number.NaN), '00:00');
});

test('validateCallbackPhone normalizes Bengali & ASCII digits and buildAiCallbackGreeting includes number and assistant', () => {
  const emptyCheck = validateCallbackPhone('', 'bn');
  assert.equal(emptyCheck.valid, false);
  assert.ok(emptyCheck.error);

  const shortCheck = validateCallbackPhone('123', 'en');
  assert.equal(shortCheck.valid, false);

  const bnDigits = validateCallbackPhone('০১৭৫২-৭৩৬৩১১', 'bn');
  assert.equal(bnDigits.valid, true);
  assert.equal(bnDigits.normalized, '01752736311');

  const intlNum = validateCallbackPhone('+880 1752-736311', 'en');
  assert.equal(intlNum.valid, true);
  assert.equal(intlNum.normalized, '+8801752736311');

  const greetBn = buildAiCallbackGreeting(
    'bn',
    'নাদিয়া রহমান',
    '+8801752736311',
    'করিম',
    'অর্ডার, ই-কমার্স ও পেজ সাপোর্ট'
  );
  assert.ok(greetBn.includes('+8801752736311'));
  assert.ok(greetBn.includes('করিম'));
  assert.ok(greetBn.includes('নাদিয়া রহমান'));
  assert.ok(greetBn.includes('অর্ডার, ই-কমার্স ও পেজ সাপোর্ট'));
  assert.ok(greetBn.includes('এআই কাস্টমার কেয়ার'));

  const greetEn = buildAiCallbackGreeting(
    'en',
    'Zarin Tasnim',
    '01752736311',
    undefined,
    '24/7 Customer Care'
  );
  assert.ok(greetEn.includes('01752736311'));
  assert.ok(greetEn.includes('Zarin Tasnim'));
  assert.ok(greetEn.includes('24/7 AI Customer Care'));
  assert.ok(greetEn.includes('24/7 Customer Care'));
});

test('normalizeToE164Phone converts local BD and international numbers to E.164 and escapeXml escapes TwiML entities', () => {
  assert.equal(normalizeToE164Phone('01752736311'), '+8801752736311');
  assert.equal(normalizeToE164Phone('০১৭৫২-৭৩৬৩১১'), '+8801752736311');
  assert.equal(normalizeToE164Phone('8801887133164'), '+8801887133164');
  assert.equal(normalizeToE164Phone('+880 1887-133164'), '+8801887133164');
  assert.equal(normalizeToE164Phone('09611525249'), '+8809611525249');
  assert.equal(normalizeToE164Phone('+1 415 555 2671'), '+14155552671');

  const checkedBn = validateCallbackPhone('০১৭৫২-৭৩৬৩১১', 'bn');
  assert.equal(checkedBn.valid, true);
  assert.equal(checkedBn.normalized, '01752736311');
  assert.equal(checkedBn.e164, '+8801752736311');

  assert.equal(
    escapeXml('Hi <Nadia> & "Ibrahim" \'24/7\''),
    'Hi &lt;Nadia&gt; &amp; &quot;Ibrahim&quot; &apos;24/7&apos;'
  );
});

test('NFC/NFD Bangla keyboard inputs (য়/ড়/ঢ়) match Bangla services, education, contact, and language-switch prompts reliably', () => {
  assert.equal(
    normalizeBanglaUnicode('\u0993\u09DF\u09C7\u09AC\u09B8\u09BE\u0987\u099F'),
    normalizeBanglaUnicode('\u0993\u09AF\u09BC\u09C7\u09AC\u09B8\u09BE\u0987\u099F')
  );

  const nfcWebPrice = generateInstantSupportReply(
    'ওয়েবসাইট বানাতে কত টাকা লাগবে?',
    'bn',
    DEFAULT_PORTFOLIO_DATA
  );
  assert.ok(nfcWebPrice.text.includes('ওয়েবসাইট') || nfcWebPrice.text.includes('বাজেট'));

  const nfcEducation = generateInstantSupportReply(
    'পড়াশোনা কোথায় করেন?',
    'bn',
    DEFAULT_PORTFOLIO_DATA
  );
  assert.ok(nfcEducation.text.includes('ন্যাশনাল পলিটেকনিক'));

  const nfcCallback = generateInstantSupportReply(
    'হোয়াটসঅ্যাপ ও কলব্যাক নাম্বার দিন',
    'en',
    DEFAULT_PORTFOLIO_DATA
  );
  assert.ok(nfcCallback.text.includes('+8809611525249'));

  const switchMsg = buildCallLanguageSwitchedMessage('bn', 'নাদিয়া রহমান');
  assert.ok(switchMsg.includes('বাংলায় কথা বলছি'));
  assert.ok(switchMsg.includes('নাদিয়া রহমান'));
});

test('CUSTOMER_CARE_TOPICS and mapTwilioDigitToQuery support bilingual IVR keypad & department selection', () => {
  assert.ok(CUSTOMER_CARE_TOPICS.length >= 4);
  assert.ok(CUSTOMER_CARE_TOPICS.some((t) => t.id === 'ecommerce'));
  assert.ok(mapTwilioDigitToQuery('1', 'bn')?.includes('ওয়েবসাইট'));
  assert.ok(mapTwilioDigitToQuery('2', 'en')?.includes('CV'));
  assert.ok(mapTwilioDigitToQuery('3', 'bn')?.includes('ই-কমার্স'));
  assert.ok(mapTwilioDigitToQuery('0', 'bn')?.includes('হোয়াটসঅ্যাপ'));
  assert.equal(mapTwilioDigitToQuery('', 'en'), null);

  const ecomCare = generateInstantSupportReply(
    'অর্ডার ও পেজ সাপোর্ট',
    'bn',
    DEFAULT_PORTFOLIO_DATA
  );
  assert.ok(ecomCare.text.includes('কনফার্মেশন কল'));
  assert.ok(ecomCare.text.includes('কুরিয়ার'));
});

test('preparePhoneSpeechText formats Bangla 24/7, strips emojis, and spaces phone digits naturally for voice calls', () => {
  const bnSpeech = preparePhoneSpeechText(
    '📞 আমাদের **২৪/৭** হটলাইন +8801752736311 অথবা +8809611525249 নম্বরে কল করুন।',
    'bn'
  );
  assert.equal(bnSpeech.includes('📞'), false);
  assert.equal(bnSpeech.includes('**'), false);
  assert.ok(bnSpeech.includes('চব্বিশ ঘণ্টা'));
  assert.ok(bnSpeech.includes('01752 736 311'));
  assert.ok(bnSpeech.includes('09611 525 249'));

  const greeting = buildVoiceCallGreeting('bn', 'নাদিয়া রহমান');
  assert.ok(greeting.startsWith('হ্যালো?'));
});

test('generateHumanVoiceCallReply speaks naturally without markdown or click-button phrasing', () => {
  const cvVoice = generateHumanVoiceCallReply('সিভি দেখতে চাই', 'bn', DEFAULT_PORTFOLIO_DATA, 'নাদিয়া রহমান');
  assert.equal(cvVoice.text.includes('**'), false);
  assert.equal(cvVoice.text.includes('বাটনে ক্লিক'), false);
  assert.ok(cvVoice.text.includes('সিভি'));

  const rateVoice = generateHumanVoiceCallReply('রেট ও সময়', 'bn', DEFAULT_PORTFOLIO_DATA, 'নাদিয়া রহমান');
  assert.ok(rateVoice.text.includes('চব্বিশ ঘণ্টায়'));
  assert.ok(rateVoice.text.includes('দুই থেকে চার দিনে'));
});

test('buildAiCallbackGreeting announces dedicated app 24/7 callback number and prepares speech spacing for both numbers', () => {
  const bnCallback = buildAiCallbackGreeting(
    'bn',
    'নাদিয়া রহমান',
    '01752736311',
    'রফিক',
    'ওয়েবসাইট, গ্রাফিক ডিজাইন ও ভিডিও',
    '+8809611525249'
  );
  assert.ok(bnCallback.includes('+8809611525249'));
  assert.ok(bnCallback.includes('01752736311'));
  assert.ok(bnCallback.includes('অ্যাপস-এর নাম্বার'));

  const spokenBn = preparePhoneSpeechText(bnCallback, 'bn');
  assert.ok(spokenBn.includes('09611 525 249'));
  assert.ok(spokenBn.includes('01752 736 311'));

  const enCallback = buildAiCallbackGreeting(
    'en',
    'Nadia Rahman',
    '+8801752736311',
    'Karim',
    '24/7 Customer Care',
    '+8809611525249'
  );
  assert.ok(enCallback.includes('+8809611525249'));
  assert.ok(enCallback.includes('+8801752736311'));
  assert.ok(enCallback.includes("app's 24/7 number"));
});

test("DEFAULT_PORTFOLIO_DATA.profile.brandTitle uses Ibrahim ProfileHub and upgrades legacy defaults", () => {
  assert.equal(DEFAULT_PORTFOLIO_DATA.profile.brandTitle.en, 'Ibrahim ProfileHub');
  assert.equal(DEFAULT_PORTFOLIO_DATA.profile.brandTitle.bn, 'Ibrahim ProfileHub');

  const upgradedLegacy = mergePortfolioDataWithDefaults({
    profile: {
      ...DEFAULT_PORTFOLIO_DATA.profile,
      brandTitle: { en: 'Md. Ibrahim', bn: 'মোঃ ইব্রাহিম' },
    },
  });
  assert.equal(upgradedLegacy.profile.brandTitle.en, 'Ibrahim ProfileHub');
  assert.equal(upgradedLegacy.profile.brandTitle.bn, 'Ibrahim ProfileHub');

  const upgradedCareerspace = mergePortfolioDataWithDefaults({
    profile: {
      ...DEFAULT_PORTFOLIO_DATA.profile,
      brandTitle: { en: "Md. Ibrahim's CAREERSPACE", bn: "Md. Ibrahim's CAREERSPACE" },
    },
  });
  assert.equal(upgradedCareerspace.profile.brandTitle.en, 'Ibrahim ProfileHub');
  assert.equal(upgradedCareerspace.profile.brandTitle.bn, 'Ibrahim ProfileHub');
});

test("LIVE_CHAT_BRAND_NAME uses Ibrahim's Instant Desk across chat transcripts", () => {
  assert.equal(LIVE_CHAT_BRAND_NAME, "Ibrahim's Instant Desk");
  const bnSummary = buildChatTranscriptSummary([], 'bn');
  const enSummary = buildChatTranscriptSummary([], 'en');
  assert.ok(bnSummary.includes("Ibrahim's Instant Desk"));
  assert.ok(enSummary.includes("Ibrahim's Instant Desk"));
});

test('generateHumanVoiceCallReply enables instant directMatch fast-path on core call queries and omits repetitive copy', () => {
  const cvCall = generateHumanVoiceCallReply('সিভি দেখুন', 'bn', DEFAULT_PORTFOLIO_DATA);
  assert.equal(cvCall.directMatch, true);
  assert.equal(cvCall.text.includes('২০১৬ থেকে'), false);
  assert.equal(cvCall.text.includes('চাকরি'), false);

  const serviceCall = generateHumanVoiceCallReply('সেবা ও প্রজেক্ট', 'bn', DEFAULT_PORTFOLIO_DATA);
  assert.equal(serviceCall.directMatch, true);
  assert.ok(serviceCall.text.includes('ওয়েবসাইট'));
  assert.equal(serviceCall.text.includes('২০১৬ থেকে'), false);

  const rateCall = generateHumanVoiceCallReply('রেট ও সময়', 'bn', DEFAULT_PORTFOLIO_DATA);
  assert.equal(rateCall.directMatch, true);

  const openCall = generateHumanVoiceCallReply(
    'একটি কাস্টম থ্রি-ডি ফ্যাশন অ্যানিমেশন বানাতে কেমন টেকনোলজি লাগে?',
    'bn',
    DEFAULT_PORTFOLIO_DATA
  );
  assert.equal(openCall.directMatch, false);

  const greetingReply = generateInstantSupportReply('হ্যালো', 'bn', DEFAULT_PORTFOLIO_DATA);
  assert.equal(greetingReply.directMatch, true);
  assert.equal(greetingReply.text.includes('২০১৬ থেকে'), false);
  assert.equal(greetingReply.text.includes('চাকরি'), false);
});

test('resolvePublicAssetUrl resolves /assets paths cleanly for root and MD.-Ibrahim-s-CAREERSPACE repo subpath', () => {
  assert.equal(
    resolvePublicAssetUrl('/assets/brand/md-ibrahim-emblem.png', '/'),
    '/assets/brand/md-ibrahim-emblem.png'
  );
  assert.equal(
    resolvePublicAssetUrl('/assets/brand/md-ibrahim-emblem.png', '/MD.-Ibrahim-s-CAREERSPACE'),
    '/MD.-Ibrahim-s-CAREERSPACE/assets/brand/md-ibrahim-emblem.png'
  );
  assert.equal(
    resolvePublicAssetUrl('/assets/cv/Curriculum_Vitae_Md_Ibrahim.pdf', '/MD.-Ibrahim-s-CAREERSPACE/'),
    '/MD.-Ibrahim-s-CAREERSPACE/assets/cv/Curriculum_Vitae_Md_Ibrahim.pdf'
  );
  assert.equal(
    resolvePublicAssetUrl('https://cdn.example.com/photo.jpg', '/MD.-Ibrahim-s-CAREERSPACE/'),
    'https://cdn.example.com/photo.jpg'
  );
  assert.equal(
    resolvePublicAssetUrl('data:image/png;base64,abc', '/MD.-Ibrahim-s-CAREERSPACE/'),
    'data:image/png;base64,abc'
  );
});

test('Bangla voice greetings and replies omit repetitive জি/জ্বি fillers and smooth English brand phonetics', () => {
  const bnGreeting = buildVoiceCallGreeting('bn', 'নাদিয়া রহমান');
  const switchBn = buildCallLanguageSwitchedMessage('bn', 'নাদিয়া রহমান');
  const cbBn = buildAiCallbackGreeting('bn', 'নাদিয়া রহমান', '+8801752736311');

  for (const line of [bnGreeting, switchBn, cbBn]) {
    assert.equal(/(?:^|[.!?\s])(?:জি|জ্বি)[,!\s]/.test(line), false);
  }

  const queries = [
    'সিভি দেখুন',
    'সেবা ও প্রজেক্ট',
    'রেট ও সময়',
    'হোয়াটসঅ্যাপ ও হটলাইন',
    'Zoom ও অফলাইন মিটিং',
  ];
  for (const q of queries) {
    const reply = generateHumanVoiceCallReply(q, 'bn', DEFAULT_PORTFOLIO_DATA);
    assert.equal(/(?:^|[.!?\s])(?:জি|জ্বি)[,!\s]/.test(reply.text), false);
    assert.equal(reply.directMatch, true);
  }

  const phonetic = preparePhoneSpeechText(
    "Ibrahim's Instant Desk ও Ibrahim ProfileHub-এ RNI Graphics, Zoom, PDF CV ও O+ তথ্য পাবেন।",
    'bn'
  );
  assert.ok(phonetic.includes('ইব্রাহিম ইনস্ট্যান্ট ডেস্ক'));
  assert.ok(phonetic.includes('ইব্রাহিম প্রোফাইল হাব'));
  assert.ok(phonetic.includes('আর এন আই গ্রাফিক্স'));
  assert.ok(phonetic.includes('জুম'));
  assert.ok(phonetic.includes('পিডিএফ সিভি'));
  assert.ok(phonetic.includes('ও পজিটিভ'));
});

test("Ibrahim's Instant Desk recruiter quick-replies resolve cleanly in English and Bangla", () => {
  const cvEn = generateInstantSupportReply('Request CV', 'en', DEFAULT_PORTFOLIO_DATA);
  assert.equal(cvEn.directMatch, true);
  assert.ok(cvEn.actions.some((a) => a.type === 'view-cv'));

  const cvBn = generateInstantSupportReply('সিভি চাই', 'bn', DEFAULT_PORTFOLIO_DATA);
  assert.equal(cvBn.directMatch, true);
  assert.ok(cvBn.actions.some((a) => a.type === 'view-cv'));

  const schedEn = generateInstantSupportReply('Schedule Interview', 'en', DEFAULT_PORTFOLIO_DATA);
  assert.equal(schedEn.directMatch, true);
  assert.ok(schedEn.actions.some((a) => a.type === 'scroll' && a.targetId === 'schedule'));

  const schedBn = generateInstantSupportReply('ইন্টারভিউ সিডিউল', 'bn', DEFAULT_PORTFOLIO_DATA);
  assert.equal(schedBn.directMatch, true);
  assert.ok(schedBn.actions.some((a) => a.type === 'scroll' && a.targetId === 'schedule'));

  const skillsEn = generateInstantSupportReply('Ask About Skills', 'en', DEFAULT_PORTFOLIO_DATA);
  assert.equal(skillsEn.directMatch, true);
  assert.ok(skillsEn.text.includes('Core Technical Skills'));

  const skillsBn = generateInstantSupportReply('দক্ষতা সম্পর্কে', 'bn', DEFAULT_PORTFOLIO_DATA);
  assert.equal(skillsBn.directMatch, true);
  assert.ok(skillsBn.text.includes('কারিগরি দক্ষতা'));

  const contactEn = generateInstantSupportReply('Contact Details', 'en', DEFAULT_PORTFOLIO_DATA);
  assert.equal(contactEn.directMatch, true);
  assert.ok(contactEn.text.includes('+8801752736311'));

  const contactBn = generateInstantSupportReply('যোগাযোগ তথ্য', 'bn', DEFAULT_PORTFOLIO_DATA);
  assert.equal(contactBn.directMatch, true);
  assert.ok(contactBn.text.includes('+8801752736311'));
});

test('generateInstantSupportReply accurately answers varied questions about Md. Ibrahim and Zoom/offline invitations', () => {
  const familyReply = generateInstantSupportReply(
    'ইব্রাহিমের বাবা মায়ের নাম কি এবং রক্তের গ্রুপ কী?',
    'bn',
    DEFAULT_PORTFOLIO_DATA
  );
  assert.equal(familyReply.directMatch, true);
  assert.ok(familyReply.text.includes('নাছির মিয়া'));
  assert.ok(familyReply.text.includes('রোকছানা বেগম'));
  assert.ok(familyReply.text.includes('O+'));

  const banglishFamily = generateInstantSupportReply(
    'ibrahim er baba ma er nam ki ar boyos koto?',
    'en',
    DEFAULT_PORTFOLIO_DATA
  );
  assert.equal(banglishFamily.directMatch, true);
  assert.ok(banglishFamily.text.includes('নাছির মিয়া'));
  assert.ok(banglishFamily.text.includes('২৪ এপ্রিল ২০০৭'));

  const socialReply = generateInstantSupportReply(
    'ইব্রাহিমের ফেসবুক, লিংকডইন বা পোর্টফোলিও লিংক দিন',
    'bn',
    DEFAULT_PORTFOLIO_DATA
  );
  assert.equal(socialReply.directMatch, true);
  assert.ok(socialReply.text.includes('facebook.com/mohammadibrahimpayel1'));
  assert.ok(socialReply.text.includes('facebook.com/mohammadibrahimeditz'));
  assert.ok(socialReply.text.includes('facebook.com/rnigraphics'));
  assert.ok(socialReply.text.includes('linkedin.com/in/mohammad-ibrahim-payel'));

  const skillsReply = generateInstantSupportReply(
    'ইব্রাহিম কী কী দক্ষতা বা কাজ ভালো পারে?',
    'bn',
    DEFAULT_PORTFOLIO_DATA
  );
  assert.equal(skillsReply.directMatch, true);
  assert.ok(skillsReply.text.includes('কারিগরি দক্ষতা'));
  assert.ok(skillsReply.text.includes(DEFAULT_PORTFOLIO_DATA.skills[0].name.bn));

  const zoomReply = generateInstantSupportReply(
    'আমি সরাসরি অনলাইন Zoom মিটিং ও অফলাইনে দেখা করার আমন্ত্রণ পাঠাতে চাই',
    'bn',
    DEFAULT_PORTFOLIO_DATA
  );
  assert.equal(zoomReply.directMatch, true);
  assert.ok(zoomReply.text.includes('Zoom'));
  assert.ok(zoomReply.actions.some((a) => a.type === 'scroll' && a.targetId === 'schedule'));
});

test('buildMeetingSummaryText and buildMeetingCalendarIcs format Online Zoom and Offline In-Person invites accurately', () => {
  const zoomSummary = buildMeetingSummaryText(
    {
      name: 'Nusrat Jahan',
      organization: 'Dhaka Creative',
      contact: '+8801711000000',
      topic: 'Website Consultation',
      meetingMode: 'zoom',
      zoomLink: 'https://zoom.us/j/123456789',
      date: '2026-12-15',
      timeSlot: '08:00 PM BST',
      notes: 'Discuss landing page scope',
    },
    'bn'
  );
  assert.ok(zoomSummary.includes('অনলাইন (Zoom ভিডিও মিটিং)'));
  assert.ok(zoomSummary.includes('https://zoom.us/j/123456789'));

  const offlineSummary = buildMeetingSummaryText(
    {
      name: 'Kamrul Hasan',
      organization: 'Port City Trade',
      contact: '+8801811000000',
      topic: 'Office Operations',
      meetingMode: 'offline',
      meetingLocation: 'Agrabad C/A, Chattogram',
      date: '2026-12-16',
      timeSlot: '11:00 AM BST',
      notes: '',
    },
    'en'
  );
  assert.ok(offlineSummary.includes('Offline (In-Person Meeting)'));
  assert.ok(offlineSummary.includes('Agrabad C/A, Chattogram'));

  const ics = buildMeetingCalendarIcs(
    {
      name: 'Nusrat Jahan',
      organization: 'Dhaka Creative',
      contact: '+8801711000000',
      topic: 'Website Consultation',
      meetingMode: 'zoom',
      zoomLink: 'https://zoom.us/j/123456789',
      date: '2026-12-15',
      timeSlot: '08:00 PM BST',
      notes: '',
    },
    'en'
  );
  assert.ok(ics.includes('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('DTSTART;TZID=Asia/Dhaka:20261215T200000'));
  assert.ok(ics.includes('LOCATION:https://zoom.us/j/123456789'));
});

test('link-optional meeting requests build automatic Ibrahim ProfileHub branded receipts, SMS URLs, and escaped HTML receipts', () => {
  const noLinkForm = {
    name: 'Sabbir Ahmed',
    organization: 'Chattogram Traders',
    contact: '+8801712345678',
    topic: 'Website Consultation',
    meetingMode: 'zoom' as const,
    zoomLink: '',
    date: '2026-12-20',
    timeSlot: '08:00 PM BST',
    notes: 'No zoom link yet',
  };

  assert.equal(validateMeetingForm(noLinkForm, 'bn').valid, true);

  const summary = buildMeetingSummaryText(noLinkForm, 'bn', 'CS-20261220-TEST');
  assert.ok(summary.includes('CS-20261220-TEST'));
  assert.ok(summary.includes('লিংক ছাড়াই অনুরোধ'));

  const receipt = buildMeetingReceipt(noLinkForm, 'bn', DEFAULT_PORTFOLIO_DATA);
  assert.ok(receipt.receiptId.startsWith('CS-20261220-'));
  assert.equal(receipt.brandTitle, 'Ibrahim ProfileHub');
  assert.ok(receipt.subBrand.includes('RNI Graphics'));
  assert.equal(receipt.hasCustomZoomLink, false);
  assert.ok(receipt.locationOrLinkLabel.includes('লিংক ছাড়াই কনফার্মড'));

  const smsText = buildMeetingSmsText(noLinkForm, receipt.receiptId, 'bn');
  assert.ok(smsText.includes(receipt.receiptId));
  assert.ok(smsText.includes('Sabbir Ahmed'));

  const smsUrl = buildSmsUrl('+8801752736311', smsText);
  assert.ok(smsUrl.startsWith('sms:+8801752736311?body='));
  assert.ok(smsUrl.includes(encodeURIComponent(receipt.receiptId)));

  const html = buildMeetingReceiptHtml(
    { ...receipt, customerName: '<script>alert(1)</script>' },
    'en'
  );
  assert.equal(html.includes('<script>alert(1)</script>'), false);
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(html.includes(receipt.receiptId));
});

test('buildSinglePagePdfFromJpeg builds a valid A4 PDF-1.4 binary with exact xref byte offsets', () => {
  const sampleJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0xff, 0xd9]);
  const pdf = buildSinglePagePdfFromJpeg(sampleJpeg, 1240, 1754);

  assert.equal(isValidPdfBytes(pdf), true);

  const latin1 = new TextDecoder('latin1').decode(pdf);
  assert.ok(latin1.startsWith('%PDF-1.4\n'));
  assert.ok(latin1.includes('/MediaBox [0 0 595.28 841.89]'));
  assert.ok(latin1.includes('/Width 1240'));
  assert.ok(latin1.includes('/Height 1754'));
  assert.ok(latin1.includes('/Filter /DCTDecode'));
  assert.ok(latin1.includes(`/Length ${sampleJpeg.length}`));
  assert.ok(latin1.includes('xref\n0 6\n'));
  assert.ok(latin1.includes('trailer\n<< /Size 6 /Root 1 0 R >>'));
  assert.ok(latin1.trimEnd().endsWith('%%EOF'));

  const xrefMatch = latin1.match(/xref\n0 6\n0000000000 65535 f \n([\s\S]*?)\ntrailer/);
  assert.ok(xrefMatch, 'Expected valid xref table');
  const offsetLines = xrefMatch[1].trim().split('\n');
  assert.equal(offsetLines.length, 5);

  offsetLines.forEach((line, idx) => {
    const offset = Number.parseInt(line.slice(0, 10), 10);
    const expectedHeader = `${idx + 1} 0 obj`;
    const actualSlice = new TextDecoder('latin1').decode(
      pdf.slice(offset, offset + expectedHeader.length)
    );
    assert.equal(actualSlice, expectedHeader);
  });

  const cardPdf = buildSinglePagePdfFromJpeg(sampleJpeg, 1050, 600, 360, 205.71);
  assert.equal(isValidPdfBytes(cardPdf), true);
  assert.ok(new TextDecoder('latin1').decode(cardPdf).includes('/MediaBox [0 0 360 205.71]'));
});

test('buildVCardContent formats standard vCard 3.0 with verified phones, hotlines, emails, and socials', () => {
  const vcf = buildVCardContent(DEFAULT_PORTFOLIO_DATA, 'bn');
  assert.ok(vcf.startsWith('BEGIN:VCARD\r\nVERSION:3.0\r\n'));
  assert.ok(vcf.includes('FN:Md. Ibrahim'));
  assert.ok(vcf.includes('TEL;TYPE=CELL,PREF,VOICE:+8801752736311'));
  assert.ok(vcf.includes('TEL;TYPE=WORK,VOICE:+8809611525249'));
  assert.ok(vcf.includes('EMAIL;TYPE=INTERNET,PREF:mohammadibrahimbd23@gmail.com'));
  assert.ok(vcf.includes('EMAIL;TYPE=INTERNET:rnigraphicsbd@gmail.com'));
  assert.ok(vcf.includes('linkedin.com/in/mohammad-ibrahim-payel'));
  assert.ok(vcf.includes('facebook.com/mohammadibrahimeditz'));
  assert.ok(vcf.includes('facebook.com/rnigraphics'));
  assert.ok(vcf.includes('URL;TYPE=YouTube:https://www.youtube.com/@mohammadibrahimeditz225'));
  assert.ok(vcf.trimEnd().endsWith('END:VCARD'));
});

test('Official YouTube channel and Interview Showcase tracks integrate across chat, merge defaults, and HR share text', () => {
  assert.equal(
    DEFAULT_PORTFOLIO_DATA.contact.youtubeChannel,
    'https://www.youtube.com/@mohammadibrahimeditz225'
  );

  const merged = mergePortfolioDataWithDefaults({
    contact: { ...DEFAULT_PORTFOLIO_DATA.contact, youtubeChannel: '' },
  });
  assert.equal(
    merged.contact.youtubeChannel,
    'https://www.youtube.com/@mohammadibrahimeditz225'
  );

  const ytReplyBn = generateInstantSupportReply(
    'ইউটিউব চ্যানেল লিংক দাও',
    'bn',
    DEFAULT_PORTFOLIO_DATA
  );
  assert.equal(ytReplyBn.directMatch, true);
  assert.ok(ytReplyBn.text.includes('https://www.youtube.com/@mohammadibrahimeditz225'));

  assert.equal(HIRING_ROLE_TRACKS.length, 4);
  assert.equal(getHiringRoleTrackById('creative-media').id, 'creative-media');

  const shareBn = buildInterviewShareText(
    DEFAULT_PORTFOLIO_DATA,
    'bn',
    'https://example.com/#schedule'
  );
  assert.ok(shareBn.includes('অফলাইন (অফিস) ও অনলাইন'));
  assert.ok(shareBn.includes('https://www.youtube.com/@mohammadibrahimeditz225'));
  assert.equal(shareBn.includes('#schedule'), false);
});

test('resolvePublicAssetUrl supports relative ./ GitHub Pages builds and buildWhatsAppReceiptMessage formats direct client receipts', () => {
  assert.equal(
    resolvePublicAssetUrl('/assets/brand/md-ibrahim-emblem.png', './'),
    './assets/brand/md-ibrahim-emblem.png'
  );
  assert.equal(
    resolvePublicAssetUrl(
      '/assets/aistudio/WhatsApp_Image_2025-08-01_at_20.22.55_2de43de6_5f145837.jpg',
      './'
    ),
    './assets/aistudio/WhatsApp_Image_2025-08-01_at_20.22.55_2de43de6_5f145837.jpg'
  );

  const receiptBn = buildMeetingReceipt(
    {
      name: 'রিফাত হোসেন',
      organization: 'চট্টগ্রাম এন্টারপ্রাইজ',
      contact: '+8801711223344',
      topic: 'ওয়েবসাইট ও ব্র্যান্ডিং',
      meetingMode: 'zoom',
      zoomLink: '',
      date: '2026-12-22',
      timeSlot: '08:00 PM BST',
      notes: 'লোগো ও ল্যান্ডিং পেজ নিয়ে আলোচনা',
    },
    'bn',
    DEFAULT_PORTFOLIO_DATA
  );

  assert.ok(receiptBn.whatsappReceiptText.includes(receiptBn.receiptId));
  assert.ok(receiptBn.whatsappReceiptText.includes('অফিশিয়াল ক্লায়েন্ট মিটিং রিসিপ্ট'));
  assert.ok(receiptBn.whatsappReceiptText.includes('রিফাত হোসেন'));
  assert.ok(receiptBn.whatsappReceiptText.includes('+8801711223344'));
  assert.ok(receiptBn.whatsappReceiptText.includes('+8801752736311'));

  const directWaUrl = buildWhatsAppUrl(
    DEFAULT_PORTFOLIO_DATA.contact.whatsappPrimary,
    receiptBn.whatsappReceiptText
  );
  assert.ok(directWaUrl.startsWith('https://wa.me/8801752736311?text='));
  assert.ok(directWaUrl.includes(encodeURIComponent(receiptBn.receiptId)));

  const receiptEnText = buildWhatsAppReceiptMessage(receiptBn, 'en');
  assert.ok(receiptEnText.includes('OFFICIAL CLIENT MEETING RECEIPT'));
  assert.ok(receiptEnText.includes(receiptBn.receiptId));
});

test('Strict English language purity: zero Bengali script leaks in English portfolio data, tracks, and voice/chat outputs', () => {
  const BANGLA_SCRIPT = /[\u0980-\u09F2\u09F4-\u09FF]/;
  const collectEnStrings = (node: unknown, path = 'root', bad: string[] = []): string[] => {
    if (!node || typeof node !== 'object') return bad;
    if (Array.isArray(node)) {
      node.forEach((item, idx) => collectEnStrings(item, `${path}[${idx}]`, bad));
      return bad;
    }
    const obj = node as Record<string, unknown>;
    if (typeof obj.en === 'string' && typeof obj.bn === 'string') {
      if (BANGLA_SCRIPT.test(obj.en)) {
        bad.push(`${path}.en -> ${obj.en}`);
      }
    }
    for (const [key, val] of Object.entries(obj)) {
      if (key !== 'bn') collectEnStrings(val, `${path}.${key}`, bad);
    }
    return bad;
  };

  assert.deepEqual(collectEnStrings(DEFAULT_PORTFOLIO_DATA, 'DEFAULT_PORTFOLIO_DATA'), []);
  assert.deepEqual(collectEnStrings(HIRING_ROLE_TRACKS, 'HIRING_ROLE_TRACKS'), []);

  const persona = CHAT_ASSISTANT_PERSONAS[0];
  assert.equal(BANGLA_SCRIPT.test(buildVoiceCallGreeting('en', persona.name.en)), false);
  assert.equal(
    BANGLA_SCRIPT.test(buildCallLanguageSwitchedMessage('en', persona.name.en)),
    false
  );

  for (const prompt of [
    'Tell me about his experience and CV',
    'How can I book a meeting?',
    'What are your services and contact hotlines?',
    'Can I see Gadget Land and RNI Graphics work?',
  ]) {
    const chatReply = generateInstantSupportReply(
      prompt,
      'en',
      DEFAULT_PORTFOLIO_DATA,
      persona.name.en
    );
    const voiceReply = generateHumanVoiceCallReply(
      prompt,
      'en',
      DEFAULT_PORTFOLIO_DATA,
      persona.name.en
    );
    assert.equal(BANGLA_SCRIPT.test(chatReply.text), false, `EN chat leaked Bangla for: ${prompt}`);
    assert.equal(BANGLA_SCRIPT.test(voiceReply.text), false, `EN voice leaked Bangla for: ${prompt}`);
  }
});

test('isStaticHostingRuntime identifies GitHub Pages static hosts cleanly', () => {
  assert.equal(isStaticHostingRuntime('mohammadibrahim.github.io'), true);
  assert.equal(isStaticHostingRuntime('github.io'), true);
  assert.equal(isStaticHostingRuntime('localhost'), false);
  assert.equal(
    isStaticHostingRuntime('ais-dev-uwfpigt4cbbbgxtk3xqjds-894935699422.asia-east1.run.app'),
    false
  );
});

test('Live Chat and Voice Call handle unique interview, payment, package pricing, tools, and personal AI questions cleanly in EN and BN', () => {
  const BANGLA_SCRIPT = /[\u0980-\u09F2\u09F4-\u09FF]/;
  const persona = CHAT_ASSISTANT_PERSONAS[0];

  const chatPaymentEn = generateInstantSupportReply(
    'How does bKash send money booking and receipt verification work?',
    'en',
    DEFAULT_PORTFOLIO_DATA,
    persona.name.en
  );
  assert.equal(chatPaymentEn.directMatch, true);
  assert.ok(chatPaymentEn.text.includes('01752736311'));
  assert.equal(BANGLA_SCRIPT.test(chatPaymentEn.text), false);

  const chatPersonalAiBn = generateInstantSupportReply(
    'তোমার কি নিজের বানানো পার্সোনাল এআই আছে?',
    'bn',
    DEFAULT_PORTFOLIO_DATA,
    persona.name.bn
  );
  assert.equal(chatPersonalAiBn.directMatch, true);
  assert.ok(chatPersonalAiBn.text.includes('প্রাইভেট এআই'));

  const chatHiringEn = generateInstantSupportReply(
    'What is your notice period and why should we hire Ibrahim?',
    'en',
    DEFAULT_PORTFOLIO_DATA,
    persona.name.en
  );
  assert.equal(chatHiringEn.directMatch, true);
  assert.ok(chatHiringEn.text.includes('Chattogram'));
  assert.equal(BANGLA_SCRIPT.test(chatHiringEn.text), false);

  const chatPackagesBn = generateInstantSupportReply(
    'ফেসবুক পেজ সেটআপ আর লোগো প্যাকেজের দাম কত?',
    'bn',
    DEFAULT_PORTFOLIO_DATA,
    persona.name.bn
  );
  assert.equal(chatPackagesBn.directMatch, true);
  assert.ok(chatPackagesBn.text.includes('৳১,২০০'));
  assert.ok(chatPackagesBn.text.includes('৳১,৮০০'));

  const voicePaymentBn = generateHumanVoiceCallReply(
    'বিকাশে টাকা পাঠালে কি সাথে সাথে রিসিপ্ট পাওয়া যায়?',
    'bn',
    DEFAULT_PORTFOLIO_DATA,
    persona.name.bn
  );
  assert.equal(voicePaymentBn.directMatch, true);
  assert.ok(voicePaymentBn.text.includes('01752 736 311'));

  const voiceToolsEn = generateHumanVoiceCallReply(
    'Which design and video editing software does he use?',
    'en',
    DEFAULT_PORTFOLIO_DATA,
    persona.name.en
  );
  assert.equal(voiceToolsEn.directMatch, true);
  assert.ok(voiceToolsEn.text.includes('Photoshop'));
  assert.equal(BANGLA_SCRIPT.test(voiceToolsEn.text), false);
});

test('preparePhoneSpeechText converts mixed English brands, abbreviations, and ৳ cleanly for Bengali speech', () => {
  const input =
    'মোঃ ইব্রাহিমের bKash বা Nagad Send Money নম্বর +8801752736311। লোগো ৳১,২০০; AirCon Expert ও Gadget Land-এ Photoshop ও PDF রিসিপ্ট।';
  const out = preparePhoneSpeechText(input, 'bn');
  assert.ok(out.includes('মোহাম্মদ ইব্রাহিমের'));
  assert.ok(!out.includes('মোঃ'));
  assert.ok(out.includes('বিকাশ'));
  assert.ok(out.includes('নগদ'));
  assert.ok(out.includes('সেন্ড মানি'));
  assert.ok(out.includes('১,২০০ টাকা'));
  assert.ok(!out.includes('৳'));
  assert.ok(out.includes('এয়ারকন এক্সপার্ট'));
  assert.ok(out.includes('গ্যাজেট ল্যান্ড'));
  assert.ok(out.includes('ফটোশপ'));
  assert.ok(out.includes('পিডিএফ'));
  assert.ok(out.includes('01752 736 311'));
});

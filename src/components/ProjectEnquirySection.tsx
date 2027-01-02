import React, { useState, useRef } from 'react';
import {
  Phone,
  Mail,
  MapPin,
  AlertCircle
} from 'lucide-react';
import { BUSINESS_INFO } from '../data/servicesData';
import { houses,lifecycleGroups } from '../data/ecosystem';
import { WhatsAppSubmitButton } from './WhatsAppSubmitButton';
import { WhatsAppMessagePreview } from './WhatsAppMessagePreview';
import { loadBuyerEnquiryDraft, saveBuyerEnquiryDraft } from '../lib/enquiryDraft';
import { createClientSubmissionId, submitQuoteOrEnquiry } from '../lib/quoteSubmission';

interface ProjectEnquirySectionProps {
  onNavigate?: (path: string) => void;
  ecosystemCatalogue?: boolean;
}

export const ProjectEnquirySection: React.FC<ProjectEnquirySectionProps> = ({ onNavigate, ecosystemCatalogue = false }) => {
  const initialDraft = loadBuyerEnquiryDraft();
  const [name, setName] = useState(() => initialDraft.name || '');
  const [phone, setPhone] = useState(() => initialDraft.phone || '');
  const [email, setEmail] = useState(() => initialDraft.email || '');
  const [businessName, setBusinessName] = useState(() => initialDraft.businessName || '');
  const [requirement, setRequirement] = useState(ecosystemCatalogue?'General business consultation':'Business Intelligence & Dashboards');
  const [notes, setNotes] = useState(() => initialDraft.notes || '');

  const [errorMessage, setErrorMessage] = useState('');
  const [preparedMessage, setPreparedMessage] = useState<string | null>(null);

  const buildWhatsAppMessage = () => {
    return `Hello Unikorn360,
I would like to discuss a project from the website:
• Name: ${name.trim()}
• Phone: ${phone.trim()}
${email.trim() ? `• Email: ${email.trim()}\n` : ''}${businessName.trim() ? `• Business Name: ${businessName.trim()}\n` : ''}• Requirement / Service: ${requirement}
${notes.trim() ? `• Project Details: ${notes.trim()}\n` : ''}
Please let me know a suitable time to connect.`;
  };

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveStatusLabel, setSaveStatusLabel] = useState('Saving enquiry...');
  const turnstileRef = useRef<HTMLDivElement | null>(null);
  const submissionIdRef = useRef<string | null>(null);

  const handlePrepareWhatsApp = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSaveError('');

    saveBuyerEnquiryDraft({ name, phone, email, businessName, notes });

    if (!name.trim()) {
      setErrorMessage('Please enter your full name.');
      return;
    }

    const digitsOnly = phone.replace(/\D/g, '');
    if (!phone.trim() || digitsOnly.length < 8) {
      setErrorMessage('Please enter a valid phone or WhatsApp number.');
      return;
    }

    setPreparedMessage(buildWhatsAppMessage());
  };

  const handleSaveToDesk = async () => {
    if (isSubmitting) return;
    setSaveError('');
    const trimmedEmail = email.trim();
    const digitsOnly = phone.replace(/\D/g, '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setSaveError('Please click "Edit details" and enter a valid email address to save your enquiry to the advisory desk, or send directly via WhatsApp / Copy below.');
      return;
    }
    if (digitsOnly.length < 10 || digitsOnly.length > 15) {
      setSaveError('Please click "Edit details" and enter a 10–15 digit phone number to save your enquiry to the advisory desk, or send directly via WhatsApp / Copy below.');
      return;
    }
    const submissionIdempotencyKey = submissionIdRef.current || (submissionIdRef.current = createClientSubmissionId());
    setIsSubmitting(true);
    setSaveStatusLabel('Checking security verification...');
    try {
      const message = preparedMessage || buildWhatsAppMessage();
      const result = await submitQuoteOrEnquiry({
        sourceSurface: 'project_enquiry_section',
        pageUrl: typeof window !== 'undefined' ? window.location.pathname : '/',
        customerName: name,
        contactNumber: phone,
        email,
        businessName,
        serviceRequired: requirement,
        clientSubmissionId: submissionIdempotencyKey,
        notes,
        whatsappMessage: message,
        turnstileContainer: turnstileRef.current,
        onStageChange: (stage) => setSaveStatusLabel(stage === 'verifying' ? 'Complete security check above...' : 'Saving enquiry to advisory desk...')
      });
      if (result.storage === 'supabase' && result.persistedToInbox360) {
        submissionIdRef.current = null;
        setPreparedMessage(null);
        setSaveError('');
        if (onNavigate) {
          onNavigate('/quote-success');
        } else if (typeof window !== 'undefined') {
          window.history.pushState({}, '', '/quote-success');
          window.dispatchEvent(new PopStateEvent('popstate'));
        }
        return;
      }
      setSaveError(result.backendError || 'Unable to confirm backend storage right now. Your prepared message is still ready to copy or open in WhatsApp.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="py-16 lg:py-20 bg-white border-b border-[#E4DFD5]" id="project-enquiry">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">

          {/* Left 5 Cols: Context & Direct Contact Details */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#C49A36] block mb-2">
                Get In Touch
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1426] tracking-tight">
                Discuss Your Project
              </h2>
              <p className="mt-3 text-sm text-[#263449] leading-relaxed">
                Whether you need a business website, custom quotation or invoicing software, automated follow-ups, or statutory documentation—share what you need and get a written quotation before work starts.
              </p>
            </div>

            <div className="p-5 bg-[#F6F5F1] border border-[#E4DFD5] rounded-xl space-y-4 text-xs text-[#263449]">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-white border border-[#E4DFD5] rounded-lg text-[#0B1426] shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <strong className="text-[#0B1426] block text-sm">Direct Phone &amp; WhatsApp</strong>
                  <a href={`tel:${BUSINESS_INFO.phoneRaw}`} className="text-[#0B1426] hover:text-[#C49A36] hover:underline font-semibold text-sm">
                    {BUSINESS_INFO.phone}
                  </a>
                  <p className="text-xs text-[#526176]">Founder: {BUSINESS_INFO.founder}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2 bg-white border border-[#E4DFD5] rounded-lg text-[#0B1426] shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <strong className="text-[#0B1426] block text-sm">Email Inquiry</strong>
                  <a href={`mailto:${BUSINESS_INFO.email}`} className="text-[#0B1426] hover:text-[#C49A36] hover:underline">
                    {BUSINESS_INFO.email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2 bg-white border border-[#E4DFD5] rounded-lg text-[#0B1426] shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <strong className="text-[#0B1426] block text-sm">Registered Office</strong>
                  <p className="text-[#526176] leading-relaxed">
                    {BUSINESS_INFO.address.full}
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-[#E4DFD5] text-xs text-[#0B1426]">
                GSTIN: <strong>{BUSINESS_INFO.gstin}</strong>
              </div>
            </div>
          </div>

          {/* Right 7 Cols: Project Inquiry Form */}
          <div className="lg:col-span-7">
            <div className="p-6 sm:p-8 bg-[#F6F5F1] border border-[#E4DFD5] rounded-xl shadow-xs">
              <div className="mb-5">
                <h3 className="text-xl font-bold text-[#0B1426]">
                  Quick Project Inquiry
                </h3>
                <p className="text-xs text-[#526176] mt-0.5">
                  Prepare your message for WhatsApp or direct phone consultation.
                </p>
              </div>

              {preparedMessage ? (
                <WhatsAppMessagePreview
                  message={preparedMessage}
                  serviceLabel={requirement}
                  editable
                  onMessageChange={(next) => setPreparedMessage(next)}
                  onEdit={() => { setSaveError(''); setPreparedMessage(null); }}
                  onSaveToDesk={handleSaveToDesk}
                  isSaving={isSubmitting}
                  saveStatusLabel={saveStatusLabel}
                  saveError={saveError}
                  turnstileContainerRef={turnstileRef}
                />
              ) : (
                <form onSubmit={handlePrepareWhatsApp} className="space-y-4" noValidate>
                  {errorMessage && (
                    <div id="enquiry-form-error" role="alert" className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="enquiry-full-name" className="text-xs font-semibold text-[#0B1426] block mb-1">
                        Full Name <span className="text-red-500" aria-hidden="true">*</span>
                      </label>
                      <input
                        id="enquiry-full-name"
                        name="name"
                        type="text"
                        required
                        autoComplete="name"
                        aria-invalid={Boolean(errorMessage && !name.trim())}
                        aria-describedby={errorMessage ? 'enquiry-form-error' : undefined}
                        placeholder="e.g. S. Rajendran"
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          saveBuyerEnquiryDraft({ name: e.target.value });
                        }}
                        className="w-full p-2.5 bg-white border border-[#E4DFD5] rounded-lg text-xs text-[#0B1426] placeholder-[#526176]/60 focus:outline-none focus:border-[#0B1426]"
                      />
                    </div>

                    <div>
                      <label htmlFor="enquiry-phone" className="text-xs font-semibold text-[#0B1426] block mb-1">
                        Phone / WhatsApp Number <span className="text-red-500" aria-hidden="true">*</span>
                      </label>
                      <input
                        id="enquiry-phone"
                        name="phone"
                        type="tel"
                        required
                        autoComplete="tel"
                        aria-invalid={Boolean(errorMessage && !phone.trim())}
                        aria-describedby={errorMessage ? 'enquiry-form-error' : undefined}
                        placeholder="+91 98848 24360"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          saveBuyerEnquiryDraft({ phone: e.target.value });
                        }}
                        className="w-full p-2.5 bg-white border border-[#E4DFD5] rounded-lg text-xs text-[#0B1426] placeholder-[#526176]/60 focus:outline-none focus:border-[#0B1426]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="enquiry-business-name" className="text-xs font-semibold text-[#0B1426] block mb-1">
                        Business / Enterprise Name
                      </label>
                      <input
                        id="enquiry-business-name"
                        name="businessName"
                        type="text"
                        autoComplete="organization"
                        placeholder="e.g. Star Engineering & Manufacturing"
                        value={businessName}
                        onChange={(e) => {
                          setBusinessName(e.target.value);
                          saveBuyerEnquiryDraft({ businessName: e.target.value });
                        }}
                        className="w-full p-2.5 bg-white border border-[#E4DFD5] rounded-lg text-xs text-[#0B1426] placeholder-[#526176]/60 focus:outline-none focus:border-[#0B1426]"
                      />
                    </div>

                    <div>
                      <label htmlFor="enquiry-email" className="text-xs font-semibold text-[#0B1426] block mb-1">
                        Email Address
                      </label>
                      <input
                        id="enquiry-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        placeholder="e.g. info@yourdomain.com"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          saveBuyerEnquiryDraft({ email: e.target.value });
                        }}
                        className="w-full p-2.5 bg-white border border-[#E4DFD5] rounded-lg text-xs text-[#0B1426] placeholder-[#526176]/60 focus:outline-none focus:border-[#0B1426]"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="enquiry-service-category" className="text-xs font-semibold text-[#0B1426] block mb-1">
                      Primary Service Category
                    </label>
                    <select
                      id="enquiry-service-category"
                      name="requirement"
                      value={requirement}
                      onChange={(e) => setRequirement(e.target.value)}
                      className="w-full p-2.5 bg-white border border-[#E4DFD5] rounded-lg text-xs text-[#0B1426] focus:outline-none focus:border-[#0B1426]"
                    >
                      {ecosystemCatalogue?<><option>General business consultation</option>{lifecycleGroups.map(g=><optgroup key={g.slug} label={g.title}>{houses.filter(h=>h.group===g.title).map(h=><option key={h.id} value={h.brand+" — "+h.title}>{h.brand} — {h.title}</option>)}</optgroup>)}</>:<> <option value="Business Intelligence & Dashboards">Business Intelligence &amp; Dashboards</option>
                      <option value="Websites & Custom Software">Websites &amp; Custom Software</option>
                      <option value="Cybersecurity & Audit">Cybersecurity &amp; Audit</option>
                      <option value="Performance Marketing & Growth">Performance Marketing &amp; Growth</option>
                      <option value="Creator Campaigns & Influence">Creator Campaigns &amp; Influence</option>
                      <option value="AI & Workflow Automation">AI &amp; Workflow Automation</option>
                      <option value="Business Operations & Support">Business Operations &amp; Support</option>
                      <option value="Strategic & Executive Consulting">Strategic &amp; Executive Consulting</option></>}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="enquiry-notes" className="text-xs font-semibold text-[#0B1426] block mb-1">
                      Brief Notes on Your Requirements
                    </label>
                    <textarea
                      id="enquiry-notes"
                      name="notes"
                      rows={3}
                      placeholder="Describe your current system or what you want built..."
                      value={notes}
                      onChange={(e) => {
                        setNotes(e.target.value);
                        saveBuyerEnquiryDraft({ notes: e.target.value });
                      }}
                      className="w-full p-2.5 bg-white border border-[#E4DFD5] rounded-lg text-xs text-[#0B1426] placeholder-[#526176]/60 focus:outline-none focus:border-[#0B1426]"
                    />
                  </div>

                  <div className="pt-2">
                    <WhatsAppSubmitButton
                      isPreparing={isSubmitting}
                      disabled={isSubmitting}
                      label="Review WhatsApp Message"
                      preparedLabel="Preparing preview..."
                      subtext="Prepares an editable message preview immediately — nothing is sent yet."
                    />
                  </div>
                </form>
              )}
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};

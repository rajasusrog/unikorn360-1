import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Check,
  ExternalLink,
  ArrowLeft,
  MessageSquare,
  AlertCircle,
  Send
} from 'lucide-react';
import { BUSINESS_INFO } from '../data/servicesData';

interface WhatsAppMessagePreviewProps {
  message: string;
  serviceLabel?: string;
  packageLabel?: string;
  priceLabel?: string;
  onEdit: () => void;
  editButtonLabel?: string;
  recipientPhone?: string;
  editable?: boolean;
  onMessageChange?: (nextMessage: string) => void;
  onSaveToDesk?: () => void;
  isSaving?: boolean;
  saveStatusLabel?: string;
  saveError?: string;
  saveButtonLabel?: string;
  turnstileContainerRef?: React.RefObject<HTMLDivElement | null>;
}

export const WhatsAppMessagePreview: React.FC<WhatsAppMessagePreviewProps> = ({
  message,
  serviceLabel,
  packageLabel,
  priceLabel,
  onEdit,
  editButtonLabel = 'Edit details',
  recipientPhone = BUSINESS_INFO.phone,
  editable = true,
  onMessageChange,
  onSaveToDesk,
  isSaving = false,
  saveStatusLabel = 'Saving enquiry...',
  saveError = '',
  saveButtonLabel = 'Save Enquiry to Advisory Desk',
  turnstileContainerRef
}) => {
  const [copied, setCopied] = useState<'idle' | 'copied' | 'selected'>('idle');
  const [localMessage, setLocalMessage] = useState(message);
  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);
  const preRef = React.useRef<HTMLPreElement | null>(null);

  useEffect(() => {
    setLocalMessage(message);
  }, [message]);

  useEffect(() => {
    const target = editable ? textareaRef.current : preRef.current;
    if (target && typeof target.focus === 'function') {
      target.focus({ preventScroll: false });
    }
  }, [editable]);

  const activeMessage = onMessageChange ? message : localMessage;
  const cleanWhatsappUrl = `https://wa.me/${BUSINESS_INFO.whatsappRaw}`;
  const prefilledWhatsappUrl = `${cleanWhatsappUrl}?text=${encodeURIComponent(activeMessage)}`;

  const handleMessageEdit = (next: string) => {
    setCopied('idle');
    if (onMessageChange) {
      onMessageChange(next);
    } else {
      setLocalMessage(next);
    }
  };

  const handleCopy = async () => {
    let didCopy = false;

    if (typeof document !== 'undefined') {
      try {
        const ta = document.createElement('textarea');
        ta.value = activeMessage;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        ta.style.top = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        ta.setSelectionRange(0, activeMessage.length);
        didCopy = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        didCopy = false;
      }
    }

    if (!didCopy && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(activeMessage);
        didCopy = true;
      } catch {
        didCopy = false;
      }
    }

    if (didCopy) {
      setCopied('copied');
      return;
    }

    if (editable && textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.select();
      setCopied('selected');
      return;
    }

    if (typeof window !== 'undefined' && typeof document !== 'undefined' && preRef.current) {
      try {
        const range = document.createRange();
        range.selectNodeContents(preRef.current);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
        setCopied('selected');
        return;
      } catch {
        // Ignore selection error
      }
    }

    setCopied('idle');
  };

  return (
    <div
      data-testid="whatsapp-message-preview"
      className="bg-[#F6F5F1] border border-[#0B1426] rounded-xl p-4 sm:p-5 space-y-4 text-left"
      role="region"
      aria-label="Prepared WhatsApp message review"
    >
      <div className="flex items-start gap-2.5">
        <CheckCircle2 className="w-5 h-5 text-[#C49A36] shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-bold text-[#0B1426]">
            Message prepared — review or edit below.
          </p>
          <p className="text-xs text-[#526176] mt-0.5 leading-relaxed">
            Nothing has been sent yet. Review your message, then open WhatsApp to send it to {BUSINESS_INFO.founder} ({recipientPhone}) or save your enquiry directly to our advisory desk.
          </p>
        </div>
      </div>

      {saveError && (
        <div
          role="alert"
          data-testid="whatsapp-preview-error"
          className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{saveError}</span>
        </div>
      )}

      {(serviceLabel || packageLabel || priceLabel) && (
        <div className="bg-white border border-[#E4DFD5] rounded-lg p-3 text-xs space-y-1">
          {serviceLabel && (
            <div className="text-[#263449]">
              <span className="font-semibold text-[#0B1426]">Service:</span> {serviceLabel}
            </div>
          )}
          {packageLabel && (
            <div className="text-[#263449]">
              <span className="font-semibold text-[#0B1426]">Option:</span> {packageLabel}
            </div>
          )}
          {priceLabel && (
            <div className="text-[#263449]">
              <span className="font-semibold text-[#0B1426]">Pricing:</span> {priceLabel}
            </div>
          )}
        </div>
      )}

      <div>
        <label
          htmlFor="prepared-whatsapp-editor"
          className="text-[11px] font-semibold uppercase tracking-wider text-[#526176] flex items-center gap-1.5 mb-1.5"
        >
          <MessageSquare className="w-3.5 h-3.5 text-[#C49A36]" />
          <span>{editable ? 'Editable Message Preview' : 'Message Preview'}</span>
        </label>
        {editable ? (
          <textarea
            id="prepared-whatsapp-editor"
            ref={textareaRef}
            data-testid="prepared-whatsapp-text"
            rows={8}
            value={activeMessage}
            onChange={(e) => handleMessageEdit(e.target.value)}
            className="w-full bg-white border border-[#E4DFD5] rounded-lg p-3 text-xs text-[#0B1426] font-sans leading-relaxed focus:outline-none focus:border-[#0B1426] resize-y"
          />
        ) : (
          <pre
            ref={preRef}
            tabIndex={-1}
            data-testid="prepared-whatsapp-text"
            className="bg-white border border-[#E4DFD5] rounded-lg p-3.5 text-xs text-[#0B1426] whitespace-pre-wrap break-words font-sans leading-relaxed max-h-60 overflow-y-auto"
          >
            {activeMessage}
          </pre>
        )}
      </div>

      {turnstileContainerRef && (
        <div
          ref={turnstileContainerRef}
          data-testid="inline-turnstile-container"
          className="flex justify-center empty:hidden"
        />
      )}

      <div className="flex flex-col sm:flex-row gap-2.5">
        <a
          href={cleanWhatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="open-whatsapp-link"
          className="flex-1 py-2.5 px-4 bg-[#0B1426] hover:bg-[#172744] text-white text-xs font-semibold rounded-lg transition-colors inline-flex items-center justify-center gap-2 text-center"
        >
          <span>Open WhatsApp (copy first)</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
        </a>

        <button
          type="button"
          onClick={handleCopy}
          data-testid="copy-whatsapp-message-btn"
          className="flex-1 sm:flex-none py-2.5 px-4 bg-white hover:bg-[#EFECE5] text-[#0B1426] border border-[#0B1426] text-xs font-semibold rounded-lg transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {copied === 'copied' ? (
            <>
              <Check className="w-3.5 h-3.5 text-[#C49A36] shrink-0" />
              <span>Message copied</span>
            </>
          ) : copied === 'selected' ? (
            <>
              <Copy className="w-3.5 h-3.5 text-[#C49A36] shrink-0" />
              <span>Text selected — press Ctrl+C</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 shrink-0" />
              <span>Copy message</span>
            </>
          )}
        </button>
      </div>

      <p className="text-[11px] text-[#526176] leading-relaxed">
        For privacy, the default WhatsApp button opens a clean chat with no details in the URL — copy and paste your reviewed message.{' '}
        <a
          href={prefilledWhatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="open-whatsapp-prefilled-link"
          className="font-semibold text-[#0B1426] underline hover:text-[#C49A36]"
        >
          Open with pre-filled message
        </a>{' '}
        (places the message above in the WhatsApp URL).
      </p>

      {onSaveToDesk && (
        <div className="space-y-2">
          <p
            data-testid="enquiry-privacy-notice"
            className="text-[11px] text-[#526176] leading-relaxed bg-white/70 border border-[#E4DFD5] rounded-lg px-3 py-2"
          >
            Saving your enquiry stores the details above solely to respond and prepare your quotation. Opening WhatsApp does not save an enquiry on our server. No marketing consent is bundled. See our{' '}
            <a
              href="/privacy-policy"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#0B1426] underline hover:text-[#C49A36]"
            >
              Privacy Policy
            </a>
            . <span className="text-[10px]">(Provisional notice pending legal review.)</span>
          </p>
          <button
            type="button"
            onClick={onSaveToDesk}
            disabled={isSaving}
            data-testid="save-enquiry-to-desk-btn"
            className="w-full py-2.5 px-4 bg-[#F6F5F1] hover:bg-[#EFECE5] text-[#0B1426] border border-[#C49A36] text-xs font-semibold rounded-lg transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Send className="w-3.5 h-3.5 text-[#C49A36] shrink-0" />
            <span>{isSaving ? saveStatusLabel : saveButtonLabel}</span>
          </button>
        </div>
      )}

      <div className="pt-1 flex items-center justify-between gap-2 border-t border-[#E4DFD5]">
        <button
          type="button"
          onClick={onEdit}
          data-testid="edit-enquiry-details-btn"
          className="text-xs font-semibold text-[#526176] hover:text-[#0B1426] inline-flex items-center gap-1.5 py-1 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{editButtonLabel}</span>
        </button>
        <span className="text-[11px] text-[#526176]">
          You send the message in WhatsApp.
        </span>
      </div>
    </div>
  );
};

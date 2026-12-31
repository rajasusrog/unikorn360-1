import React from 'react';
import { AlertCircle, Mail, Phone, X } from 'lucide-react';
import { BUSINESS_INFO } from '../data/servicesData';

interface DialogErrorBoundaryProps {
  children: React.ReactNode;
  isOpen: boolean;
  onClose: () => void;
  onNavigate?: (path: string) => void;
  label?: string;
}

interface DialogErrorBoundaryState {
  hasError: boolean;
}

export class DialogErrorBoundary extends React.Component<
  DialogErrorBoundaryProps,
  DialogErrorBoundaryState
> {
  declare props: DialogErrorBoundaryProps;
  declare setState: (
    partialState:
      | Partial<DialogErrorBoundaryState>
      | ((prevState: DialogErrorBoundaryState) => Partial<DialogErrorBoundaryState> | null)
  ) => void;
  state: DialogErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): DialogErrorBoundaryState {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: DialogErrorBoundaryProps) {
    if (this.state.hasError && !this.props.isOpen && prevProps.isOpen) {
      this.setState({ hasError: false });
    }
  }

  componentDidCatch(error: Error) {
    console.error('Dialog render error recovered by DialogErrorBoundary:', error.message);
  }

  private handleResetAndClose = () => {
    this.setState({ hasError: false });
    this.props.onClose();
  };

  private handleNavigate = (path: string) => {
    this.setState({ hasError: false });
    this.props.onClose();
    if (this.props.onNavigate) {
      this.props.onNavigate(path);
    } else if (typeof window !== 'undefined') {
      window.location.assign(path);
    }
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }
    if (!this.props.isOpen) {
      return null;
    }

    return (
      <div
        className="fixed inset-0 z-[60] flex items-center justify-center h-dvh max-h-dvh p-3 sm:p-4 bg-[#0B1426]/60 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-fallback-title"
      >
        <div className="relative w-full max-w-md bg-white border border-[#E4DFD5] rounded-xl p-6 shadow-2xl text-[#263449]">
          <button
            type="button"
            onClick={this.handleResetAndClose}
            aria-label="Close recovery dialog"
            className="absolute top-3 right-3 p-2 rounded-lg bg-[#F6F5F1] text-[#526176] hover:text-[#0B1426] hover:bg-[#EFECE5] border border-[#E4DFD5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="pr-10 space-y-3">
            <div className="flex items-center gap-2 text-red-700 text-xs font-semibold uppercase tracking-wider">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Enquiry Dialog Recovery</span>
            </div>
            <h3 id="dialog-fallback-title" className="text-lg font-bold text-[#0B1426]">
              Unable to open {this.props.label || 'the enquiry dialog'}
            </h3>
            <p className="text-xs text-[#526176] leading-relaxed">
              The rest of the site is still available. You can continue your enquiry directly using one of the options below.
            </p>
          </div>

          <div className="mt-5 flex flex-col gap-2 text-xs">
            <button
              type="button"
              onClick={() => this.handleNavigate('/contact')}
              className="w-full py-2.5 px-4 bg-[#0B1426] hover:bg-[#172744] text-white font-semibold rounded-lg cursor-pointer"
            >
              Open Contact &amp; Enquiry Page
            </button>
            <button
              type="button"
              onClick={() => this.handleNavigate('/build360')}
              className="w-full py-2.5 px-4 bg-[#F6F5F1] hover:bg-[#EFECE5] text-[#0B1426] border border-[#E4DFD5] font-semibold rounded-lg cursor-pointer"
            >
              Open BUILD360 Package Brief
            </button>
          </div>

          <div className="mt-4 pt-3 border-t border-[#E4DFD5] flex flex-wrap items-center justify-between gap-2 text-xs text-[#526176]">
            <a href={`tel:${BUSINESS_INFO.phoneRaw}`} className="inline-flex items-center gap-1.5 hover:text-[#0B1426] font-medium">
              <Phone className="w-3.5 h-3.5 text-[#C49A36]" />
              <span>{BUSINESS_INFO.phone}</span>
            </a>
            <a href={`mailto:${BUSINESS_INFO.email}`} className="inline-flex items-center gap-1.5 hover:text-[#0B1426] font-medium">
              <Mail className="w-3.5 h-3.5 text-[#C49A36]" />
              <span>{BUSINESS_INFO.email}</span>
            </a>
          </div>
        </div>
      </div>
    );
  }
}

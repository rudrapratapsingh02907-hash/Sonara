import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  label?: string;
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }

  componentDidCatch(): void {
    // Error captured cleanly by UI boundary so audio playback keeps running
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-card" role="alert">
          <AlertTriangle size={28} color="#f59e0b" />
          <strong>{this.props.label || 'Something hiccuped'}</strong>
          <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            {this.state.message}
          </span>
          <button
            className="pill-btn primary"
            onClick={() => this.setState({ hasError: false, message: '' })}
          >
            <RotateCcw size={15} /> Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

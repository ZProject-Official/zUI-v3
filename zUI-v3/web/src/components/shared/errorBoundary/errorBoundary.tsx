import { Component, type ErrorInfo, type ReactNode } from "react";

type ErrorBoundaryProps = {
  name: string;
  children: ReactNode;
};

type ErrorBoundaryState = {
  hasError: boolean;
};

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[zUI] ${this.props.name} crashed:`, error, info.componentStack);
    window.setTimeout(() => this.setState({ hasError: false }), 1000);
  }

  render() {
    return this.state.hasError ? null : this.props.children;
  }
}

export default ErrorBoundary;

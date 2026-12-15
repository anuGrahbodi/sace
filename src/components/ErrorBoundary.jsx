import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    // Error handled gracefully by fallback UI
  }

  handleReload() {
    window.location.href = '/';
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="sace-page" style={{ justifyContent: 'center', alignItems: 'center' }}>
          <section
            className="sace-card"
            style={{ maxWidth: 460, textAlign: 'center' }}
            role="alert"
          >
            <h1 style={{ margin: '0 0 10px', fontSize: '1.35rem' }}>Something went wrong</h1>
            <p
              style={{
                margin: '0 0 24px',
                color: 'var(--text-secondary)',
                fontSize: '0.92rem',
                lineHeight: 1.5,
              }}
            >
              Sacé encountered an unexpected display error. Reload to start a fresh safe camera
              session.
            </p>
            <button
              type="button"
              className="sace-btn sace-btn-primary sace-btn-sm"
              onClick={this.handleReload}
            >
              Reload Sacé
            </button>
          </section>
        </div>
      );
    }

    return this.props.children;
  }
}
